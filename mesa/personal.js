// Página personal — Mesa de trabajo · v1.3 (D-180, D-181, D-202–D-205)
// The page the logo opens: every client at a glance. Four figures (what went past, what goes out today and tomorrow, what waits
// for the client, what is left to schedule), the notices behind them, a block per client (its two months as a line of steps
// and its week) and the tasks and notes, which live only here (IndexedDB 'tareas', with their photos, mesa ≥ 4.16). It reads
// what the mesa knows and changes no post: a notice opens its post in its board. The mesa starts on it, except after a reload
// inside a client, and never waits for this file: without it the logo is not a button and the last client opens.
//   M.personal: abrir() · cerrar() · abierta() · render() · datos() · tareas() · tarea({txt, fecha?, cliente?, tipo?}) ·
//   hecha(id, v) · borrar(id) · deshacer() · rehacer() · estado() · set(o)
//   abrirSesion(id, {de, vc, cli}): a session's sheet over the board, from the posts' calendar (1.5, D-219)
(function personalBoot() {
  'use strict';
  const M = window.MESA = window.MESA || {};
  const I = () => M._in;                       // read on every use: a reloaded mesa replaces the bridge
  const n720 = () => I().anchura.mira('(max-width:900px)');   // Semana in four columns: each row, a week for its bars (D-634)
  const VERSION = '1.71';   // 1.71: the field of a new task, one button that is a pill with the day, the aviso and whose (D-956, D-957). 1.70: a client's row, the same for the page and the iPhone, and the filter of Clientes (D-946 a D-951). 1.69: Semana and Mes go to the window of Tareas, with their own field and filter (D-938 a D-942). 1.68: Avisos is drawn by portada.js, without tasks nor its switch (D-930, D-937). 1.67: ⌘Z takes back a post approved from «Esperando al cliente»; Avisos no longer has a filter of a card (D-924, D-928). 1.66: the page draws the window of a card at its end, and `calcular` gives every post, published ones too, for its week (D-916, D-917). 1.65: over the page, the day's date and the place of the four cards of portada.js; the five figures and «Semana · Mes» go, and with them the sums of the header of Clientes (D-906 to D-912). 1.64: in Safari the calendar of «Reprogramar», «/fecha», «Más adelante» and a campaign's key day no longer closes by itself (D-900). 1.63: a new task whose client was deleted before saving it says so (D-888). 1.62: whose a task is: asked in the bar, its clients with marks, the filter «Personal», two buttons in a card just made, its own aviso and its line in the Lista (D-870 to D-877). 1.61: the card's «Aviso» follows the hour while writing (D-856). 1.60: what Finanzas asks for is no step of ⌘Z (D-847). 1.59: a task personal or of several clients, by the core's one rule (D-834 to D-837). 1.58: tells Finanzas' bar when a «Vista cliente» is put on (D-820). 1.57: placed and measured inside the Mesa's own width (D-813, D-814). 1.56: the width, from MESA._in.anchura (D-811). 1.55: the delivery of a session (sen…, M.personal.entrega) and the sporadic clients in groups, with the card both faces share (espGrupos, espFicha, espCajasHTML); each card said whole (D-782 to D-790). 1.54: inicio(), who shows in the iPhone's «Inicio» and in what words, and which reasons are late (D-777, D-778). 1.53: a monthly client's card (tarjetaHTML, tarjetaCSS, shared with the iPhone), one state of a post for Avisos and the cards (estadoPub, cosas), and what is urgent of each client with its order (urgencia, porUrgencia), D-768 to D-773. 1.52: what goes in each part of the iPhone's Tareas, `partes` (D-762 to D-764). 1.51: rows of 1 and 2 clients (D-758); the state's pill always there (D-759); Tareas without notes, those left last in «Sin fecha», `notasSueltas()` (D-760, D-761). 1.49: a change of tasks in one transaction; not written, the screen and ⌘Z go back (D-681). 1.48: a client's state — «Activos N ⌄» over Mensuales and Esporádicos, remembered by this tab (cest, D-640); «Estado» with its ✓ in a block's right click, its question (a cancelled one's motivo, a monthly's Programadas) in the menu's place (estadoPedir, D-641); a new sporadic client is a Lead (D-637). 1.47: something of several days, one bar in Semana and Mes (its checkbox and time at its start; Semana at 720 px in rows of four; Mes two lanes and «N más»), each day with the room of the lanes over it; its day's window still lists it each day (D-632 to D-635). 1.46: the Lista's scope, 1S · 1M · 3M (without «2M»; a «2m» saved reads as 3M), its rule (alcEntra) also for the iPhone's «Más adelante» (each row's `alc`, MESA.personal.alcances; D-625); 1.45: the «Nueva tarea» field reached with Tab keeps its ring until the first key (D-614); «– Fin» takes no room in a task card, it shows on hover or focus of its date (D-615). 1.44: a task of several days (D-590, D-591): its end in the card («– Fin», its date, its ×; reading, «jue 4 dic – sáb 6 dic»), its days in the Lista, in Avisos each day it lasts, a card each day in Semana and Mes; the end's rules for both, a session and a task (ultDia, enTramo, moverInicio, finHTML…), here; the iPhone's rangoT. 1.43: a day of Semana or Mes makes from its window and its right click; crearTarea, abrirTarea and borrarTarea for the calendars; «Reunión» in the field's «/», with the field's day; the new task's bell (D-584 to D-588). 1.42: «Usar aquí» of a window that looked leaves the page open, with what the other window saved (_p.seguir; varias ventanas, lote 4, D-562). 1.41: its boards and clients open through MESA._in.ir: in a window that only looks, without the turn (varias ventanas, lote 3, D-553). 1.40: a piece another tab wrote (a board, the clients) put right in what the page read and drawn by its own path (pieza, piezasPintar: D-549). 1.38: «Factura de …» says a concept as written, from the core (cob.nombreFrase, D-526); morfar leaves a node with data-foco-vivo as it is while the focus is inside (a cobro's concept, D-525). 1.37: a task's aviso on its own line, Esc goes to the aviso's popover first, and a Programada Zernio said failed isn't published in Hoy (D-472, D-475). 1.36: a session eliminated goes from its web when its «Deshacer» runs out (D-460). 1.35: the week's range can't be selected in Safari either (-webkit-user-select, D-456). 1.34: a note in large, written as read: its text scrolls, its buttons stay, no box (D-453). 1.33: each end of a session's when unbroken, and the client's when (tramoCli), as its web (D-429). 1.32: the payment line, the core's (D-424); a sporadic client's counts for the iPhone. 1.31: a sporadic client's task or note eye tells its web (D-420). 1.30: what was done today, out of the Lista and Avisos to «Hechas hoy · N», struck out a moment when checked in its row (D-411); the Lista's groups as places to drop, a note ↔ a task (D-412, D-413). 1.29: ⌘Z right after choosing a task's date or hour in its card or a sheet undoes it at once; «Nueva tarea»'s stays the field's (D-397). 1.28: a campaign's page in the place of the page, its ⌘Z with the board's, its line under a monthly client's block and its deliverables in Avisos (D-392); its «Vista cliente» (D-393); leer() for the iPhone's campaign (D-394). 1.27: a sporadic client's page from one place, the Mac's and the iPhone's (D-386); the notes for the iPhone's «Notas» (D-387); «Deshacer» of what the iPhone deleted (D-388); the day's window in Semana and Mes (D-390). 1.26: a task's hour, kept, shown and sorted (D-384); a note «Hecha», «Eliminar» with «Deshacer» (D-385). 1.25: a task closes with its subtasks, the count at the card's foot (D-380); a meeting in the phone's list (D-382); no theme switch in the header (D-381). 1.24: a sporadic client's task or note with its eye; its «Vista cliente»; what its web sends (espWeb); the propio nodes keep what they are (D-378). 1.23: a sporadic client's page in the place of the page, «Mensuales · Esporádicos» and the page remembered by this tab, the tasks' list of one client, a note's draft (D-377).   // 1.22: an invoice's amount with its IVA (D-374). 1.21: Tareas as Avisos, in groups and with its columns, one tone, the core's rule of groups also for the iPhone (D-371); tasks and sessions are dragged in Semana and Mes, a delivery's move is a step of its ⌘Z (D-373). 1.20: a sporadic client's next date shows the meeting icon if it is a meeting (D-368). 1.19: the last month's «Cómo fue» in «Hoy» from the 3rd, with the clients that published and have no summary yet (D-362). 1.18: a delivery gone past and a «Solo contenido» client's block open its page (D-312); each day of Semana, Mes and the clients' strips under the mouse (D-313). 1.17: an invoice not issued whose day passed says «con retraso» (D-304). 1.16: a notice's and a task's mark from the core, marcaDe and marcaT; a task not done tinted as a post not scheduled, in Avisos and Tareas; at hover the row keeps its tint (D-300). 1.15: «Acuerdos» in Avisos, 14 days before renegotiating and, gone past, in «Se ha pasado» (D-288); a sporadic client from «Nuevo cliente» (D-289); a «Solo contenido» client's block counts its deliveries and one gone past goes to «Se ha pasado» (D-290). 1.14: from the board's calendar, a session or a task with that day and the client, a session duplicated or deleted with «Deshacer» (D-285); «/-» a separator (D-283). 1.13: campo/editar de una tarea o nota desde el iPhone (D-272), _p.clis y esps para la sesión (D-275). 1.12: in the iPhone (data-movil) nothing mounts; datos(o), lista(), valor(id), nuevoId(tipo) and a task with its id for the phone (D-267). 1.11: the symbol's button says «Clic: tu página · Clic derecho: copias» (D-263). 1.10: a photo of a task or note that hasn't come down from the server yet (lot 4 of the traspaso) shows nothing and says so, instead of breaking the page (D-259). 1.9: the cloud's activity notices, first in Avisos (D-257). 1.8: «aprobó / pidió cambios / ha comentado en su web» en «Esperando al cliente» (D-244). 1.7: each client's most urgent payment under its block, which opens its «Cobros», and the sums paid this month and pending in the header of Clientes (D-235); a late invoice in «Se ha pasado» (D-236); «Borrar esporádico» off with payments (D-234). 1.6: today's posts not scheduled, tinted amber in Avisos (D-222); the page and a card change in place only what changed (D-223); widen and reduce in the ×'s box (D-224); Tareas as this tab left it (D-225); a session in 600 with its clapperboard in --ty-ses-ink (D-226); square corners where a session goes on, --mute for what is read, «Fecha» / «Cliente» with the pointer over them, widening with a transform (D-231). 1.5: a session's several clients shown once, «A · B» and the first one's avatar with «+N» (D-217); its end in Avisos, Lista, Semana and Mes, «Reprogramar» keeps its length (D-218); its sheet opens over the board from the posts' calendar (D-219); «Duplicar sesión» in its menu (D-221). 1.4: a click writes, Esc and the × close (D-209); a session's sheet widens (D-210); «Hoy» and «Mañana» apart (D-212); one thin line on what is written (D-213). 1.3: the note and the details write with marks and the «/» menu (escritura.js, D-202–D-204); the card widens (D-205). 1.2: a task's date offers «Sin fecha» (D-188); what is not scheduled stands out in «Hoy y mañana» and «Se ha pasado» (D-190); each month's step is its most delayed post's (D-192)
  if (M.personal && M.personal._off) { try { M.personal._off(); } catch (e) { /* */ } }

  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const MESL = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const INI = ['D', 'L', 'M', 'X', 'J', 'V', 'S'], DS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const LS_FILA = 'mesa-pp-clifila', LS_ALC = 'mesa-pp-alcance';   // remembered in this browser
  // the scope of the Lista, 1S · 1M · 3M (D-625; «2M» went): a «2m» saved before reads as 3M (nothing seen before hides); anything
  // else, as 1M. Only the Mac's: the iPhone's Tareas no longer has it (D-764)
  const ALC = ['sem', '1m', '3m'], alcLeer = v => (v === '2m' ? '3m' : ALC.includes(v) ? v : '1m');
  const SS_CLI = 'mesa-pp-cliente';            // this tab left the page for a client: a reload stays there
  const SS_CF = 'mesa-pp-cfil', SS_ESP = 'mesa-pp-esp', SS_CAMP = 'mesa-pp-camp';   // the filter of Clientes as this tab left it (D-950), and a sporadic client's page open in it (lote 5 de la 4.55, D-377)
  const SS_TAREAS = 'mesa-pp-tareas';          // Tareas folded ('1') or open ('0') as this tab left it (D-225); a new tab, folded
  const FOTO_PX = 1600, MINI_PX = 160;         // a task's photo, lowered; and the thumbnail drawn
  const svg = b => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;
  const ICO = {                                // Lucide (ISC), one stroke (D-168)
    foto: svg('<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>'),
    historias: svg('<path d="M10.1 2.182a10 10 0 0 1 3.8 0m0 19.636a10 10 0 0 1-3.8 0m7.509-18.097a10 10 0 0 1 2.69 2.7M2.182 13.9a10 10 0 0 1 0-3.8m18.097 7.509a10 10 0 0 1-2.7 2.69M21.818 10.1a10 10 0 0 1 0 3.8M3.721 6.391a10 10 0 0 1 2.7-2.69m-.03 16.578a10 10 0 0 1-2.69-2.7"/>'),
    cliente: svg('<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>'),
    maletin: svg('<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>'),   // Lucide briefcase: work (D-870)
    nota: svg('<path d="M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8Z"/><path d="M15 3v4a2 2 0 0 0 2 2h4"/>'),
    fecha: svg('<path d="M8 2v4m8-4v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>'),
    euro: svg('<path d="M4 10h12"/><path d="M4 14h9"/><path d="M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2"/>'),
    reloj: svg('<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>'),
    grafica: svg('<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>'),
    reunion: svg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'),   // Lucide users: a meeting (D-291)
    entrega: svg('<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"/><path d="m7.5 4.27 9 5.15"/>'),   // Lucide package (D-290)
    alerta: svg('<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>'),
    hecho: svg('<path d="M20 6 9 17l-5-5"/>'),
    campana: svg('<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/>'),   // a campaign (D-391)
    texto: svg('<path d="M15 18H3"/><path d="M17 6H3"/><path d="M21 12H3"/>'),
    mas: svg('<path d="M5 12h14"/><path d="M12 5v14"/>'),
    aviso: svg('<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>'),
    x: svg('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'),
    // maximize-2 and minimize-2 drawn in the ×'s box, units 6 to 18 of 24 (12 + (v − 12) · 2/3), the same stroke (D-224)
    ampliar: svg('<path d="M14 6h4v4"/><path d="m18 6-4.667 4.667"/><path d="m6 18 4.667-4.667"/><path d="M10 18H6v-4"/>'),
    sesion: svg('<path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z"/><path d="m6.2 5.3 3.1 3.9"/><path d="m12.4 3.4 3.1 4"/><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>'),
    camara: svg('<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>'),
    video: svg('<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>'),
    libre: svg('<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>'),
    fotos: svg('<path d="M18 22H4a2 2 0 0 1-2-2V6"/><path d="m22 13-1.296-1.296a2.41 2.41 0 0 0-3.408 0L11 18"/><circle cx="12" cy="8" r="2"/><rect width="16" height="16" x="6" y="2" rx="2"/>'),
    ojo: svg('<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>'),
    ojoNo: svg('<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>'),
    una: svg('<rect width="20" height="12" x="2" y="6" rx="2"/>'),
    todas: svg('<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>'),
    enlace: svg('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'),
    mas3: svg('<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>'),
    asa: svg('<circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/>'),
    filtro: svg('<path d="M3 6h18"/><path d="M7 12h10"/><path d="M10 18h4"/>'), tarea: svg('<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>'),   // Lucide list-filter, circle-check
    sinFecha: svg('<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="m14 14-4 4"/><path d="m10 14 4 4"/>'),   // calendar-x
    borrar: svg('<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'),   // trash-2
    chev: svg('<path d="m6 9 6 6 6-6"/>'), der: svg('<path d="m9 18 6-6-6-6"/>'),
    reducir: svg('<path d="m13.333 10.667 4.667-4.667"/><path d="M17.333 10.667h-4V6.667"/><path d="m6 18 4.667-4.667"/><path d="M6.667 13.333h4v4"/>')
  };
  const ES = () => (M.escritura && M.escritura.html ? M.escritura : null);   // the quick writing (escritura.js, D-202); without it, plain text as before
  const leerTxt = (t, o) => { const E = ES(); return E ? E.html(t, o) : esc(t); };
  const conTxt = t => { const E = ES(); return E && E.vacio ? !E.vacio(t) : !!String(t || '').trim(); };   // something to read (not only «2.», D-451)
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage off */ } };
  const ssGet = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const ssSet = (k, v) => { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { /* */ } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const espera = ms => new Promise(r => setTimeout(r, ms));
  // days as 'YYYY-MM-DD' (Madrid's, from the mesa)
  const utc = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
  const addD = (d, n) => new Date(utc(d) + n * 864e5).toISOString().slice(0, 10);
  const dow = d => new Date(utc(d)).getUTCDay();
  const difD = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
  const corto = d => `${+d.slice(8, 10)} ${MES[+d.slice(5, 7) - 1]}`;
  // a task's days in a row of Tareas (D-590): «4 – 6 dic», «28 nov – 2 dic»; each end unbroken, so a narrow column breaks it only
  // after «–». None without an end (a session keeps its when as it was)
  const rangoT = k => { if (!k || k.tipo !== 'tarea' || !k.fecha || !k.fin || !(k.fin.fecha > k.fecha)) return '';
    const a = k.fecha, b = k.fin.fecha, nb = x => x.replace(/ /g, '\u00a0');
    return a.slice(0, 7) === b.slice(0, 7) ? String(+a.slice(8, 10)) + '\u00a0– ' + nb(corto(b)) : nb(corto(a)) + ' –\u00a0' + nb(corto(b)); };   // «4 – 6 dic» breaks after «–», «27 nov – 2 dic» before it
  const finMes = m => addD(I().addMonths(m, 1) + '-01', -1);
  const lunes = d => addD(d, -((dow(d) + 6) % 7));
  const nuevoId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // ---------- state: what the visit shows (D-180: on entering, Tareas folded, Clientes and Avisos open, «Tareas» of Avisos off) ----------
  // «Personal», where a client's key would go: the filter of Tareas (D-872) and whose a new task is. No client can have this key
  const PERS = '#personal';
  // what is chosen in «Nueva tarea». Whose it will be goes apart (ponerNueva), out of the copies: who makes a session from the field
  // copies this and empties `cliente`, the first of them (sesiones.js), and then nothing is said again
  const nuevaVacia = () => ({ fecha: '', hora: '', cliente: '', fotos: [] });
  const PLG0 = { tareas: true, clientes: false, avisos: false };
  const st = {
    on: false, hq: 'todo', modo: 'semana', desp: 0, abiertos: new Set(), plg: { ...PLG0 }, avTareas: false, avf: '', avn: false,
    tcli: null, ttodas: false, hh: null, arr: null, nueva: nuevaVacia(),
    vista: 'semana', tsem: 0, tmes: 0, nuevaV: nuevaVacia(), tf: { q: [], t: [], noh: false },   // the window of Tareas (D-938): its view, how far from today, its own field and its filter (verTareas, pasaV). Kept while the Mesa is open
    cf: { t: ['men'], e: ['activo'], u: [], c: [], o: '' }, esp: null, camp: null, campDe: null, campVc: null,
    fila: +lsGet(LS_FILA) === 2 ? 2 : 1,   // Clientes, one to a row or two (D-949); what was kept under its old name (mesa-pp-fila) is neither read nor deleted
    alcance: alcLeer(lsGet(LS_ALC))
  };
  let D = null;                                // what was read: {CL, boards, S}
  const TK = new Map();                        // the tasks and notes: id -> record
  const PEND = new Map();                      // writes not yet in IndexedDB: id -> record | null (deleted)
  const MINI = new Map();                      // a task photo's id -> object URL of its thumbnail
  let page = null, montada = false, quedarse = 0, retomando = false, leyendo = null, tic = null, bc = null;
  const EV = [];                               // listeners to take away (_off)
  const on = (t, ty, f, o) => { t.addEventListener(ty, f, o); EV.push([t, ty, f, o]); };

  // ---------- what the mesa knows ----------
  const MANUAL = ['noaprobado', 'aprobado', 'programado', 'publicado', 'cancelado', 'empezar', 'captions', 'aprobar'];
  // another board's state as it was saved (as the vencidas of the client's other boards, D-120); the open board's, the mesa's own
  // its data still decides what can't hold (as the mesa's estadoDe, D-085, D-192): one put back by hand never past its data, an
  // approved or turned down one without a chosen caption falls back; whether it changed after approval isn't known here (D-180)
  const ATRAS = { empezar: 0, captions: 1, aprobar: 2 };
  const estadoDe = (s, B) => {
    const X = I(); if (B && X.S && B === X.S) return X.estadoDe(s);
    const v = s.estado && s.estado.v, a = X.estadoAuto(s); if (!v || !MANUAL.includes(v)) return a;
    if (v in ATRAS) return ATRAS[v] < ATRAS[a] ? v : a;
    return (v === 'aprobado' || v === 'noaprobado') && a !== 'aprobar' ? a : v;
  };
  const mesesDe = B => Array.from({ length: B.span || 1 }, (_, i) => I().addMonths(B.month, i));
  function pasoDe(B, m) {                      // the month's step, its most delayed post's (D-119, D-192); another board's with its saved states
    const X = I(); if (X.S && B === X.S) return X.pasoDe(B, m);
    const ms = mesesDe(B); if (!ms.includes(m)) m = ms[0];
    const vivas = (B.slots || []).filter(s => estadoDe(s, B) !== 'cancelado' && X.mesDe(s, B) === m);
    return vivas.length ? X.PASOS[Math.min(...vivas.map(s => X.PASO_DE[estadoDe(s, B)] ?? 0))][0] : 'empezar';
  }
  const esCarrusel = s => s.type === 'Carrusel' || (s.type === 'Foto' && (s.photos || []).length > 1);
  const tipoTxt = s => I().isReel(s.type) ? s.type : esCarrusel(s) ? 'Carrusel' : 'Foto';

  let gen = 0;                                 // writes so far: a reading keeps what was written while it read
  const TOCADA = new Map();                    // id -> the write (gen) that last touched it
  async function leer() {
    const X = I(), B0 = X.S, g0 = gen;
    const boards = ((await X.idbAll('boards')) || []).filter(b => b && b.month && Array.isArray(b.slots)).map(b => (B0 && b.key === B0.key ? B0 : b));
    ponerTK((await X.idbAll('tareas').catch(() => [])) || [], g0);
    if (X.mes && X.mes.leer && !X.mes.listo()) await X.mes.leer().catch(() => {});   // each month's «Cómo fue», for its notice (D-362)
    return { CL: X.CL.slice(), boards };
  }
  function ponerTK(ts, g0) {
    const antes = new Map(TK);
    TK.clear(); for (const t of ts) if (t && t.id) TK.set(t.id, t);
    for (const [id, r] of antes) if (r._b) TK.set(id, r);   // a new task still being written (not made yet) stays
    for (const [id, g] of TOCADA) if (g > g0) { const r = antes.get(id); if (r) TK.set(id, r); else TK.delete(id); }   // written while this read
    for (const [id, r] of PEND) { if (r) TK.set(id, r); else TK.delete(id); }   // a write still on its way wins over what was read
  }
  async function cargarTK() { const g0 = gen; ponerTK((await I().idbAll('tareas').catch(() => [])) || [], g0); }   // without the page (a session's sheet over the board, D-219)
  const avisar = () => { try { document.dispatchEvent(new CustomEvent('mesa-tareas')); } catch (e) { /* */ } };   // the posts' calendar draws its sessions again
  const kits = {};                             // clientId -> the kit's accent colour (null: none)
  function kitColor(cid, D) {                  // only for a client with designs (its kit exists): no 404 for the others
    if (cid in kits) return Promise.resolve(kits[cid]);
    if (!D.boards.some(b => b.client === cid && b.slots.some(s => s.design))) return Promise.resolve(null);
    return (kits[cid] = fetch('kits/' + encodeURIComponent(cid) + '.json').then(r => r.ok ? r.json() : null).then(k => {
      const g = k && (k.grupos || []).find(x => /acento/i.test(x.nombre)), c = g && k.colores && k.colores[g.colores[0]];
      return (kits[cid] = /^#[0-9a-f]{6}$/i.test(c || '') ? c : null);
    }).catch(() => (kits[cid] = null)));
  }
  const claro = hex => { const n = parseInt(String(hex).slice(1), 16); return (0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) > 160; };

  // the period of Avisos: today and 6 days, always on the Mac (D-907). The iPhone still asks for others (MESA.personal.datos({modo, desp}))
  function ventana() {
    const hoy = I().hoy();
    if (st.modo === 'mes') { const m = I().addMonths(hoy.slice(0, 7), st.desp), w0 = m + '-01', w1 = finMes(m); return { w0, w1, a0: w0 < hoy ? hoy : w0, a1: w1, dias: Array.from({ length: difD(w0, w1) + 1 }, (_, i) => addD(w0, i)) }; }
    const w0 = addD(hoy, 7 * st.desp), w1 = addD(w0, 6);
    return { w0, w1, a0: w0, a1: w1, dias: Array.from({ length: 7 }, (_, i) => addD(w0, i)) };
  }

  // every post once (a collab is in two boards): the open board's copy, or the last saved; its clients in the tabs' order
  function posts(D) {
    const X = I(), by = new Map(), orden = D.CL.map(c => c.id);
    for (const B of D.boards) for (const s of B.slots) {
      const o = by.get(s.id);
      if (!o) { by.set(s.id, { s, B, clientes: [B.client], copias: [s] }); continue; }
      if (!o.clientes.includes(B.client)) o.clientes.push(B.client);
      o.copias.push(s);
      if (B === X.S || (o.B !== X.S && String(B.savedAt || '') > String(o.B.savedAt || ''))) { o.s = s; o.B = B; }
    }
    for (const o of by.values()) o.clientes.sort((a, b) => orden.indexOf(a) - orden.indexOf(b));
    return [...by.values()];
  }
  // what doesn't depend on the period, once per reading: each post's state, day, time and kind, the stories, by client.
  // Madrid's day of a date costs (Intl): each date string once
  const memo = f => { const m = new Map(); return x => { let v = m.get(x); if (v === undefined) { v = f(x); m.set(x, v); } return v; }; };
  function prep(D) {
    if (D._p) return D._p;
    const X = I(), dia = memo(X.localDay), hora = memo(d => X.dOnly(d) ? '' : X.localTime(d)), P = posts(D), porCli = new Map(), hs = [], hsCli = new Map();
    for (const o of P) {
      const d = o.s.date;
      Object.assign(o, { e0: estadoDe(o.s, o.B), dia: d ? dia(d) : null, hora: d ? hora(d) : '', ts: d ? X.ts(d) : 0, sinHora: !d || X.dOnly(d), reel: X.isReel(o.s.type) });
      o.k = o.reel ? 'r' : esCarrusel(o.s) ? 'c' : 'f';
      for (const c of o.clientes) { if (!porCli.has(c)) porCli.set(c, []); porCli.get(c).push(o); }
    }
    const vistas = new Set();
    for (const B of D.boards) X.hsDe(B).forEach((h, j) => {
      const hid = (h && h.id) || B.key + '|' + j;
      if (!h || h.cancelada || !h.date || vistas.has(hid)) return; vistas.add(hid);
      const x = { client: B.client, B, dia: dia(h.date), prog: !!h.zernio, vac: !(h.photos && h.photos[0]), ts: X.dOnly(h.date) ? Infinity : X.ts(h.date) };   // vac: still to be designed
      hs.push(x);
      if (!hsCli.has(B.client)) hsCli.set(B.client, []); hsCli.get(B.client).push(x);
    });
    return (D._p = { P, porCli, hs, hsCli });
  }
  // its moment passed (as the mesa's yaPaso): without a time, its day is over; with one, that minute
  const paso_ = (o, t, hoy) => !!o.s.date && (o.sinHora ? o.dia < hoy : o.ts <= t);
  // since when it waits for the client (mesa ≥ 4.16 keeps it): the oldest of its copies in that state; null if unknown
  function desde(o, e) {
    const l = o.copias.map(s => s.esperaCliente).filter(x => x && x.v === e && x.desde).map(x => x.desde).sort();
    return l[0] || null;
  }

  // a post's state as Avisos and the clients' cards count it (D-769), put in it: `ya`, its moment passed; `e`, its state, where one
  // that passes on its own counts as published (D-120), but not if Zernio said it failed (D-472), nor one that passed on its own
  // and then failed, any client (revisión funcional, M2)
  function estadoPub(o, t, hoy) {
    const X = I(), { s, B, e0 } = o, ya = o.ya = paso_(o, t, hoy);
    o.e = e0 === 'publicado' && X.zFalloSola && X.zFalloSola(s, B) ? 'programado' : e0 === 'programado' && ya && X.programadaAlDia(s) && !(s.estado && s.estado.tarde) && !(X.zFallo && X.zFallo(s, B)) ? 'publicado' : e0;
  }
  // it calls for Kevin: not scheduled, or its moment passed and it didn't go out (a reel too, D-181)
  const faltaPub = o => o.e !== 'publicado' && (o.ya || o.e !== 'programado');
  // a client's state (D-638): what each one shows, the core's rule (something of several clients, if one of them sees it)
  let EST_YA = null;   // the states still being saved (id → state), only while `conEstados` runs
  const ve = (ids, f) => { const E = I().estado, l = (ids || []).filter(Boolean); return !E || (EST_YA && l.some(id => EST_YA.has(id)) ? l.some(id => E.ve(EST_YA.get(id) || E.deId(id, x => TK.get(x)), f)) : E.veAlguno(ids, f, id => TK.get(id))); };
  const conEstados = (ests, fn) => { EST_YA = ests; try { return fn(); } finally { EST_YA = null; } };
  // What there is to do or to wait for, each thing with its category: one rule for Avisos (`calcular`, with the period and the switch
  // of the page) and for what is urgent of each client (`urgencia`, D-770: the next 7 days, the tasks always). todo: also what comes
  // next with nothing to do about it yet ('prox': what is scheduled, the next appointments, tasks, deliveries and invoices to be
  // paid) and what a client has to deliver today
  function cosas(D, Q, V, { t, hoy, tareas, todo }) {
    const X = I(), man = addD(hoy, 1), enV = d => d && d >= V.a0 && d <= V.a1, items = [];
    for (const o of Q.P) {
      const { s, B, dia, hora, reel, ya, e } = o; if (o.e0 === 'cancelado' || !dia || e === 'publicado' || !ve(o.clientes, 'pub')) continue;
      const base = { tipo: 'post', s, B, clientes: o.clientes, copias: o.copias, clase: o.k, e, dia, hora, reel, ts: o.ts };
      if (ya) { items.push({ ...base, cat: 'pasado', mano: reel && e === 'aprobado' }); continue; }
      if (dia === hoy || dia === man) { items.push({ ...base, cat: dia === hoy ? 'hoy' : 'man', mano: reel && e !== 'programado' }); continue; }   // today and tomorrow apart (D-212)
      if (e === 'aprobar' || e === 'noaprobado') {
        const d0 = desde(o, e), lleva = d0 ? difD(X.localDay(d0), hoy) : 0, pronto = enV(dia);
        if (pronto || lleva > 3) { items.push({ ...base, cat: 'espera', pronto, lleva: lleva > 3 ? lleva : 0 }); continue; }
      }
      if (enV(dia) && e !== 'programado') items.push({ ...base, cat: 'falta', aMano: reel });   // a reel too: it is scheduled by hand (D-181)
      else if (todo) items.push({ ...base, cat: 'prox' });
    }
    const hist = new Map();                    // the stories: one line per client and day, only those not scheduled
    for (const h of Q.hs) {
      if (h.dia < hoy) continue;               // past stories don't count (the vencidas of D-120 aren't widened)
      const k = h.client + '|' + h.dia, g = hist.get(k) || { client: h.client, dia: h.dia, n: 0, sin: 0, B: h.B };
      g.n++; if (!h.prog) g.sin++; hist.set(k, g);
    }
    for (const g of hist.values()) {
      if (!g.sin || !ve([g.client], 'pub')) continue;
      const it = { tipo: 'historias', clientes: [g.client], B: g.B, dia: g.dia, n: g.n, sin: g.sin, ts: utc(g.dia) };
      if (g.dia === hoy || g.dia === man) items.push({ ...it, cat: g.dia === hoy ? 'hoy' : 'man' });
      else if (enV(g.dia)) items.push({ ...it, cat: 'falta' });
    }
    if (tareas) for (const k of vivos()) {   // the tasks and the sessions, only with the switch of Avisos (D-180, D-206)
      if ((k.tipo !== 'tarea' && k.tipo !== 'sesion') || !k.fecha || !ve(clis(k), 'tarea')) continue;
      if (k.hecha && (X.localDay(k.hecha) < hoy || !SALE.has(k.id))) continue;   // done before today, or today (to «Hechas hoy», D-411; just checked, a moment)
      const ses = k.tipo === 'sesion', conH = /^\d{2}:\d{2}$/.test(k.hora || '');   // a task's hour too (D-384)
      const it = { tipo: ses ? 'sesion' : 'tarea', k, clientes: clis(k).filter(cliOk), dia: k.fecha, hora: conH ? k.hora : '', ts: conH ? X.ts(X.madridISO(k.fecha, k.hora)) : utc(k.fecha), hecha: !!k.hecha };   // its time is Madrid's, as the posts'
      // a session the day before and each day it lasts, with its time on its first day; from the day after its end, if not
      // done, gone past; a task the same, each day it lasts (D-206, D-218, D-590)
      const ult = ultDia(k);
      if (ult < hoy) items.push({ ...it, cat: 'pasado' }); else if (k.fecha <= hoy) items.push({ ...it, cat: 'hoy', ...(k.fecha < hoy ? { hora: '', sigue: true } : {}) }); else if (ses && k.fecha === man) items.push({ ...it, cat: 'man' }); else if (todo) items.push({ ...it, cat: 'prox' });
    }
    const CB = X.cob;                           // an invoice not paid after it was due: in «Se ha pasado», with or without «Tareas» (D-236)
    if (CB) for (const r of CB.vivos()) {
      const e = CB.estado(r, hoy), tarde = e.k === 'retrasada'; if (!tarde && !(todo && e.k === 'pendiente' && r.vence)) continue;
      const c = cliDe(r.cliente); if (!c || !ve([r.cliente], 'cobro')) continue;
      items.push({ tipo: 'cobro', r, dias: e.dias, clientes: [r.cliente], dia: r.vence, ts: utc(r.vence), cat: tarde ? 'pasado' : 'prox' });
    }
    // a delivery of a «Solo contenido» client gone past without delivering (D-290): in «Se ha pasado», as a late invoice
    const EN = X.ent;
    if (EN && X.esContenido) for (const c of D.CL) {
      if (!X.esContenido(c.id) || !ve([c.id], 'entrega')) continue;
      for (const r of EN.vivas(c.id)) {
        const e = EN.estado(r, hoy); if (e !== 'pasada' && !(todo && e === 'pendiente')) continue;
        items.push({ tipo: 'entrega', r, B: null, clientes: [c.id], dia: r.fecha, ts: utc(r.fecha), cat: e === 'pasada' ? 'pasado' : r.fecha === hoy ? 'hoy' : 'prox' });   // it opens the client's page, with it open (D-312): no board
      }
    }
    // a session of a sporadic client past its date to deliver (D-789), the same, with or without «Tareas»
    for (const k of sesiones()) {
      const f = k.entrega && k.entrega.fecha; if (!f || !senVale(k) || senDe(k, hoy).v || (f >= hoy && !todo)) continue;
      const cs = clis(k).filter(espCli); if (!ve(cs, 'entrega')) continue;
      items.push({ tipo: 'sentrega', k, clientes: cs, dia: f, ts: utc(f), cat: f < hoy ? 'pasado' : f === hoy ? 'hoy' : 'prox' });
    }
    // a campaign's deliverable (D-392): its date gone without being done, in «Se ha pasado», with or without «Tareas» (as a delivery);
    // one waiting for the client, in «Esperando al cliente» once its date is in sight or gone
    const KC = X.camp;
    if (KC && KC.listo()) for (const c of KC.vivas()) {
      if (!cliOk(c.cliente) || !ve([c.cliente], 'campana')) continue;
      for (const e of c.entregables || []) {
        const f = KC.fecha(c, e); if (!f || e.estado === 'hecho' || e.estado === 'aprobado') continue;
        const it = { tipo: 'centrega', c, e, clientes: [c.cliente], dia: f, ts: utc(f) };
        if (e.estado === 'aprobar' && f <= V.a1) { items.push({ ...it, cat: 'espera', pronto: enV(f), lleva: 0 }); continue; }
        if (e.estado === 'aprobar' && !todo) continue;
        if (f < hoy) items.push({ ...it, cat: 'pasado' }); else if (todo) items.push({ ...it, cat: f === hoy ? 'hoy' : 'prox' });
      }
    }
    // an agreement to renegotiate (D-288): 30 days before (D-538), in «Acuerdos»; its day gone, in «Se ha pasado»; no figure of its own
    if (CB && CB.acuerdo) for (const c of D.CL) {
      if (!ve([c.id], 'acuerdo')) continue;
      const a = CB.acuerdo(c); if (!a || !a.renegociar) continue;
      const n = difD(hoy, a.renegociar); if (CB.renegAvisa ? !CB.renegAvisa(a.renegociar, hoy) : n > 30) continue;   // the core says when (D-538)
      items.push({ tipo: 'acuerdo', c, a, n, clientes: [c.id], dia: a.renegociar, ts: utc(a.renegociar), cat: n < 0 ? 'pasado' : 'acuerdos' });
    }
    return items;
  }
  function calcular(D) {
    const X = I(), t = X.ahora(), hoy = X.hoy(), man = addD(hoy, 1), V = ventana(), Q = prep(D);
    let hasta = Infinity;                      // the next moment a post of today or later passes: from then on, this reading is old
    for (const o of Q.P) { estadoPub(o, t, hoy); if (!o.sinHora && o.ts > t && o.ts < hasta) hasta = o.ts; }
    const items = cosas(D, Q, V, { t, hoy, tareas: st.avTareas });
    // the last month's «Cómo fue» (D-362): from the 3rd (its last posts still add reach a couple of days), one notice in «Hoy»
    // with the monthly clients that published (or scheduled) that month and have no summary of it yet; it goes on its own once Claude loads
    // it (calendar-creator: «cómo fue [mes]»), all the clients at once
    const MS = X.mes;
    if (MS && MS.listo && MS.listo() && !(MS.mal && MS.mal()) && +hoy.slice(8, 10) >= 3) {   // a failed reading of «meses»: no notice (it would name everyone)
      const pm = X.addMonths(hoy.slice(0, 7), -1);
      const faltan = D.CL.filter(c => ve([c.id], 'informe') && !(X.esContenido && X.esContenido(c.id)) && !(MS.get(c.id, pm) || {}).resumen
        && (Q.porCli.get(c.id) || []).some(o => (o.e0 === 'publicado' || o.e0 === 'programado') && o.dia && o.dia.slice(0, 7) === pm)).map(c => c.id);   // what went out (or was scheduled to)
      if (faltan.length) items.push({ tipo: 'informe', mes: pm, clientes: faltan, dia: hoy, ts: utc(hoy), cat: 'hoy' });
    }
    for (const x of items) x.marca = marcaDe(x);   // the Mac and the iPhone only put its class (D-287, D-300)
    items.sort((a, b) => a.ts - b.ts || (a.tipo === 'historias') - (b.tipo === 'historias'));
    const cuenta = c => items.filter(x => x.cat === c && !x.hecha).length;
    const filas = D.CL.map(c => fila(c, D, Q, hoy));   // in the tabs' order; the lists of Clientes, by `porUrgencia`
    let urg = null; const urgente = () => urg || (urg = urgencia(D, Q, filas, t, hoy));   // only where it is drawn (Clientes), once per reading
    // ests: the states the iPhone is still saving (a Map id → state, D-642), as if they were already
    const ini = ests => { if (!ests || !ests.size) return inicio(filas, urgente(), hoy); return conEstados(ests, () => { const l = filas.map(f => ests.has(f.c.id) ? fila({ ...f.c, estado: ests.get(f.c.id) }, D, Q, hoy) : f); return inicio(l, urgencia(D, Q, l, t, hoy), hoy); }); };
    // con: a row as it would be with another state of its client (the one the iPhone is still saving, D-642)
    // everything there is, with no period and with the tasks always: what the four cards count (portada.js, D-908), only when it is asked for
    let todo = null; const entero = () => todo || (todo = cosas(D, Q, { a0: hoy, a1: '9999-12-31' }, { t, hoy, tareas: true, todo: true }));
    return { items, entero, pubs: Q.P, hs: Q.hs, filas, V, hoy, man, hasta, con: (f, estado) => fila({ ...f.c, estado }, D, Q, hoy), urgencia: urgente, inicio: ini, cifras: { pasado: cuenta('pasado'), hoy: cuenta('hoy'), man: cuenta('man'), espera: cuenta('espera'), falta: cuenta('falta') } };
  }
  // a notice's mark (D-190, D-222, D-300): what isn't scheduled or isn't done, today amber, tomorrow its band, gone past red; a
  // task as a post; a session only once it went past (one of today, as it is); the stories, none; an invoice, a delivery or an
  // agreement gone past, red
  function marcaDe(x) {
    if (x.cat !== 'hoy' && x.cat !== 'man' && x.cat !== 'pasado') return '';
    if (x.tipo === 'post') return x.e !== 'programado' && x.e !== 'publicado' ? x.cat : '';
    if (x.tipo === 'tarea') return x.hecha ? '' : x.cat;
    if (x.tipo === 'sesion') return !x.hecha && x.cat === 'pasado' ? 'pasado' : '';
    if (x.tipo === 'historias' || x.tipo === 'informe') return '';
    return x.cat === 'pasado' ? 'pasado' : '';
  }
  // a task's mark in Tareas (D-300): not done, today, tomorrow or gone past; a session only once it went past (as in Avisos
  // and in the iPhone's «Hoy»: one of today, as it is); a note, none
  // a task of several days (D-590): today each day it lasts, gone past once its last day passed
  const marcaT = (k, hoy) => k.hecha || !k.fecha ? '' : k.tipo === 'sesion' ? (ultDia(k) < hoy ? 'pasado' : '') : k.tipo !== 'tarea' ? '' : ultDia(k) < hoy ? 'pasado' : k.fecha <= hoy ? 'hoy' : k.fecha === addD(hoy, 1) ? 'man' : '';
  const mkCls = m => m ? ' pp-mk-' + m : '';
  // a task's group (D-371), the same on the Mac's Lista and on the iPhone: gone past (not done, or done another day, as «Todas»
  // shows it: struck in the group of its date) · today (a session going on today, and one done today) · tomorrow · later; a
  // note or one without a date, apart
  const grupoT = (k, hoy) => k.tipo === 'nota' || !k.fecha ? 'sinfecha' : ultDia(k) < hoy && !hechaHoy(k, hoy) ? 'pasado' : k.fecha <= hoy ? 'hoy' : k.fecha === addD(hoy, 1) ? 'man' : 'despues';
  // ---------- a monthly client's card (D-768) and what is urgent of every client (D-770) ----------
  // One rule each, here; the page and the iPhone only draw them. Neither looks at the period («Semana · Mes») nor at the «Tareas» of
  // Avisos: the card is always 7 days from today, and so is what is urgent
  const nb = x => String(x).replace(/ /g, '\u00a0');
  const conAno = (d, hoy) => Math.abs(difD(hoy, d)) > 330 ? ' ' + d.slice(0, 4) : '';   // its year, only when that day could be taken for another one
  // a day in few words: «hoy», «mañana», «ayer», «dom 27» in this month, «sáb 2 ene» in another
  const diaCerca = (d, hoy) => { const n = difD(hoy, d); return n === 0 ? 'hoy' : n === 1 ? 'mañana' : n === -1 ? 'ayer' : nb(`${DS[dow(d)]} ${d.slice(0, 7) === hoy.slice(0, 7) ? +d.slice(8, 10) : corto(d)}${conAno(d, hoy)}`); };
  const elDia = (d, hoy) => (Math.abs(difD(hoy, d)) < 2 ? '' : 'el ') + diaCerca(d, hoy), delDia = (d, hoy) => (Math.abs(difD(hoy, d)) < 2 ? 'de ' : 'del ') + diaCerca(d, hoy);
  const fechaCorta = (d, hoy) => nb(corto(d) + conAno(d, hoy));
  const cuantos = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const haceD = (d, hoy) => { const n = difD(d, hoy); return n === 1 ? 'ayer' : nb(`hace ${n} días`); };   // of a day gone past (Tareas on the iPhone and what is urgent)
  const TIPO_K = { r: 'Reel', c: 'Carrusel', f: 'Foto' };
  // a client's month by its name; with a cycle that doesn't start on the 1st, its days («15 dic – 14 ene»): it isn't December's
  const mesNombre = (m, cd) => { if (cd === 1) { const n = MESL[+m.slice(5, 7) - 1]; return n[0].toUpperCase() + n.slice(1); }
    const a = `${m}-${String(cd).padStart(2, '0')}`, b = `${I().addMonths(m, 1)}-${String(cd - 1).padStart(2, '0')}`; return `${nb(corto(a))} –\u00a0${nb(corto(b))}`; };
  // Its data: `meses`, the month in course and the next one, with their board and step (`cto`, its name in three letters); `crea`, the next
  // one's name if it isn't made; `sig`, the next one to go out; `dias`, the 7, each with what matters most of it (D-947): 'falta',
  // 'espera' (the client's), 'ok', 'sesion', 'sin' (its month isn't made). Of a client that isn't at work (a lead, paused… D-638), no
  // days, and nothing is asked (D-773)
  function fila(c, D, Q, hoy) {
    const X = I(), E = X.estado, bs = D.boards.filter(b => b.client === c.id), cont = !!(X.esContenido && X.esContenido(c.id)) && !!X.ent, cd = cont ? 1 : +c.cycleDay || 1;
    const m1 = X.cycleOfDay(hoy, cd) || hoy.slice(0, 7), pide = !E || E.ve(E.de(c), cont ? 'entrega' : 'pub'), creado = m => bs.some(b => mesesDe(b).includes(m));
    const meses = [m1, X.addMonths(m1, 1)].map(m => {
      const B = bs.filter(b => mesesDe(b).includes(m)).sort((a, b) => String(b.savedAt || '').localeCompare(String(a.savedAt || '')))[0] || null, p = B && !cont ? pasoDe(B, m) : null;
      const nombre = mesNombre(m, cd); return { m, B, paso: p, nombre, cto: cd === 1 ? nombre.slice(0, 3) : nombre, txt: p ? (X.PASOS.find(x => x[0] === p) || X.PASOS[0])[1] : 'Sin crear', k: p ? (p === 'programado' || p === 'publicado' ? 'ok' : '') : pide ? 'falta' : 'mudo' };
    });
    const dias = dias7(hoy), at = new Map(dias.map(x => [x.d, x])), va = (d, y) => { const x = at.get(d); if (x) x.l.push(y); }, crea = pide && !cont && !meses[1].B ? MESL[+meses[1].m.slice(5, 7) - 1] : '';
    let sig = null;
    if (cont) {
      const l = X.ent.vivas(c.id), prox = l.find(r => !r.entregada && r.fecha >= hoy);
      for (const r of l) va(r.fecha, r);
      for (const x of dias) if (x.l.length) { const s = x.l.filter(r => !r.entregada).length; x.k = s ? 'falta' : 'ok'; x.txt = cuantos(x.l.length, 'entrega', 'entregas') + (s ? `, ${s < x.l.length ? s + ' ' : ''}sin entregar` : x.l.length === 1 ? ', entregada' : ', entregadas'); }
      meses.forEach(m => { const e = l.filter(r => r.fecha.slice(0, 7) === m.m), h = e.filter(r => r.entregada).length; m.ent = { n: e.length, h }; m.txt = e.length ? `${h} de ${e.length} ${e.length === 1 ? 'entregada' : 'entregadas'}` : 'Sin entregas'; m.k = e.length ? (h === e.length ? 'ok' : '') : 'mudo'; });
      if (prox) sig = diaCerca(prox.fecha, hoy);
    } else {
      const l = (Q.porCli.get(c.id) || []).filter(o => o.e0 !== 'cancelado' && o.dia).sort((a, b) => a.dia.localeCompare(b.dia) || a.ts - b.ts);
      for (const o of l) va(o.dia, o);
      for (const x of dias) if (x.l.length) {
        const n = { ya: 0, no: 0, es: 0, ok: 0, si: 0 }; for (const o of x.l) n[!faltaPub(o) ? (o.e === 'publicado' ? 'si' : 'ok') : o.ya ? 'ya' : o.e === 'aprobar' ? 'es' : 'no']++;   // as «Programado» counts them (portada.js)
        x.k = n.ya || n.no ? 'falta' : n.es ? 'espera' : 'ok';
        const t = [[n.ya, 'sin publicar', 'sin publicar'], [n.no, 'sin programar', 'sin programar'], [n.es, 'espera al cliente', 'esperan al cliente'], [n.ok, 'programada', 'programadas'], [n.si, 'publicada', 'publicadas']].filter(y => y[0]).map((y, i, l) => (l.length === 1 ? y[x.l.length === 1 ? 1 : 2] : `${y[0]} ${y[0] === 1 ? y[1] : y[2]}`));
        x.txt = cuantos(x.l.length, 'publicación', 'publicaciones') + ', ' + (t.length > 1 ? t.slice(0, -1).join(', ') + ' y ' + t[t.length - 1] : t[0]);
      }
      const s = l.find(o => !o.ya && o.e !== 'publicado'); if (s) sig = `${TIPO_K[s.k].toLowerCase()}, ${diaCerca(s.dia, hoy)}${s.hora ? nb(' ' + s.hora) : ''}`;
      if (pide) for (const x of dias) if (!x.l.length && !creado(X.cycleOfDay(x.d, cd))) x.k = 'sin';
    }
    return conDias({ c, cont, pide, meses, crea, sig, dias }, hoy);
  }
  const dias7 = hoy => Array.from({ length: 7 }, (_, i) => ({ d: addD(hoy, i), k: '', l: [], txt: '' }));
  // the days of a client, with its sessions (not its meetings) and said in words; a session shows on a day with nothing else
  function conDias(f, hoy) {
    const ses = sesiones().filter(k => k.fecha && !k.hecha && !esReunion(k) && conCli(k, f.c.id));
    for (const x of f.dias) {
      const s = ses.some(k => enTramo(k, x.d)), t = [x.txt, s ? 'sesión' : '', x.k === 'sin' ? 'mes sin crear' : ''].filter(Boolean).join('; ');
      if (s && (!x.k || x.k === 'sin')) x.k = 'sesion'; x.di = t; x.txt = diaCerca(x.d, hoy) + (t ? ': ' + t : '');
    }
    const con = f.dias.filter(x => x.di && x.di !== 'mes sin crear'); f.diasTxt = 'Próximos 7 días. ' + (con.length ? con.map(x => x.txt).join('. ') : f.cont ? 'Sin entregas' : f.esp ? 'Sin sesiones' : 'Sin publicaciones'); return f;
  }
  // a sporadic one in the same row (D-951): its sessions, without months nor posts
  const filaEsp = (e, hoy) => { const E = I().estado; return conDias({ c: { ...e, name: String(e.txt || '') }, esp: true, pide: !E || E.ve(E.de(e), 'entrega'), meses: [], crea: '', sig: null, dias: dias7(hoy) }, hoy); };
  // What is urgent of each client, monthly or sporadic: [{id, grupo, motivo, dcha, otros}], from the most urgent to the least
  //   grupo: 'hoy' | 'pronto' | 'espera' | 'aldia'
  //   motivo: {k, txt, cola?, tarde?}: k, its kind (pub, historias, mes, entrega, centrega, sesion, reunion, cobro, acuerdo, tarea, espera);
  //     cola, how long ago, apart from a title that may be cut; tarde, its moment passed. null: nothing in sight, only its name, at the end
  //   dcha: only in 'aldia', its day; otros: the kinds of its other reasons, each once, three at most; tardes: which of them are late
  // What is gone past, today's, waited for or missing is what `cosas` says; here, only its words and its place
  const GRUPO_U = ['hoy', 'pronto', 'espera', 'aldia'];
  function urgencia(D, Q, filas, t, hoy) {
    const X = I(), C = X.cob, ids = [...D.CL.map(c => c.id), ...esps().map(e => e.id)], de = new Map(ids.map(id => [id, []])), prox = new Map(); let pas = false;   // pas: the moment of what is being looked at passed
    const pone = (id, g, n, k, txt, ts, cola) => { const l = de.get(id); if (l) l.push({ g, n, k, txt, ts, ...(cola ? { cola } : {}), ...(pas ? { tarde: true } : {}) }); };
    const tarde = n => `${cuantos(n, 'día', 'días')} tarde`, hace = d => haceD(d, hoy);
    const falta = new Map(), falta1 = (id, d, ts) => { const f = falta.get(id); if (!f || d < f.d) falta.set(id, { d, ts }); };
    const FUENTE = { post: 'pub', historias: 'pub', tarea: 'tarea', sesion: 'tarea', cobro: 'cobro', entrega: 'entrega', sentrega: 'entrega', centrega: 'campana', acuerdo: 'acuerdo' };
    for (const x of cosas(D, Q, { a0: hoy, a1: addD(hoy, 6) }, { t, hoy, tareas: true, todo: true })) {
      if (x.hecha) continue;
      pas = x.cat === 'pasado'; const tipo = x.tipo === 'post' ? TIPO_K[x.clase] : '', cita = x.tipo === 'sesion' ? (esReunion(x.k) ? 'Reunión' : 'Sesión') : '', kc = cita === 'Reunión' ? 'reunion' : 'sesion';
      const h = x.hora ? ', ' + x.hora : '', n = difD(x.dia, hoy), es = x.cat === 'hoy', espera1 = x.cat === 'espera' || (x.cat === 'man' && (x.e === 'aprobar' || x.e === 'noaprobado'));
      for (const id of x.clientes) {
        if (!ve([id], FUENTE[x.tipo])) continue;                       // of several clients: only of those that see it
        const sigue = (txt, k) => { const p = prox.get(id); if (!p || x.ts < p.ts) prox.set(id, { txt, k, ts: x.ts, dia: x.dia }); };
        if (x.tipo === 'post') {
          const zf = pas && X.zFallo && X.zFallo(x.s, x.B);
          if (zf) pone(id, 0, 1, 'pub', `${zf.evento === 'post.partial' ? 'Salió a medias' : 'No se publicó'} ${n === 0 && x.hora ? nb('a las ' + x.hora) : elDia(x.dia, hoy)}`, x.ts);
          else if (pas && n > 0) pone(id, 0, 3, 'pub', `${tipo} ${delDia(x.dia, hoy)}, sin publicar`, x.ts);
          else if (pas || (es && x.e !== 'programado')) pone(id, 0, 2, 'pub', `${tipo} ${x.hora ? nb('de las ' + x.hora) : 'de hoy'}, ${pas ? 'sin publicar' : x.mano ? nb('a mano') : 'sin programar'}`, x.ts);
          else if (espera1) { const d0 = desde(x, x.e), d = d0 ? X.localDay(d0) : ''; pone(id, 2, x.e === 'noaprobado' ? 14 : 15, 'espera', x.e === 'noaprobado' ? 'No lo aprobó' : d ? `Su visto bueno, desde ${elDia(d, hoy)}` : 'Su visto bueno', d ? utc(d) : Infinity); }
          else if (x.e !== 'programado' && x.cat !== 'prox') falta1(id, x.dia, x.ts);
          else sigue(tipo + h, 'pub');
        } else if (x.tipo === 'historias') {
          if (es) pone(id, 0, 5, 'historias', `${nb(cuantos(x.sin, 'historia', 'historias'))} de hoy, sin programar`, x.ts); else falta1(id, x.dia, x.ts);
        } else if (x.tipo === 'entrega' || x.tipo === 'centrega' || x.tipo === 'sentrega') {
          const ke = x.tipo === 'sentrega' ? 'entrega' : x.tipo;   // a session's, said and drawn as any delivery (D-789)
          if (pas || es) pone(id, 0, 6, ke, `Entrega, ${es ? 'hoy' : tarde(n)}`, x.ts); else if (x.cat === 'espera') pone(id, 2, 15, 'espera', 'Su visto bueno', Infinity); else sigue('Entrega', ke);
        } else if (x.tipo === 'sesion') {
          if (es) pone(id, 0, 7, kc, `${cita}${h || ', hoy'}`, x.ts); else if (pas) pone(id, 0, 10, kc, String(x.k.txt || cita), x.ts, hace(ultDia(x.k))); else sigue(cita + h, kc);
        } else if (x.tipo === 'tarea') {
          if (es || pas) pone(id, 0, 10, 'tarea', String(x.k.txt || 'Tarea'), x.ts, pas ? hace(ultDia(x.k)) : ''); else sigue(String(x.k.txt || 'Tarea') + h, 'tarea');
        } else if (x.tipo === 'cobro') {
          if (pas) pone(id, 0, 8, 'cobro', `${nb(C.eur(x.r.importe))}, ${tarde(x.dias)}`, x.ts); else sigue(`Vence, ${nb(C.eur(x.r.importe))}`, 'cobro');
        } else if (x.tipo === 'acuerdo') {
          if (n >= 0) pone(id, 0, 9, 'acuerdo', `Renegociar, ${n ? tarde(n) : 'hoy'}`, x.ts); else pone(id, 1, 13, 'acuerdo', `Renegociar antes ${nb('del ' + fechaCorta(x.dia, hoy))}`, x.ts);
        }
      }
    }
    pas = false; for (const [id, f] of falta) pone(id, 1, 11, 'pub', `Sin programar desde ${elDia(f.d, hoy)}`, f.ts);
    // a month without a board, of who had one: the month in course is today's; the next one, from 14 days before it starts
    for (const f of filas) {
      if (f.cont || !f.pide) continue;
      const tuvo = m => D.boards.some(b => b.client === f.c.id && b.month < m);   // one before it: who starts next month misses nothing in this one
      const cd = String(+f.c.cycleDay || 1).padStart(2, '0'), [a, b] = f.meses, ini = `${b.m}-${cd}`;
      if (!a.B && tuvo(a.m)) pone(f.c.id, 0, 4, 'mes', `${a.nombre} sin crear`, utc(`${a.m}-${cd}`));
      if (!b.B && tuvo(b.m) && difD(hoy, ini) <= 14) pone(f.c.id, 1, 12, 'mes', `${b.nombre} sin crear`, utc(ini));
    }
    const l = ids.map((id, i) => {
      const m = de.get(id).sort((a, b) => a.n - b.n || a.ts - b.ts), a = m[0], p = prox.get(id);
      if (!a) return { id, i, g: 3, n: 0, ts: p ? p.ts : Infinity, grupo: 'aldia', motivo: p ? { k: p.k, txt: p.txt } : null, dcha: p ? diaCerca(p.dia, hoy) : '', otros: [], tardes: [] };
      return { id, i, g: a.g, n: a.g === 0 ? a.n : 0, ts: a.ts, grupo: GRUPO_U[a.g], motivo: { k: a.k, txt: a.txt, ...(a.cola ? { cola: a.cola } : {}), ...(a.tarde ? { tarde: true } : {}) }, dcha: '', otros: [...new Set(m.map(x => x.k))].filter(k => k !== a.k).slice(0, 3), tardes: [...new Set(m.filter(x => x.tarde && x.k !== a.k).map(x => x.k))] };
    });
    // «Hoy» by its reason and then what has waited longest; the rest by date; in a tie, the tabs' order
    const menos = (a, b) => (a === b ? 0 : a < b ? -1 : 1);
    return l.sort((a, b) => a.g - b.g || a.n - b.n || menos(a.ts, b.ts) || a.i - b.i).map(({ id, grupo, motivo, dcha, otros, tardes }) => ({ id, grupo, motivo, dcha, otros, tardes }));
  }
  // «Inicio» of Clientes, on the iPhone (D-776 to D-778): who shows, where and in what words; the iPhone only draws it. U, `urgencia` in its order.
  // The monthly ones active and every lead, always; a sporadic one active, with something to do or to come; one paused, finished or
  // cancelled, only while it owes something, with its state said. A group with nobody isn't there
  //   [{k, t, l: [{id, nombre, tag, motivo, tono ('tarde' | 'pide' | ''), dcha, otros: [{k, tarde}], otrosTxt, f (its monthly row, or null)}]}]
  const INICIO_G = [['hoy', 'Hoy'], ['pronto', 'Pronto'], ['espera', 'Esperando al cliente'], ['aldia', 'Al día']];
  const OTRO_T = { pub: 'publicación', historias: 'historias', mes: 'mes sin crear', entrega: 'entrega', centrega: 'entrega de campaña', sesion: 'sesión', reunion: 'reunión', cobro: 'cobro', acuerdo: 'acuerdo', tarea: 'tarea', espera: 'visto bueno' };
  function inicio(filas, U, hoy) {
    const E = I().estado, C = I().cob, F = new Map(filas.map(f => [f.c.id, f])), P = new Map(esps().map(e => [e.id, e])), G = INICIO_G.map(([k, t]) => ({ k, t, l: [] }));
    for (const x of U) {
      const f = F.get(x.id) || null, c = f ? f.c : P.get(x.id); if (!c) continue;
      const est = (EST_YA && EST_YA.get(x.id)) || (E ? E.de(c) : 'activo'); let m = x.motivo;
      if (est !== 'activo' && est !== 'lead') {
        const l = !m && C ? C.vivos().filter(r => r.cliente === x.id && C.estado(r, hoy).k === 'pendiente') : [];   // owed, with no day to be paid by
        if (l.length) m = { k: 'cobro', txt: `Pendiente, ${nb(C.eur(Math.round(l.reduce((n, r) => n + (+r.importe || 0), 0) * 100) / 100))}` }; if (!m) continue;
      } else if (est === 'activo' && !f && !m) continue;
      const otros = x.otros.map(k => ({ k, tarde: x.tardes.includes(k) })), dichos = otros.map(o => OTRO_T[o.k] + (o.tarde ? ' tarde' : ''));
      G.find(g => g.k === x.grupo).l.push({ id: x.id, nombre: String(c.name || c.txt || ''), tag: est === 'activo' ? '' : E.nombre(est), motivo: m, tono: !m || x.grupo === 'espera' || x.grupo === 'aldia' ? '' : m.tarde ? 'tarde' : 'pide', dcha: x.dcha, otros, otrosTxt: dichos.length ? 'También: ' + dichos.join(', ').replace(/, ([^,]+)$/, ' y $1') : '', f });
    }
    return G.filter(g => g.l.length);
  }
  // the monthly clients in the order of what is urgent (D-770), the same on the page and in the iPhone; the tabs keep theirs
  const porUrgencia = (filas, R) => { const n = new Map(R.urgencia().map((x, i) => [x.id, i])); return filas.slice().sort((a, b) => n.get(a.c.id) - n.get(b.c.id)); };

  // ---------- pieces ----------
  // a client: one with a board (the mesa's) or a sporadic one (D-207), never in the tabs nor where the clients with a board are read
  const esps = () => [...TK.values()].filter(k => k.tipo === 'esporadico' && !k.pasado && !k._b).sort((a, b) => String(a.txt).localeCompare(String(b.txt), 'es'));
  const espDe = id => { const k = id && TK.get(id); return k && k.tipo === 'esporadico' && !k.pasado ? { id: k.id, name: k.txt, esporadico: true } : null; };
  const hayCli = id => (I().CL || []).some(c => c.id === id) || !!espDe(id);   // in the Mesa now: the page's own reading may still have one just deleted (D-888)
  const cliDe = id => ((D && D.CL) || []).find(c => c.id === id) || (I().CL || []).find(c => c.id === id) || espDe(id);   // the page's reading may be older than a client made since (D-285: from the board)
  // whose a thing is: the core's one rule (DE_QUIEN, D-834). A session has several clients (D-217), a task none, one or several, or it
  // is personal, and a note one; one saved before the 4.24 still says `cliente`
  const clis = k => I().deQuien.clientes(k), ponerDe = (k, q) => I().deQuien.poner(k, q), esPersonal = k => I().deQuien.personal(k);
  const conCli = (k, c) => !!c && (c === PERS ? esPersonal(k) : clis(k).includes(c));   // PERS: the filter «Personal» (D-872)
  const inic = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w.charAt(0)).join('').toUpperCase();
  const nombreC = id => esc((cliDe(id) || { name: id }).name);
  function avatar(cid, cls = '') {
    const c = cliDe(cid) || { name: '?' }, f = c.foto && M.files[c.foto];
    if (f && f.thumbUrl) return `<span class="pp-ava ${cls}" aria-hidden="true"><img src="${f.thumbUrl}" alt=""></span>`;
    const k = kits[cid];
    return `<span class="pp-ava ${cls}${typeof k === 'string' ? ' kit' + (claro(k) ? ' claro' : '') : ''}"${typeof k === 'string' ? ` style="--pp-kit:${esc(k)}"` : ''} aria-hidden="true">${esc(inic(c.name))}</span>`;
  }
  // several clients (a session's, D-217): the first one's avatar and «+N»; their names in its title
  const avatarN = (l, cls = 'xs') => !l.length ? '' : l.length === 1 ? avatar(l[0], cls) : `<span class="pp-avn" title="${l.map(nombreC).join(' · ')}">${avatar(l[0], cls)}<span>+${l.length - 1}</span></span>`;
  const esReunion = k => !!(k && k.sesion && k.sesion.clase === 'reunion');   // a meeting (D-291): its own drawing
  // what an agreement to renegotiate says under its title: when, and what it covers (D-288)
  function acuerdoCuando(x) {
    const C = I().cob, n = x.n, cu = n === 0 ? 'hoy' : n === 1 ? 'mañana' : n > 1 ? `en ${n} días` : n === -1 ? 'ayer' : `hace ${-n} días`;
    // one by stretches whose date ends a paid period (D-538): which one, when and the amount of the next («no se renueva» with none)
    const inf = C.renegInfo ? C.renegInfo({ ...x.a, renegociar: x.dia }) : null;
    if (inf) {
      const cubre = inf.nombre === 'lo que cubre', v = cubre ? (n < 0 ? 'se acabó' : 'se acaba') : (n < 0 ? 'se cumplió' : 'se cumple');
      return [cu, `${v} ${inf.nombre} ${corto(inf.fin)}`, inf.sig || (inf.otro ? 'sigue otro acuerdo' : cubre ? '' : 'no se renueva')].filter(Boolean).join(' · ');
    }
    const fin = C.fin ? C.fin(x.a) : '', ult = C.vivos(x.c.id).filter(r => C.MES.test(r.periodo || '')).map(r => C.hasta(r)).sort().pop();
    const fc = C.finCiclo ? C.finCiclo(x.a, I().hoy().slice(0, 7)) : fin;   // the cycle in course (a renewed one, too)
    const ch = x.a.cubreHasta || '';   // «Termina en» or the next agreement first: it ends there, it doesn't renew (revisión del lote B)
    const cubre = ch && (!fin || ch <= fc || !x.a.renueva) ? `acaba en ${C.mesCorto(ch)}` : fin ? (x.a.renueva && x.a.pago !== 'unico' ? `se renueva el 1 ${C.mesCorto(I().addMonths(fc, 1))}` : `acaba en ${C.mesCorto(fin)}`) : ult ? `cubre hasta ${C.mesCorto(ult)}` : '';
    return [cu, cubre].filter(Boolean).join(' · ');
  }
  // ---------- a client's row (D-946), the same for the page and the iPhone ----------
  const eurM = n => String(I().cob.eur(n)).replace(/^\d{4}(?!\d)/, t => t[0] + '.' + t.slice(1));   // «1.180 €»: the core leaves «1180 €»
  // what is urgent of it, in the words of its row; k, its tone: red (late), ter (to do), az (the client's turn), '' (up to date). Of one not
  // at work, its state first and only what that state still asks (one being put on pause stops asking at once)
  const VE_K = { pub: 'pub', historias: 'pub', mes: 'pub', espera: 'pub', entrega: 'entrega', centrega: 'campana', sesion: 'tarea', reunion: 'tarea', tarea: 'tarea', cobro: 'cobro', acuerdo: 'acuerdo' };
  function urge(f, u) {
    const E = I().estado, est = E ? E.de(f.c) : 'activo', tag = est === 'activo' ? '' : E.nombre(est), m = u && u.motivo && (!E || E.ve(est, VE_K[u.motivo.k])) ? u.motivo : null, g = m ? u.grupo : 'aldia';
    let t = '';
    if (!m) t = tag ? '' : 'Al día';
    else if (g === 'aldia') {
      const [a, h] = m.txt.split(', ');
      t = m.k === 'pub' || m.k === 'cobro' ? (tag ? '' : 'Al día') : m.k === 'tarea' ? `${m.txt}, ${u.dcha}` : `${a} ${/^(hoy|mañana)$/.test(u.dcha) ? '' : 'el '}${u.dcha}${h ? ' a las ' + h : ''}`;
    } else {
      const d = m.k === 'cobro' && /(\d+ días?) tarde$/.exec(m.txt);
      t = d ? `Factura retrasada ${nb(d[1])}` : m.k === 'espera' && /^Su visto bueno/.test(m.txt) ? 'Espera su visto bueno' : m.txt.replace(/^Sin programar desde/, 'Falta programar desde').replace(/, sin publicar$/, ' sin publicar') + (m.cola ? ', ' + m.cola : '');
    }
    return { txt: [tag, t].filter(Boolean).join(' · '), k: g === 'espera' && m.txt !== 'No lo aprobó' ? 'az' : g === 'aldia' ? '' : m.tarde ? 'red' : 'ter' };
  }
  // its payment that matters most (the core's, D-235): its whole amount and, under it, what happens with it; `todo`, the core's line, with its IVA
  function cobroDe(cid) {
    const C = I().cob; if (!C || !C.urgente) return null; if (C.mal && C.mal()) return { mal: true };
    const hoy = I().hoy(), x = C.urgente(cid, hoy), L = x && C.linea(cid, hoy); if (!L) return null;
    const { r, e } = x, dia = d => (d === hoy ? 'hoy' : nb('el ' + fechaCorta(d, hoy)));
    return { k: L.k, todo: L.txt, imp: +r.importe > 0 ? nb(eurM(r.importe)) : '', txt: L.k === 'tarde' ? `retrasada ${nb(cuantos(e.dias, 'día', 'días'))}` : L.k === 'pend' ? (r.vence ? 'vence ' + dia(r.vence) : 'pendiente') : L.k === 'sin' ? 'sin emitir' + (r.tarde ? ', con retraso' : '') : 'cobrada ' + dia(r.cobrada) };
  }
  const mesesDeFila = f => f.meses.filter(m => f.pide || m.B || (m.ent && m.ent.n)), fraseMes = f => `calendario de ${f.crea} de ${f.c.name}`;
  // Its button is its name; its payment and «Crear enero» are others beside it, never inside. `o`, what each has of its own: the avatar, `bt`
  // (its button's attributes), `cob(c, id)` → [tag, attributes] of the payment, and `crea(f, phrase)`, the attributes of «Crear enero»
  function filaHTML(f, u, o) {
    const q = urge(f, u), id = f.c.id, c = cobroDe(id), mm = mesesDeFila(f), [ct, ca] = c ? o.cob(c, id, f.c.name) : [];
    const pie = (f.pide && !f.esp ? `<span class="clf-s" aria-hidden="true">${f.cont ? 'Entrega' : 'Sale'} <b>${esc(f.sig || 'nada todavía')}</b></span>` : '')
      + mm.map((m, i) => (i && f.crea ? '' : `<span class="${i ? 'clf-r' : 'clf-i'}" aria-hidden="true">${esc(m.cto)} <b class="${m.k}">${esc(m.txt)}</b></span>`)).join('')
      + (f.crea ? `<button type="button" class="clf-cr" ${o.crea(f, fraseMes(f))} aria-label="${esc(`Crear ${f.crea} de ${f.c.name}`)}" title="${esc(`Copia «${fraseMes(f)}», para pedírselo a Claude`)}">Crear ${f.crea}</button>` : '');
    const med = (f.pide ? `<div class="clf-d" aria-hidden="true">${f.dias.map(x => `<i class="${x.k}" title="${esc(x.txt)}"><span>${INI[dow(x.d)]} ${+x.d.slice(8)}</span></i>`).join('')}</div>` : '') + (pie ? `<div class="clf-p">${pie}</div>` : '');
    return `<div class="clf-n">${o.av(id)}<div class="clf-q"><button type="button" class="clf-b" ${o.bt || ''} aria-label="${esc(filaVoz(f, u))}" title="${esc(f.c.name)}"><b class="tj-n">${esc(f.c.name)}</b></button><span class="clf-u ${q.k}" aria-hidden="true">${esc(q.txt)}</span></div></div>`
      + (med ? `<div class="clf-m">${med}</div>` : '')
      + (c ? `<${ct} class="clf-c ${c.k || ''}" ${ca}>${c.mal ? '<span>No se pudieron leer sus cobros.</span>' : `${c.imp ? `<b>${esc(c.imp)}</b> ` : ''}<span>${esc(c.txt)}</span>`}</${ct}>` : '');
  }
  // the same said whole, for VoiceOver (D-790): Safari joins the pieces of a button one after another, so its name is its sentence
  const filaVoz = (f, u) => [f.c.name, urge(f, u).txt, f.pide && !f.esp ? `${f.cont ? 'Entrega' : 'Sale'} ${f.sig || 'nada todavía'}` : '', f.pide ? f.diasTxt : '', ...mesesDeFila(f).map(m => `${m.nombre}: ${m.txt}`)].filter(Boolean).join('. ');
  // its look, the same in both; `r`, the root of each. A day that misses something has a ring besides its colour, one of a month not
  // made yet, dashes, and every one says what it has: the colour is never the only sign. In two lines, as in the phone and with two to a row;
  // the page lays it down in one (ESTILO)
  const tarjetaCSS = r => `
${r} .tj-h{display:flex;align-items:center;gap:10px;min-height:40px}
${r} .tj-q{flex:1;min-width:0}
${r} .tj-n{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere;font-size:16px;font-weight:800;line-height:1.25;letter-spacing:-.02em;color:var(--ink)}
${r} .tj-s{display:flex;align-items:flex-start;gap:5px;margin-top:1px;font-size:13.5px;font-weight:400;line-height:1.35;color:var(--ink-2)}
${r} .tj-s svg{flex:none;width:14px;height:14px;margin-top:2px;stroke-width:2.4}
${r} .tj-s>span{min-width:0}
${r} .tj-v{flex:none;display:flex;color:var(--mute)}${r} .tj-v svg{width:16px;height:16px}
${r}{--clf-az:#38649A;--clf-tx:var(--panel-2);--clf-v:var(--line2)}
:root[data-theme="dark"] ${r}{--clf-az:#7FA6D6;--clf-tx:#15110E;--clf-v:var(--bg-3)}
${r} .clf{--mute:var(--mute-p);--acc-ink:var(--acc-ink-p);display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px 14px;align-items:center;cursor:pointer}
${r} .clf-n{display:flex;align-items:center;gap:11px;min-width:0}
${r} .clf-q{flex:1;min-width:0}
${r} .clf-b{display:block;max-width:100%;margin:0;padding:0;border:0;border-radius:4px;background:none;font:inherit;text-align:left;color:var(--ink);cursor:pointer}
${r} .clf-u{display:block;margin-top:1px;font-size:13px;line-height:1.3;overflow-wrap:anywhere;text-wrap:pretty;color:var(--mute)}
${r} .clf-u.red{color:var(--red)}${r} .clf-u.ter{color:var(--acc-ink)}${r} .clf-u.az{color:var(--clf-az)}
${r} .clf-m{grid-column:1/-1;grid-row:2;min-width:0}
${r} .clf-d{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
${r} .clf-d i{box-sizing:border-box;display:flex;align-items:center;justify-content:center;min-width:0;height:26px;border-radius:7px;background:var(--clf-v);font-size:11.5px;font-style:normal;font-weight:600;line-height:1;white-space:nowrap;font-variant-numeric:tabular-nums;color:var(--mute)}
${r} .clf-d .ok{background:var(--ok);color:var(--clf-tx)}${r} .clf-d .espera{background:var(--clf-az);color:var(--clf-tx)}${r} .clf-d .sesion{background:var(--dato);color:var(--clf-tx)}
${r} .clf-d .falta{background:var(--acc-soft);box-shadow:inset 0 0 0 1.6px var(--acc-ink);color:var(--acc-ink)}
${r} .clf-d .sin{background:none;border:1.5px dashed var(--line-strong)}
${r} .clf-p{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 14px;font-size:12.5px;line-height:1.4;color:var(--mute)}${r} .clf-d+.clf-p{margin-top:7px}
${r} .clf-p b{font-weight:600;color:var(--ink-2)}${r} .clf-p b.falta{color:var(--acc-ink)}
${r} .clf-s{grid-column:1/-1}${r} .clf-i{grid-column:1}${r} .clf-r{text-align:right}${r} .clf-r:first-child{grid-column:1;text-align:left}
${r} .clf-cr{position:relative;grid-column:2;align-self:start;margin:0;padding:0;border:0;border-radius:4px;background:none;font:inherit;font-weight:600;white-space:nowrap;color:var(--acc-ink);cursor:pointer}${r} .clf-cr::after{content:'';position:absolute;inset:-7px -8px}
${r} .clf-c{display:block;grid-column:2;grid-row:1;max-width:150px;margin:0;padding:0;border:0;border-radius:4px;background:none;font:inherit;font-size:13px;line-height:1.35;text-align:right;color:var(--mute)}
${r} .clf-c b{display:block;font-size:14.5px;font-weight:800;letter-spacing:-.01em;color:var(--ink)}
${r} .clf-c.tarde span{color:var(--red)}${r} .clf-c.pend span{color:var(--chg)}${r} .clf-c.ok span{color:var(--ok)}
${r} .tje-cs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:0 12px 12px}
${r} .tje-c{display:flex;min-width:0;border-radius:10px;background:var(--bg-2);--mute:var(--mute-p);--acc-ink:var(--acc-ink-p)}
:root[data-theme="dark"] ${r} .tje-c{background:var(--bg-3)}
${r} .tje-c:only-child{grid-column:1/-1}
${r} .tje-b,${r} .tje-m{display:flex;align-items:flex-start;min-width:0;min-height:48px;padding:9px 10px;border:0;border-radius:10px;background:none;font:inherit;text-align:left;color:var(--ink);cursor:pointer;touch-action:manipulation}
${r} .tje-b{flex:1;gap:10px}${r} .tje-m{flex:none}${r} .tje-m+.tje-b{padding-left:0}
${r} .tje-c:only-child .tje-b{align-items:center}
${r} .tje-k{flex:none;display:grid;place-items:center;width:20px;height:20px;border-radius:6px;box-shadow:inset 0 0 0 1.6px var(--mute)}
${r} .tje-k svg{width:14px;height:14px;opacity:0}
${r} .tje-c.on .tje-k{background:var(--ok);box-shadow:none;color:var(--panel-2)}${r} .tje-c.on .tje-k svg{opacity:1}
${r} .tje-x{min-width:0}${r} .tje-x>b{font-size:14px;font-weight:600;line-height:1.3;color:var(--ink)}
${r} .tje-s{display:flex;flex-wrap:wrap;margin-left:-11px;clip-path:inset(-2px -2px -2px 11px);font-size:12.5px;line-height:1.35;color:var(--mute)}
${r} .tje-z{min-width:0;padding-left:11px}${r} .tje-pt{display:inline-block;width:11px;margin-left:-11px;padding-left:4px;white-space:pre}   /* the dot, in its gap at the left: when the line breaks, that gap is out of what is painted */
${r} .tje-s.tarde{color:var(--red)}${r} .tje-s.pend{color:var(--chg)}${r} .tje-s.falta{color:var(--acc-ink)}
${r} .tje-c.on .tje-x>b{color:var(--mute)}
`;
  const TJ = { av: id => avatar(id), der: ICO.der };
  // a client's row on the page: a click anywhere opens it, as its card always did; its payment and «Crear enero», what they say
  const CLF = { av: id => avatar(id), cob: (c, id, nombre) => (c.mal ? ['div', ''] : ['button', `type="button" data-pp="cobro" data-c="${esc(id)}" aria-label="${esc(`Cobros de ${nombre}: ${c.todo}`)}" title="${esc(c.todo)}"`]), crea: (f, t) => `data-pp="pt-ccr" data-c="${esc(f.c.id)}" data-t="${esc(t)}"` };
  function bloque(x, i) {
    const f = x.f, m = f.meses[0], id = esc(f.c.id);
    return `<div class="pp-bw clf" ${f.esp ? `data-pp="esp" data-id="${id}"` : `data-pp="cliente"${m.B && !f.cont ? ` data-key="${esc(m.B.key)}"` : ''}`} data-c="${id}">${i ? filaHTML(f, x.u, CLF) : filaHTML(f, x.u, { ...CLF, cob: (c, y, n) => (c.mal ? ['div', 'role="status"'] : CLF.cob(c, y, n)) })}</div>`;   // unread payments: every row says it, only the first one is announced
  }
  const cabPlg = (k, t, n, pl) => `<button type="button" class="pp-fold" data-pp="plegar" data-p="${k}" aria-expanded="${!pl}" title="${pl ? 'Desplegar' : 'Plegar'} ${t.toLowerCase()}"><b>${t}</b>${n ? `<span>${n}</span>` : ''}</button>`;
  // that of Tareas (D-938), in two: its triangle folds and its name opens its window
  const cabTar = (n, pl) => `<span class="pp-fold pp-fold2"><button type="button" class="pp-ftri" data-pp="plegar" data-p="tareas" aria-expanded="${!pl}" aria-label="${pl ? 'Desplegar' : 'Plegar'} tareas" title="${pl ? 'Desplegar' : 'Plegar'} tareas"></button><button type="button" class="pp-fnom" data-pp="pt-tar" aria-haspopup="dialog" title="Abrir las tareas por semana y por mes"><b>Tareas</b>${n ? `<span>${n}</span>` : ''}</button></span>`;

  // ---------- tasks and notes ----------
  const vivos = () => [...TK.values()].filter(k => !k._b);   // what is made (a new task still being written isn't, D-203)
  const tareas = () => vivos().filter(k => k.tipo === 'tarea');
  const sesiones = () => vivos().filter(k => k.tipo === 'sesion');   // a session goes where a task goes (D-206)
  const enLista = () => vivos().filter(k => k.tipo === 'tarea' || k.tipo === 'sesion');
  // a note «Hecha» (D-385) isn't deleted: it goes folded to «Hechas · N» after the notes, out of their count and of the client's web
  const notas = () => vivos().filter(k => k.tipo === 'nota' && !k.hecha).sort((a, b) => String(a.creada).localeCompare(String(b.creada)));
  const notasHechas = () => vivos().filter(k => k.tipo === 'nota' && k.hecha).sort((a, b) => String(b.hecha).localeCompare(String(a.hecha)));
  // the notes no page of a client's own shows (D-761): not done, and not a sporadic client's (those live in its page). Tareas has no
  // notes any more (D-760), so none is lost: they go last in «Sin fecha». The iPhone's, MESA.personal.notasSueltas()
  const sueltas = () => notas().filter(k => !espCli(k.cliente));
  const cliOk = id => !!cliDe(id);
  const hechaHoy = (k, hoy) => !!k.hecha && I().localDay(k.hecha) >= hoy;
  // What was done today (D-411): a task or a session marked today leaves the Lista and Avisos (with «Todas», it stays struck out
  // in its place) for «Hechas hoy · N», a count in the head of Tareas that opens them. Checked in its row, it stays struck out a
  // moment and goes (SALE: those going, by id). The iPhone's list and a sporadic client's page, the same (the core's)
  const SALE = new Map(), SALE_MS = 1000;   // id → {t: its timer, g: the group it was checked in, where it stays meanwhile}
  const sigueHoy = (k, hoy) => !hechaHoy(k, hoy) || SALE.has(k.id);   // still in its row: not done today, or just checked
  const hechasHoy = (hoy, cli) => enLista().filter(k => hechaHoy(k, hoy) && (!cli || conCli(k, cli))).sort((a, b) => String(b.hecha).localeCompare(String(a.hecha)));
  const RANGO = { sem: ['1 semana', '1S'], '1m': ['1 mes', '1M'], '3m': ['3 meses', '3M'] };
  function alcance(hoy, a = st.alcance) {      // back and ahead from today; a: the scope (D-625)
    if (a === 'sem') return [addD(hoy, -7), addD(hoy, 7)];
    const n = +a.charAt(0), dd = hoy.slice(7);
    const lim = (m, d) => { const f = finMes(m); return (m + d) > f ? f : m + d; };
    return [lim(I().addMonths(hoy.slice(0, 7), -n), dd), lim(I().addMonths(hoy.slice(0, 7), n), dd)];
  }
  // what of the dated ones enters the Lista (D-180, D-411): the overdue, always; off,
  // what is left to do up to the scope and still going, and what was just checked a moment; with «Todas», what falls in the scope
  const alcEntra = (k, hoy, [r0, r1], todas) => !!k.fecha && ((!k.hecha && ultDia(k) < hoy) || (todas ? ((k.fecha >= r0 && k.fecha <= r1) || (k.fecha < r0 && ultDia(k) >= r0))
    : ((!k.hecha && k.fecha <= r1 && ultDia(k) >= hoy) || (hechaHoy(k, hoy) && SALE.has(k.id) && k.fecha <= r1))));
  const barraPg = (h, n) => `<span class="pp-pb" aria-hidden="true"><i style="width:${(h / n * 100).toFixed(1)}%"></i></span>`;
  const fotosURL = f => { if (!f || !(f.mini instanceof Blob)) return ''; let u = MINI.get(f.id); if (!u) { u = URL.createObjectURL(f.mini); MINI.set(f.id, u); } return u; };
  // pg: {cli}, the list of a sporadic client's page (D-377): only its tasks (its sessions go in its agenda), all those ahead, without
  // the field, the filter nor the bar
  const DIA_V = new Map();   // each day of Semana and Mes as drawn, whole (Mes shows two and «N más»): its window's things (D-390)
  // ---- inicio-mesa · lote 6 ----
  // The filter of its window (D-942): whose (PERS, TRAB or a client's), what (tarea, sesion, reunion, camp) and what is done, hidden.
  // Nothing marked is everything. A note left in «Sin fecha» goes with the tasks
  const TRAB = '#trabajo';                     // no client can have this key
  const tipoV = k => (k.tipo === 'sesion' ? (esReunion(k) ? 'reunion' : 'sesion') : k.tipo === 'centrega' ? 'camp' : 'tarea');
  const deV = (k, q = st.tf.q) => !q.length || q.some(x => (x === TRAB ? !esPersonal(k) : conCli(k, x)));
  const pasaV = (k, f = st.tf) => deV(k, f.q) && (!f.t.length || f.t.includes(tipoV(k))) && !(f.noh && k.hecha);
  // a campaign's deliverables with a day, as something of the window: they are read there and changed in their campaign or in «Retrasadas»
  function entregablesV() {
    const K = I().camp; if (!K || !K.listo()) return [];
    return K.vivas().filter(c => cliOk(c.cliente) && ve([c.cliente], 'campana')).flatMap(c => (c.entregables || []).map(e => ({ id: c.id + '|' + e.id, tipo: 'centrega', camp: c.id, txt: e.nombre || 'Entregable', de: c.nombre || 'Campaña', fecha: K.fecha(c, e), cliente: c.cliente, hecha: e.estado === 'hecho' || e.estado === 'aprobado', espera: e.estado === 'aprobar' })).filter(k => k.fecha));
  }
  // from and to of what the window shows, and its title
  function tramoV(hoy) {
    if (st.vista === 'mes') { const m = I().addMonths(hoy.slice(0, 7), st.tmes); return { d0: m + '-01', d1: finMes(m), t: `${MESL[+m.slice(5, 7) - 1]}${m.slice(0, 4) === hoy.slice(0, 4) ? '' : ' ' + m.slice(0, 4)}` }; }
    const l = addD(lunes(hoy), 7 * st.tsem), u = addD(l, 6); return { d0: l, d1: u, t: `${l.slice(5, 7) === u.slice(5, 7) ? +l.slice(8, 10) : corto(l)} – ${corto(u)}` };
  }
  // what the window counts and its filter offers: all of it, with nothing of the filter yet. What was done without a date, in the week or the month it was done
  function cosasV(R) {
    const hoy = R.hoy, { d0, d1 } = tramoV(hoy), dia = k => I().localDay(k.hecha);
    const l = [...enLista(), ...entregablesV()], nota = sueltas(), sin = l.filter(k => !k.fecha && (!k.hecha || (dia(k) >= d0 && dia(k) <= d1)));
    const antes = k => hoy >= d0 && hoy <= d1 && !k.hecha && !k.espera && ultDia(k) < d0;   // overdue from before: in today's cell (D-180)
    return { l, sin: [...sin.filter(k => !k.hecha), ...sin.filter(k => k.hecha)], nota, dentro: [...l.filter(k => k.fecha && ((k.fecha <= d1 && ultDia(k) >= d0) || antes(k))), ...sin, ...nota] };
  }
  // whose something new of the window is (D-942): its only mark; null, nobody has said
  const deFiltro = () => { const q = st.tf.q; return q.length !== 1 ? null : q[0] === PERS ? PERS : q[0] === TRAB ? [] : [q[0]]; };
  // ---- /inicio-mesa · lote 6 ----
  // ven: its window (D-938), what it draws: { nueva, cuerpo, sin }. Everything else, the Lista
  function tareasHTML(R, pg, ven) {
    const X = I(), hoy = R.hoy, todas = enLista().filter(k => !pg || k.tipo === 'tarea'), nsT = pg ? [] : sueltas(), fin = addD(hoy, 6), CV = ven ? cosasV(R) : null;
    const ttodas = pg ? false : st.ttodas;
    const conT = [...R.filas.map(f => f.c), ...esps().map(e => ({ id: e.id, name: e.txt }))].filter(c => todas.some(k => conCli(k, c.id) && !(k.hecha && X.localDay(k.hecha) < hoy)) || nsT.some(k => k.cliente === c.id));   // the clients with something to see (a sporadic one too, D-207): tasks, sessions or a note left in «Sin fecha», in the three views (D-760)
    const conP = !pg && todas.some(k => esPersonal(k) && !(k.hecha && X.localDay(k.hecha) < hoy));   // «Personal», as a client: with something to see (D-872)
    if (!pg && st.tcli && !(st.tcli === PERS ? conP : conT.some(c => c.id === st.tcli))) st.tcli = null;
    const tcli = pg ? pg.cli : st.tcli, l = ven ? CV.l.filter(k => pasaV(k)) : todas.filter(k => !tcli || conCli(k, tcli));
    const venc = k => !k.hecha && !k.espera && k.fecha && ultDia(k) < hoy;   // a session, once its last day passed (D-218); a deliverable the client has to approve, never
    const diaTxt = d => d === hoy ? 'hoy' : d > hoy && d <= fin ? `${DS[dow(d)]} ${+d.slice(8, 10)}` : corto(d);
    const ck = k => k.camp ? '' : `<input type="checkbox" class="pp-ck" data-pp="ck" data-id="${esc(k.id)}"${k.hecha ? ' checked' : ''} aria-label="${ven ? 'Hecha: ' + esc(k.txt) : 'Hecha'}">`;
    const ver = k => (k.camp ? `data-pp="campana" data-cmp="${esc(k.camp)}" data-id="${esc(k.id)}"` : `data-pp="tver" data-id="${esc(k.id)}"`) + ' tabindex="0" role="button"';   // a click or Enter opens it big (D-182); a deliverable, its campaign
    const suyo = k => (k.tipo === 'nota' ? `data-nid="${esc(k.id)}"` : k.camp ? '' : `data-tid="${esc(k.id)}"`);
    // its details, an icon; its subtasks, a thin bar with how many are done (D-183); without them the line doesn't change
    const mas = (k, tt, de = '') => { const n = (k.subtareas || []).length, h = n ? k.subtareas.filter(x => x.hecha).length : 0, d = conTxt(k.detalles);
      if (!n && !d && !de) return tt;
      const pr = n ? `<span class="pp-pg${h === n ? ' todo' : ''}" title="${h} de ${n} subtareas hechas">${barraPg(h, n)}${h}/${n}</span>` : '';
      return `<span class="pp-col"><span class="pp-tl">${tt}${d ? `<span class="pp-tdet" title="Con detalles">${ICO.texto}</span>` : ''}</span>${de ? `<span class="pp-tqs">${de}${pr}</span>` : pr}</span>`; };
    // whose it is, under its text in the Lista (D-877), as in the iPhone (D-860): a work task, the briefcase and its clients, «Trabajo» without one; a
    // personal one, nothing. A session, a meeting or a note, its clients: its own icon already says what it is. A sporadic client's page doesn't say it
    const deQ = (l, ico = '') => { const t = l.map(nombreC).join(' · '); return ico || t ? `<span class="pp-tqn"${t ? ` title="${t}"` : ''}>${ico}<span>${t || 'Trabajo'}</span></span>` : ''; };
    const deT = k => pg || esPersonal(k) ? '' : deQ(clis(k).filter(cliOk), k.tipo === 'tarea' ? ICO.maletin : '');
    const av = k => avatarN(clis(k).filter(cliOk));
    const fotos = (k, cls = '') => (k.fotos || []).length ? `<button type="button" class="pp-tfo ${cls}" data-pp="foto" data-id="${esc(k.id)}" title="${k.fotos.length === 1 ? 'Ver la foto' : `Ver las ${k.fotos.length} fotos`}" aria-label="Ver la foto"><img src="${fotosURL(k.fotos[0])}" alt="">${k.fotos.length > 1 ? `<b>${k.fotos.length}</b>` : ''}</button>` : '';
    // a session: as a task, with the clapperboard and its time (never tabular figures, D-175)
    const ses = k => k.tipo === 'sesion' ? (esReunion(k) ? `<span class="pp-tses" title="Reunión">${ICO.reunion}</span>` : `<span class="pp-tses" title="Sesión">${ICO.sesion}</span>`) : k.camp ? `<span class="pp-tses" title="Campaña">${ICO.campana}</span>` : '';
    const horaK = k => (k.tipo === 'sesion' || k.tipo === 'tarea') && /^\d{2}:\d{2}$/.test(k.hora || '') ? k.hora : '';   // a task's hour too (D-384)
    const hora = k => horaK(k) ? ` · ${esc(horaK(k))}` : '';
    // a row of the Lista as a row of Avisos (D-371), without its column of initials (D-877): its date only in «Se ha pasado» and «Más
    // adelante», a session's or a meeting's time · the checkbox where the thumbnail goes · the text; «Sin fecha», without its date
    const cuandoT = (k, g) => {
      const h = esc(horaK(k)), rg = rangoT(k);
      // a task of several days (D-590): its days («4 – 6 dic»), in every group, in two lines at most: its time, in the row's title
      if (rg) return `<span class="pp-tf pp-tfr${venc(k) ? ' rojo' : ''}">${esc(rg)}</span>`;
      if (g === 'pasado' || g === 'despues') return `<span class="pp-tf${venc(k) ? ' rojo' : ''}">${esc(g === 'pasado' ? corto(ultDia(k)) : diaTxt(k.fecha))}${h ? '<br>' + h : ''}</span>`;
      return `<span class="pp-tf">${k.fecha === (g === 'man' ? addD(hoy, 1) : hoy) ? h : ''}</span>`;
    };
    const conOjo = !!(pg && pg.cli && espCli(pg.cli));   // its page: an eye in each row (D-378)
    const linea = (k, g) => `<div class="pp-tk pp-tg${conOjo ? ' con-ojo' : ''}${k.hecha ? ' hecha' : ''}${k.tipo === 'sesion' ? ' ses' : ''}${mkCls(marcaT(k, hoy))}" data-tid="${esc(k.id)}"${conFin(k) && k.fin ? ` title="${esc(tramo(k))}"` : ''}>${g ? cuandoT(k, g) : '<span class="pp-tf pp-tfv"></span>'}<span class="pp-tck">${ck(k)}</span><span class="pp-tx">${ses(k)}${mas(k, `<span class="pp-tt" ${ver(k)}>${esc(k.txt)}</span>`, deT(k))}${k.tipo === 'sesion' ? '' : fotos(k)}</span>${conOjo ? ojoTN(k) : ''}</div>`;
    let celda = null;                          // the day being drawn (Semana): an overdue task from before says its date (its days)
    // the mark of one of its days in Semana, Mes and the day's window: a task of several days still going on, «hoy» only today
    // (and «mañana» only tomorrow); gone past, on all of them, as one of a day
    const marcaD = (k, d) => !d || k.hecha || k.tipo !== 'tarea' || !(ultDia(k) > k.fecha) || ultDia(k) < hoy ? marcaT(k, hoy) : d === hoy ? 'hoy' : d === addD(hoy, 1) ? 'man' : '';
    // a session of several days goes on: square corners where it continues, by its real days (D-231)
    const sigue = (k, d) => conFin(k) && d && enTramo(k, d) && ultDia(k) > k.fecha ? `${k.fecha < d ? ' sigue-i' : ''}${d < ultDia(k) ? ' sigue-d' : ''}` : '';
    const ficha = k => `<div class="pp-fi${k.hecha ? ' hecha' : ''}${venc(k) ? ' venc' : ''}${k.tipo === 'sesion' ? ' ses' : k.camp ? ' camp' : ''}${sigue(k, celda)}${mkCls(marcaD(k, celda))}" ${suyo(k)} title="${esc(k.txt)}${k.camp ? ' · ' + esc(k.de) : ''}">${ck(k)}${ses(k)}${mas(k, `<span class="pp-tt" ${ver(k)}>${venc(k) && !(celda && enTramo(k, celda)) ? `<i>${esc(rangoT(k) || corto(k.fecha))}</i> ` : ''}${horaK(k) && (!celda || celda === k.fecha) ? `<em>${esc(horaK(k))}</em> ` : ''}${esc(k.txt)}</span>`)}${k.tipo === 'sesion' ? '' : fotos(k, 'mini')}${av(k)}</div>`;
    // something of several days, one bar over its days (D-632): in Semana its checkbox at its start (marking it closes it whole),
    // its clapperboard, its time on its first day, its name once and its client's initials; in Mes the chip of a day, no checkbox.
    // The piece of the next week (or of the next row of four, at 720 px) repeats its name; its checkbox goes on the first piece seen
    // (also when it started before the week shown: there it is marked); a cut end is square.
    // Its lane in its row (M._in.barras, D-633); gone past, the mark of an overdue card; «hoy» is the day's column, not the bar's
    const barraV = (p, r, mes) => {
      const k = p.k, prim = !p.ci, n = (k.subtareas || []).length, sub = n ? ` · ${k.subtareas.filter(x => x.hecha).length}/${n}` : '';
      const cls = `${mes ? 'pp-mt pp-mb' : 'pp-fi pp-fb'}${k.hecha ? ' hecha' : ''}${venc(k) ? ' venc' : ''}${k.tipo === 'sesion' ? ' ses' : ''}${p.ci ? ' sigue-i' : ''}${p.cd ? ' sigue-d' : ''}${mkCls(venc(k) ? marcaT(k, hoy) : '')}`;
      const a = `class="${cls}" data-tid="${esc(k.id)}" data-dias="${p.dias.join(',')}" style="grid-row:${r + 1};grid-column:${p.a + 1} / span ${p.b - p.a + 1};--pr:${p.carril}" title="${k.tipo === 'sesion' ? (esReunion(k) ? 'Reunión: ' : 'Sesión: ') : ''}${esc(k.txt)} · ${esc(tramo(k))}"`;
      if (mes) return `<span ${a}><span class="pp-mx">${k.tipo === 'sesion' ? (esReunion(k) ? ICO.reunion : ICO.sesion) + (prim && k.hora ? `<span class="pp-mh">${esc(k.hora)}</span> ` : '') : p.pri && (k.fotos || []).length ? `<img src="${fotosURL(k.fotos[0])}" alt="">` : ''}${esc(k.txt)}${sub}</span>${av(k)}</span>`;
      return `<div ${a}>${p.pri ? ck(k) : ''}${ses(k)}<span class="pp-tt" ${ver(k)}>${prim && horaK(k) ? `<em>${esc(horaK(k))}</em> ` : ''}${esc(k.txt)}${sub}</span>${av(k)}</div>`;
    };
    // a day's things for its window (D-390): each drawn as in Semana, with its time on its own day
    const diaV = (d, ks) => { const c0 = celda; celda = d; const l = ks.map(k => ({ id: k.id, html: ficha(k), hora: k.fecha === d ? horaK(k) : '', titulo: (k.tipo === 'sesion' ? (esReunion(k) ? 'Reunión · ' : 'Sesión · ') : k.camp ? 'Campaña · ' : 'Tarea · ') + String(k.txt || ''), camp: k.camp })); celda = c0; DIA_V.set(d, l); return l; };
    const per = !ven && st.tcli === PERS, nueva = nuevaHTML(ven);
    const filtro = conT.length || conP ? `<div class="pp-tcl" role="group" aria-label="Ver las tareas de"><button type="button" class="pp-tc todos${st.tcli ? '' : ' on'}" data-pp="tcli" data-c="" aria-pressed="${!st.tcli}">Todos</button>${conP ? `<button type="button" class="pp-tc pers${per ? ' on' : ''}" data-pp="tcli" data-c="${PERS}" aria-pressed="${per}">${ICO.cliente}<span data-t="Personal">Personal</span></button>` : ''}${conT.map(c => `<button type="button" class="pp-tc${st.tcli === c.id ? ' on' : ''}" data-pp="tcli" data-c="${esc(c.id)}" aria-pressed="${st.tcli === c.id}" title="${esc(c.name)}" aria-label="${esc(c.name)}">${avatar(c.id)}</button>`).join('')}</div>` : '<span></span>';
    const sw = `<label class="sw pp-sw"><input type="checkbox" data-pp="ttodas"${st.ttodas ? ' checked' : ''}> Todas</label>`;
    // a note left without a place of its own (D-761): the note's icon where the checkbox goes, its first line (the title it would have as a
    // task) and, with more text, its icon of details
    const notaT = (n, de = '') => { const { t, mas: resto } = tituloN(n.txt), tt = `<span class="pp-tt" ${ver(n)} aria-label="Nota: ${esc(t)}">${esc(t)}</span>`;
      return resto || de ? `<span class="pp-col"><span class="pp-tl">${tt}${resto ? `<span class="pp-tdet" title="Con detalles">${ICO.texto}</span>` : ''}</span>${de ? `<span class="pp-tqs">${de}</span>` : ''}</span>` : tt; };
    let izq = '', barra = '', der = '';
    if (!ven) {
      const [r0, r1] = pg ? ['0000-01-01', '9999-12-31'] : alcance(hoy), en = d => d >= r0 && d <= r1;
      // apagado: what is left to do up to the scope (what was done today goes to «Hechas hoy · N», D-411; just checked, struck out
      // a moment); encendido: also what was done, within the scope. The overdue ones, always (D-180)
      const lf = l.filter(k => alcEntra(k, hoy, [r0, r1], ttodas)).sort((a, b) => a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : String(a.hora || '').localeCompare(String(b.hora || '')) || String(a.creada).localeCompare(String(b.creada)));
      barra = `<span class="pp-tsw"><div class="seg pp-rg" role="group" aria-label="Hasta dónde">${Object.keys(RANGO).map(k => `<button type="button" class="${st.alcance === k ? 'on' : ''}" data-pp="alcance" data-r="${k}" aria-pressed="${st.alcance === k}" title="${RANGO[k][0]} atrás y adelante">${RANGO[k][1]}</button>`).join('')}</div>${sw}</span>`;
      // in groups as Avisos (D-371): «Se ha pasado» (only if there is), «Hoy» with «Mañana» as its subtitle, «Más adelante» up to the
      // scope; each says what is left to do. The group is the core's (grupoT), the iPhone's
      const G = { pasado: [], hoy: [], man: [], despues: [] }; lf.forEach(k => (G[(SALE.get(k.id) || {}).g || grupoT(k, hoy)] || G.despues).push(k));   // just checked: in its group of before, a moment (D-411)
      const sinH = a => a.filter(k => !k.hecha).length, filas = (a, g) => a.map(k => linea(k, g)).join('');
      // dragging a row of the page's Lista (D-412): each group is where it goes, and while dragging the empty ones are drawn too
      // (Hoy, Mañana, Más adelante and Sin fecha), each with an empty dashed place
      const arr = !pg && !!st.arr && !st.arr.ven, dz = c => pg ? '' : ` data-dz="${c}"`, vacio = '<div class="pp-dzv" aria-hidden="true"></div>';
      const grupo = (c, t, n, cuerpo, z) => `<section class="pp-tgr" data-tg="${c}"${z ? dz(c) : ''}><h3 class="pp-gt pp-tgt">${t}${n == null ? '' : ` <span>${n}</span>`}</h3><div class="pp-lista">${cuerpo}</div></section>`;
      const manC = G.man.length ? `<p class="pp-sub pp-tsub">Mañana <span>${sinH(G.man)}</span></p>${filas(G.man, 'man')}` : arr ? `<p class="pp-sub pp-tsub">Mañana</p>${vacio}` : '';
      izq = (G.pasado.length ? grupo('pasado', 'Se ha pasado', sinH(G.pasado), filas(G.pasado, 'pasado')) : '')
        + (G.hoy.length || G.man.length || arr ? `<section class="pp-tgr" data-tg="hoy"><div class="pp-thoy"${dz('hoy')}><h3 class="pp-gt pp-tgt">Hoy${G.hoy.length ? ` <span>${sinH(G.hoy)}</span>` : ''}</h3><div class="pp-lista">${G.hoy.length ? filas(G.hoy, 'hoy') : arr ? vacio : '<p class="pp-nada">Nada para hoy</p>'}</div></div>${manC ? `<div class="pp-tman"${dz('man')}>${manC}</div>` : ''}</section>` : '')   // «Hoy» and «Mañana», each its own place to drop (review of lot 3)
        + (G.despues.length || arr ? grupo('despues', 'Más adelante', G.despues.length ? sinH(G.despues) : null, G.despues.length ? filas(G.despues, 'despues') : vacio, true) : '')
        || `<p class="pp-orden">${l.some(k => k.fecha) ? 'Nada con fecha aquí' : 'Ninguna con fecha'}</p>`;
      const sinV = l.filter(k => !k.fecha && (ttodas ? (!k.hecha || en(X.localDay(k.hecha))) : (!k.hecha || (hechaHoy(k, hoy) && SALE.has(k.id)))));
      const nsV = nsT.filter(n => !tcli || n.cliente === tcli);   // the notes left, last
      const lineaN = n => `<div class="pp-tk pp-tg" data-nid="${esc(n.id)}"><span class="pp-tf pp-tfv"></span><span class="pp-tck"><span class="pp-tses" title="Nota">${ICO.nota}</span></span><span class="pp-tx">${notaT(n, n.cliente && cliOk(n.cliente) ? deQ([n.cliente]) : '')}</span></div>`;
      if (sinV.length || nsV.length) der = `<div class="pp-sinf"${dz('sinfecha')}><p class="pp-sub">Sin fecha <span>${sinV.filter(k => !k.hecha).length + nsV.length}</span></p><div class="pp-lista">${sinV.map(k => linea(k, null)).join('')}${nsV.map(lineaN).join('')}</div></div>`;
      else if (arr) izq += `<div class="pp-dzs"${dz('sinfecha')}><p class="pp-sub">Sin fecha</p>${vacio}</div>`;   // no column of its own: last, so nothing above moves; its label as in its column
    } else {
      DIA_V.clear();   // only the days of this drawing
      // today's cell also holds the overdue ones from before what is seen (those seen are on their own day)
      const larga = k => conFin(k) && ultDia(k) > k.fecha;   // several days: first each day, in the same order, so they read as one bar
      const enDia = (d, desde) => l.filter(k => enTramo(k, d)).sort((a, b) => (larga(b) - larga(a)) || (larga(a) ? (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : String(a.id).localeCompare(String(b.id))) : String(a.fecha === d ? horaK(a) : '').localeCompare(String(b.fecha === d ? horaK(b) : '')))).concat(desde ? l.filter(k => venc(k) && ultDia(k) < desde).sort((a, b) => a.fecha < b.fecha ? -1 : 1) : []);
      if (st.vista === 'semana') {
        const lun = addD(lunes(hoy), 7 * st.tsem), dias = Array.from({ length: 7 }, (_, i) => addD(lun, i));
        // something of several days, one bar in its lane (D-632, D-633): each of its days keeps the room of the lanes over it and draws the rest below; at
        // 900 px or less each row of four days is a week for the bars (D-634). Its window lists it on each of its days, as before
        const filas = []; for (let i = 0, c = n720().matches ? 4 : 7; i < 7; i += c) filas.push(dias.slice(i, i + c));
        const B = X.barras(filas, l.filter(larga).map(k => ({ id: k.id, f: k.fecha, u: ultDia(k), k })));
        izq = `<div class="pp-sem">${dias.map(d => { const ks = enDia(d, d === hoy ? lun : null), n = B[filas.findIndex(f => f.includes(d))].alto(d); diaV(d, ks); celda = d;
          return `<div class="pp-sd${d === hoy ? ' hoy' : ''}${d < hoy ? ' pas' : ''}" data-day="${d}"><p class="pp-sh">${DS[dow(d)]} <b>${+d.slice(8, 10)}</b>${d === hoy ? ' hoy' : ''}</p>${n ? `<div class="pp-car" style="--pn:${n}" aria-hidden="true"></div>` : ''}${ks.filter(k => !(larga(k) && enTramo(k, d))).map(ficha).join('')}</div>`; }).join('')}${B.map((f, r) => f.l.map(p => barraV(p, r)).join('')).join('')}</div>`;
      } else {
        const m = X.addMonths(hoy.slice(0, 7), st.tmes), d0 = m + '-01', ini = lunes(d0), fm = finMes(m), n = Math.ceil((difD(ini, fm) + 1) / 7) * 7;
        // something of several days, one bar (D-632): two lanes at most each week; a day's own goes in a row its bars leave free; a
        // bar that doesn't fit, and what goes beyond two things a day, counts in each of its days' «N más», which opens its window (D-634)
        const sems = []; for (let i = 0; i < n; i += 7) sems.push(Array.from({ length: 7 }, (_, j) => addD(ini, i + j)));
        const B = X.barras(sems, l.filter(larga).map(k => ({ id: k.id, f: k.fecha, u: ultDia(k), k })), d => d.slice(0, 7) === m);
        izq = `<div class="pp-mesg"><div class="pp-mcab" aria-hidden="true">${['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(x => `<span>${x}</span>`).join('')}</div><div class="pp-mgrid">${sems.map((sem, r) => sem.map(d => {
          const fuera = d.slice(0, 7) !== m, ks = fuera ? [] : enDia(d, d === hoy ? d0 : null); diaV(d, ks);
          const sol = ks.filter(k => !(larga(k) && enTramo(k, d))), cub = B[r].l.filter(p => p.carril < 2 && p.dias.includes(d)).map(p => p.carril);
          const fil = []; let j = 0;   // its two rows: a bar over it keeps its room; a free one, the day's own (D-634)
          for (let c = 0; c < 2; c++) fil.push(cub.includes(c) || (j >= sol.length && cub.some(x => x > c)) ? null : j < sol.length ? sol[j++] : undefined);
          const mas = B[r].l.filter(p => p.carril >= 2 && p.dias.includes(d)).length + sol.length - j;
          return `<div class="pp-md${d === hoy ? ' hoy' : ''}${fuera ? ' fuera' : ''}" data-day="${d}"><span class="pp-mn">${+d.slice(8, 10)}</span>${fil.filter(k => k !== undefined).map(k => k === null ? '<div class="pp-car pp-mcar" style="--pn:1" aria-hidden="true"></div>' : `<span class="pp-mt${k.hecha ? ' hecha' : ''}${venc(k) ? ' venc' : ''}${k.tipo === 'sesion' ? ' ses' : k.camp ? ' camp' : ''}${mkCls(marcaD(k, d))}" ${suyo(k)} ${ver(k)} title="${k.tipo === 'sesion' ? (esReunion(k) ? 'Reunión: ' : 'Sesión: ') : k.camp ? esc(k.de) + ': ' : ''}${esc(k.txt)}${conFin(k) && k.fin ? ' · ' + esc(tramo(k)) : k.hora ? ' · ' + esc(k.hora) : ''}${venc(k) ? ' · ' + esc(corto(k.fecha)) : ''}"><span class="pp-mx">${k.tipo === 'sesion' || k.camp ? (k.camp ? ICO.campana : esReunion(k) ? ICO.reunion : ICO.sesion) + (k.hora && k.fecha === d ? `<span class="pp-mh">${esc(k.hora)}</span> ` : '') : (k.fotos || []).length ? `<img src="${fotosURL(k.fotos[0])}" alt="">` : ''}${esc(k.txt)}${(k.subtareas || []).length ? ` · ${k.subtareas.filter(x => x.hecha).length}/${k.subtareas.length}` : ''}</span>${av(k)}</span>`).join('')}${mas > 0 ? `<span class="pp-mm">${mas} más</span>` : ''}</div>`; }).join('')).join('')}${(() => { const v = new Set(); return B.map((f, r) => f.l.filter(p => p.carril < 2).map(p => { const pri = !v.has(p.id); v.add(p.id); return barraV({ ...p, pri }, r, true); }).join('')).join(''); })()}</div></div>`;
      }
    }
    if (ven) {   // «Sin fecha», always there: what is dragged out of it and into it (D-940). The notes, last (D-761)
      const sv = CV.sin.filter(k => pasaV(k)), nv = CV.nota.filter(k => pasaV(k)), n = sv.filter(k => !k.hecha).length + nv.length;
      const fichaN = x => `<div class="pp-fi pp-fin" data-nid="${esc(x.id)}" title="${esc(tituloN(x.txt).t)}"><span class="pp-tses" title="Nota">${ICO.nota}</span>${notaT(x)}${av(x)}</div>`;
      return { nueva, cuerpo: izq, sin: `<section class="pp-sin" data-dz="sinfecha" data-k="sin"><h3>Sin fecha${n ? ` <span>${n}</span>` : ''}</h3>${sv.map(ficha).join('')}${nv.map(fichaN).join('')}${sv.length || nv.length ? '' : '<p class="pp-nada">Nada</p>'}</section>` };
    }
    if (pg) return `<div class="pp-pc pp-ep-tl"><div class="pp-tv"><div class="pp-tvi">${izq}</div>${der}</div></div>`;
    return `<div class="pp-pc">${nueva}<div class="pp-tfila">${filtro}${barra}</div><div class="pp-tv${der ? ' dos' : ''}"><div class="pp-tvi">${izq}</div>${der}</div></div>`;
  }
  const estX = () => I().estado;
  const estDe = r => estX() ? estX().de(r) : 'activo';
  // ---------- the filter of Clientes (D-950) ----------
  // Five wheels (portada.js draws them): t, whose kind; e, its state; u, what it needs; c, what it has (one of them is enough); o, the
  // order. An empty one is «all»; a new tab starts with the monthly ones at work, by what is urgent. This tab remembers it
  const CF0 = { t: ['men'], e: ['activo'], u: [], c: [], o: '' }, CF_V = { t: ['men', 'esp'], u: ['hoy', 'pronto', 'espera', 'aldia'], c: ['cob', 'sin', 'camp'], o: ['nom', 'pes'] };
  function cfLeer(txt) {
    let x = null; try { x = JSON.parse(txt || 'null'); } catch (e) { /* */ } if (!x || typeof x !== 'object') return { ...CF0 };
    const E = estX(), l = k => (Array.isArray(x[k]) ? [...new Set(x[k])].filter(v => (k === 'e' ? !E || E.filtro.includes(v) : CF_V[k].includes(v))) : CF0[k]);
    return { t: l('t'), e: l('e'), u: l('u'), c: l('c'), o: CF_V.o.includes(x.o) ? x.o : '' };
  }
  const cfPoner = x => { st.cf = { ...st.cf, ...x }; ssSet(SS_CF, JSON.stringify(st.cf)); };
  const cfPon = x => { cfPoner(x); pintar(); };
  const cfN = f => ['t', 'e', 'u', 'c', 'o'].filter(k => [].concat(f[k]).slice().sort().join() !== [].concat(CF0[k]).join()).length;   // how many wheels are not as they start
  const soloEsp = () => st.cf.t.length === 1 && st.cf.t[0] === 'esp';   // only sporadic ones: their own cards, in their groups (D-786)
  // everyone, in the tabs' order, with what the wheels look at. «Por cobrar», what the card above counts: late or to be paid
  function cliTodos(R) {
    const U = new Map(R.urgencia().map((u, i) => [u.id, { u, i }])), C = I().cob, mal = !C || (C.mal && C.mal()), camp = id => !!(M.campanasUI && M.campanasUI.enMarcha(id).length);
    return [...R.filas, ...esps().map(e => filaEsp(e, R.hoy))].map((f, i) => {
      const id = f.c.id, x = U.get(id) || {}, L = mal ? null : C.linea(id, R.hoy);
      return { id, f, i, p: x.i == null ? Infinity : x.i, u: x.u || null, t: f.esp ? 'esp' : 'men', e: estDe(f.c), g: x.u ? x.u.grupo : 'aldia', c: [L && (L.k === 'tarde' || L.k === 'pend') && 'cob', f.crea && 'sin', camp(id) && 'camp'].filter(Boolean) };
    });
  }
  const pasaCF = (x, f) => (!f.t.length || f.t.includes(x.t)) && (!f.e.length || f.e.includes(x.e)) && (!f.u.length || f.u.includes(x.g)) && (!f.c.length || f.c.some(k => x.c.includes(k)));
  const cfOrden = (a, b) => (st.cf.o === 'nom' ? String(a.f.c.name).localeCompare(String(b.f.c.name), 'es') : st.cf.o === 'pes' ? 0 : a.p - b.p) || a.i - b.i;
  // one just made, or that changes its list: the filter lets go of just what would hide it (D-640)
  function cestPoner(kind, est) {
    const f = st.cf, t = kind === 'esporadicos' ? 'esp' : 'men';
    cfPoner({ t: !f.t.length || f.t.includes(t) ? f.t : [...f.t, t], e: !est || !f.e.length || f.e.includes(est) ? f.e : [...f.e, est], u: [], c: [] });
  }
  const cvistaPoner = (v, est) => cestPoner(v, est || '');   // passed to a monthly one
  // its button, beside the title: with something changed, how many and an × that puts it as it starts
  function cfBoton() {
    const n = cfN(st.cf), t = n ? cuantos(n, 'filtro', 'filtros') : '', on = !!(EXT.portada && EXT.portada.globo.de() === 'cli');
    return `<span class="pt-bf clf-f${n ? ' act' : ''}"><button type="button" class="pt-bfb" data-pp="pt-cfil" aria-haspopup="dialog" aria-expanded="${on}" aria-label="Filtrar los clientes${n ? ': ' + t : ''}" title="${n ? t : 'Filtrar'}">${ICO.filtro}${n ? `<span>${n}<i> ${n === 1 ? 'filtro' : 'filtros'}</i></span>` : ''}</button>${n ? `<button type="button" class="pt-bfx" data-pp="pt-cfqx" aria-label="Quitar los filtros" title="Quitar los filtros">${ICO.x}</button>` : ''}</span>`;
  }
  const diaHora = (d, h) => `${DS[dow(d)]} ${+d.slice(8, 10)} ${MES[+d.slice(5, 7) - 1]}${d.slice(0, 4) !== I().hoy().slice(0, 4) ? ' ' + d.slice(0, 4) : ''}${h ? ' · ' + h : ''}`;
  // a session's end (D-218) and a task's (D-590): `fin: {fecha, hora?}` (a task's, a day only); its last day, its when with the end
  // and its start moved keeping the length. A note has none (it loses it when a task becomes one, D-413)
  const conFin = k => !!k && (k.tipo === 'sesion' || k.tipo === 'tarea');
  const ultDia = k => k && conFin(k) && k.fin && k.fin.fecha > (k.fecha || '') ? k.fin.fecha : k && k.fecha;
  const enTramo = (k, d) => k.fecha === d || (conFin(k) && !!k.fecha && k.fecha < d && d <= ultDia(k));
  function tramo(k, dia = diaHora) {           // «sáb 21 nov · 10:30 – 12:30», «… – dom 22 nov · 18:00», «sáb 21 nov – dom 22 nov»
    if (!k.fecha) return '';
    const duro = x => x.replace(/ /g, '\u00a0');   // each end unbroken: a narrow column breaks it only at «–», never «sáb 5 / dic» (D-429)
    const f = k.fin, a = duro(dia(k.fecha) + (k.hora ? ' · ' + k.hora : ''));
    if (!f || !f.fecha || (f.fecha === k.fecha && !f.hora)) return a;
    return f.fecha === k.fecha ? `${a} – ${f.hora}` : `${a} – ${duro(dia(f.fecha) + (f.hora ? ' · ' + f.hora : ''))}`;
  }
  // as the client reads it (D-429), the same as its web (portal.js, tramoSes), which gets what web.js sends: an end at 23:59 is a
  // day without a time, and an end before its start (on its day or on a day before) isn't there
  const tramoCli = k => { const f = k.fin; if (!f || !f.fecha) return tramo(k);
    if (f.fecha < (k.fecha || '') || (f.fecha === k.fecha && f.hora && k.hora && f.hora <= k.hora)) return tramo({ ...k, fin: null });
    return tramo(f.hora === '23:59' ? { ...k, fin: { fecha: f.fecha } } : k); };
  const minDe = h => +h.slice(0, 2) * 60 + +h.slice(3, 5), hhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  function correr(fecha, hora, min) { const t = minDe(hora) + min, d = Math.floor(t / 1440); return { fecha: addD(fecha, d), hora: hhmm(t - d * 1440) }; }
  // into a copy of the record: the start to `fecha` (and `hora`, if given); the end keeps the length; no start, no end
  function moverInicio(x, fecha, hora) {
    const f0 = x.fecha || '', h0 = x.hora || ''; if (hora === undefined) hora = h0;
    if (!fecha) { delete x.fecha; delete x.fin; if (hora) x.hora = hora; else delete x.hora; return; }
    if (x.fin && x.fin.fecha && f0) {
      const dd = difD(f0, fecha);
      if (h0 && hora && x.fin.hora) x.fin = correr(x.fin.fecha, x.fin.hora, dd * 1440 + minDe(hora) - minDe(h0));
      else { x.fin = { ...x.fin, fecha: addD(x.fin.fecha, dd) }; if (!hora) delete x.fin.hora; }
    }
    x.fecha = fecha; if (hora) x.hora = hora; else delete x.hora;
    if (x.fin && x.fin.fecha <= fecha && !x.fin.hora) delete x.fin;   // its own day without a time says nothing
    senAjusta(x, f0 ? difD(f0, fecha) : 0);
  }
  // ---------- the delivery of a session (D-782 to D-784) ----------
  // The work of a session handed over: one per session with some sporadic client, never of a meeting nor of a monthly client. It lives
  // in the session's own record: `entrega: {entregada: 'AAAA-MM-DD' | '', fecha?: 'AAAA-MM-DD'}`, the day it was delivered and, if Kevin
  // sets it, until when; absent if never touched. No client sees it. Of a session with only monthly clients (a sporadic one passed to
  // monthly, too) or turned into a meeting, it stays kept, unseen and without a notice.
  // SEN_CORTE: the sessions over before that day count as delivered, without a day and without asking for an invoice (Kevin, 23/12/2026),
  // unless Kevin touches their delivery; nothing is written in them
  const SEN_CORTE = '2026-12-23', esDia = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '');
  const senVale = k => !!k && k.tipo === 'sesion' && !esReunion(k) && clis(k).some(espCli);
  const senDia = k => k.fecha ? ultDia(k) : k.hecha ? I().localDay(k.hecha) : '';   // its last day; without a date, the day it was done
  const senPasada = (k, hoy) => !!k.hecha || !!(k.entrega && k.entrega.entregada) || (!!k.fecha && ultDia(k) < hoy);
  const senPuede = (k, hoy) => !k.fecha || k.fecha <= hoy || senPasada(k, hoy);   // from its first day on it can be delivered; before, only its date
  const senVieja = (k, hoy) => senPasada(k, hoy) && senDia(k) < SEN_CORTE;
  // what it says: `v`, the day it was delivered, 'antes' (before the cut, without a day) or '' (not yet); `fecha`, until when
  const senDe = (k, hoy) => ({ v: k.entrega ? k.entrega.entregada || '' : senVieja(k, hoy) ? 'antes' : '', fecha: (k.entrega && k.entrega.fecha) || '' });
  // its date to deliver never stays before the session (its last day): moved past it, it goes as many days as the session did
  function senAjusta(x, dias) {
    const f = x.entrega && x.entrega.fecha, u = x.fecha && ultDia(x); if (!f || !u || f >= u) return;
    const n = dias > 0 ? addD(f, dias) : u; x.entrega = { ...x.entrega, fecha: n < u ? u : n };
  }
  // one change of it, into a copy of the record: {entregada: a day | '' | 'antes'} or {fecha: a day | ''}. Delivered, the session is done
  // too, in the same step; not delivered again, it stays done, but for a «Deshacer» that had marked it (deshecha). null: nothing to change
  function senPon(x, o) {
    if (!senVale(x)) return null;
    const j = JSON.stringify([x.entrega, x.hecha]), e = { entregada: '', ...(x.entrega || {}) };
    if ('entregada' in o) {
      if (o.entregada === 'antes' && !e.fecha) delete x.entrega; else { e.entregada = esDia(o.entregada) ? o.entregada : ''; x.entrega = e; }
      if (e.entregada && !x.hecha) x.hecha = ahoraISO(); else if (o.deshecha && !e.entregada) delete x.hecha;
    }
    if ('fecha' in o) { if (o.fecha) e.fecha = o.fecha; else delete e.fecha; if (x.entrega || o.fecha) x.entrega = e; }
    return JSON.stringify([x.entrega, x.hecha]) === j ? null : x;
  }
  const SEN_ANTES = 'La entrega no puede ser antes de la sesión.';
  // written, a step of ⌘Z: {ok, igual?} or {error}
  async function entregar(id, o) {
    if (!TK.has(id)) await cargarTK();
    const r = TK.get(id); if (!r || r._b || r.tipo !== 'sesion') return { error: 'no existe' };
    if (!senVale(r)) return { error: 'solo una sesión de un esporádico' };
    if (('entregada' in o && o.entregada !== '' && o.entregada !== 'antes' && !esDia(o.entregada)) || ('fecha' in o && o.fecha !== '' && !esDia(o.fecha))) return { error: 'fecha no válida' };
    if (o.fecha && r.fecha && o.fecha < ultDia(r)) return { error: SEN_ANTES };
    if (!puede()) return { error: 'sin turno' };
    if (!senPon(copia(r), o)) return { ok: true, igual: true };
    return (await cambiar(id, x => senPon(x, o))) ? { ok: true } : { error: puede() ? 'no se pudo guardar' : 'sin turno' };
  }
  // what the iPhone saw, or sees now (D-785)
  async function entregaDe(id) {
    await cargarTK(); const r = TK.get(id); if (!r || r._b || r.tipo !== 'sesion' || !senVale(r)) return { error: 'no existe' };
    return { v: senDe(r, I().hoy()), hecha: !!r.hecha };
  }
  // a new end (or none): never before its start (D-218)
  const finOk = (x, f) => !f || (!!x.fecha && !!f.fecha && (f.fecha > x.fecha || (f.fecha === x.fecha && (!f.hora || !x.hora || f.hora >= x.hora))));
  const finNuevo = x => x.hora && x.tipo !== 'tarea' ? correr(x.fecha, x.hora, 60) : { fecha: addD(x.fecha, 1) };   // with a time, an hour after; without, or a task's (a day only, D-590), the next day
  // the end's piece (D-218), the same in a session's sheet, «Nueva sesión» and a task's card (D-590): «– Fin» while it has none (seen
  // with the pointer over it or the focus in it); with one, «–», its date only if it is another day (else its calendar opens with
  // its icon), its time if the start has one (never a task's: a day only), and ×. No date, no end. at: the attribute of its place
  function finHTML(r, at) {
    const f = r.fin;
    if (!f || !f.fecha) return r.fecha ? `<button type="button" class="pp-hj-fin" ${at}="fin" title="Añadir cuándo termina">– Fin</button>` : '';
    return `<span class="pp-hj-gu" aria-hidden="true">–</span><span class="pp-hj-ff${f.fecha === r.fecha ? ' mismo' : ''}"><input type="date" ${at}="fin-fecha" value="${esc(f.fecha)}" aria-label="Fecha de fin"></span>`
      + (r.hora && r.tipo !== 'tarea' ? `<input type="time" ${at}="fin-hora" value="${esc(f.hora || '')}" aria-label="Hora de fin">` : '')
      + `<button type="button" class="pp-hj-clx pp-hj-finx" ${at}="fin-x" title="Quitar el fin" aria-label="Quitar el fin">${ICO.x}</button>`;
  }
  // «Esporádico desde …»: the month (Madrid's day) it became one, for its page here and in the iPhone (D-386)
  const espDesde = e => { const d = e && e.creada ? I().localDay(e.creada) : ''; return /^\d{4}-\d{2}/.test(d) ? `${MESL[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}` : ''; };
  // a sporadic client's next appointment: its card and its page, here and in the iPhone (D-386), one rule
  const espProxima = (id, hoy, l) => (l || sesiones().filter(k => conCli(k, id))).filter(k => k.fecha && ultDia(k) >= hoy && !k.hecha).sort((a, b) => (a.fecha + (a.hora || '')) < (b.fecha + (b.hora || '')) ? -1 : 1)[0];
  // ---------- the sporadic clients by how their work stands (D-786, D-787), one rule for the Mac and the iPhone ----------
  // «Por cerrar», a session gone past not delivered or without its invoice, or any invoice of its not paid; «Con cita», nothing to close
  // and an appointment to come; «Cerrados», delivered and paid, with nothing ahead; «Sin cita», the rest. A client's state counts as
  // everywhere (D-638): one paused, finished or cancelled only owes; a lead, nothing
  const ESP_G = [['cerrar', 'Por cerrar'], ['cita', 'Con cita'], ['cerrados', 'Cerrados'], ['sincita', 'Sin cita']];
  // just marked, its card stays where it was a moment, with its box marked (as a task just checked, D-411), so that the next one doesn't
  // come under the pointer. id → {g, ses, orden, t}
  const ESQ = new Map();
  function espQueda(f, fin) { clearTimeout((ESQ.get(f.id) || {}).t); ESQ.set(f.id, { g: f.grupo, ses: f.ses, orden: f.orden, t: setTimeout(() => { ESQ.delete(f.id); fin(); }, SALE_MS) }); }
  const diaSem = (d, hoy) => nb(`${DS[dow(d)]} ${corto(d)}${conAno(d, hoy)}`);
  // «del jue 10 dic», «de ayer», «del vie 4 al dom 6 dic»; without a date, the day it was done
  function sesDel(k, hoy) {
    if (!k.fecha) return k.hecha ? 'hecha el ' + fechaCorta(I().localDay(k.hecha), hoy) : 'sin fecha';
    const a = k.fecha, u = ultDia(k); if (u === a) return Math.abs(difD(hoy, a)) < 2 ? 'de ' + diaCerca(a, hoy) : 'del ' + diaSem(a, hoy);
    return `del ${a.slice(0, 7) === u.slice(0, 7) ? nb(`${DS[dow(a)]} ${+a.slice(8, 10)}`) : diaSem(a, hoy)} al ${diaSem(u, hoy)}`;
  }
  const citaCuando = (k, hoy) => ultDia(k) > k.fecha ? tramo(k) : (Math.abs(difD(hoy, k.fecha)) < 2 ? diaCerca(k.fecha, hoy) : diaSem(k.fecha, hoy)) + (k.hora ? ', ' + k.hora : '');
  // One client's card. ov, what the iPhone is still saving: {ent: Map(session → its `entregada`), cob: Map(invoice → {cobrada, efectivo})}
  //   {id, nombre, grupo, orden, ses (the session it shows), ico, sub, ent, cob}
  //   ent: {id, v (what its box shows, the `v` of senDe), on, t, s, tono} · cob: {id (its box marks that invoice; '': it opens its payments), on, t, s, tono, de (the invoices it speaks of)}
  function espFicha(e, hoy, ov) {
    const id = e.id, C = I().cob, mal = !C || !!(C.mal && C.mal()), eur = l => nb(C.eur(Math.round(l.reduce((n, x) => n + (+x.r.importe || 0), 0) * 100) / 100));
    const pideE = ve([id], 'entrega'), pideC = ve([id], 'cobro'), tarde = n => `${cuantos(n, 'día', 'días')} tarde`;
    const ses = sesiones().filter(k => conCli(k, id)).map(k => (ov && ov.ent && ov.ent.has(k.id) && senPon(copia(k), { entregada: ov.ent.get(k.id) })) || k);
    const vv = mal ? [] : C.vivos(id).map(r => ov && ov.cob && ov.cob.has(r.id) ? { ...r, ...ov.cob.get(r.id) } : r).map(r => ({ r, s: C.estado(r, hoy) }));
    // a session's invoices: the one made for it or, one of a campaign, the campaign's
    const suyo = k => x => x.r.periodo === k.id || (!!k.campana && x.r.campana === k.campana);
    const pas = ses.filter(k => !esReunion(k) && senPasada(k, hoy)), pend = pideC ? vv.filter(x => x.s.k !== 'cobrada') : [], pag = vv.filter(x => x.s.k === 'cobrada').sort((a, b) => String(b.r.cobrada).localeCompare(String(a.r.cobrada)));
    const sinEnt = pideE ? pas.filter(k => !senDe(k, hoy).v) : [], sinFac = pideE && !mal ? pas.filter(k => !senVieja(k, hoy) && !vv.some(suyo(k))) : [];
    // the one it speaks of: its latest delivery to come late, so that the card says why it goes first; then the oldest; one without a date, the last
    const tardeE = k => { const l = sinEnt.includes(k) && senDe(k, hoy).fecha; return l && l < hoy ? difD(l, hoy) : 0; };
    const abiertas = ses.filter(k => sinEnt.includes(k) || sinFac.includes(k) || (!esReunion(k) && pend.some(suyo(k)))).sort((a, b) => tardeE(b) - tardeE(a) || (senDia(a) || '9').localeCompare(senDia(b) || '9') || String(a.creada || '').localeCompare(String(b.creada || '')));
    const prox = espProxima(id, hoy, ses), sinF = ses.find(k => !k.fecha && !k.hecha), q = ESQ.get(id), qs = q && q.ses ? ses.find(k => k.id === q.ses) : null;
    const ult = pas.slice().sort((a, b) => senDia(b).localeCompare(senDia(a)))[0] || null;
    const grupo = q ? q.g : abiertas.length || pend.length ? 'cerrar' : prox ? 'cita' : !mal && !sinF && (ult || pag.length) && pas.every(k => senDe(k, hoy).v) ? 'cerrados' : 'sincita';
    const cierre = grupo === 'cerrar' || grupo === 'cerrados', k = !cierre ? null : qs || (q ? null : grupo === 'cerrar' ? abiertas[0] || null : ult);
    const f = { id, nombre: String(e.txt || e.nombre || ''), grupo, ses: k ? k.id : '', ico: '', sub: '', ent: null, cob: null, orden: null };
    // what it says under its name
    const cita = x => { f.ico = esReunion(x) ? 'reunion' : 'sesion'; return `${esReunion(x) ? 'Reunión' : 'Sesión'} · ${citaCuando(x, hoy)}`; };
    if (k) { const n = grupo === 'cerrar' ? abiertas.filter(x => x !== k).length : 0; f.sub = `Sesión ${pas.includes(k) || !k.fecha ? sesDel(k, hoy) : '· ' + citaCuando(k, hoy)}${n ? ` y ${n} más` : ''}`; }
    else if (cierre) { const x = pend[0] || pag[0]; f.sub = prox ? cita(prox) : x ? C.nombre(x.r, hoy) : ''; }
    else if (grupo === 'cita' && prox) f.sub = cita(prox);
    else if (sinF) { f.ico = esReunion(sinF) ? 'reunion' : 'sesion'; f.sub = `${esReunion(sinF) ? 'Reunión' : 'Sesión'} sin fecha`; }
    else f.sub = ult ? `Última sesión, ${fechaCorta(senDia(ult), hoy)}` : 'Sin sesiones todavía';
    // its two boxes
    let nE = 0, nC = 0, cierreD = '';
    if (k && pas.includes(k)) {
      const d = senDe(k, hoy), n = !d.v && d.fecha ? difD(d.fecha, hoy) : 0;
      if (d.v || pideE) f.ent = { id: k.id, v: d.v, on: !!d.v, t: d.v ? 'Entregado' : 'Entregar', s: d.v ? (esDia(d.v) ? fechaCorta(d.v, hoy) : '') : !d.fecha ? '' : n > 0 ? tarde(n) : n === 0 ? 'hoy' : 'antes del ' + fechaCorta(d.fecha, hoy), tono: n > 0 ? 'tarde' : !d.v && d.fecha === hoy ? 'falta' : '' };
      cierreD = esDia(d.v) ? d.v : senDia(k);
    }
    for (const x of sinEnt) nE = Math.max(nE, tardeE(x));
    if (cierre && !mal) {
      nC = Math.max(0, ...pend.map(x => x.s.dias || 0));
      const nF = sinFac.length, sf = nF ? `${cuantos(nF, 'sesión', 'sesiones')} sin factura` : '', uno = pend.length === 1 ? pend[0] : null;
      if (uno) {
        const hay = +uno.r.importe > 0, cu = uno.s.k === 'retrasada' ? tarde(uno.s.dias) : uno.s.k === 'sinemitir' ? 'sin emitir' : uno.r.vence ? 'vence ' + (uno.r.vence === hoy ? 'hoy' : fechaCorta(uno.r.vence, hoy)) : 'pendiente';
        f.cob = { id: hay && !nF ? uno.r.id : '', de: [uno.r.id], on: false, t: 'Cobrar', s: [hay ? eur([uno]) : '', cu, sf].filter(Boolean).join(' · '), tono: nC ? 'tarde' : 'pend' };
      } else if (pend.length) f.cob = { id: '', de: pend.map(x => x.r.id), on: false, t: 'Cobrar', s: [nb(`${pend.length} facturas`), eur(pend), nC ? tarde(nC) : '', sf].filter(Boolean).join(' · '), tono: nC ? 'tarde' : 'pend' };
      else if (nF) f.cob = { id: '', de: [], on: false, t: 'Cobrar', s: nF === 1 ? 'sin factura' : sf, tono: 'falta' };
      else {
        const su = k ? pag.filter(suyo(k)) : [], l = su.length ? su : pag.filter(x => !k || (!x.r.periodo && !x.r.campana)).slice(0, 1);   // without its own, a payment of no session: never another session's
        if (l.length) { f.cob = { id: '', de: l.map(x => x.r.id), on: true, t: 'Cobrado', s: [+l.reduce((n, x) => n + (+x.r.importe || 0), 0) > 0 ? eur(l) : '', fechaCorta(l[0].r.cobrada, hoy)].filter(Boolean).join(' · '), tono: '' }; if (l[0].r.cobrada > cierreD) cierreD = l[0].r.cobrada; }
      }
    }
    // its place: to close, what is late first and then what has waited longest; with an appointment, by its time; closed, the latest first
    f.orden = q ? q.orden : grupo === 'cerrar' ? [-Math.max(nE, nC), k ? senDia(k) : (pend[0] && (pend[0].r.vence || pend[0].r.emitida)) || ''] : grupo === 'cita' ? [0, prox.fecha + (prox.hora || '')] : grupo === 'cerrados' ? [0, cierreD] : [0, ''];
    return f;
  }
  // l, the clients to show (their records, or the iPhone's {id, nombre}); ov.ests, the states the iPhone is still saving
  function espGrupos(l, ov) {
    const hoy = I().hoy(), todas = () => l.map(e => espFicha(e, hoy, ov)), F = ov && ov.ests && ov.ests.size ? conEstados(ov.ests, todas) : todas(), menos = (a, b) => a.orden[0] - b.orden[0] || a.orden[1].localeCompare(b.orden[1]);
    return ESP_G.map(([k, t]) => ({ k, t, l: F.filter(f => f.grupo === k).sort((a, b) => (k === 'cerrados' ? b.orden[1].localeCompare(a.orden[1]) : menos(a, b)) || a.nombre.localeCompare(b.nombre, 'es')) })).filter(g => g.l.length);
  }
  const espVoz = f => [f.nombre, f.sub].filter(Boolean).join('. ');
  // its card as both draw it: its top, which opens the client, and its boxes, each a button of its own (never one inside another). `o`,
  // what each has of its own: the avatar, the icons, and `at(k, f)`, the attributes of each: 'ent', 'cob' (marks), 'cobs' (opens)
  const espCabHTML = (f, o) => `<span class="tj-h">${o.av(f.id)}<span class="tj-q"><b class="tj-n">${esc(f.nombre)}</b>${f.sub ? ` <span class="tj-s">${f.ico ? o[f.ico] || '' : ''}<span>${esc(f.sub)}</span></span>` : ''}</span><span class="tj-v" aria-hidden="true">${o.der}</span></span>`;
  function espCajasHTML(f, o) {
    if (!f.ent && !f.cob) return '';
    const gira = k => (o.gira ? o.gira(k, f) : ''), casilla = `<span class="tje-k" aria-hidden="true">${o.check}</span>`, tx = (c, k) => `<span class="tje-x"><b>${c.t}</b>${gira(k)}${c.s ? ` <span class="tje-s ${c.tono}">${c.s.split(' · ').map((p, i) => `<span class="tje-z">${i ? '<span class="tje-pt">· </span>' : ''}${esc(p)}</span>`).join(' ')}</span>` : ''}</span>`;
    const e = f.ent, c = f.cob, ve = c && `Ver los cobros de ${f.nombre}`;
    return `<div class="tje-cs">`
      + (e ? `<div class="tje-c${e.on ? ' on' : ''}"><button type="button" class="tje-b" ${o.at('ent', f)} role="checkbox" aria-checked="${e.on}" aria-label="${esc([e.t, e.s, f.sub.replace(/ y \d+ más$/, ''), f.nombre].filter(Boolean).join(', '))}">${casilla}${tx(e, 'ent')}</button></div>` : '')
      + (!c ? '' : c.id ? `<div class="tje-c dos"><button type="button" class="tje-m" ${o.at('cob', f)} role="checkbox" aria-checked="false" aria-label="${esc(['Marcar cobrada', c.s, f.nombre].filter(Boolean).join(', '))}">${casilla}</button><button type="button" class="tje-b" ${o.at('cobs', f)} aria-label="${esc([ve, c.s].join(', '))}">${tx(c, 'cob')}</button></div>`
        : `<div class="tje-c${c.on ? ' on' : ''}"><button type="button" class="tje-b" ${o.at('cobs', f)} aria-label="${esc([c.t, c.s, ve].filter(Boolean).join(', '))}">${casilla}${tx(c, 'cob')}</button></div>`) + `</div>`;
  }
  const ESJ = { ...TJ, sesion: ICO.sesion, reunion: ICO.reunion, check: ICO.hecho,
    at: (k, f) => k === 'ent' ? `data-pp="es-ent" data-id="${esc(f.ent.id)}" data-c="${esc(f.id)}" data-e="${esc(f.ent.v)}"` : k === 'cob' ? `data-pp="es-cob" data-id="${esc(f.cob.id)}" data-c="${esc(f.id)}"` : `data-pp="cobro" data-c="${esc(f.id)}"` };
  function espHTML(l) {
    const G = espGrupos(l.map(x => x.f.c)), n = new Map(l.map(x => [x.id, x])), C = I().cob, mal = !!(C && C.mal && C.mal());
    if (st.cf.o) for (const g of G) g.l.sort((a, b) => cfOrden(n.get(a.id), n.get(b.id)));   // another order, inside each group
    const tj = f => `<div class="pp-bw tj tje" data-c="${esc(f.id)}"><div class="tj-l"><button type="button" class="tj-b" data-pp="esp" data-id="${esc(f.id)}" aria-label="${esc(espVoz(f))}">${espCabHTML(f, ESJ)}</button>${espCajasHTML(f, ESJ)}</div></div>`;
    return `<div class="pp-pc tj-c tje-p">${mal ? `<p class="tje-mal" role="status">${ICO.alerta}<span>No se pudieron leer los cobros.</span></p>` : ''}${!l.length && esps().length ? NADIE : ''}${G.map(g => `<section class="tje-g" data-g="${g.k}" aria-labelledby="tje-g-${g.k}"><h3 class="pp-gt" id="tje-g-${g.k}">${g.t} <span>${g.l.length}</span></h3><div class="tj-g${st.fila === 1 ? ' una' : ''}">${g.l.map(tj).join('')}</div></section>`).join('')}<div class="tje-pie"><button type="button" class="pp-cmas pp-esn" data-pp="esp-nuevo">${ICO.mas}Esporádico</button></div></div>`;
  }
  // its boxes on the Mac: delivered or not, a step of ⌘Z; its only invoice paid today by transfer (in cash, in its payments). Both with
  // «Deshacer», and its card stays a moment where it was
  const espIrse = () => { if (!st.on || !page) return; if (ocupada()) pendiente = true; else pintar(); };
  const espAhora = id => { const e = TK.get(id); return e ? espFicha(e, I().hoy()) : null; };
  // visto, the delivery its box was showing: if it isn't that any more (another device's, not drawn yet), it only shows what there is
  async function entregaMarcar(id, cli, visto) {
    const X = I(), r = TK.get(id), hoy = X.hoy(); if (!r || !senVale(r) || !puede()) return false;
    const antes = senDe(r, hoy).v; if (visto != null && visto !== antes) { pintar(); if (CARD && CARD.id === id) pintarCard(true); return false; }
    const f = cli && espAhora(cli); if (f) espQueda(f, espIrse);
    const x = await entregar(id, { entregada: antes ? '' : hoy }); if (x.error) { X.toast(x.error === SEN_ANTES ? x.error : 'No se pudo guardar la entrega.'); pintar(); return false; }
    const paso = H.u[H.u.length - 1]; pintar(); if (CARD && CARD.id === id) pintarCard(true);
    X.toast(`${antes ? 'Sin entregar' : 'Entregada'} · ${r.txt || 'Sesión'}`, { action: 'Deshacer', ms: 6000, key: 'pp-sen', onAction: async () => { if (H.u[H.u.length - 1] === paso) { await deshacer(false); if (st.on) pintar(); if (CARD && CARD.id === id) pintarCard(true); } } });
    return true;
  }
  // an invoice paid today, by transfer, with «Deshacer»: one function for whoever marks it (a sporadic client's card, «Por cobrar» and,
  // later, the search: D-911). A sporadic client's card stays a moment where it was
  async function cobrar(id) {
    const X = I(), C = X.cob, r = C && C.get(id), hoy = X.hoy(); if (!r || r.borrado || r.cobrada || !puede()) return false;
    const f = espAhora(r.cliente), quien = String((cliDe(r.cliente) || {}).name || ''); if (f) espQueda(f, espIrse);
    let n = null; try { n = await C.parche(id, { cobrada: hoy, efectivo: false }); } catch (e) { /* said below */ }
    const ver = () => { if (!st.on) return; if (ocupada()) pendiente = true; else pintar(); };
    if (!n) { X.toast('No se pudo guardar el cobro.'); ver(); return false; }
    ver(); X.toast(`Factura de ${quien} cobrada.`, { action: 'Deshacer', ms: 6000, key: 'pp-esc-' + id, onAction: async () => {
      const y = C.get(id); if (!y || y.borrado || y.cobrada !== hoy || y.efectivo) return;   // changed since: nothing over it
      try { await C.parche(id, { cobrada: '', efectivo: false }); } catch (e) { X.toast('No se pudo deshacer el cobro.'); } ver(); } });
    return true;
  }
  const NADIE = '<p class="pp-orden" role="status">Ningún cliente con este filtro.</p>';
  const segFila = () => `<div class="seg pp-tvs pp-pfn" role="group" aria-label="Clientes por fila">${[1, 2].map(n => `<button type="button" class="${st.fila === n ? 'on' : ''}" data-pp="fila" data-n="${n}" aria-pressed="${st.fila === n}" title="${n} por fila" aria-label="${n} por fila">${n}</button>`).join('')}</div>`;

  // ---------- the page ----------
  // Over everything, the day's date and the four cards (portada.js, D-906). Until that file arrives, their place is already there, empty:
  // nothing moves when they come. If it doesn't arrive, it says so and the rest of the page is as always
  const DIAL = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const fechaDia = d => { const m = MESL[+d.slice(5, 7) - 1]; return `${DIAL[dow(d)]} ${+d.slice(8, 10)}, de ${m.charAt(0).toUpperCase() + m.slice(1)}`; };
  // The page waits for its async scripts to say it has loaded: if by then portada.js hasn't run to its end, it isn't coming. Its own error can
  // go by before anyone is listening (vigia.js, this file)
  const sinPortada = () => !EXT.portada && document.readyState === 'complete' && (window.MESA_CARGA || {}).portada !== 'ok';
  function cabeza(R) {
    const P4 = EXT.portada, mal = sinPortada();
    return `<div class="pp-top"><h1 class="pp-dia">${fechaDia(R.hoy)}</h1>${mal ? '<p class="pt-mal" role="status">No se han cargado las tarjetas de arriba. Recarga la Mesa.</p>'
      : `<div class="pt-fila"${P4 ? '' : ' aria-hidden="true"'}>${P4 ? P4.html(R) : '<div class="pt-t"></div>'.repeat(4)}</div>`}</div>`;
  }
  // Clientes (D-946): a line per client, with its days under the ones of the head when there is one to a row and it has the width; «1 · 2»
  // is the most in a row, never squeezed. Its CSS says it (.pp-clientes is the container)
  const cabDias = hoy => `<span class="clf-cab" aria-hidden="true">${dias7(hoy).map((x, i) => `<span${i ? '' : ' class="hoy"'}>${DS[dow(x.d)]} <b>${+x.d.slice(8)}</b></span>`).join('')}</span>`;
  function clientesHTML(l) {
    if (soloEsp()) return espHTML(l);
    const c = M.campanasUI ? l.map(x => M.campanasUI.bloqueHTML(x.id, x.f.c.name)).join('') : '';
    return `<div class="pp-pc">${l.length ? `<div class="clf-g">${l.map(bloque).join('')}</div>` : NADIE}${c ? `<div class="clf-cs">${c}</div>` : ''}</div>`;
  }
  function pagina(R) {
    const T = cliTodos(R), L = T.filter(x => pasaCF(x, st.cf)).sort(cfOrden);
    const pl = st.plg;
    const nTar = enLista().filter(k => !k.hecha).length, nAv = EXT.portada ? EXT.portada.avisosN(R) : 0;
    const P = [
      { k: 'tareas', t: 'Tareas', n: nTar, cls: 'pp-tareas', extra: () => `<span class="pp-phd">${hhHTML(R.hoy, st.tcli, 'pp')}</span>`, html: () => tareasHTML(R) },   // «Hechas hoy · N» (D-411)
      { k: 'clientes', t: 'Clientes', n: R.filas.length, sinN: true, cls: 'pp-clientes' + (st.fila === 1 && !soloEsp() ? ' una' : ''), extra: () => (st.fila === 1 && L.length && !soloEsp() ? cabDias(R.hoy) : '') + segFila(), tras: () => (T.length ? cfBoton() : ''),
        html: () => (T.length ? clientesHTML(L) : '<div class="pp-pc"><p class="pp-orden">Sin clientes</p></div>') },
      { k: 'avisos', t: 'Avisos', n: nAv }
    ];
    const arriba = P.filter(x => pl[x.k]), izq = P.filter(x => !pl[x.k] && x.k !== 'avisos'), rail = !pl.avisos;
    const cls = !rail ? ' sin-rail' : !izq.length ? ' solo-rail' : '';
    return `<div class="pp-in${cls}">${cabeza(R)}`
      + `<div class="pp-izq">${arriba.length ? `<div class="pp-tabs">${arriba.map(x => `<section class="pp-plg fold" data-panel="${x.k}">${x.k === 'tareas' ? cabTar(x.n, true) : cabPlg(x.k, x.t, x.n, true)}</section>`).join('')}</div>` : ''}`
      + izq.map(x => { const h = x.html(); return `<section class="${x.cls} pp-plg" data-panel="${x.k}"><div class="pp-phr"><span class="pp-phl"><h2 class="pp-ph">${x.k === 'tareas' ? cabTar(x.n, false) : cabPlg(x.k, x.t, x.sinN ? 0 : x.n, false)}</h2>${x.tras ? x.tras() : ''}</span>${x.extra()}</div>${h}</section>`; }).join('') + `</div>`   // its body first: Tareas' may let go of a filter its head counts by (review of lot 3)
      + (rail ? `<aside class="pp-rail"><div class="pp-avisos pp-plg" data-panel="avisos"><div class="pp-phr"><h2 class="pp-ph">${cabPlg('avisos', 'Avisos', 0, false)}</h2></div>${EXT.portada ? EXT.portada.avisos(R) : sinPortada() ? '<p class="pp-orden" role="status">No se han cargado los avisos. Recarga la Mesa.</p>' + (M.nube && M.nube.avisosHTML ? M.nube.avisosHTML() : '') : ''}</div></aside>` : '') + `</div>` + (EXT.portada ? EXT.portada.ventana(R) : '');   // the window of a card, over the page (portada.js, D-916)
  }

  // ---------- drawing: from what was read (sync), and reading again (async) ----------
  let R = null, ultimo = '';
  // «Nueva tarea» reached with Tab (D-614): the Mesa's focus ring on its field until its first key; with the pointer, and while
  // writing, its thin line as always (D-213). The ring is a class of its own (a text field matches :focus-visible with the pointer
  // too), put back after a drawing that keeps the field (morfar copies the classes of the markup)
  let ntab = false, ntabT = 0;
  function ntabQuitar() { if (!ntab) return; ntab = false; document.querySelectorAll('#mesa .pp-nueva.pp-ntab').forEach(n => n.classList.remove('pp-ntab')); }
  function ntabPoner() { if (!ntab) return; const a = document.activeElement, n = a && a.classList && a.classList.contains('pp-nin') && a.closest('.pp-nueva'); if (n) n.classList.add('pp-ntab'); else ntabQuitar(); }
  function pintar(R0) {
    if (!st.on || !page || !D) { if (CARD && CARD.tablero) pintarCard(); return; }   // a session's sheet over the board (D-219)
    R = R0 || calcular(D);
    if (SALEN.size) hhCorta();   // a row folding as it goes (D-411): whole again before the page is drawn in place
    if (st.esp && !espDe(st.esp)) { st.esp = null; ssSet(SS_ESP, null); }   // gone (deleted, passed, another tab): its list
    if (st.camp && EXT.camp && EXT.camp.listo() && !EXT.camp.existe(st.camp)) {   // a campaign gone (eliminated, another tab): where it was opened from, its board too
      const de = st.campDe; if (de && (de.t === 'tablero' || de.t === 'cont')) { salirCamp(false); return; }
      if (EXT.camp.cerrar) EXT.camp.cerrar(); campVuelta();
    }
    const cp = st.camp && EXT.camp && EXT.camp.existe(st.camp) ? st.camp : null;   // a campaign's page, in the page's place (D-392)
    const ep = !cp && st.esp && EXT.ficha && EXT.ficha.pagina ? espDe(st.esp) : null;
    page.classList.toggle('pp-ep-on', !!(ep || cp)); page.classList.toggle('pp-cmp-on', !!cp);
    const html = cp ? EXT.camp.pagina(cp, R, D) : ep ? EXT.ficha.pagina(ep, R) : pagina(R);
    if (html === ultimo && page.firstChild) { [false, true].forEach(pastillaPon); pintarCard(); return; }   // nothing changed: what is open (a dropdown, a caret, a composition) stays; the card follows its record
    ultimo = html;
    // what is being typed survives the drawing: the new task's text, the caret, the focus
    const a = document.activeElement, enPag = a && page.contains(a);
    const clave = enPag ? (a.dataset.cmp && a.dataset.pp === 'campana' ? `[data-pp="campana"][data-cmp="${CSS.escape(a.dataset.cmp)}"]` : a.matches('.clf-b') ? `.clf[data-c="${CSS.escape(a.closest('.clf').dataset.c)}"] .clf-b` : a.dataset.pp ? `[data-pp="${a.dataset.pp}"]${a.dataset.id ? `[data-id="${CSS.escape(a.dataset.id)}"]` : ''}${a.dataset.k ? `[data-k="${CSS.escape(a.dataset.k)}"]` : ''}${a.dataset.c != null ? `[data-c="${CSS.escape(a.dataset.c)}"]` : ''}${a.dataset.v ? `[data-v="${CSS.escape(a.dataset.v)}"]` : ''}${a.dataset.r ? `[data-r="${CSS.escape(a.dataset.r)}"]` : ''}${a.dataset.n ? `[data-n="${CSS.escape(a.dataset.n)}"]` : ''}${a.dataset.p ? `[data-p="${CSS.escape(a.dataset.p)}"]` : ''}` : null) : null;
    const CA = [false, true].map(v => { const i = campoN(v); return { v, txt: i ? i.value : v ? st.nuevaV.txt || '' : '', sel: i && a === i ? [i.selectionStart, i.selectionEnd] : null }; });   // the page's and its window's (D-939)
    const venK = enPag && a.closest('.pt-ven'), venS = venK ? `.pt-ven[data-k="${venK.dataset.k}"] ` : '';   // in a window, its own: the same task may be in the Lista under it (D-938)
    const y = page.scrollTop;
    morfar(page, html, cp && EXT.camp.vivo ? { vivo: EXT.camp.vivo } : ep && EXT.ficha.vivo ? { vivo: EXT.ficha.vivo } : undefined);   // in place: nothing runs its entrance again nor is drawn again (D-223); a sporadic page's name being written stays (D-377)
    if (M.controles && M.controles.mejorar) M.controles.mejorar(page);
    if (ep && EXT.ficha.tras) EXT.ficha.tras(page, ep);   // its calendar (calendario.js)
    if (cp && EXT.camp.tras) EXT.camp.tras(page, cp);   // what is measured once drawn: the timeline's labels, «N más» (D-392)
    for (const c of CA) {
      const n = c.n = campoN(c.v); if (n && c.txt) n.value = c.txt;
      if (n && ES() && ES().enCampo) ES().enCampo(n, { comandos: () => (EXT.sesion && EXT.sesion.nueva ? ['sesion', 'reunion'] : []), alComando: (k, ctx) => comando(k, ctx, 'nueva', c.v) });   // «Reunión» too (D-587)
      clasesN(c.v);
    }
    if (clave) { const b = page.querySelector(venS + clave); if (b) { b.focus({ preventScroll: true }); const c = CA.find(x => x.sel && x.n === b); if (c) b.setSelectionRange(c.sel[0], c.sel[1]); } }
    page.scrollTop = y;
    ntabPoner();   // its ring, if it was reached with Tab (D-614)
    hhColocar();   // «Hechas hoy», under its count (D-411)
    pintarCard();
    if (EXT.portada) EXT.portada.tras(!cp && !ep);   // the wheel of a filter open: under its button, or closed if it isn't there (portada.js)
    if (M.diaVentana && M.diaVentana.alDia) M.diaVentana.alDia();   // a day's window open: its list as the page is now (D-584)
    if (M._in.finanzas) M._in.finanzas.mirar();   // a «Vista cliente» put on or taken off: Finanzas' bar goes or comes back (D-820)
  }
  async function refrescar() {
    if (!st.on || !page) return;
    if (leyendo) { leyendo.otra = true; return leyendo.p; }
    const yo = leyendo = { otra: false, p: null };
    yo.p = (async () => {
      try {
        do {
          yo.otra = false;
          const d = await leer(), X = I();
          D = d;
          // the first time, what is known at once; the thumbnails and the kits' colours follow (a second drawing, only if they change)
          if (!page.firstChild && !notaEnCurso()) pintar();
          const r0 = calcular(D), quiero = d.CL.map(c => c.foto).filter(Boolean);
          for (const x of r0.items) if (x.tipo === 'post' && x.s.photos && x.s.photos[0]) quiero.push(x.s.photos[0]);   // the thumbnails in sight, never their photos
          const falta = [...new Set(quiero)].filter(id => !(M.files[id] && M.files[id].thumbUrl));
          await Promise.all([Promise.all(d.CL.map(c => kitColor(c.id, d))), falta.length ? X.loadThumbs(falta).catch(() => {}) : null]);
        } while (yo.otra);
        if (ocupada()) pendiente = true; else pintar();   // computed again (a click meanwhile may have changed what is seen); the same page isn't drawn again
      } finally { if (leyendo === yo) leyendo = null; }
    })();
    return yo.p;
  }
  // A piece another tab wrote (varias ventanas, lot 2: D-549): what the page read is put right with it and drawn by its own
  // path; nothing is read here but a thumbnail it lacks. pieza('boards', key, its record | null: it is gone) — the open board is
  // the one the core keeps —; pieza('clients'): as the core has them now. Off until lot 4: only the core's piezas.pintar calls it.
  function pieza(que, k, v) {
    if (!st.on || !page || !D) return false;
    if (leyendo) { leyendo.otra = true; return false; }   // a reading on its way would put back what it read before: it reads again instead
    const { _p: _calc, ...d } = D;             // what was computed from what it read goes with it
    if (que === 'clients') { D = { ...d, CL: I().CL.slice() }; return true; }
    if (que !== 'boards') return false;
    const X = I(), i = D.boards.findIndex(b => b.key === k), b = v && v.month && Array.isArray(v.slots) ? (X.S && X.S.key === k ? X.S : v) : null;
    if (!b && i < 0) return false;
    const l = D.boards.slice();
    if (!b) l.splice(i, 1); else if (i >= 0) l[i] = b; else { l.push(b); l.sort((x, y) => (x.key < y.key ? -1 : x.key > y.key ? 1 : 0)); }   // by key, as they are read
    D = { ...d, boards: l };
    return true;
  }
  function piezasPintar() {
    if (!st.on || !page || !D) return;
    const X = I(), quiero = D.CL.map(c => c.foto).filter(Boolean);
    const r0 = calcular(D);
    for (const x of r0.items) if (x.tipo === 'post' && x.s.photos && x.s.photos[0]) quiero.push(x.s.photos[0]);
    const falta = [...new Set(quiero)].filter(id => !(M.files[id] && M.files[id].thumbUrl));
    const ya = () => { if (!st.on || !page) return; if (ocupada()) pendiente = true; else pintar(); };
    if (falta.length) X.loadThumbs(falta).catch(() => {}).then(ya); else ya();
  }
  let pendiente = false, componiendo = false;  // a drawing put off while something is being written or chosen
  const notaEnCurso = () => !!(CARD && CARD.ed && enCard(document.activeElement));   // writing in the card (D-182)
  const ocupada = () => notaEnCurso() || componiendo || !!st.arr || !!DQ || !!(st.esp && EXT.ficha && EXT.ficha.ocupada && EXT.ficha.ocupada()) || !!(st.camp && EXT.camp && EXT.camp.ocupada && EXT.camp.ocupada()) || !!menu || !!(ES() && ES().menuAbierto()) || !!(M.controles && M.controles.abierto && M.controles.abierto() && page && page.contains(M.controles.abierto().de));
  // a drawing put off is done as soon as what held it closes (a control, the menu, a composition, a note left)
  const retomar = () => { if (pendiente && st.on) setTimeout(() => { if (pendiente && st.on && !ocupada()) { pendiente = false; pintar(); } }, 0); };

  // ---------- opening and closing ----------
  function colocar() {                         // the page after the header; the logo is its button (not in «Vista cliente»)
    const X = I(), root = X && X.root && X.root(); if (!root || !X.shellReady()) return;
    const ab = root.querySelector('.appbar'); if (!ab) return;
    if (!page) { page = document.createElement('section'); page.className = 'pp'; page.hidden = true; page.setAttribute('aria-label', 'Página personal'); }
    if (page.parentNode !== root) ab.after(page);
    let b = ab.querySelector('.brand');
    if (b && b.tagName !== 'BUTTON') { const n = document.createElement('button'); n.type = 'button'; n.className = 'brand pp-logo'; n.innerHTML = b.innerHTML; n.dataset.pp = 'logo'; b.replaceWith(n); b = n; }
    if (b) { const cli = root.classList.contains('client'); if (cli) { b.removeAttribute('title'); b.removeAttribute('aria-label'); b.tabIndex = -1; } else { b.title = X.AYUDA_LOGO || 'Página personal'; b.setAttribute('aria-label', 'Página personal'); b.tabIndex = 0; } if (st.on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }   // its title, the right click's copies too (D-263)
  }
  function abrir(o = {}) {
    const X = I(), root = X && X.root && X.root(); if (!root || !X.shellReady() || root.classList.contains('client')) return false;
    if (M.libre && M.libre.abierto && M.libre.abierto()) return false;   // the editor covers the mesa: it is closed with its own buttons
    if (M.diseno && M.diseno.abierto && M.diseno.abierto()) return false;
    if (!st.on) { st.nHechas = false; st.hh = null; }   // «Hechas», folded at each visit (D-385); «Hechas hoy», closed (D-411)
    const det = root.querySelector('.detail'); if (det && !det.hidden && X.closeDetail) X.closeDetail();
    if (CARD && CARD.tablero) cerrarCard();    // a session's sheet over the board (D-219)
    // each visit starts the same (D-180): Clientes and Avisos open, the tasks out of Avisos, no figure chosen; Tareas as this tab
    // left it, folded in a new tab (D-225)
    const tg = ssGet(SS_TAREAS);
    st.plg = { ...PLG0, tareas: tg === '0' ? false : tg === '1' ? true : PLG0.tareas }; st.avTareas = false; st.avf = ''; st.avn = false; st.hq = 'todo'; st.abiertos.clear();
    st.cf = cfLeer(ssGet(SS_CF));   // as this tab left it; a new one, the monthly ones at work
    st.esp = o.recarga ? ssGet(SS_ESP) || null : null; if (!st.esp) ssSet(SS_ESP, null);   // reloaded with a sporadic client's page open: back to it
    st.camp = null; st.campDe = null; st.campVc = null;   // a campaign open when it was reloaded (D-392): back to it, with where it came from, in Kevin's view (D-393)
    if (o.recarga) { try { const c = JSON.parse(ssGet(SS_CAMP) || 'null'); if (c && typeof c.id === 'string') { st.camp = c.id; st.campDe = c.de && typeof c.de === 'object' ? c.de : null; } } catch (e) { /* */ } }
    if (!st.camp) ssSet(SS_CAMP, null);
    st.on = true; ssSet(SS_CLI, null);
    root.classList.add('pp-on'); colocar(); page.hidden = false; page.scrollTop = 0;
    if (D) pintar();
    refrescar();
    return true;
  }
  function cerrar() {
    const X = I(), root = X && X.root && X.root();
    if (!st.on) return;
    st.on = false; ssSet(SS_CLI, '1'); st.esp = null; st.espVc = null; ssSet(SS_ESP, null); st.camp = null; st.campDe = null; st.campVc = null; ssSet(SS_CAMP, null); if (EXT.camp && EXT.camp.cerrar) EXT.camp.cerrar(); cerrarMenu(); cerrarDQ(false); if (EXT.portada) EXT.portada.cerrar(); if (CARD) { if (CARD.ed) guardarCard(); quitarCard(); }
    if (root) root.classList.remove('pp-on');
    if (page) { page.hidden = true; page.innerHTML = ''; page.classList.remove('pp-ep-on', 'pp-cmp-on'); }   // its sporadic page's class never outlives it (D-377: its display beat [hidden])
    colocar();
    if (X && X.renderBar && X.S) { try { X.render(); } catch (e) { /* */ } }   // the board, as it is now
    if (X && X.vencRevisar) X.vencRevisar(false).catch(() => {});
  }
  // a board opened from the page: if it can't open (a photo upload running, a board gone), the page comes back as it was
  const falloDe = r => typeof r === 'string' ? r : r && r.error ? String(r.error) : null;
  function volver(f) {
    const X = I(), root = X.root(); st.on = true; ssSet(SS_CLI, null);
    root.classList.add('pp-on'); page.hidden = false; ultimo = ''; colocar(); pintar();
    X.toast('No se pudo abrir: ' + f);
  }
  // navigation (D-553): in «mira» it opens without the turn; a mesa without ir (none, today) opens as always
  const irOpen = (k, o) => (I().ir ? I().ir.open(k, o) : M.open(k, o)), irCliente = id => (I().ir ? I().ir.openClient(id) : M.openClient(id));
  async function abrirTablero(f) { let r; cerrar(); try { r = await f(); } catch (e) { r = String((e && e.message) || e); } const x = falloDe(r); if (x) volver(x); return !x; }
  async function abrirPost(key, slotId) {      // a notice: its board, with its post's window open
    const X = I();
    if (X.S && X.S.key === key) cerrar(); else if (!(await abrirTablero(() => irOpen(key)))) return;
    if (slotId && I().S && I().S.slots.some(s => s.id === slotId)) I().openDetail(slotId, 0);
  }
  async function abrirCliente(cid, key) {      // a client's block: its board in the month seen (if it has one), else as a tab does
    const X = I();
    if (key) { if (X.S && X.S.key === key) cerrar(); else await abrirTablero(() => irOpen(key)); return; }
    if (X.curClient === cid && (X.S || (X.contCli && X.contCli() === cid))) cerrar(); else await abrirTablero(() => irCliente(cid));   // also its page, of a client of «Solo contenido» (D-312)
  }

  // ---------- the iPhone's list of tasks (D-267) ----------
  // What is left to do (also what went past) and what was done today, then what has no date and the notes: each with its group
  // by the same rules as the page's Lista (a session counts to its last day, D-218); the phone only draws it
  // one row as the iPhone draws it (the core's rule, the Mac's too, D-371): a task, a session or a note
  function itemMovil(k, hoy) {
    const venc = !k.hecha && !!k.fecha && ultDia(k) < hoy, g = grupoT(k, hoy), n = (k.subtareas || []).length;
    return { id: k.id, tipo: k.tipo, reunion: k.tipo === 'sesion' && esReunion(k), txt: String(k.txt || ''), fecha: k.fecha || null, hora: (k.tipo === 'sesion' || k.tipo === 'tarea') && k.fecha ? k.hora || '' : '', fin: k.fecha ? ultDia(k) : null,   // reunion: a meeting, its own drawing in the phone's Tareas too (D-382)
      clientes: clis(k).filter(cliOk), ...(esPersonal(k) ? { personal: true } : {}), hecha: k.hecha || null, venc, grupo: g, marca: marcaT(k, hoy), detalles: String(k.detalles || ''), subtareas: n ? { n, hechas: k.subtareas.filter(x => x.hecha).length } : null,
      fotos: k.tipo === 'nota' ? 0 : (k.fotos || []).length, creada: k.creada || null, rango: rangoT(k) };   // a note keeps a task's photos without showing them (D-413); rango: a task's days, «4 – 6 dic» (D-590)
  }
  const ORD_MV = { pasado: 0, hoy: 1, man: 2, despues: 3, sinfecha: 4 };
  const ordenMovil = (a, b) => ORD_MV[a.grupo] - ORD_MV[b.grupo] || String(a.fecha || '').localeCompare(String(b.fecha || '')) || String(a.hora).localeCompare(String(b.hora)) || (a.tipo === 'nota') - (b.tipo === 'nota') || String(a.creada || '').localeCompare(String(b.creada || ''));
  function listaMovil() {
    const X = I(), hoy = X.hoy(), venc = k => !k.hecha && !!k.fecha && ultDia(k) < hoy;
    const l = [...enLista().filter(k => venc(k) || !k.hecha), ...notas()];   // what was done today, apart (hechasHoy, D-411)
    return l.map(k => itemMovil(k, hoy)).sort(ordenMovil);
  }
  // «Hechas hoy · N» of the iPhone's Tareas (D-411): the tasks and sessions done today, the latest first
  const hechasHoyMovil = () => { const hoy = I().hoy(); return hechasHoy(hoy).map(k => itemMovil(k, hoy)); };
  // the notes without a page of their own (D-761), as the iPhone's items: with their client, the oldest first
  const notasSueltas = () => { const hoy = I().hoy(); return sueltas().map(k => itemMovil(k, hoy)); };
  // the notes with their client, and those done apart, the newest first (D-385); the iPhone no longer draws them (D-766)
  const notasMovil = () => { const hoy = I().hoy(); return { notas: notas().map(k => itemMovil(k, hoy)), hechas: notasHechas().map(k => itemMovil(k, hoy)) }; };
  // ---------- the iPhone's Tareas in three parts (D-762 to D-766): Hoy · Esta semana · Sin fecha ----------
  // One rule for everything: where a day lives (parteDe), the day something is born with in each part (fechaDe), and what each part
  // draws (repartir): its groups in order, its rows in order, its count (without what is done) and, on the right of each row, its when.
  // Something of several days counts once: from the day it starts until its last one it lives in Hoy, never in two parts
  const PARTES = [['hoy', 'Hoy', 'Tareas de hoy'], ['semana', 'Esta semana', 'Tareas de la semana'], ['sinfecha', 'Sin fecha', 'Tareas sin fecha']];
  const parteDe = (fecha, hoy) => !fecha ? 'sinfecha' : fecha <= hoy ? 'hoy' : 'semana';
  const fechaDe = (parte, hoy) => parte === 'hoy' ? hoy : parte === 'semana' ? addD(hoy, 1) : '';
  // l: rows as itemMovil gives them (the phone puts what is being saved on top); hechas: those of «Hechas hoy», the latest first
  function repartir(l, hechas, hoy) {
    const diaT = d => `${DS[dow(d)]} ${+d.slice(8, 10)}`, S7 = addD(hoy, 7), S1 = addD(hoy, 1);
    const g = { pasado: [], hoy: [], dias: new Map(), luego: [], sinfecha: [] };
    for (const x0 of l) {
      const f = x0.fecha || '', fin = x0.fin && x0.fin > f ? x0.fin : f, varios = fin > f;
      const x = { ...x0, fin: f ? fin : null, marca: x0.hecha ? '' : marcaT({ tipo: x0.tipo, fecha: f, fin: varios ? { fecha: fin } : null }, hoy), dias: varios ? rangoT({ tipo: 'tarea', fecha: f, fin: { fecha: fin } }) : '', dcha: '', roja: false };
      const h = f < hoy ? '' : x.hora || '';   // the hour is its first day's: from the second one on, it isn't today's
      x.orden = h;
      if (!f) g.sinfecha.push(x);
      else if (fin < hoy) { x.dcha = haceD(fin, hoy); x.roja = true; g.pasado.push(x); }
      else if (f <= hoy) { x.dcha = h; g.hoy.push(x); }
      else if (f <= S7) { x.dcha = h; if (!g.dias.has(f)) g.dias.set(f, []); g.dias.get(f).push(x); }
      else { x.dcha = nb(DS[dow(f)] + ' ' + corto(f) + (difD(hoy, f) > 330 ? ' ' + f.slice(0, 4) : '')) + (h ? ', ' + h : ''); g.luego.push(x); }   // its year, only when that day could be taken for the one just gone
    }
    const creada = (a, b) => String(a.creada || '').localeCompare(String(b.creada || ''));
    const enDia = (a, b) => (a.orden ? 0 : 1) - (b.orden ? 0 : 1) || a.orden.localeCompare(b.orden) || creada(a, b);   // first what has an hour, in order; then the rest
    g.pasado.sort((a, b) => a.fin.localeCompare(b.fin) || a.fecha.localeCompare(b.fecha) || String(a.hora || '').localeCompare(String(b.hora || '')) || creada(a, b));
    g.hoy.sort(enDia); g.dias.forEach(x => x.sort(enDia)); g.luego.sort((a, b) => a.fecha.localeCompare(b.fecha) || enDia(a, b)); g.sinfecha.sort(creada);
    const n = x => x.filter(k => !k.hecha).length, grupo = (k, t, filas, o) => ({ k, t, filas, n: n(filas), ...o });
    const partes = {
      hoy: [grupo('pasado', 'Se ha pasado', g.pasado, { roja: true }), grupo('hoy', 'Hoy', g.hoy), { ...grupo('hechas', 'Hechas hoy', hechas || []), n: (hechas || []).filter(k => k.hecha).length }],
      semana: [...[...g.dias.keys()].sort().map(d => grupo(d, (d === S1 ? 'Mañana, ' : '') + nb(d === S1 ? diaT(d) : diaT(d).replace(/^./, c => c.toUpperCase())), g.dias.get(d))), grupo('luego', 'Más adelante', g.luego)],
      sinfecha: [grupo('sinfecha', '', g.sinfecha)]
    };
    return Object.fromEntries(PARTES.map(([k]) => [k, { n: partes[k].reduce((s, x) => s + (x.k === 'hechas' ? 0 : x.n), 0), grupos: partes[k].filter(x => x.filas.length) }]));
  }
  // a sporadic client's page, from one place (D-386): the Mac's (sesiones.js) and the iPhone's draw what this gives. Its agenda
  // (Próximas, by time · Sin fecha · Pasadas, the latest first), its tasks, its notes and the done ones, and its payments: what
  // was paid and what is left, and its invoices newest first. Records as kept: the Mac draws them, the iPhone copies them
  function espDatos(id) {
    const e = TK.get(id); if (!e || e.tipo !== 'esporadico' || e.pasado || e._b) return null;
    const hoy = I().hoy(), t = k => (k.fecha || '') + ' ' + (k.hora || ''), ss = sesiones().filter(k => conCli(k, id));
    const C = I().cob, vv = C && C.vivos ? C.vivos(id) : [], suma = l => Math.round(l.reduce((n, r) => n + (+r.importe || 0), 0) * 100) / 100;
    return { e, hoy,
      agenda: { proximas: ss.filter(k => k.fecha && ultDia(k) >= hoy).sort((a, b) => t(a).localeCompare(t(b))), sinFecha: ss.filter(k => !k.fecha), pasadas: ss.filter(k => k.fecha && ultDia(k) < hoy).sort((a, b) => t(b).localeCompare(t(a))) },
      tareas: tareas().filter(k => conCli(k, id) && (!k.hecha || hechaHoy(k, hoy))), notas: notas().filter(k => k.cliente === id), hechas: notasHechas().filter(k => k.cliente === id),   // its tasks as the Mac's list shows them: to do, and done today (review of lot 3)
      cobros: { n: vv.length, cobrado: suma(vv.filter(r => r.cobrada)), pendiente: suma(vv.filter(r => !r.cobrada)), mal: !C || !!(C.mal && C.mal()), facturas: C && C.orden ? vv.slice().sort(C.orden) : vv } };
  }
  // the sporadic clients for the iPhone's «Clientes» (D-386), each with its next appointment; their cards, those of espGrupos (D-786)
  function espsMovil() {
    const hoy = I().hoy();
    return esps().map(e => {
      const sig = espProxima(e.id, hoy);
      return { id: e.id, nombre: String(e.txt || ''), estado: estDe(e), proxima: sig ? { id: sig.id, txt: String(sig.txt || ''), fecha: sig.fecha, hora: sig.hora || '', reunion: esReunion(sig), tramo: tramo(sig) } : null };
    });
  }
  // the same page for the iPhone: plain copies, each appointment with its span written (tramo) and each invoice with its name,
  // amount and state as the Mac's table says them (the core's cob)
  function espMovil(id) {
    const d = espDatos(id); if (!d) return null;
    const C = I().cob, h = d.hoy, ses = k => ({ id: k.id, txt: String(k.txt || ''), fecha: k.fecha || null, hora: k.hora || '', reunion: esReunion(k), tramo: k.fecha ? tramo(k) : '' });
    return { id, nombre: String(d.e.txt || ''), estado: estDe(d.e), motivo: estDe(d.e) === 'cancelado' ? String(d.e.motivo || '') : '', desde: d.e.creada || null, desdeTxt: espDesde(d.e), hoy: h,   // its state (D-642)
      agenda: { proximas: d.agenda.proximas.map(ses), sinFecha: d.agenda.sinFecha.map(ses), pasadas: d.agenda.pasadas.map(ses) },
      tareas: d.tareas.filter(k => !hechaHoy(k, h)).map(k => itemMovil(k, h)).sort(ordenMovil), hechasHoy: d.tareas.filter(k => hechaHoy(k, h)).sort((a, b) => String(b.hecha).localeCompare(String(a.hecha))).map(k => itemMovil(k, h)),   // what it did today, apart (D-411)
      notas: d.notas.map(k => itemMovil(k, h)), hechas: d.hechas.map(k => itemMovil(k, h)),
      cobros: { n: d.cobros.n, mal: d.cobros.mal, cobrado: C ? C.eur(d.cobros.cobrado) : '', pendiente: C ? C.eur(d.cobros.pendiente) : '', hayPendiente: d.cobros.pendiente > 0,
        // each invoice with the words of its table (cobros.js)
        facturas: C ? d.cobros.facturas.map(r => { const s = C.estado(r, h); return { id: r.id, nombre: C.nombre(r, h), factura: r.factura || '', importe: C.impTxt(r), estado: s.k, dias: s.dias || 0, estadoTxt: s.k === 'cobrada' ? 'Cobrada' : s.k === 'retrasada' ? `Retrasada ${s.dias} día${s.dias === 1 ? '' : 's'}` : s.k === 'pendiente' ? 'Pendiente' : 'Sin emitir' }; }) : [] } };
  }

  // ---------- tasks: saved at once, a step of their own ⌘Z (D-180) ----------
  const H = { u: [], r: [] };                  // steps: [{id, antes, despues}]
  const hondo = o => JSON.parse(JSON.stringify(o));   // a session's part and the list of material: plain data, copied whole (D-206)
  const copia = r => r ? { ...r, ...(r.fotos ? { fotos: r.fotos.slice() } : {}), ...(r.subtareas ? { subtareas: r.subtareas.map(x => ({ ...x })) } : {}), ...(r.sesion ? { sesion: hondo(r.sesion) } : {}), ...(r.lista ? { lista: hondo(r.lista) } : {}), ...(Array.isArray(r.clientes) ? { clientes: r.clientes.slice() } : {}), ...(r.fin ? { fin: { ...r.fin } } : {}), ...(r.entrega ? { entrega: { ...r.entrega } } : {}) } : null;
  async function escribir(cambios, callado) {           // [{id, despues|null}]; a delivery's move (alm 'entregas', D-373): {fecha}; a campaign (alm 'campanas', D-392): the whole record
    const X = I(), ents = cambios.filter(c => c.alm === 'entregas'), cps = cambios.filter(c => c.alm === 'campanas'), acs = cambios.filter(c => c.alm === 'acuerdos'); cambios = cambios.filter(c => c.alm !== 'entregas' && c.alm !== 'campanas' && c.alm !== 'acuerdos');
    let acBien = true;   // an agreement's date to renegotiate (its «Hecho», D-537): {cliente, renegociar}
    for (const c of acs) { try { await X.cob.acuCambiar(c.cliente, c.id, { renegociar: c.despues.renegociar }); } catch (e) { acBien = false; X.toast('No se pudo guardar el acuerdo: ' + ((e && e.message) || e)); } }
    for (const c of ents) { try { await X.ent.cambiar(c.id, { fecha: c.despues.fecha }); } catch (e) { X.toast('No se pudo mover la entrega: ' + ((e && e.message) || e)); } }
    for (const c of cps) { try { if (c.despues) await X.camp.devolver(c.despues, c.desde); else await X.camp.borrar(c.id); } catch (e) { X.toast('No se pudo guardar la campaña: ' + ((e && e.message) || e)); } }
    if (!cambios.length) return acBien;
    const g = ++gen;
    const antes = new Map(cambios.map(c => [c.id, TK.get(c.id)]));   // what the screen had: back to it if nothing is written (D-681)
    for (const c of cambios) { TOCADA.set(c.id, gen); PEND.set(c.id, c.despues || null); if (c.despues) TK.set(c.id, c.despues); else TK.delete(c.id); }
    let bien = true;
    try { await X.xfer.tx('tareas', 'readwrite', st => { for (const c of cambios) { if (c.despues) st.put(c.despues, c.id); else st.delete(c.id); } }); }   // one transaction: all or nothing (D-681)
    catch (e) {
      bien = false;
      // nothing was written: the screen goes back to what is on disk (D-681), unless a later write took it since; read all, then put back at once
      const mias = cambios.filter(c => TOCADA.get(c.id) === g), ds = await Promise.all(mias.map(c => X.idbGet('tareas', c.id).then(d => ({ d }), () => null)));
      mias.forEach((c, i) => {
        if (TOCADA.get(c.id) !== g) return;
        const d = ds[i] ? ds[i].d : antes.get(c.id);
        if (d) TK.set(c.id, d); else if (CARD && CARD.id === c.id && CARD.borr) TK.set(c.id, CARD.borr); else TK.delete(c.id);   // a new task not made: its draft again
      });
      const cupo = e && (e.name === 'QuotaExceededError' || /quota/i.test(String(e.message)));
      if (!cupo) console.warn('[tareas] no se pudo guardar', e);
      if (!callado) X.toast(cupo ? 'No se pudo guardar el cambio: el navegador no tiene espacio. Quita fotos que ya no uses o termina y sube un mes.' : 'No se pudo guardar el cambio: vuelve a como estaba.');
    }
    finally { for (const c of cambios) if (PEND.get(c.id) === (c.despues || null)) PEND.delete(c.id); }
    if (bien) for (const c of cambios) if (!c.despues) soltarFotos(antes.get(c.id));   // its photos' minis go once it is gone
    if (bc) { try { bc.postMessage({ t: 'tareas' }); } catch (e) { /* */ } }
    avisar();
    return bien;   // the phone needs to know (review of lot 4, point 6); the desk already said it in the toast
  }
  function soltarFotos(r) { for (const f of (r && r.fotos) || []) { const u = MINI.get(f.id); if (u && ![...TK.values()].some(k => k !== r && (k.fotos || []).some(g => g.id === f.id))) { URL.revokeObjectURL(u); MINI.delete(f.id); } } }
  function puede() { const X = I(); return !!X && !X.locked; }
  // a sporadic client's state (D-637): written at once, without a step of ⌘Z (the clients' isn't either: changed again in the same
  // menu); with its date and, cancelled, its motivo. null: no such sporadic client; false: not saved; {antes, igual?}
  async function estadoEsp(id, est, motivo) {
    if (!TK.size) await cargarTK();
    const r = TK.get(id); if (!r || r.tipo !== 'esporadico' || r.pasado) return null;
    const X = I(), antes = X.estado ? X.estado.de(r) : (r.estado || 'activo'), m = est === 'cancelado' ? String(motivo || '').trim() : '';
    if (antes === est && (r.motivo || '') === m && r.estadoAt) return { antes, igual: true };
    if (!puede()) return false;
    const n = copia(r), now = ahoraISO(); n.estado = est; n.estadoAt = now; n.at = now; if (m) n.motivo = m; else delete n.motivo;
    if (!(await escribir([{ id, despues: n }]))) return false;
    if (st.on && page) { if (ocupada()) pendiente = true; else pintar(); }
    return { antes };
  }
  // What Finanzas asked for (the mailbox, D-847): written as any other change, but it is no step of this Mesa's ⌘Z, and the ones there
  // are don't undo it either — each keeps the whole record as it was, so what the request changed goes into both sides of them; a step
  // left with nothing of its own goes. A record made, deleted or given back by it: its old steps go (undoing them would write over it)
  const FH = r => { if (!r.fecha) { delete r.hora; delete r.fin; } else if (r.fin && !(r.fin.fecha > r.fecha)) delete r.fin; return r; };   // no hour nor end without its date, no end before it
  const igualJ = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  const DE_Q = ['cliente', 'clientes', 'personal', 'visible'];   // whose it is, with its eye: one thing in four fields (D-834, D-838), so the four or none
  function pasarA(p, a, d) {                   // a → d, what the request changed, into p (another moment of the same record)
    const deQ = DE_Q.slice(0, 3).some(k => !igualJ(a[k], d[k])); if (deQ) for (const k of DE_Q) if (d[k] === undefined) delete p[k]; else p[k] = hondo(d[k]);
    for (const k of new Set([...Object.keys(a), ...Object.keys(d)])) {
      if ((deQ && DE_Q.includes(k)) || k === 'at' || k === 'fotos' || k === 'subtareas' || igualJ(a[k], d[k])) continue;
      if (d[k] === undefined) delete p[k]; else p[k] = hondo(d[k]);
    }
    const sa = new Map((a.subtareas || []).map(y => [y.id, y])), sd = new Map((d.subtareas || []).map(y => [y.id, y]));
    if (![...sa].some(([i, y]) => !igualJ(y, sd.get(i))) && ![...sd.keys()].some(i => !sa.has(i))) return FH(p);
    const l = (p.subtareas || []).filter(y => !sa.has(y.id) || sd.has(y.id)).map(y => { const u = sa.get(y.id), v = sd.get(y.id); if (!u || !v || igualJ(u, v)) return y; const n = { ...y }; for (const k of new Set([...Object.keys(u), ...Object.keys(v)])) if (!igualJ(u[k], v[k])) { if (v[k] === undefined) delete n[k]; else n[k] = v[k]; } return n; });
    for (const [i, y] of sd) if (!sa.has(i) && !l.some(z => z.id === i)) l.push({ ...y });
    if (l.length) p.subtareas = l; else delete p.subtareas;
    return FH(p);
  }
  const sinAt = r => { if (!r) return null; const { at, fotos, ...x } = r; return JSON.stringify(Object.keys(x).sort().map(k => [k, x[k]])) + JSON.stringify((fotos || []).map(f => f.id)); };
  function ajustarH(id, a, d) {
    for (const L of [H.u, H.r]) for (let i = L.length - 1; i >= 0; i--) {
      const paso = L[i];
      for (let j = paso.length - 1; j >= 0; j--) {
        const q = paso[j]; if (q.id !== id || q.alm) continue;
        if (a && d) { if (q.antes) q.antes = pasarA(copia(q.antes), a, d); if (q.despues) q.despues = pasarA(copia(q.despues), a, d); if (sinAt(q.antes) !== sinAt(q.despues)) continue; }
        paso.splice(j, 1);
      }
      if (!paso.length) L.splice(i, 1); else if (paso.junta) paso.junta = null;   // what is typed next is another step
    }
  }
  async function hacerFuera(cambios) {
    if (!puede() || !cambios.length) return false;
    const antes = cambios.map(c => copia(TK.get(c.id) || null));
    if (!(await escribir(cambios.map(c => ({ id: c.id, despues: c.despues })), true))) return false;   // not kept: nothing is said here (Kevin did nothing), the request waits
    cambios.forEach((c, i) => ajustarH(c.id, antes[i], c.despues));
    if (st.on && page) { if (ocupada()) pendiente = true; else pintar(); }
    if (CARD && cambios.some(c => c.id === CARD.id)) pintarCard();
    if (M.web && M.web.tocado) M.web.tocado();
    return true;
  }
  // what Kevin has in his hands: a request over it waits until he lets it go (D-847). Its card being written, its drag, a field of it
  // with the caret or one of its controls open
  function enMano(id) {
    if (CARD && CARD.id === id && (CARD.ed || CARD.subPend)) return true;
    if (st.arr && st.arr.id === id) return true;
    const suyo = el => !!(el && el.closest && el.closest(`[data-id="${CSS.escape(id)}"]`)), f = document.activeElement;
    if (f && f.matches && f.matches('input:not([type="checkbox"]):not([type="button"]), textarea, select, [contenteditable]') && suyo(f)) return true;
    const c = M.controles && M.controles.abierto && M.controles.abierto(); return !!(c && suyo(c.de));
  }
  async function hacer(cambios, junta, cli, fuera) {   // fuera: asked from Finanzas (D-847) · cli: where it was done (the board's ⌘Z reaches it there, D-373): given, or a sheet's over a board       // cambios: [{id, despues}]; antes are taken here
    if (fuera) return hacerFuera(cambios);
    if (!puede() || !cambios.length) return false;
    const paso = cambios.map(c => ({ id: c.id, antes: copia(TK.get(c.id) || null), despues: c.despues ? copia(c.despues) : null }));
    const u = H.u[H.u.length - 1], r0 = H.r, mios = [];   // mios: what this call put in ⌘Z ({x, d, prev?}), to take only that back (D-681)
    let st = paso, sacado = null;
    if (junta && u && u.junta === junta && Date.now() - u.t < 2000) { st = u; paso.forEach(p => { const q = u.find(x => x.id === p.id); if (q) { mios.push({ x: q, d: p.despues, prev: q.despues, cambio: true }); q.despues = p.despues; } else { u.push(p); mios.push({ x: p, d: p.despues }); } }); u.t = Date.now(); u.n = zN(); }
    else { paso.junta = junta || null; paso.t = Date.now(); paso.n = zN(); paso.cli = cli !== undefined ? cli : (CARD && CARD.tablero && CARD.cli) || null; H.u.push(paso); if (H.u.length > 60) sacado = H.u.shift(); paso.forEach(p => mios.push({ x: p, d: p.despues })); }
    H.r = []; const rN = H.r;
    const bien = await escribir(paso.map(p => ({ id: p.id, despues: p.despues })));   // false if IndexedDB failed
    if (!bien) {   // not written: no step of ⌘Z (D-681); only what it put, unless written over since (reviews 4 and second 7)
      for (const m of mios) { if (m.x.despues !== m.d) continue; if (m.cambio) m.x.despues = m.prev; else { const i = st.indexOf(m.x); if (i >= 0) st.splice(i, 1); } }
      if (!st.length) { const i = H.u.lastIndexOf(st); if (i >= 0) { H.u.splice(i, 1); if (sacado && H.u.length < 60) H.u.unshift(sacado); } }
      if (H.r === rN && !rN.length) H.r = r0;
    }
    return bien;
  }
  async function deshacer(re, sinCard) {        // sinCard: the card being written in stays as it is (a «/» command undone, D-204)
    if (!puede()) return false;
    const de = re ? H.r : H.u, a = re ? H.u : H.r, paso = de.pop(); if (!paso) return false;
    const n0 = paso.n, ut0 = paso.ut;
    if (re) paso.n = zN(); else paso.ut = zN();   // its place in the order shared with the board's steps (D-373)
    a.push(paso);
    if (!(await escribir(paso.map(p => ({ id: p.id, alm: p.alm, despues: p.alm ? p[re ? 'despues' : 'antes'] : copia(re ? p.despues : p.antes), ...(p.alm === 'campanas' ? { desde: p[re ? 'antes' : 'despues'] } : {}), ...(p.alm === 'acuerdos' ? { cliente: p.cliente } : {}) }))))) { a.pop(); de.push(paso); paso.n = n0; paso.ut = ut0; return false; }   // a campaign: only what the step changed (M3 of lot 4's review); not written, the step stays where it was (D-681)
    pintar(); if (!sinCard) pintarCard(true);
    if (CARD && CARD.nace) avisoNace(CARD.id, CARD);   // «Personal» undone in the card where it was made: its aviso goes with it, and comes back with ⇧⌘Z (D-876)
    if (M.web && M.web.tocado) M.web.tocado();   // a session or a delivery back where it was: what its web shows is read again (D-373)
    return true;
  }
  const zN = () => { const X = I(); return X && X.zN ? X.zN() : Date.now(); };
  // a campaign changed (D-392): written, and a step of ⌘Z with the record before and after; junta: steps of the same gesture within 2 s
  // are one (writing a name). Never reached from a board (its cli is none, A55-32)
  async function hacerCamp(id, antes, despues, junta) {
    if (!puede()) return false;
    const u = H.u[H.u.length - 1];
    if (junta && u && u.junta === junta && Date.now() - u.t < 2000 && u.length === 1 && u[0].id === id && u[0].alm === 'campanas') { u[0].despues = despues ? hondo(despues) : null; u.t = Date.now(); u.n = zN(); }
    else { const paso = [{ id, alm: 'campanas', antes: antes ? hondo(antes) : null, despues: despues ? hondo(despues) : null }]; paso.junta = junta || null; paso.t = Date.now(); paso.n = zN(); paso.cli = null; H.u.push(paso); if (H.u.length > 60) H.u.shift(); }
    H.r = [];
    return true;
  }
  // moved in a calendar (D-373): a task to that day; a session or a meeting by as many days as it was dragged from the day it was
  // grabbed by (one shown elsewhere, today's overdue, to that day), whole and with its time; a delivery, its deadline. A step each
  async function mover(id, dia, desde, cli) {   // cli: the client of the calendar it was moved in (the board's ⌘Z reaches it there)
    if (!puede() || !/^\d{4}-\d{2}-\d{2}$/.test(dia || '')) return null;
    if (!TK.has(id)) await cargarTK();   // made elsewhere (its sheet, another tab, the iPhone) and not read here yet
    const r = TK.get(id); if (!r || r._b || !r.fecha || (r.tipo !== 'tarea' && r.tipo !== 'sesion')) return null;
    const x = copia(r), de = conFin(r) && desde && enTramo(r, desde) ? desde : r.fecha, f = addD(r.fecha, difD(de, dia));   // a task of several days too, whole (D-590)
    if (f === r.fecha) return null;
    moverInicio(x, f); x.at = ahoraISO();
    const ok = await hacer([{ id, despues: x }], undefined, cli || null); if (ok && st.on) pintar();
    return ok ? copia(x) : null;
  }
  async function moverEnt(id, dia, cli) {
    const X = I(), r = X && X.ent && X.ent.get(id); if (!puede() || !r || r.borrado || !/^\d{4}-\d{2}-\d{2}$/.test(dia || '') || r.fecha === dia) return null;
    const paso = [{ id, alm: 'entregas', antes: { fecha: r.fecha }, despues: { fecha: dia } }]; paso.t = Date.now(); paso.n = zN(); paso.junta = null; paso.cli = cli || null;
    await escribir(paso.map(p => ({ id: p.id, alm: p.alm, despues: p.despues })));
    const r2 = X.ent.get(id); if (!r2 || r2.fecha !== dia) return null;   // not moved: no step
    H.u.push(paso); if (H.u.length > 60) H.u.shift(); H.r = [];
    return r2;
  }
  // «Hecho» of an agreement to renegotiate (D-537), from the right click of its row in Avisos (also ⇧F10): its date to the end of
  // its next paid period (none: empty), a step of ⌘Z; its click still opens «Cobros»
  async function acuHecho(cli, id, tecl) {
    const X = I(), C = X && X.cob; if (!puede() || !C || !C.renegSig) return false;
    await C.leer(); const a = (C.acuerdos(cli) || []).find(x => x.id === id); if (!a || !a.renegociar) return false;
    const sig = C.renegSig(a, X.hoy()), paso = [{ id, alm: 'acuerdos', cliente: cli, antes: { renegociar: a.renegociar }, despues: { renegociar: sig } }];
    paso.t = Date.now(); paso.n = zN(); paso.junta = null; paso.cli = null;
    if (!(await escribir(paso.map(p => ({ id: p.id, alm: p.alm, cliente: p.cliente, despues: p.despues }))))) return false;
    H.u.push(paso); if (H.u.length > 60) H.u.shift(); H.r = [];
    pintar();
    // its row gone with the focus in it (⇧F10): to the first row of Avisos, never lost in the page nor left on the node its row became
    // when drawn again (the menu gives the focus back before it is drawn); never with the mouse (revisión, second round)
    const ae = document.activeElement;
    if (tecl && page && (!ae || ae === document.body || !ae.isConnected || (ae.dataset || {}).acu !== id)) { const f = page.querySelector('.pp-avisos .pp-grupo :is(button.pp-av,.pp-avx[tabindex])'); if (f) f.focus({ preventScroll: true }); else if (ae && ae.blur) ae.blur(); }
    const nom = (cliDe(cli) || {}).name || cli;
    X.toast(`Renegociado · Acuerdo de ${nom}${sig ? ' · ahora el ' + corto(sig) : ''}`, { action: 'Deshacer', ms: 6000, key: 'pp-acu', onAction: async () => { if (H.u[H.u.length - 1] === paso) { await deshacer(false); if (st.on) pintar(); } } });   // as the iPhone says it (revisión)
    return true;
  }
  const menuAcu = (b, tecl) => [['hecho', 'Hecho', () => acuHecho(b.dataset.c, b.dataset.acu, tecl)]];
  // Dragged in the Lista (D-412): the groups are where it goes. «Hoy» or «Mañana», that day, its hour kept; «Más adelante», the day
  // chosen in the date's calendar (cancelled, nothing); «Sin fecha», no date nor hour. A note left in «Sin fecha» (D-761), dropped in
  // any of them, that one too, is a task: the same record changes its kind and keeps its id, client, eye and photos, and nothing
  // written is lost (D-413): its first line is the title, its other lines the details and its checkboxes the subtasks. A step of ⌘Z
  // each. A task doesn't become a note any more (D-760). «Se ha pasado» isn't a place to drop; a session never goes to «Sin fecha»;
  // its own group, nothing
  const ZONAS = ['hoy', 'man', 'despues', 'sinfecha'];
  const zonaDe = (r, hoy) => r.tipo === 'nota' ? 'nota' : !r.fecha ? 'sinfecha' : grupoT(r, hoy);
  function zonaVale(id, dz) {
    const r = TK.get(id); if (!puede() || !r || r._b || !ZONAS.includes(dz) || !/^(tarea|nota|sesion)$/.test(r.tipo) || (r.tipo === 'nota' && r.hecha)) return false;
    if (r.tipo === 'sesion' && dz === 'sinfecha') return false;
    return zonaDe(r, I().hoy()) !== dz;
  }
  const MARCA_L = /^(?:[-•]\s+|\d{1,3}[.)]\s+|\[[xX ]?\]\s+)/;   // a line's mark of the notes' writing (escritura.js)
  // a note's title: its first line written, without its mark; `mas`, whether there is more after it. The one it has as a task
  function tituloN(txt) {
    const L = String(txt || '').split('\n'), i = L.findIndex(t => t.trim()), resto = i < 0 ? [] : L.slice(i + 1);
    return { t: (i < 0 ? '' : L[i].trim().replace(MARCA_L, '').trim()) || 'Nota', resto, mas: resto.some(t => t.trim()) };
  }
  function aTarea(x) {
    const { t, resto } = tituloN(x.txt), CAS = /^\[([xX ]?)\]\s+(.*\S)\s*$/;
    while (resto.length && !resto[resto.length - 1].trim()) resto.pop();
    // its checkboxes without indent are its subtasks, in any block (a list written in groups); the rest, its details
    const subs = resto.filter(t => CAS.test(t)).map(t => { const m = CAS.exec(t); return { id: nuevoId('st'), txt: m[2], ...(m[1].trim() ? { hecha: true } : {}) }; });
    const d = resto.filter(t => !CAS.test(t)).join('\n').replace(/^\s*\n|\s+$/g, '');
    x.tipo = 'tarea'; x.txt = t; delete x.hecha;
    if (d) x.detalles = d; else delete x.detalles;
    if (subs.length) x.subtareas = subs; else delete x.subtareas;
    return x;
  }
  async function aplicarZona(id, dz, f) {
    const r = TK.get(id); if (!r || r._b || !puede()) return null;
    let x = copia(r);
    if (x.tipo === 'nota') aTarea(x);
    if (f) moverInicio(x, f); else moverInicio(x, '', '');
    x.at = ahoraISO();
    const ok = await hacer([{ id, despues: x }]); if (!ok) return null;
    if (st.on) pintar();
    if (M.web && M.web.tocado) M.web.tocado();   // one its sporadic client sees counts as a change not sent to its web
    return copia(x);
  }
  async function soltarZona(id, dz, pt) {
    if (!zonaVale(id, dz)) return null;
    const r = TK.get(id), hoy = I().hoy();
    if (dz !== 'despues') return aplicarZona(id, dz, dz === 'hoy' ? hoy : dz === 'man' ? addD(hoy, 1) : '');
    const z = page && page.querySelector('.pp-tareas [data-dz="despues"]'), r0 = pt ? { left: pt.x, top: pt.y, height: 18 } : z ? z.getBoundingClientRect() : { left: I().anchura.barra() + I().anchura.util() / 2, top: 120, height: 18 };
    pedirFecha(r0, { valor: r.fecha && r.fecha > addD(hoy, 1) ? r.fecha : '' }, v => { if (v) aplicarZona(id, dz, v); });
    return true;
  }
  // the drag starts and ends (calendario.js draws it): the empty groups are drawn while it lasts; in its window (ven) nothing is drawn, and
  // a drawing that comes meanwhile waits
  function zonas(id, ven) {
    const v = id ? { id, ven: !!ven } : null, suya = !!(ven || (st.arr && st.arr.ven)); if (!!st.arr === !!v) return; st.arr = v;
    if (v && !suya) st.hh = null;              // a drag closes «Hechas hoy» (its Esc is the drag's)
    if (st.on && !suya) pintar(); if (!v) retomar();
  }
  const ahoraISO = () => new Date(I().ahora()).toISOString();
  async function nuevaTarea(o = {}) {
    const txt = String(o.txt || '').trim(), tipo = o.tipo === 'nota' ? 'nota' : 'tarea';
    if (!txt && tipo === 'tarea') return null;
    // an id given (the iPhone's operation, D-267): made once — done again, the one already made
    const id0 = typeof o.id === 'string' && /^(tk|nt)[a-z0-9]{6,24}$/.test(o.id) ? o.id : null;
    if (id0 && TK.has(id0)) return copia(TK.get(id0));
    const now = ahoraISO(), r = { id: id0 || nuevoId(tipo === 'nota' ? 'nt' : 'tk'), tipo, txt, creada: now, at: now };
    if (o.fecha && /^\d{4}-\d{2}-\d{2}$/.test(o.fecha) && tipo === 'tarea') { r.fecha = o.fecha; if (/^\d{2}:\d{2}$/.test(o.hora || '')) r.hora = o.hora; }   // its hour, only with a date (D-384)
    // whose: personal, or its clients (only those there are); `cliente`, as always, one (D-834)
    if (o.personal === true && tipo === 'tarea') ponerDe(r, 'personal');
    else { const l = (Array.isArray(o.clientes) && tipo === 'tarea' ? o.clientes : [o.cliente]).filter(c => c && hayCli(c)); if (l.length) ponerDe(r, l); }
    if (Array.isArray(o.fotos) && o.fotos.length && tipo === 'tarea') r.fotos = o.fotos.slice();
    return (await hacer([{ id: r.id, despues: r }], undefined, o.cli, o.fuera)) ? r : null;   // cli: made from a board's day, its ⌘Z reaches it (D-373, review of lot 5)
  }
  // A task closes with its subtasks (D-380), in the one place every change of a task goes through (its checkbox, the card, the
  // iPhone's operation, MESA.personal): when a change of its subtasks leaves them all done, the task is done; a pending one again
  // (unmarked or new) takes a done task back. Marking the task leaves its subtasks as they are, and nothing changes by itself.
  const todasHechas = l => !!(l && l.length) && l.every(y => y.hecha);
  function cierreSubs(r, n) {
    if (n.tipo !== 'tarea' || JSON.stringify(r.subtareas || []) === JSON.stringify(n.subtareas || [])) return n;
    if (!n.hecha && todasHechas(n.subtareas) && !todasHechas(r.subtareas)) n.hecha = ahoraISO();
    else if (n.hecha) { const antes = new Set((r.subtareas || []).filter(y => !y.hecha).map(y => y.id)); if ((n.subtareas || []).some(y => !y.hecha && !antes.has(y.id))) delete n.hecha; }
    return n;
  }
  const cambiar = (id, f, junta, fuera) => { const r = TK.get(id); if (!r) return Promise.resolve(false); const n0 = f(copia(r)); if (!n0) return Promise.resolve(false); const n = cierreSubs(r, n0); n.at = ahoraISO();
    if (r._b) { Object.defineProperty(n, '_b', { value: true, enumerable: false, configurable: true }); TK.set(id, n); return Promise.resolve(true); }   // a new task not made yet (D-203): in memory only
    return hacer([{ id, despues: n }], junta, undefined, fuera); };
  const marcar = (id, v, fuera) => cambiar(id, r => { if (v) r.hecha = ahoraISO(); else delete r.hecha; return r; }, undefined, fuera);
  // the eye of a sporadic client's task or note (D-378): crossed out by default (`visible` absent), open = its client sees it in
  // its web; the ones from before stay hidden (nothing changes by itself)
  const espCli = id => { const e = id && TK.get(id); return !!(e && e.tipo === 'esporadico' && !e.pasado); };
  const ojoTN = (r, cls) => r && !r._b && (r.tipo === 'tarea' || (r.tipo === 'nota' && !r.hecha)) && clis(r).some(espCli) ? `<button type="button" class="ibtn pp-tn-ojo${cls ? ' ' + cls : ''}" data-pp="tn-ojo" data-id="${esc(r.id)}" aria-pressed="${!!r.visible}" title="${r.visible ? 'Lo verá el cliente' : 'Solo para ti'}" aria-label="${r.visible ? 'Lo verá el cliente' : 'Solo para ti'}">${r.visible ? ICO.ojo : ICO.ojoNo}</button>` : '';
  const verTN = id => { const a0 = copia(TK.get(id));   // what it was: its web's notice can put it back (D-420)
    return cambiar(id, x => { if ((x.tipo !== 'tarea' && x.tipo !== 'nota') || esPersonal(x)) return null; if (x.visible) delete x.visible; else x.visible = true; return x; })
      .then(r => { pintar(); if (CARD && CARD.id === id) pintarCard(true); if (M.web && M.web.tocado) M.web.tocado(); if (r && a0 && M.web && M.web.ojo) M.web.ojo(id, a0); return r; }); };
  // the iPhone edits a task or a note field by field (D-272), with the rules of the Mac's card (D-182, D-183): the title (a task's in one
  // line; empty, refused), the date and the client (valid or none), the details (trimmed; empty, none) and each subtask on its own (its id
  // comes with the operation). A note: only its text. Each change, a step of the tasks' ⌘Z. campo(id, campo, sid) is what is there now.
  async function campoTarea(id, campo, sid) {
    await cargarTK(); const r = TK.get(id); if (!r || r._b || !/^(tarea|nota)$/.test(r.tipo)) return { error: 'no existe' };
    if (campo === 'txt') return { v: String(r.txt || '') };
    if (campo === 'fecha') return { v: r.fecha || '' };
    if (campo === 'fin') return { v: r.fecha && ultDia(r) > r.fecha ? r.fin.fecha : '' };   // its last day (D-590), as the core reads it
    if (campo === 'hora') return { v: r.tipo === 'tarea' && r.fecha && /^\d{2}:\d{2}$/.test(r.hora || '') ? r.hora : '' };   // D-837
    // its client: one or none, a text, as always; of several or personal, what it is now (its keys or 'personal'), so that an iPhone that
    // saw another thing asks before writing over it (D-837)
    if (campo === 'cliente') { const q = r.tipo === 'tarea' ? I().deQuien.quien(r) : clis(r); return { v: q === 'personal' || q.length > 1 ? q : q[0] || '' }; }
    if ((campo === 'clientes' || campo === 'personal') && r.tipo === 'tarea') return { v: I().deQuien.quien(r) };
    if (campo === 'detalles') return { v: String(r.detalles || '') };
    if (campo === 'subtarea') { const y = (r.subtareas || []).find(x => x.id === sid); return { v: y ? { txt: String(y.txt || ''), hecha: !!y.hecha } : null }; }
    return { error: 'campo no válido' };
  }
  async function editarTarea(id, campo, v, fuera) {
    if (!puede()) return { error: 'sin turno' };
    await cargarTK(); const r = TK.get(id); if (!r || r._b || !/^(tarea|nota)$/.test(r.tipo)) return { error: 'no existe' };
    const nota = r.tipo === 'nota'; let f = null;
    if (campo === 'txt') { const t = nota ? String(v ?? '').replace(/\s+$/, '') : String(v ?? '').replace(/\s*\n\s*/g, ' ').trim(); if (!t.trim()) return { error: nota ? 'una nota necesita un texto' : 'una tarea necesita un texto' }; f = x => { x.txt = t; return x; }; }
    else if (nota) return { error: 'campo no válido' };
    else if (campo === 'fecha') { if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) return { error: 'fecha no válida' }; f = x => { if (v) moverInicio(x, v); else moverInicio(x, '', ''); return x; }; }   // its hour stays with another day, goes with no date (D-384); its end moves with it, keeping the length, and goes with no date (D-590)
    else if (campo === 'fin') {   // its last day (D-590): a day after its date; its own date (or none) is no end; never before it, never without a date
      if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) return { error: 'fecha no válida' };
      if (v && !r.fecha) return { error: 'sin fecha no hay fin' };
      if (v && v < r.fecha) return { error: 'el fin no puede ser antes del inicio' };
      f = x => { if (v && v > x.fecha) x.fin = { fecha: v }; else delete x.fin; return x; };
    }
    else if (campo === 'hora') {   // its hour, only with a date (D-384, D-837)
      if (v && !/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v))) return { error: 'hora no válida' };
      if (v && !r.fecha) return { error: 'sin fecha no hay hora' };
      f = x => { if (v) x.hora = v; else delete x.hora; return x; };
    }
    else if (campo === 'cliente') { if (v && !cliDe(v)) return { error: 'cliente no válido' }; f = x => (!v && esPersonal(x) ? x : ponerDe(x, v ? [v] : [])); }   // the only one it has from now on; another client: its eye closes (D-378)
    else if (campo === 'clientes') {   // none, one or several, in the order chosen (D-837); one the Mesa no longer knows stays if it was there, as a session's
      const l = I().deQuien.lista(v), ya = clis(r); if (!I().deQuien.vale(v) || l.some(c => !cliDe(c) && !ya.includes(c))) return { error: 'cliente no válido' };
      f = x => ponerDe(x, l);
    }
    else if (campo === 'personal') { if (typeof v !== 'boolean') return { error: 'campo no válido' }; f = x => (v ? ponerDe(x, 'personal') : esPersonal(x) ? ponerDe(x, []) : x); }   // personal: without its clients; no longer personal: work without a client (D-837)
    else if (campo === 'detalles') { const d = String(v ?? '').replace(/^\s*\n|\s+$/g, ''); f = x => { if (d) x.detalles = d; else delete x.detalles; return x; }; }
    else if (campo === 'subtarea') {
      const o = v || {}, sid = o.sid, t = String(o.txt ?? '').trim();
      if (typeof sid !== 'string' || !/^st[a-z0-9]{2,30}$/.test(sid)) return { error: 'subtarea no válida' };
      if ((o.accion === 'nueva' || o.accion === 'texto') && !t) return { error: 'una subtarea necesita un texto' };
      if (o.accion === 'nueva') f = x => { const l = x.subtareas || []; if (!l.some(y => y.id === sid)) x.subtareas = [...l, { id: sid, txt: t, ...(o.hecha ? { hecha: true } : {}) }]; return x; };
      else if (o.accion === 'quitar') f = x => { const l = (x.subtareas || []).filter(y => y.id !== sid); if (l.length) x.subtareas = l; else delete x.subtareas; return x; };
      else if (o.accion === 'hecha') f = x => { const y = (x.subtareas || []).find(z => z.id === sid); if (!y) return null; if (o.hecha) y.hecha = true; else delete y.hecha; return x; };
      else if (o.accion === 'texto') f = x => { const y = (x.subtareas || []).find(z => z.id === sid); if (!y) return null; y.txt = t; return x; };
      else return { error: 'subtarea no válida' };
    } else return { error: 'campo no válido' };
    if (campo === 'subtarea' && (v.accion === 'hecha' || v.accion === 'texto') && !(r.subtareas || []).some(y => y.id === v.sid)) return { error: 'no existe' };
    return (await cambiar(id, f, undefined, fuera)) ? { ok: true } : { error: puede() ? 'no se pudo guardar' : 'sin turno' };
  }
  const borrar = (id, fuera) => TK.has(id) ? hacer([{ id, despues: null }], undefined, undefined, fuera) : Promise.resolve(false);

  // a photo dropped on a task or on «Nueva tarea»: lowered to a JPEG of 1600 px and a thumbnail, never to the tray
  async function rebajar(file) {
    const bm = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const lienzo = (px, q) => { const k = Math.min(1, px / Math.max(bm.width, bm.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bm.width * k)); c.height = Math.max(1, Math.round(bm.height * k)); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); return new Promise((res, rej) => c.toBlob(b => b ? res({ b, w: c.width, h: c.height }) : rej(new Error('sin imagen')), 'image/jpeg', q)); };
    try { const g = await lienzo(FOTO_PX, 0.85), m = await lienzo(MINI_PX, 0.8); return { id: nuevoId('tf'), w: g.w, h: g.h, blob: g.b, mini: m.b }; }
    finally { if (bm.close) bm.close(); }
  }
  const esImagen = f => /^image\/(jpeg|png|webp|heic|heif)$/.test(f.type) || /\.(jpe?g|png|webp|heic)$/i.test(f.name || '');
  function verFoto(id, i0 = 0) {               // the photo big, in the mesa's dialog (Esc, the × or a click outside close it)
    const X = I(), r = TK.get(id); if (!r || !(r.fotos || []).length) return;
    let i = Math.max(0, Math.min(r.fotos.length - 1, +i0 || 0)); const f = r.fotos[i];
    if (!(f.blob instanceof Blob)) { X.toast('Esa foto aún no ha llegado a este ordenador: llega en un momento.'); return; }   // lot 4
    const u = URL.createObjectURL(f.blob);
    X.showDialog('pp-foto', `<button class="x" data-act="close" aria-label="Cerrar">×</button><div class="tvwrap"><img class="tvimg" src="${u}" alt=""></div><div class="tvbar"><span class="tvname"><b>${esc(r.txt)}</b> · ${f.w}×${f.h}${r.fotos.length > 1 ? ` · ${i + 1} de ${r.fotos.length}` : ''}</span></div>`);
    const det = X.root().querySelector('.detail'); det.dataset.ppFoto = id;
    const ir = n => { const j = (i + n + r.fotos.length) % r.fotos.length, g = r.fotos[j], img = det.querySelector('.tvimg'), nm = det.querySelector('.tvname'); if (!img) return; if (!(g.blob instanceof Blob)) { I().toast('Esa foto aún no ha llegado a este ordenador: llega en un momento.'); return; } i = j; URL.revokeObjectURL(img.src); img.src = URL.createObjectURL(g.blob); if (nm) nm.innerHTML = `<b>${esc(r.txt)}</b> · ${g.w}×${g.h} · ${i + 1} de ${r.fotos.length}`; };
    const mo = new MutationObserver(() => { if (det.hidden || det.dataset.dlg !== 'pp-foto') { mo.disconnect(); const img = det.querySelector('.tvimg'); if (img) URL.revokeObjectURL(img.src); URL.revokeObjectURL(u); } });
    mo.observe(det, { attributes: true, attributeFilter: ['hidden', 'data-dlg'] });
    if (r.fotos.length > 1) det.querySelector('.tvwrap').insertAdjacentHTML('beforeend', `<button class="nav prev" data-pp="fnav" data-d="-1" aria-label="Foto anterior">‹</button><button class="nav next" data-pp="fnav" data-d="1" aria-label="Foto siguiente">›</button>`);
    det._ppIr = ir;
  }

  // ---------- a task or a note big (D-182): a click opens it to read, a double click writes in it ----------
  // One card over the page, in the mesa's root (the photo's dialog and the controls' menus go above it). Reading: another click
  // or Esc closes it (a click on it waits what a double click lasts, a click outside closes at once). Writing: what is written
  // goes in on its own; a click outside or Esc goes back to reading. The checkbox and the photos work as in small (D-180).
  const DBL = 300;                             // what a double click lasts
  let CARD = null, ov = null;                  // {id, ed, peq, t0, cierre, de, pd}
  const enCard = el => !!(ov && el && el.nodeType === 1 && ov.contains(el));
  const pocoMov = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const fechaLarga = d => `${DS[dow(d)]} ${+d.slice(8, 10)} ${MES[+d.slice(5, 7) - 1]}${d.slice(0, 4) !== I().hoy().slice(0, 4) ? ' ' + d.slice(0, 4) : ''}`;
  // the icon that widens the card to the whole page under the mesa's header, and brings it back (D-205); top right, in this
  // order and where they exist: the eye, widen and the × (D-209), 32 px buttons with 18 px icons, side by side, as the mesa's ×
  const ampBtn = () => { const a = !!(CARD && CARD.amplia); return `<button type="button" class="ibtn pp-cb pp-amp" data-pp="ampliar" title="${a ? 'Reducir' : 'Ampliar'}" aria-label="${a ? 'Reducir' : 'Ampliar'}" aria-pressed="${a}">${a ? ICO.reducir : ICO.ampliar}</button>`; };
  const botonesCard = (ojo = '', amp = true) => `<span class="pp-cbs">${ojo}${amp ? ampBtn() : ''}<button type="button" class="ibtn pp-cb pp-cx" data-pp="cerrar" title="Cerrar" aria-label="Cerrar">${ICO.x}</button></span>`;
  // whose a task is, in its card (D-871, D-873): read, its clients or «Personal»; writing, the button that opens its window; and one made
  // from a day or with «/tarea» that nobody has said yet, «Personal» and «Trabajo» there, reading too
  function quienHTML(r, ed) {
    if (CARD && CARD.id === r.id && CARD.sinDecir) return `<span class="pp-cmf pp-cqz pp-cq2" role="group" aria-label="¿Personal o trabajo?">${dqDos('pp-cqb', 'c-')}</span>`;
    const cs = clis(r).filter(cliDe), n = cs.map(nombreC).join(' · '), per = esPersonal(r), t = per ? 'Personal' : n || 'Sin cliente';
    if (ed) return `<span class="pp-cmf pp-cqz">${ICO.cliente}<button type="button" class="pp-ccli" data-pp="lcli" data-id="${esc(r.id)}" title="${t}" aria-label="Para quién: ${t}" aria-haspopup="dialog"><span>${t}</span></button></span>`;
    return per ? `<span class="pp-cml pp-cqz" data-pp="lcli">${ICO.cliente}Personal</span>`
      : cs.length ? `<span class="pp-cml pp-cqz" data-pp="lcli">${cs.slice(0, 2).map(c => avatar(c, 'xs')).join('')}${n}</span>` : `<span class="pp-cml pp-cqz vacio" data-pp="lcli">${ICO.cliente}Cliente</span>`;
  }
  function htmlCard(r, ed) {
    const X = I(), ce = ed ? ' contenteditable="plaintext-only" spellcheck="true" role="textbox"' : '', amp = CARD && CARD.amplia ? ' amplia' : '';
    if (r.tipo === 'nota') return `<div class="pp-card nota${ed ? ' ed' : ''}${amp}" role="dialog" aria-modal="true" aria-label="Nota" tabindex="-1">${botonesCard(ojoTN(r, 'pp-cb'))}<div class="pp-cn" data-pp="cn" data-id="${esc(r.id)}"${ce}${ed ? ' aria-multiline="true" aria-label="Nota"' : ''}>${ed ? esc(r.txt) : leerTxt(r.txt, { enlaces: true, cola: 'hueco' })}</div></div>`;
    const venc = !r.hecha && r.fecha && ultDia(r) < X.hoy();   // gone past once its last day passed (D-590)
    const hor = r.fecha && /^\d{2}:\d{2}$/.test(r.hora || '') ? r.hora : '';   // its hour (D-384)
    // its end (D-590): writing, «– Fin» after its date and hour, the same piece as a session's (finHTML); read, «jue 4 dic – sáb 6 dic»
    const fecha = ed ? `<span class="pp-cmf pp-cfh"><input type="date" class="pp-cfecha" data-sin-fecha data-con-hora${hor ? ` data-hora="${esc(hor)}"` : ''} data-id="${esc(r.id)}" value="${esc(r.fecha || '')}" aria-label="Fecha de la tarea"><span class="pp-hsuf">${hor ? '· ' + esc(hor) : ''}</span><span class="pp-cfz">${finHTML(r, 'data-pp')}</span></span>`
      : r.fecha ? `<span class="pp-cml${venc ? ' rojo' : ''}" data-pp="lfecha">${ICO.fecha}${r.fin && r.fin.fecha > r.fecha ? esc(tramo({ fecha: r.fecha, hora: hor, fin: { fecha: r.fin.fecha } }, fechaLarga)) : esc(fechaLarga(r.fecha)) + (hor ? ' · ' + esc(hor) : '')}</span>` : `<span class="pp-cml vacio" data-pp="lfecha">${ICO.fecha}Fecha</span>`;   // read: a click writes and opens its control (D-209)
    const fotos = (r.fotos || []).length ? `<div class="pp-cfo">${r.fotos.map((f, i) => `<button type="button" class="pp-tfo" data-pp="foto" data-id="${esc(r.id)}" data-i="${i}" title="Ver la foto" aria-label="Ver la foto"><img src="${fotosURL(f)}" alt=""></button>`).join('')}</div>` : '';
    return `<div class="pp-card${ed ? ' ed' : ''}${r.hecha ? ' hecha' : ''}${amp}" role="dialog" aria-modal="true" aria-label="Tarea" tabindex="-1">`
      + `<div class="pp-ch"><input type="checkbox" class="pp-ck" data-pp="ck" data-id="${esc(r.id)}"${r.hecha ? ' checked' : ''} aria-label="Hecha"><p class="pp-ct" data-pp="ct" data-id="${esc(r.id)}"${ce}${ed ? ' aria-label="Tarea"' : ''}>${esc(r.txt)}</p>${botonesCard(ojoTN(r, 'pp-cb'))}</div>`
      + `<div class="pp-cm">${fecha}${quienHTML(r, ed)}</div>` + (M.avisosUI && r.fecha && !r.hecha ? `<div class="pp-cm">${M.avisosUI.fila('tar|' + r.id, 'tar', hor ? X.madridISO(r.fecha, hor) : r.fecha, { chip: true })}</div>` : '') + fotos + detSub(r, ed) + `</div>`;   // D-475: its aviso, on its own line under its date (the same height reading and writing, AS5)
  }
  // its details and its subtasks (D-183): the details, one field that takes no room in small when empty; the subtasks, each with
  // its checkbox (also while reading), a thin bar with how many are done, «+ Subtarea» to add one
  // how many are done, at the foot beside «+ Subtarea» (D-380, point 9: over the first one it looked like something above it)
  const csh = (h, n) => `<span class="pp-csh${h === n ? ' todo' : ''}" title="${h} de ${n} hechas">${barraPg(h, n)}<span>${h}/${n}</span></span>`;
  const filaSub = (rid, x, ed) => `<div class="pp-csub${x.hecha ? ' hecha' : ''}" data-sid="${esc(x.id)}"><input type="checkbox" class="pp-ck" data-pp="csck" data-id="${esc(rid)}" data-sid="${esc(x.id)}"${x.hecha ? ' checked' : ''} aria-label="Hecha">`
    + (ed ? `<input type="text" class="pp-cst" data-pp="cst" data-id="${esc(rid)}" data-sid="${esc(x.id)}" value="${esc(x.txt)}" aria-label="Subtarea" autocomplete="off" spellcheck="true"><button type="button" class="pp-csx" data-pp="csx" title="Quitar" aria-label="Quitar la subtarea">${ICO.x}</button>` : `<span>${esc(x.txt)}</span>`) + `</div>`;
  function detSub(r, ed) {
    const dt = String(r.detalles || ''), subs = r.subtareas || [], n = subs.length, h = subs.filter(x => x.hecha).length;
    const det = ed ? `<div class="pp-cd" data-pp="cd" data-id="${esc(r.id)}" contenteditable="plaintext-only" spellcheck="true" role="textbox" aria-multiline="true" aria-label="Detalles" data-ph="Detalles">${esc(dt)}</div>`
      : `<div class="pp-cd${conTxt(dt) ? '' : ' vacio'}">${conTxt(dt) ? leerTxt(dt, { enlaces: true, cola: 'hueco' }) : 'Detalles'}</div>`;
    return det + `<div class="pp-cs"><div class="pp-csl">${subs.map(x => filaSub(r.id, x, ed)).join('')}</div>`
      + `<div class="pp-cspie"><button type="button" class="pp-cmas" data-pp="cmas">${ICO.mas}Subtarea</button>${n ? csh(h, n) : ''}</div></div>`;
  }
  function barraEd() {                         // writing: the bar as the rows are (an empty new one doesn't count yet)
    const cs = ov && ov.querySelector('.pp-cs'); if (!cs) return;
    const fs = [...cs.querySelectorAll('.pp-csub')].filter(f => !f.dataset.nueva || f.querySelector('.pp-cst').value.trim());
    const n = fs.length, h = fs.filter(f => f.querySelector('.pp-ck').checked).length, hd = cs.querySelector('.pp-csh'), pie = cs.querySelector('.pp-cspie');
    if (!n) { if (hd) hd.remove(); return; }
    const t = document.createElement('template'); t.innerHTML = csh(h, n);
    if (hd) hd.replaceWith(t.content.firstChild); else if (pie) pie.append(t.content.firstChild);
  }
  function nuevaSub(tras, o = {}) {            // a new subtask, being written: it goes in once something is written in it
    if (!CARD) return null;
    if (!CARD.ed) editar(true);
    const l = ov && ov.querySelector('.pp-csl'); if (!l) return null;
    const d = document.createElement('div'); d.innerHTML = filaSub(CARD.id, { id: 'nueva', txt: o.txt || '', hecha: !!o.hecha }, true);
    const f = d.firstChild; f.dataset.nueva = '1';
    if (tras) tras.after(f); else l.append(f);
    if (o.foco !== false) { const i = f.querySelector('.pp-cst'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
    return f;
  }
  // «[] » typed in «Detalles»: the line became a subtask, written here (D-183, D-203); ⌘Z right after (before writing in
  // it) takes it away and puts «[] » back in the text
  function casillaASub(o) {
    const f = nuevaSub(null, { txt: o.txt, hecha: o.hecha }); if (!f) return;
    const r = TK.get(CARD.id); CARD.subPend = { f, v: f.querySelector('.pp-cst').value, deshacer: o.deshacer, hecha: (r && r.hecha) || null };   // hecha: as it was, for its ⌘Z (D-380)
    barraEd(); if (o.txt.trim()) guardarCard(false);
    const r2 = TK.get(CARD.id); CARD.subPend.tras = (r2 && r2.hecha) || null;   // as that subtask left it: its ⌘Z gives it back only if nothing changed it since
  }
  function pegarSubs(l) {                      // «[] » lines pasted in «Detalles»: subtasks, after the others
    for (const x of l) if (x.txt.trim()) nuevaSub(null, { txt: x.txt, hecha: x.hecha, foco: false });
    barraEd(); guardarCard(false);
  }
  function deshacerSub() {
    const p = CARD && CARD.subPend; if (!p) return false;
    CARD.subPend = null;
    if (!p.f.isConnected) return false;
    const r0 = TK.get(CARD.id), igual = ((r0 && r0.hecha) || null) === p.tras;   // marked or unmarked by hand since: that stays
    p.f.remove(); barraEd();
    p.deshacer(); guardarCard(false);
    const id = CARD.id; if (!igual) return true;   // the task closed or opened by that subtask goes back as it was, in the same step of ⌘Z (D-380)
    cambiar(id, x => { if ((x.hecha || null) === p.hecha) return null; if (p.hecha) x.hecha = p.hecha; else delete x.hecha; return x; }, 'card:' + id).then(r => { if (r) { pintar(); cabCard(); } });
    return true;
  }
  // writing in the card: the note and «Detalles» take the marks and the «/» menu (escritura.js, D-202–D-204)
  function cmdsDe(campo) {
    const ext = EXT.sesion && EXT.sesion.nueva ? ['sesion'] : [];
    return campo === 'det' ? [...ext, 'fecha', 'lista', 'numerada', 'casilla', 'separador'] : [...ext, 'tarea', 'fecha', 'lista', 'numerada', 'casilla', 'separador'];   // «/-» (D-283)
  }
  function activarCampos() {
    const E = ES(); if (!E || !ov || !CARD || !CARD.ed) return;
    const cn = ov.querySelector('[data-pp="cn"][contenteditable]');
    if (cn) E.activar(cn, { comandos: () => cmdsDe('nota'), alComando: (k, ctx) => comando(k, ctx, 'nota') });
    const cd = ov.querySelector('[data-pp="cd"][contenteditable]');
    if (cd) E.activar(cd, { subtareas: true, comandos: () => cmdsDe('det'), desc: { fecha: 'Le pone la fecha a la tarea', casilla: 'Una subtarea' }, alComando: (k, ctx) => comando(k, ctx, 'det'), alCasilla: casillaASub, alPegarCasillas: pegarSubs });
  }
  function apagarCampos() { if (ov) ov.querySelectorAll('[contenteditable]').forEach(x => { if (x._esc && x._esc.apagar) x._esc.apagar(); }); }
  function quitarSub(f, foco) {
    if (!f || !CARD) return;
    const p = f.previousElementSibling, n = f.nextElementSibling; f.remove(); guardarCard(false); barraEd();
    const g = foco === 'antes' ? p : (n || p), i = g && g.querySelector('.pp-cst');
    if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } else { const d = ov.querySelector(foco === 'antes' ? '[data-pp="cd"]' : '[data-pp="cmas"]'); if (d) d.focus(); }
  }
  function cabCard() {                         // while writing, only the card's own checkbox follows its record (a task closes with its subtasks, D-380)
    const r = CARD && TK.get(CARD.id), c = r && ov && ov.querySelector('.pp-card'); if (!c || CARD.ext) return;
    c.classList.toggle('hecha', !!r.hecha); const k = c.querySelector('.pp-ch [data-pp="ck"]'); if (k) k.checked = !!r.hecha;
  }
  // a task's end in its card while writing (D-590): only its piece is drawn again, as the record is now (the card waits to be drawn
  // until it stops writing, and the date's control is still finishing its gesture); foco: what takes the focus after
  function finCard(id, foco) {
    if (!CARD || CARD.id !== id || !ov || CARD.ext) return;
    const r = TK.get(id), z = ov.querySelector('.pp-cfz'); if (!r || !z) return;
    z.innerHTML = finHTML(r, 'data-pp'); if (M.controles && M.controles.mejorar) M.controles.mejorar(z);   // only after a change of its end or its date
    const f = foco && z.querySelector(foco); if (!f) return;
    const g = M.controles && M.controles.gemelo && M.controles.gemelo(f), t = g ? (g.querySelector('input') || g.firstChild || g) : f;
    t.focus({ preventScroll: true });
  }
  // whose it is, while writing (D-871): only its piece, as its end above; the focus stays on it
  function quienCard(id) {
    const r = TK.get(id), z = CARD && CARD.id === id && ov && !CARD.ext && ov.querySelector('.pp-cqz'); if (!r || !z) return;
    const enZ = z.contains(document.activeElement), w = document.createElement('div'); w.innerHTML = quienHTML(r, CARD.ed); z.replaceWith(w.firstChild);
    if (enZ) focoQuien();
  }
  const focoQuien = () => { const t = CARD && CARD.nace && ov && ov.querySelector('[data-pp="ct"]'); if (t && !t.textContent.trim()) { t.focus({ preventScroll: true }); return; }   // said before its title: to write it
    const b = ov && ov.querySelector('button.pp-ccli, .pp-cqb'); if (b) b.focus({ preventScroll: true }); else if (ov && ov.firstChild) ov.firstChild.focus({ preventScroll: true }); };
  // its «Aviso» while writing (D-856): the day and the hour it has now, for its name («Ese día», «A su hora») and its moments; the row itself, when the card is drawn
  function avisoCard(id) {
    if (!CARD || CARD.id !== id || !ov || CARD.ext || !M.avisosUI) return;
    const r = TK.get(id), b = ov.querySelector('.pp-card .av-fila[data-av-ref]'); if (!r || !r.fecha || !b) return;
    b.dataset.avFecha = /^\d{2}:\d{2}$/.test(r.hora || '') ? I().madridISO(r.fecha, r.hora) : r.fecha; M.avisosUI.alDia();
  }
  function pintarCard(forzar) {                // the card as the record is now; while writing, only when forced
    if (!CARD || !ov) return;
    const r = TK.get(CARD.id); if (!r) { cerrarCard(true); return; }
    if (CARD.ed && !forzar) { CARD.pend = true; return; }
    CARD.pend = false;
    const enfocada = enCard(document.activeElement);
    if (CARD.ext) { CARD.ext.pintar(r, { forzar }); return; }   // the sheet and the file look after their own writing (D-223)
    apagarCampos();
    ponerCard(htmlCard(r, CARD.ed));
    if (M.controles && M.controles.mejorar) M.controles.mejorar(ov);
    activarCampos();
    if (enfocada && !CARD.ed) ov.firstChild.focus({ preventScroll: true });
  }
  // ---------- changing in place only what changed (D-223) ----------
  // The page, a card and a session's sheet are drawn from HTML; instead of writing them again whole, each live node takes the
  // new one's attributes and children, matched by its tag and its data key. What stays keeps everything: its entrance never
  // runs again (pp-dentro), a photo keeps what it drew, the focus, the caret, a composition and an open dropdown stay. A
  // control's twin (controles.js) goes with its native, which is kept only while it would be drawn the same.
  const CLAVES = ['f', 'ap', 'it', 'pg', 'q', 'tid', 'nid', 'sid', 'g', 'panel', 'slot', 'id', 'cat', 'tab', 'pp', 'hj', 'p', 'v', 'k', 'm', 'c', 'campo', 'key', 'esp', 'cmp'];   // esp: another sporadic client's page is another page (its calendar too, D-377); cmp: another campaign's (D-392)
  function claveDe(n) {
    if (n.nodeType !== 1) return '#' + n.nodeType;
    let k = n.tagName; const d = n.dataset;
    for (const c of CLAVES) if (d[c] != null && !(c === 'k' && n.classList.contains('pp-fo'))) k += '|' + c + '=' + d[c];   // a photo's data-k is its drawing
    return k;
  }
  const ajeno = n => n.nodeType === 1 && (n._nat || n.classList.contains('pp-ecapa'));   // a twin (controles.js), a writing layer (escritura.js)
  // a native control as drawn, without what controles.js added to it
  function propio(a) { const c = a.cloneNode(true); c.classList.remove('mx-nat'); if (!c.classList.length) c.removeAttribute('class'); c.removeAttribute('tabindex'); c.removeAttribute('aria-hidden'); return c.outerHTML; }
  // a native control kept as it is: drawn the same and showing the value it would be drawn with (a value refused, as an end
  // before the start, goes back to the one before)
  function nativoIgual(x, y) {
    if (propio(x) !== y.outerHTML) return false;
    if (x.tagName === 'INPUT') return x.value === (y.getAttribute('value') || '');
    if (x.tagName === 'SELECT') { const o = y.querySelector('option[selected]') || y.querySelector('option'); return x.value === (o ? (o.hasAttribute('value') ? o.getAttribute('value') : o.textContent) : ''); }
    return true;
  }
  function quitarNodo(n) { if (n._mx && n._mx.parentNode) n._mx.remove(); n.remove(); }
  function morfAttrs(a, b) {
    for (const at of [...a.attributes]) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
    for (const at of b.attributes) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
  }
  function morfNodo(a, b, o) {
    if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    if (o.vivo && o.vivo(a)) return;                    // left as it is (a text being written)
    if (a.dataset.focoVivo != null && a.contains(document.activeElement)) return;   // a field being written that sizes itself with what is typed (a cobro's concept, D-525): as it is while the focus is inside
    if (a.hasAttribute('data-propio') && a.tagName === b.tagName) {   // drawn by another file in its place (the sporadic page's calendar, D-377)
      for (const n of ['data-vc', 'data-cli', 'data-web-ses', 'data-web-cli', 'data-web-ro']) if (a.getAttribute(n) !== b.getAttribute(n)) { if (b.hasAttribute(n)) a.setAttribute(n, b.getAttribute(n)); else a.removeAttribute(n); a._h = null; }   // what it is: its «Vista cliente» or not, whose (D-378)
      return;
    }
    if (a._mx) return;                                  // a native control kept: the same, with its twin's marks (mx-nat, tabindex, aria-hidden)
    if (a.isEqualNode(b)) return;
    if (a.classList.contains('pp-fo') && b.classList.contains('pp-fo')) {   // the same photo keeps its drawing until it has the new one
      const k = a.dataset.k, nit = a.classList.contains('nitida');
      morfAttrs(a, b); if (k) a.dataset.k = k; if (nit) a.classList.add('nitida');
      return;
    }
    morfAttrs(a, b);
    if (a.tagName === 'INPUT') {
      if (a.type === 'checkbox' || a.type === 'radio') { if (a.checked !== b.hasAttribute('checked')) a.checked = b.hasAttribute('checked'); }
      else if (a !== document.activeElement && a.value !== (b.getAttribute('value') || '')) a.value = b.getAttribute('value') || '';
      return;
    }
    if (a.tagName === 'TEXTAREA') { if (a !== document.activeElement && a.value !== b.value) a.value = b.value; return; }
    morfHijos(a, [...b.childNodes], o);
  }
  function morfHijos(cont, nuevos, o = {}) {
    const viejos = [...cont.childNodes].filter(n => !ajeno(n)), mapa = new Map();
    for (const n of viejos) { const k = claveDe(n); if (!mapa.has(k)) mapa.set(k, []); mapa.get(k).push(n); }
    // first who stays (a native control only if it would be drawn the same), then out what goes: a node moved in the DOM
    // runs its entrance again, so the ones that stay move only when the order really changed
    const par = nuevos.map(y => { const l = mapa.get(claveDe(y)), x = l && l.length ? l.shift() : null; return x && (!x._mx || nativoIgual(x, y)) ? x : null; });
    const vale = new Set(par.filter(Boolean));
    for (const n of viejos) if (!vale.has(n)) quitarNodo(n);
    let tras = null;                                     // the last node placed (its twin goes after it)
    nuevos.forEach((y, i) => {
      const x = par[i], n = x || y;
      if (x) morfNodo(x, y, o);
      let ref = tras ? tras.nextSibling : cont.firstChild; while (ref && ajeno(ref)) ref = ref.nextSibling;   // a twin or a layer stays after its own
      if (n !== ref) cont.insertBefore(n, ref);
      if (n._mx && n._mx.parentNode === cont && n.nextSibling !== n._mx) n.after(n._mx);
      tras = n;
    });
  }
  // the container's content as `html`: the nodes that are the same stay; {vivo: node => true to leave it as it is}
  function morfar(cont, html, o) {
    if (!cont) return;
    if (!cont.firstChild) { cont.innerHTML = html; return; }
    const t = document.createElement('template'); t.innerHTML = html;
    morfHijos(cont, [...t.content.childNodes], o);
    marcadas(cont);
  }
  // a checkbox shows what was drawn (a click the record didn't take goes back), as when it was written again whole
  function marcadas(cont) { cont.querySelectorAll('input[type="checkbox"], input[type="radio"]').forEach(i => { const v = i.hasAttribute('checked'); if (i.checked !== v) i.checked = v; }); }
  // the card's content and classes change and the card stays: going from reading to writing never runs its entrance again
  // (no blink, D-209); its children too, in place (D-223)
  function ponerCard(html) {
    const c = ov && ov.firstChild, t = document.createElement('template'); t.innerHTML = html; const n = t.content.firstElementChild;
    if (!c || !n || c.nodeType !== 1 || c.tagName !== n.tagName) { ov.innerHTML = html; return; }
    morfAttrs(c, n); morfHijos(c, [...n.childNodes]); marcadas(c);
  }
  // the kinds of card other files draw (sesiones.js: a session's sheet, a sporadic client's file): {pintar, clic, dbl, tecla,
  // menu, guardar, cerrar}; this file keeps the card itself (its layer, its opening and closing, its ⌘Z)
  const EXT = {};
  // ---------- a sporadic client's page (lote 5 de la 4.55, D-377): in the place of the page, «‹ Esporádicos» back; a card opened
  // from it (a session, a task, a note) is over it and, closed, the page is there; this tab remembers it ----------
  function abrirEsp(id, o = {}) {
    st.espVc = null; st.nHechas = false; st.hh = null;   // «Hechas», folded at each visit (D-385); «Hechas hoy», closed (D-411)   // another sporadic client's page: Kevin's view (D-378)
    if (!espDe(id) || !EXT.ficha || !EXT.ficha.pagina) return false;
    if (!st.on && !abrir()) return false;
    cerrarMenu(); if (CARD) { if (CARD.ed) guardarCard(); quitarCard(); }
    if (st.camp) { if (EXT.camp && EXT.camp.cerrar) EXT.camp.cerrar(); st.camp = null; st.campDe = null; st.campVc = null; ssSet(SS_CAMP, null); }   // its page instead of a campaign's (D-392)
    const antes = st.esp; st.esp = id; ssSet(SS_ESP, id);
    if (antes !== id) page.scrollTop = 0;
    pintar();
    if (o.cobros && EXT.ficha.aCobros) EXT.ficha.aCobros(page);   // from its payment (D-235): its «Cobros» in sight
    else if (antes !== id && EXT.ficha.enfocar) EXT.ficha.enfocar(page);
    return true;
  }
  // ---------- a campaign's page (D-392): in the page's place, as a sporadic client's; «‹ <client>» goes back to where it was opened
  // from (de: {t: 'esp', id} its sporadic client's page, {t: 'tablero', key} a board, {t: 'cont', cli} a «Solo contenido» page,
  // {t: 'pp'} the personal page); this tab remembers it ----------
  // o.vc: opened as its client sees it (D-393), from a «Vista cliente» (de.vc: back to that «Vista cliente»)
  function abrirCamp(id, de, o = {}) {
    if (!EXT.camp || !EXT.camp.existe(id)) return false;
    if (!st.on && !abrir()) return false;
    cerrarMenu(); if (CARD) { if (CARD.ed) guardarCard(); quitarCard(); }
    const antes = st.camp;
    if (antes !== id && EXT.camp.cerrar) EXT.camp.cerrar();
    st.campVc = o.vc ? id : antes === id ? st.campVc : null;
    st.camp = id; st.campDe = de && typeof de === 'object' ? de : st.esp ? { t: 'esp', id: st.esp } : { t: 'pp' };
    ssSet(SS_CAMP, JSON.stringify({ id, de: st.campDe }));
    if (antes !== id) page.scrollTop = 0;
    pintar();
    if (antes !== id && EXT.camp.enfocar) EXT.camp.enfocar(page);
    return true;
  }
  // back where it was opened from; foco: the line it was opened from takes the focus
  function salirCamp(foco = true) {
    const id = st.camp, de = st.campDe || { t: 'pp' }; if (!id) return;
    if (EXT.camp && EXT.camp.cerrar) EXT.camp.cerrar();
    st.camp = null; st.campDe = null; st.campVc = null; ssSet(SS_CAMP, null);
    const X = I();
    if (de.t === 'tablero' || de.t === 'cont') {   // its board or its «Solo contenido» page: the page closes and that opens
      cerrar();
      const vc = () => { if (de.vc) vcPoner(true); };   // opened from its «Vista cliente» (D-393): back to it
      if (de.t === 'tablero' && de.key) { if (!(X.S && X.S.key === de.key)) X.idbGet('boards', de.key).then(b => b ? irOpen(de.key) : de.cli && M.openClient ? irCliente(de.cli) : null).then(vc).catch(() => {}); else vc(); }   // the one open: as it is (cerrar draws it)
      else if (de.cli && M.openClient) Promise.resolve(irCliente(de.cli)).then(vc).catch(() => {});   // its last month, or its page without months (D-312)
      return;
    }
    if (de.t === 'esp' && de.id && espDe(de.id)) { st.esp = de.id; ssSet(SS_ESP, de.id); if (de.vc) st.espVc = de.id; } else if (de.t !== 'esp') { st.esp = null; ssSet(SS_ESP, null); }
    page.scrollTop = 0; pintar();
    const b = foco && page.querySelector(`[data-cmp="${CSS.escape(id)}"]`); if (b) b.focus({ preventScroll: false });
  }
  // the board's «Vista cliente» on or off, as its switch does it (mesa.js): the switch of the bar, changed and told
  function vcPoner(si) {
    const X = I(), root = X && X.root && X.root(), t = root && root.querySelector('.bar .clientToggle'); if (!t || t.checked === !!si) return !!t;
    t.checked = !!si; t.dispatchEvent(new Event('change', { bubbles: true })); return true;
  }
  function campVuelta() { const de = st.campDe; st.camp = null; st.campDe = null; st.campVc = null; ssSet(SS_CAMP, null); if (de && de.t === 'esp' && de.id && espDe(de.id)) { st.esp = de.id; ssSet(SS_ESP, de.id); } }
  function salirEsp(foco = true) {
    st.espVc = null; st.nHechas = false; st.hh = null;   // its «Vista cliente» goes with it (D-378); «Hechas», folded (D-385); «Hechas hoy», closed (D-411)
    const id = st.esp; if (!id) return;
    st.esp = null; ssSet(SS_ESP, null); page.scrollTop = 0; pintar();
    const b = foco && page.querySelector(`.clf[data-id="${CSS.escape(id)}"] .clf-b, .tj-b[data-pp="esp"][data-id="${CSS.escape(id)}"]`); if (b) b.focus({ preventScroll: false });   // back on its block
  }
  function abrirCard(id, o = {}) {
    // over the board (D-219): the page closed, a session's sheet opened from the posts' calendar (in the vista cliente, read
    // only, fixed in «Ver como el cliente», naming only that board's client); a card opened from it stays over the board
    const X = I(), root = X.root(), tab = o.tablero != null ? !!o.tablero : !st.on, vc = tab && (o.vc != null ? !!o.vc : root.classList.contains('client')), cli = tab ? o.cli || (X.S && X.S.client) || null : null;
    const r = TK.get(id); if (r && r.tipo === 'esporadico' && EXT.ficha && EXT.ficha.pagina) return abrirEsp(id, o);   // its page (D-377)
    if (!r || !(st.on || tab)) return false;
    cerrarMenu(); cerrarDQ(false); if (CARD) quitarCard();
    const ext = o.ext || (r.tipo === 'sesion' && EXT.sesion ? EXT.sesion : r.tipo === 'esporadico' && EXT.ficha ? EXT.ficha : null);
    ov = document.createElement('div'); ov.className = 'pp-ov entra' + (ext ? ' ' + ext.cls : ''); ov.dataset.pp = 'ov';
    ov.addEventListener('animationend', e => { if (e.target.classList.contains('pp-card')) e.currentTarget.classList.remove('entra'); });
    X.root().append(ov);
    const campV = !tab && !!o.vc && !!st.camp && st.campVc === st.camp;   // a campaign's «Vista cliente» (D-393): its session, as its client sees it
    const espVc = campV || (!tab && !!o.vc && !!st.esp && st.espVc === st.esp);   // a sporadic client's «Vista cliente» (D-378): its session, fixed, naming only it
    const enAv = !tab && !!(document.activeElement && document.activeElement.closest && document.activeElement.closest('.pp-avisos'));   // the same session may be in Tareas too: back to the row it was opened from
    CARD = { id, ed: !!o.ed, peq: !o.ed, t0: Date.now(), cierre: 0, de: o.de || `${enAv ? '.pp-avisos ' : ''}[data-pp="tver"][data-id="${CSS.escape(id)}"]`, amplia: false, ext, tablero: tab, vc: (tab && vc) || espVc, cli: tab ? cli : campV ? (EXT.camp.cliDe ? EXT.camp.cliDe(st.camp) : null) : espVc ? st.esp : null, nace: !!o.nace, sinDecir: !!o.sinDecir };   // nace: made in this card; sinDecir: nobody has said whose it is (D-873)
    root.classList.toggle('pp-card-on', tab);   // the board under it takes no keys, nor the focus (inert)
    root.querySelectorAll(':scope > .appbar, :scope > .bar, :scope > .main').forEach(el => { el.inert = tab; });
    setTimeout(() => { if (CARD && CARD.id === id) CARD.peq = false; }, 600);   // the second click of the double click that opened it
    if (ext) { ext.pintar(r, { ...o, forzar: true }); return true; }
    ov.innerHTML = htmlCard(r, CARD.ed);
    if (M.controles && M.controles.mejorar) M.controles.mejorar(ov);
    activarCampos();
    if (CARD.ed) enfocar(null); else ov.firstChild.focus({ preventScroll: true });
    return true;
  }
  function soltarBorrador() { for (const [id, k] of TK) if (k._b && (!CARD || CARD.id !== id)) TK.delete(id); }
  function quitarCard() { if (!ov) return; cerrarDQ(false); clearTimeout(CARD && CARD.cierre); apagarCampos(); if (CARD && CARD.ext && CARD.ext.cerrar) CARD.ext.cerrar(); ov.remove(); CARD = null; ov = null; soltarBorrador(); sinTablero(); }
  const sinTablero = () => { const X = I(), root = X && X.root && X.root(); if (!root) return; root.classList.remove('pp-card-on'); root.querySelectorAll(':scope > .appbar, :scope > .bar, :scope > .main').forEach(el => { el.inert = false; }); };
  function cerrarCard(ya) {
    if (!CARD) return;
    if (ya) cerrarDQ(false); else salirDQ();    // what was marked there goes in too, as with a click outside
    clearTimeout(CARD.cierre);
    if (CARD.ed && !ya) { guardarCard(); if (!CARD) return; }   // what was written goes in first (an empty note has gone with its card)
    apagarCampos(); if (CARD.ext && CARD.ext.cerrar) CARD.ext.cerrar();
    const o = ov, de = CARD.de, tab = CARD.tablero; CARD = null; ov = null; soltarBorrador(); cerradaT = Date.now(); sinTablero();
    if (ya || pocoMov()) o.remove(); else { o.classList.add('sale'); setTimeout(() => o.remove(), 130); }
    const dn = tab ? I().root() : page, b = de && dn && dn.querySelector(de); if (b) b.focus({ preventScroll: true });   // over the board: back to its chip
    retomar();
  }
  // the caret where the double click was (on the title, the note or a field), else at the end of the title or the note
  function enfocar(pt) {
    if (!ov) return;
    const campos = [...ov.querySelectorAll('[contenteditable], .pp-card input[type="text"], .pp-card textarea')];
    let rg = null;
    if (pt && document.caretRangeFromPoint) { rg = document.caretRangeFromPoint(pt.x, pt.y); if (rg && !campos.some(f => f.contains(rg.startContainer))) rg = null; }
    const f = rg ? campos.find(x => x.contains(rg.startContainer)) : campos[0]; if (!f) return;
    f.focus({ preventScroll: true });
    if (f.isContentEditable) {
      const sel = getSelection(); if (!rg) { rg = document.createRange(); rg.selectNodeContents(f); rg.collapse(false); }
      sel.removeAllRanges(); sel.addRange(rg);
    }
  }
  function editar(on, pt, sel) {               // sel: the field to write in (a subtask: the caret at its end) or the control to open (D-209)
    if (!CARD || CARD.ed === on) return;
    if (!on) { guardarCard(); if (!CARD) return; }
    CARD.ed = on; clearTimeout(CARD.cierre); CARD.subPend = null;
    pintarCard(true);
    if (!on) { if (ov) ov.firstChild.focus({ preventScroll: true }); return; }
    const f = sel && ov && ov.querySelector(sel);
    if (!f) { enfocar(pt); return; }
    if (f.matches('.pp-cst')) { f.focus({ preventScroll: true }); f.setSelectionRange(f.value.length, f.value.length); return; }
    const g = M.controles && M.controles.gemelo && M.controles.gemelo(f), tgt = g ? (g.querySelector('input') || g) : f;   // its date or client: the mesa's own control, open
    tgt.focus({ preventScroll: true }); tgt.click();
  }
  // the card to the whole page under the mesa's header and back (D-205): the same card, only wider; what is being written stays
  function ampliar(on) {
    if (!CARD || !ov || (CARD.ext && !CARD.ext.ampliar) || CARD.amplia === on) return;   // a session's sheet widens too (D-210)
    CARD.amplia = on; CARD.ampT = Date.now();
    const c = ov.querySelector('.pp-card'), r0 = c && c.animate && !pocoMov() ? c.getBoundingClientRect() : null;   // where it is seen (also half way)
    if (c && c._amp) { c._amp.cancel(); c._amp = null; }
    if (c) c.classList.toggle('amplia', on);
    ov.classList.toggle('amplia', on); colocarAmplia();
    // from where it was to where it is, 0.2 s with --ease-m, with transforms only: nothing is drawn again (D-205, D-210, D-231);
    // with «reducir movimiento», at once
    if (r0) {
      const r1 = c.getBoundingClientRect();
      if (r1.width && r1.height) {
        const sx = r0.width / r1.width, sy = r0.height / r1.height, dx = r0.left - r1.left, dy = r0.top - r1.top;
        const ease = getComputedStyle(ov).getPropertyValue('--ease-m').trim() || 'ease-out';
        c._amp = c.animate([{ transformOrigin: '0 0', transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 200, easing: ease });
        for (const h of c.children) h.animate([{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1 }], { duration: 200 });   // the content, never seen stretched
        c._amp.onfinish = c._amp.oncancel = () => { if (c._amp && c._amp.playState !== 'running') c._amp = null; };
      }
    }
    const b = ov.querySelector('[data-pp="ampliar"]'), l = on ? 'Reducir' : 'Ampliar';   // the same button: the focus stays on it
    if (b) { b.title = l; b.setAttribute('aria-label', l); b.setAttribute('aria-pressed', String(on)); b.innerHTML = on ? ICO.reducir : ICO.ampliar; }
    if (CARD.ext && CARD.ext.ampliar) CARD.ext.ampliar(on);
    // the writing layers measure their text: once the card is in its place (never half way through its transition)
    const capas = () => { if (ov) ov.querySelectorAll('[contenteditable]').forEach(x => { if (x._esc && x._esc.dibujar) x._esc.dibujar(); }); };
    if (c && c._amp) c._amp.finished.then(capas, () => {}); else requestAnimationFrame(capas);
  }
  function colocarAmplia() {                   // under the header, which keeps working
    if (!ov) return;
    if (!CARD || !CARD.amplia) { ov.style.top = ''; return; }
    const root = I().root(), ab = root.querySelector('.appbar'), t = ab ? Math.round(ab.getBoundingClientRect().bottom - root.getBoundingClientRect().top) : 0;
    ov.style.top = t + 'px';
  }
  // what is written in the card: the title (never empty: an empty one goes back) and a note (empty, it goes, and one never
  // written leaves no step of ⌘Z)
  let cardT = null;
  function guardarCard(fin = true) {           // fin: writing ends (the blank subtasks go, the details are trimmed)
    clearTimeout(cardT); cardT = null;
    if (!CARD || !ov) return;
    const id = CARD.id, r = TK.get(id); if (!r) return;
    if (CARD.ext) { if (CARD.ext.guardar) CARD.ext.guardar(fin); return; }
    const t = ov.querySelector('[data-pp="ct"], [data-pp="cn"]'); if (!t) return;
    const txt = r.tipo === 'nota' ? t.textContent : t.textContent.replace(/\s*\n\s*/g, ' ').trim();
    if (r._b) {                                // a task not made yet («Tarea» of the «/» menu): made with its first title, a step of its own; closed without one, it isn't (D-203)
      if (!txt) return;
      const cd = ov.querySelector('[data-pp="cd"]'), subs = [...ov.querySelectorAll('.pp-csub')].map(f => { const i = f.querySelector('.pp-cst'), c = f.querySelector('.pp-ck'); return i && i.value.trim() ? { id: nuevoId('st'), txt: i.value.trim(), ...(c.checked ? { hecha: true } : {}) } : null; }).filter(Boolean);
      const n = copia(r); n.txt = txt; n.at = ahoraISO(); const det = cd ? cd.textContent.replace(/^\s*\n|\s+$/g, '') : ''; if (det) n.detalles = det; if (subs.length) n.subtareas = subs;
      if (!n.hecha) cierreSubs({ subtareas: [] }, n);   // all its subtasks marked: made done (D-380); marked by hand, it stays so
      const C = CARD; TK.delete(id); CARD.cmdVolver = null; CARD.borr = r;
      ov.querySelectorAll('.pp-csub[data-nueva]').forEach((f, i) => { const s = subs[i]; if (s) { delete f.dataset.nueva; f.dataset.sid = s.id; f.querySelectorAll('[data-sid]').forEach(x => { x.dataset.sid = s.id; }); } });
      hacer([{ id, despues: n }]).then(bien => { if (!bien && !TK.has(id) && CARD && CARD.id === id) TK.set(id, r); pintar(); if (bien) avisoNace(id, C); });   // not made: its draft stays, the next keystroke tries again
      return;
    }
    if (r.tipo !== 'nota') {
      const cd = ov.querySelector('[data-pp="cd"]'), ed = !!ov.querySelector('.pp-cst, [data-pp="cd"]');
      let det = cd ? cd.textContent : String(r.detalles || ''); if (fin) det = det.replace(/^\s*\n|\s+$/g, '');
      let subs = ed ? [...ov.querySelectorAll('.pp-csub')].map(f => {
        const i = f.querySelector('.pp-cst'), c = f.querySelector('.pp-ck'); if (!i) return null;
        if (f.dataset.nueva) { if (!i.value.trim()) return null; const sid = nuevoId('st'); delete f.dataset.nueva; f.dataset.sid = sid; f.querySelectorAll('[data-sid]').forEach(x => { x.dataset.sid = sid; }); }
        const o = { id: f.dataset.sid, txt: fin ? i.value.trim() : i.value }; if (c.checked) o.hecha = true; return o;
      }).filter(Boolean) : (r.subtareas || []).map(x => ({ ...x }));
      if (fin) subs = subs.filter(x => x.txt);
      const n = { txt: txt || r.txt, detalles: det, subtareas: subs }, a = { txt: r.txt, detalles: String(r.detalles || ''), subtareas: r.subtareas || [] };
      if (JSON.stringify(n) !== JSON.stringify(a)) cambiar(id, x => { x.txt = n.txt; if (det) x.detalles = det; else delete x.detalles; if (subs.length) x.subtareas = subs; else delete x.subtareas; return x; }, 'card:' + id).then(() => { pintar(); cabCard(); });
      return;
    }
    if (!txt.trim()) {
      if (!fin) return;
      const u = H.u[H.u.length - 1];
      if (u && u.length === 1 && u[0].id === id && !u[0].antes && !String((u[0].despues || {}).txt || '').trim() && puede()) { H.u.pop(); escribir([{ id, despues: null }]).then(() => pintar()); }
      else hacer([{ id, despues: null }], 'card:' + id).then(() => pintar());
      quitarCard(); retomar(); return;
    }
    if (txt !== r.txt) cambiar(id, x => { x.txt = txt; return x; }, 'card:' + id).then(() => pintar());
  }

  // ---------- the «/» menu's commands (D-204): «Fecha», «Tarea» (and «Sesión», sesiones.js) ----------
  function comando(k, ctx, campo, ven) {       // ven: from the field of its window (D-939)
    if (k === 'fecha') return cmdFecha(ctx, campo);
    if (k === 'tarea') return cmdTarea(ctx, campo);
    // from the field of Tareas, its date and its hour go with it, and «Reunión» too (D-587)
    const N = campo === 'nueva' ? nuevaN(ven) : null, dia = N ? { fecha: N.fecha, hora: N.hora } : {};
    if ((k === 'sesion' || (k === 'reunion' && N)) && EXT.sesion && EXT.sesion.nueva) return EXT.sesion.nueva({ ctx, campo, ven, desde: campo !== 'nueva' && CARD ? TK.get(CARD.id) : null, ...dia, clase: k === 'reunion' ? 'reunion' : undefined });
  }
  // the mesa's own calendar (D-136), under the «/» that asked for it; closed without a day, nothing changes
  function pedirFecha(r0, o, alElegir) {
    const X = I(), root = X.root(), w = document.createElement('span');
    w.className = 'pp-fpick'; w.style.left = Math.round(r0.left) + 'px'; w.style.top = Math.round(r0.top) + 'px'; w.style.height = Math.round(r0.height || 18) + 'px';
    w.innerHTML = `<input type="date"${o.sinFecha ? ' data-sin-fecha' : ''} value="${esc(o.valor || '')}" aria-label="Fecha">`;
    root.append(w);
    const inp = w.firstChild; let hecho = false, vig = 0;
    const fin = () => { if (hecho) return; hecho = true; clearInterval(vig); setTimeout(() => w.remove(), 0); };
    inp.addEventListener('change', () => { const v = /^\d{4}-\d{2}-\d{2}$/.test(inp.value) ? inp.value : ''; fin(); alElegir(v); });
    if (M.controles && M.controles.mejorar) {
      M.controles.mejorar(w); const g = M.controles.gemelo(inp), t = g && g.querySelector('input');
      if (!t) { fin(); return; }
      t.focus({ preventScroll: true }); t.click();
      vig = setInterval(() => { const a = M.controles.abierto(); if (!a || a.de !== inp) { fin(); if (o.alCerrar) o.alCerrar(); } }, 120);
    } else { try { inp.showPicker(); } catch (e) { fin(); } inp.addEventListener('blur', () => setTimeout(fin, 300)); }
  }
  function cmdFecha(ctx, campo) {
    const id = CARD.id, el = ctx.ctl.el, r0 = ctx.rect(), vuelta = () => { if (el.isConnected) { el.focus({ preventScroll: true }); ctx.ctl.poner(ctx.b); } };
    pedirFecha(r0, { sinFecha: campo === 'det', valor: campo === 'det' ? (TK.get(id) || {}).fecha : '', alCerrar: vuelta }, v => {
      if (!CARD || CARD.id !== id || !el.isConnected) return;
      el.focus({ preventScroll: true });
      if (campo !== 'det') { if (!v) { vuelta(); return; } ctx.poner(ES().fechaTxt(v)); ctx.ctl.cmd = ctx.volver; return; }   // in a note or a session's text, written as text
      // in «Detalles», the task's date (D-182) and «/…» goes: one step of its own; ⌘Z right after puts both back
      ctx.quitar(); clearTimeout(cardT); cardT = null;
      const det = el.textContent, f = ov.querySelector('.pp-cfecha');
      cambiar(id, x => { if (v) moverInicio(x, v); else moverInicio(x, '', ''); x.detalles = det; if (!det) delete x.detalles; return x; }).then(() => { pintar(); finCard(id); });   // its end with it (D-590)
      if (f) f.value = v;
      ctx.ctl.cmd = () => { deshacer(false, true).then(() => { const k = TK.get(id), g = ov && ov.querySelector('.pp-cfecha'); if (g && k) g.value = k.fecha || ''; finCard(id); }); ctx.volver(); };
    });
  }
  // «Tarea»: «/…» goes from the note and a new task opens big, its title being written; closed without a title it isn't made.
  // ⌘Z right after (its title still empty) closes it and the note comes back as it was, with «/…»
  function cmdTarea(ctx, campo) {                // in a note or a session's text («campo»: which one); a session gives its date too, and all its clients (D-874)
    const r = TK.get(CARD.id); if (!r) return;
    const v = { nota: r.id, antes: ctx.texto, caret: ctx.b, campo };
    ctx.quitar(); cerrarCard();
    const k = borrador({ clientes: clis(r).filter(cliOk), fecha: r.tipo === 'sesion' ? r.fecha : undefined });
    if (k && CARD) CARD.cmdVolver = v;
  }
  function borrador(o = {}) {
    const now = ahoraISO(), r = { id: nuevoId(o.tipo === 'nota' ? 'nt' : 'tk'), tipo: o.tipo === 'nota' ? 'nota' : 'tarea', txt: '', creada: now, at: now };   // a note's too (its page's «+ Nota», D-377)
    // whose (D-873): «Personal», its clients, or nobody has said (a task without any): asked in its card
    const l = (Array.isArray(o.clientes) ? o.clientes : [o.cliente]).filter(c => c && cliOk(c)), per = o.personal === true && r.tipo === 'tarea';
    if (per) ponerDe(r, 'personal'); else if (l.length) ponerDe(r, l);
    if (o.fecha && /^\d{4}-\d{2}-\d{2}$/.test(o.fecha)) r.fecha = o.fecha;
    Object.defineProperty(r, '_b', { value: true, enumerable: false, configurable: true });   // never in a copy, an export or a write
    TK.set(r.id, r);
    abrirCard(r.id, { ed: true, de: o.de, nace: true, sinDecir: r.tipo === 'tarea' && !per && !l.length });
    return r;
  }
  async function volverDeTarea() {
    const v = CARD && CARD.cmdVolver; if (!v) return;
    CARD.cmdVolver = null; cerrarCard(true);
    const r = TK.get(v.nota);
    if (r && r.tipo === 'sesion') { if (EXT.sesion && EXT.sesion.volverTexto) await EXT.sesion.volverTexto(v); return; }   // a session's text (sesiones.js)
    await enmendar(v.nota, x => { x.txt = v.antes; return x; });
    pintar();
    if (abrirCard(v.nota, { ed: true })) { const el = ov && ov.querySelector('[data-pp="cn"]'); if (el && el._esc) el._esc.poner(Math.min(v.caret, el.textContent.length)); }
  }
  // the last step on this record takes the change in (so a ⌘Z goes back to before it as one), or a step of its own
  async function enmendar(id, f) {
    const u = H.u[H.u.length - 1], p = u && u.length === 1 && u[0].id === id ? u[0] : null, r = TK.get(id); if (!r) return false;
    if (!p) return cambiar(id, f);
    const n = f(copia(r)); if (!n) return false; n.at = ahoraISO(); const d0 = p.despues, r0 = H.r; p.despues = copia(n); H.r = [];
    if (!(await escribir([{ id, despues: n }]))) { p.despues = d0; H.r = r0; return false; }   // not written: its step as it was (D-681)
    return true;
  }

  // ---------- the right-click menu of a task or a note (the mesa's menu, .cpmenu) ----------
  let menu = null;
  function cerrarMenu() { if (!menu) return; const m = menu; menu = null; m.el.remove(); retomar(); document.removeEventListener('pointerdown', m.fuera, true); document.removeEventListener('keydown', m.tecla, true); window.removeEventListener('blur', cerrarMenu); window.removeEventListener('resize', cerrarMenu); }
  function abrirMenu(x, y, items, foco) {     // foco: where the focus goes back when it closes (a «⋯» opened from the keyboard)
    cerrarMenu();
    const root = I().root(), el = document.createElement('div'); el.className = 'cpmenu pp-menu'; el.setAttribute('role', 'menu');
    el.innerHTML = items.map(x => x === '-' ? '<hr>' : `<button type="button" role="${x[5] == null ? 'menuitem' : 'menuitemradio'}" data-a="${x[0]}"${x[5] == null ? '' : ` aria-checked="${!!x[5]}"`}${x[3] ? ' disabled' : ''}${x[4] ? ` title="${esc(x[4])}"` : ''}>${x[1]}</button>`).join('');   // [action, text, do, off, title, checked]; '-' a line; checked (true/false): one of a choice, ✓ on its own (a client's states, D-641)
    el.addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (!b || b.disabled) return; const it = items.find(i => i[0] === b.dataset.a), f = menu && menu.foco; cerrarMenu(); if (it) it[2](); if (f && f.isConnected && (!document.activeElement || document.activeElement === document.body)) f.focus({ preventScroll: true }); });
    root.append(el);
    const r = el.getBoundingClientRect();
    el.style.left = `${Math.max(I().anchura.barra() + 8, Math.min(x, innerWidth - r.width - 8))}px`; el.style.top = `${Math.max(8, Math.min(y, innerHeight - r.height - 8))}px`;
    const m = menu = { el, fuera: e => { if (!el.contains(e.target)) cerrarMenu(); }, tecla: e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); const f = m.foco; cerrarMenu(); if (f && f.isConnected) f.focus({ preventScroll: true }); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); const bs = [...el.querySelectorAll('button:not(:disabled)')], i = bs.indexOf(document.activeElement); const n = bs[(i + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length]; if (n) n.focus(); }
    } };
    document.addEventListener('pointerdown', m.fuera, true); document.addEventListener('keydown', m.tecla, true);
    window.addEventListener('blur', cerrarMenu); window.addEventListener('resize', cerrarMenu);
    const b0 = el.querySelector('button:not(:disabled)'); if (b0) b0.focus();
    m.foco = foco;
  }

  // ---------- whose a task is (D-870, D-871): «¿Personal o trabajo?» and its clients, in a window under what opens it ----------
  // o: {ancla: () => what it hangs from; q: whose it is now (null, not said yet; PERS; its clients in the order chosen); cara: 'pregunta'
  // (two big buttons: «Personal» answers, «Trabajo» goes on to the clients in the same window) or 'quien' (the clients straight away);
  // dos: with «Personal» and «Trabajo» over the list (a card); guarda: a change of something already there, so a click
  // outside keeps what was marked, as the «Aviso» popover; poner: q => …; foco: () => where the focus goes back}
  // The question is only answered with its buttons: Esc or a click outside leave everything as it was
  let DQ = null;
  // Its field and its window's (D-939): each with its own, what is chosen (nuevaN) and where it is drawn (cajaN, campoN). ven: the window's
  const nuevaN = ven => (ven ? st.nuevaV : st.nueva);
  const cajaN = ven => page && page.querySelector(ven ? '.pt-v .pp-nueva' : '.pp-tareas .pp-nueva');
  const campoN = ven => { const c = cajaN(ven); return c && c.querySelector('[data-pp="nueva"]'); };
  const enVen = el => !!(el && el.closest && el.closest('.pt-v'));
  function vaciarNueva(ven, fotos) { const n = { ...nuevaVacia(), ...(fotos ? { fotos: nuevaN(ven).fotos } : {}) }; if (ven) st.nuevaV = n; else st.nueva = n; }   // fotos: they stay
  const nuevaDicho = ven => { const N = nuevaN(ven); return N.de !== undefined ? N.de : N.cliente ? [N.cliente] : null; };   // what the bar's icon said: null, nothing yet; PERS; its clients ([], work without one)
  const filtroN = ven => (ven ? deFiltro() : st.tcli === PERS ? PERS : st.tcli ? [st.tcli] : null);
  // whose it would be made now; null, it has to be asked (D-870). With a filter on, the filter's (D-872, D-942), unless something else was
  // said for this one under that same filter (D-957): what was said without it, or under another, waits while it is on
  const nuevaDe = ven => { const f = filtroN(ven); return f && nuevaN(ven).df !== JSON.stringify(f) ? f : nuevaDicho(ven); };
  function ponerNueva(q, ven) { const N = nuevaN(ven), f = filtroN(ven), pon = (k, value) => Object.defineProperty(N, k, { value, writable: true, configurable: true, enumerable: false }); pon('de', q); pon('df', f ? JSON.stringify(f) : ''); N.cliente = Array.isArray(q) ? q[0] || '' : ''; }
  const comoDe = q => (q === PERS ? { personal: true } : { clientes: q || [] });   // as nuevaTarea takes it
  // Its field (D-956): what is written and, under it (beside it in the window), one pill with all the rest — the day and its hour, its aviso and
  // whose — that opens the window where it is chosen (portada.js, `campo`). With nothing chosen or written, only its icon
  const diaN = d => { const h = I().hoy(), n = difD(h, d); return n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : n === -1 ? 'Ayer' : `${DS[dow(d)].replace(/^./, c => c.toUpperCase())} ${d.slice(0, 7) === h.slice(0, 7) ? +d.slice(8) : corto(d)}${Math.abs(n) > 300 ? ' ' + d.slice(0, 4) : ''}`; };
  const cuandoN = N => (N.hora ? I().madridISO(N.fecha, N.hora) : N.fecha), pasoN = N => !!(N.fecha && M.avisos.paso(cuandoN(N)));
  function pastillaN(ven) {                    // what the pill says: { h: its HTML, t: the same in words }
    const N = nuevaN(ven), de = nuevaDe(ven), cl = Array.isArray(de) ? de.filter(cliOk) : [], v = (h, si) => `<span class="pp-nv${si ? '' : ' va'}">${h}</span>`;
    const dia = N.fecha ? diaN(N.fecha) + (N.hora ? ', ' + N.hora : '') : 'Sin fecha', l = pasoN(N) ? [] : avisoN(ven), av = l.length ? M.avisos.corto(l, cuandoN(N)) : 'Sin aviso';
    const q = de == null ? 'Para quién' : de === PERS ? 'Personal' : !cl.length ? 'Trabajo' : cl.length > 1 ? `${cl.length} clientes` : nombreC(cl[0]), todos = cl.length > 1 ? cl.map(nombreC).join(', ') : q;
    const foto = N.fotos.length ? `<span class="pp-tfo pp-npend"><img src="${fotosURL(N.fotos[0])}" alt="">${N.fotos.length > 1 ? `<b>${N.fotos.length}</b>` : ''}</span>` : '';
    return { h: foto + v(ICO.fecha + `<em>${esc(dia)}</em>`, N.fecha) + (N.fecha ? v(ICO.aviso + `<em>${esc(av)}</em>`, l.length) : '') + v((cl.length === 1 ? avatar(cl[0], 'xs') : de === PERS || de == null ? ICO.cliente : ICO.maletin) + `<em>${q}</em>`, de != null) + ICO.chev,
      t: [esc(dia), N.fecha ? esc(av) : '', de == null ? 'sin decir para quién' : todos, N.fotos.length ? (N.fotos.length > 1 ? `${N.fotos.length} fotos` : 'una foto') : ''].filter(Boolean).join('; ') };
  }
  // a filter on names the new one's owner in the field, while nothing else is said
  const lemaN = ven => { const f = filtroN(ven), de = nuevaDe(ven); return !f || f !== PERS && !f.length || JSON.stringify(f) !== JSON.stringify(de) ? 'Escribe una tarea…' : f === PERS ? 'Nueva tarea personal' : 'Nueva tarea para ' + (cliDe(f[0]) || { name: '' }).name; };
  function nuevaHTML(ven) {
    const p = pastillaN(ven);
    return `<div class="pp-nueva${ven ? ' v' : ''}" data-tid="nueva"><div class="pp-nl">${ICO.mas}<input type="text" class="pp-nin" data-pp="nueva" placeholder="${esc(lemaN(ven))}" aria-label="Escribe una tarea" autocomplete="off"><button type="button" class="pp-nic" data-pp="ntodo" data-k="ico" title="Fecha, aviso y para quién" aria-label="Fecha, aviso y para quién" aria-haspopup="dialog">${ICO.fecha}</button></div>`
      + `<div class="pp-nch"><button type="button" class="pp-nu" data-pp="ntodo" data-k="uno" title="${p.t}" aria-label="Fecha, aviso y para quién: ${p.t}" aria-haspopup="dialog">${p.h}</button></div></div>`;
  }
  // its pill shows while it is being written, with something written or chosen, or with its window open. The focus is told apart from the CSS
  // (focoN): what it pushes down goes back up only once the click that took the focus away has landed (trasPulsar)
  let focoN = null, pulsa = false;
  const abiertoN = ven => !!(EXT.portada && EXT.portada.campo && EXT.portada.campo.abierto(ven));
  function clasesN(ven) {
    const c = cajaN(ven), i = campoN(ven), N = nuevaN(ven); if (!i) return; const abi = abiertoN(ven);
    c.classList.toggle('abi', abi); c.classList.toggle('con', !!(abi || (focoN && focoN.c === c) || i.value || N.fecha || nuevaDicho(ven) != null || Array.isArray(N.aviso) || N.fotos.length));
    c.querySelectorAll('[data-pp="ntodo"]').forEach(b => b.setAttribute('aria-expanded', String(abi)));
  }
  function focoCampo(e) {
    const c = e.target.closest && e.target.closest('#mesa .pp-nueva');
    if (e.type === 'focusin') { if (c) { const v = enVen(c); if (focoN && focoN.ven !== v) { const w = focoN.ven; focoN = { ven: v, c }; clasesN(w); } focoN = { ven: v, c }; clasesN(v); } return; }
    if (!c || !focoN) return; const mio = focoN, fuera = () => { const a = document.activeElement; if (focoN !== mio || (a && a.closest && a.closest('#mesa .pp-nueva') && enVen(a) === mio.ven)) return; focoN = null; clasesN(mio.ven); };
    if (pulsa) trasPulsar(fuera); else setTimeout(fuera, 0);
  }
  const dqDos = (cls, pre = '') => [['personal', ICO.cliente, 'Personal'], ['trabajo', ICO.maletin, 'Trabajo']].map(([k, ic, t]) => `<button type="button"${cls ? ` class="${cls}"` : ''} data-pp="lcli" data-dq="${pre}${k}">${ic}<span>${t}</span></button>`).join('');
  function dqHTML(g) {                         // its controls say data-pp="lcli": in a window that only looks they are «cambiar», as a card's client (solomira.js)
    if (g.cara === 'pregunta') return `<h3 class="pp-dqt">¿Personal o trabajo?</h3><div class="pp-dq2">${dqDos('pp-dqg')}</div>`;
    const E = esps().map(e => ({ id: e.id, name: e.txt })), CL = (D && D.CL) || I().CL || []; let i = 0;   // the monthly ones and, apart, the sporadic ones (D-207)
    const op = c => `<div class="mx-o" role="option" id="pp-dq-${i}" data-pp="lcli" data-i="${i++}" data-c="${esc(c.id)}" aria-selected="false">${esc(c.name)}</div>`;
    const gr = (t, l) => (l.length ? `<div role="group" aria-label="${t}"><div class="mx-gl" aria-hidden="true">${t}</div>${l.map(op).join('')}</div>` : '');
    return (g.dos ? `<div class="seg pp-dqseg" role="group" aria-label="Personal o trabajo">${dqDos('', 's-')}</div>` : `<h3 class="pp-dqt">¿Para quién?</h3>`)
      + `<div class="pp-dqq"><div class="pp-dqbs"></div><div class="pp-dql" role="listbox" tabindex="0" aria-multiselectable="true" aria-label="Clientes">${op({ id: '', name: 'Sin cliente' })}${E.length ? gr('Mensuales', CL) + gr('Esporádicos', E) : CL.map(op).join('')}</div></div>`
      + `<button type="button" class="btn pp-dqok" data-pp="lcli" data-dq="listo">Listo</button>`;
  }
  const dqLista = () => DQ && DQ.pop.querySelector('.pp-dql');
  // what is chosen, marked: a name in its row and in a bubble over the list
  function dqMarcas() {
    const g = DQ, L = dqLista(); if (!L) return;
    const bs = g.pop.querySelector('.pp-dqbs'), l = g.l.filter(cliOk);
    bs.innerHTML = l.length ? l.map(c => `<button type="button" class="pp-dqb" data-pp="lcli" data-dq="quita" data-c="${esc(c)}" title="Quitar ${nombreC(c)}" aria-label="Quitar ${nombreC(c)}"><span>${nombreC(c)}</span>${ICO.x}</button>`).join('') : '<span class="pp-dqv">Elige uno o varios</span>';
    L.querySelectorAll('.mx-o').forEach(o => o.setAttribute('aria-selected', String(o.dataset.c ? l.includes(o.dataset.c) : !l.length)));
    g.pop.querySelector('.pp-dqq').hidden = g.per;
    g.pop.querySelectorAll('[data-dq^="s-"]').forEach(b => { const on = (b.dataset.dq === 's-personal') === g.per; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  }
  function dqActiva(i, centrar) {              // the row the keys are on
    const g = DQ, L = dqLista(); if (!L) return; const ops = [...L.querySelectorAll('.mx-o')]; if (!ops.length) return;
    g.act = Math.max(0, Math.min(ops.length - 1, i)); const o = ops[g.act];
    ops.forEach(x => x.classList.toggle('act', x === o)); L.setAttribute('aria-activedescendant', o.id);
    const t = o.offsetTop, h = o.offsetHeight, H = L.clientHeight;   // only its list scrolls
    if (centrar === true) L.scrollTop = t - (H - h) / 2; else if (centrar !== null) { if (t < L.scrollTop + 24) L.scrollTop = t - 24; else if (t + h > L.scrollTop + H - 24) L.scrollTop = t + h - H + 24; }   // 24: out of the faded edge
  }
  function dqDibuja() {
    const g = DQ; g.pop.innerHTML = dqHTML(g); g.pop.setAttribute('aria-label', g.cara === 'pregunta' ? '¿Personal o trabajo?' : '¿Para quién?');
    dqMarcas(); colocarDQ();
    const L = dqLista(); if (L) { const i = [...L.querySelectorAll('.mx-o')].findIndex(o => o.getAttribute('aria-selected') === 'true'); dqActiva(Math.max(0, i), i > 0 ? true : undefined); }
    dqFoco();
  }
  function dqFoco() { const g = DQ, f = g && g.pop.querySelector(g.cara === 'pregunta' ? '[data-dq="personal"]' : g.per ? '[data-dq="s-personal"]' : '.pp-dql'); if (f) f.focus({ preventScroll: true }); }
  const DQ_MIN = 240;                          // the least it needs to be useful: its bubbles, two rows of the list and «Listo»
  function colocarDQ() {                       // under what it hangs from, inside the Mesa's place (D-810); its side, chosen when it opens and kept (from the question to the clients, again if they don't fit). In a low window its list scrolls: it never covers what it hangs from
    const g = DQ; if (!g) return; const A = I().anchura, izq = A.barra(), m = 8, sep = 6, n = g.o.ancla && g.o.ancla();
    const r = n && n.isConnected && n.getClientRects().length ? n.getBoundingClientRect() : g.r || { left: izq + A.util() / 2 - 152, top: 120, bottom: 120 }; g.r = r;
    const vw = document.documentElement.clientWidth, vh = window.innerHeight, w = g.pop.offsetWidth, abajo = vh - m - r.bottom - sep, sobre = r.top - sep - m;
    if (g.arriba == null || (g.elige && (g.arriba ? sobre : abajo) < DQ_MIN)) { const H = g.pop.offsetHeight; g.arriba = H > abajo && (H <= sobre || (abajo < DQ_MIN && sobre > abajo)); g.pop.classList.toggle('arriba', g.arriba); }
    g.elige = false; const hay = g.arriba ? sobre : abajo; g.pop.style.maxHeight = hay >= DQ_MIN ? Math.floor(hay) + 'px' : ''; const h = g.pop.offsetHeight;
    g.pop.style.left = Math.round(Math.min(Math.max(izq + m, r.left), vw - m - w)) + 'px';
    g.pop.style.top = Math.round(Math.max(m, g.arriba ? r.top - sep - h : Math.min(r.bottom + sep, vh - m - h))) + 'px'; dqBordes();
  }
  const dqSuyo = t => !!(DQ && t && (DQ.pop.contains(t) || (DQ.o.guarda && DQ.o.ancla && (n => !!(n && n.contains(t)))(DQ.o.ancla()))));   // its own, or what opens and closes it
  const dqDoble = () => performance.now() - DQ.ya < 350;
  const dqFuera = e => { if (DQ && !dqSuyo(e.target) && !dqDoble()) salirDQ(); };
  const dqMueve = e => { if (!DQ) return; if (e && e.target && e.target.nodeType === 1 && DQ.pop.contains(e.target)) dqBordes(); else colocarDQ(); };
  const dqBordes = () => { const L = dqLista(); if (!L) return; const y = L.scrollTop; L.classList.toggle('antes', y > 4); L.classList.toggle('sigue', L.scrollHeight - L.clientHeight - y > 4); };   // more names over or under: that edge fades
  const dqBlur = () => setTimeout(() => { const a = document.activeElement; if (DQ && a && a.tagName === 'IFRAME') salirDQ(); }, 0);   // a click in Finanzas' frame: this page doesn't see it
  function abrirDQ(o) {
    cerrarDQ(false); cerrarMenu();
    const X = I(), root = X && X.root && X.root(); if (!root || root.classList.contains('client') || !puede()) return false;
    const pop = document.createElement('div'); pop.className = 'pp-dq'; pop.setAttribute('role', 'dialog');
    root.append(pop);
    DQ = { pop, o, cara: o.cara, dos: !!o.dos, per: o.q === PERS, l: Array.isArray(o.q) ? o.q.slice() : [], act: 0, toca: !!o.toca, arriba: null, t0: performance.now(), ya: -1e4, tec: '', tecT: 0 };
    dqDibuja(); pop.getBoundingClientRect(); pop.classList.add('on');
    const n = o.ancla && o.ancla(), c = n && n.closest('.pp-card, .dv, .pp-nueva'); if (c && window.ResizeObserver) { DQ.ro = new ResizeObserver(() => colocarDQ()); DQ.ro.observe(c, { box: 'border-box' }); }   // the card, just turned to edit, finds its height a moment later: it follows it
    document.addEventListener('pointerdown', dqFuera, true); document.addEventListener('scroll', dqMueve, true); window.addEventListener('resize', dqMueve); window.addEventListener('blur', dqBlur);
    pop.addEventListener('click', dqClic);
    pop.addEventListener('pointermove', e => { const x = e.target.closest('.mx-o'); if (x && DQ && +x.dataset.i !== DQ.act) dqActiva(+x.dataset.i, null); });
    return true;
  }
  function cerrarDQ(volver) {
    const g = DQ; if (!g) return; DQ = null; g.pop.remove(); if (g.ro) g.ro.disconnect();
    document.removeEventListener('pointerdown', dqFuera, true); document.removeEventListener('scroll', dqMueve, true); window.removeEventListener('resize', dqMueve); window.removeEventListener('blur', dqBlur);
    const f = volver && g.o.foco && g.o.foco(); if (f && f.isConnected) f.focus({ preventScroll: true });
    retomar();
  }
  function salirDQ() { const g = DQ; if (!g) return; cerrarDQ(false); if (g.o.guarda && g.toca) g.o.poner(g.per ? PERS : g.l.slice()); }
  function dqListo(q) { const g = DQ; if (!g) return; cerrarDQ(true); g.o.poner(q); }
  function dqMarca(i) {                        // a row: its client added or taken away; «Sin cliente», none
    const g = DQ, L = dqLista(), o = L && L.querySelector(`.mx-o[data-i="${i}"]`); if (!o) return;
    const c = o.dataset.c; g.toca = true; g.l = !c ? [] : g.l.includes(c) ? g.l.filter(x => x !== c) : [...g.l.filter(cliOk), c];   // (a client that is gone doesn't stay the first of the new ones)
    const y = o.getBoundingClientRect().top; dqMarcas(); dqActiva(i, null); colocarDQ();
    L.scrollTop += o.getBoundingClientRect().top - y;   // the bubbles took another line, or left one: what was pressed stays under the pointer
  }
  function dqClic(e) {
    const g = DQ; if (!g || (e.detail > 0 && dqDoble())) return;   // the second click of a double click on «Trabajo»: never on what came under it
    const o = e.target.closest('.mx-o'), b = e.target.closest('[data-dq]'), k = b && b.dataset.dq;
    if (o) { dqMarca(+o.dataset.i); dqFoco(); return; }
    if (k === 'personal') dqListo(PERS);
    else if (k === 'trabajo') { g.cara = 'quien'; g.elige = true; g.ya = performance.now(); dqDibuja(); }
    else if (k === 's-personal' || k === 's-trabajo') { g.per = k === 's-personal'; g.toca = true; dqMarcas(); colocarDQ(); if (e.detail > 0 || !g.per) dqFoco(); }
    else if (k === 'quita') { const i = [...g.pop.querySelectorAll('.pp-dqb')].indexOf(b); g.toca = true; g.l = g.l.filter(x => x !== b.dataset.c); dqMarcas(); colocarDQ(); const bs = g.pop.querySelectorAll('.pp-dqb'); (e.detail > 0 || !bs.length ? dqLista() : bs[Math.min(i, bs.length - 1)]).focus({ preventScroll: true }); }
    else if (k === 'listo') dqListo(g.per ? PERS : g.l.slice());
  }
  // its keys, before anything under it (alTeclear): Tab goes round inside; in the list ↑ ↓, Home, End and the first letters move, Enter and
  // Space mark; Esc closes it. The Enter that opened it, held or pressed twice, answers nothing
  function dqTecla(e) {
    const g = DQ, k = e.key, a = document.activeElement, L = dqLista(), para = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (e.isComposing || e.metaKey || e.ctrlKey) { if (String(k).toLowerCase() === 'z') para(); else e.stopPropagation(); return; }   // ⌘Z: never what is under it
    if (k === 'Escape') { para(); cerrarDQ(true); return; }
    if ((k === 'Enter' || k === ' ') && (e.repeat || performance.now() - g.t0 < 250)) { para(); return; }
    if (k === 'Tab') {
      para(); const f = [...g.pop.querySelectorAll('button, .pp-dql')].filter(x => x.getClientRects().length && !x.closest('[hidden]')), i = f.indexOf(a), n = f[(i < 0 ? (e.shiftKey ? f.length - 1 : 0) : i + (e.shiftKey ? -1 : 1) + f.length) % f.length];
      if (n) n.focus({ preventScroll: true }); return;
    }
    if (g.cara === 'pregunta' && /^Arrow/.test(k)) { para(); const bs = [...g.pop.querySelectorAll('.pp-dqg')], n = bs[a === bs[0] ? 1 : 0]; if (n) n.focus({ preventScroll: true }); return; }
    if (L && a === L) {
      if (k === 'ArrowDown' || k === 'ArrowUp') { para(); dqActiva(g.act + (k === 'ArrowDown' ? 1 : -1)); return; }
      if (k === 'Home' || k === 'End') { para(); dqActiva(k === 'Home' ? 0 : 1e6); return; }
      if (k === 'Enter' || k === ' ') { para(); dqMarca(g.act); return; }
      if (k.length === 1 && !e.altKey) {       // as the Mesa's dropdowns: letters typed in a row
        para(); const now = performance.now(), sin = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), ops = [...L.querySelectorAll('.mx-o')];
        g.tec = (now - g.tecT < 700 ? g.tec : '') + sin(k); g.tecT = now; const d = g.act + (g.tec.length === 1 ? 1 : 0), o = [...ops.slice(d), ...ops.slice(0, d)].find(x => sin(x.textContent).startsWith(g.tec)); if (o) dqActiva(+o.dataset.i); return;
      }
    }
    e.stopPropagation();                       // a button's own Enter and Space
  }

  // ---------- events ----------
  // the new task's aviso (D-588, D-958): with a day that hasn't passed, kept here (N.aviso) until the task is made (crearDesdeCampo); without
  // choosing, the tasks' own or a personal one's (avPers), and choosing just that is not choosing. The day removed, what was chosen goes with it
  // a new personal task is told at its hour, not when the work ones are (D-865, D-876), and with Tareas' notices off, never: its own
  // aviso, written once the task is made, also without a day (for when it has one)
  const avPers = () => { const A = M.avisos, t = A && A.ajustes && A.ajustes().tipos.tar; return t && t.on ? ['0'] : []; };
  async function avisoNueva(id, l) {
    if (!M.avisos || !M.avisos.cosa) return;
    const a = await M.avisos.cosa('tar|' + id, l).catch(() => null);
    if (!a || !a.ok) I().toast('La tarea se ha creado, pero su aviso no se pudo guardar.', { error: true });
  }
  // what the new one would be told: its own list, or the one it is born with. Before knowing whose it is, the work ones'
  const deSerie = ven => { const t = M.avisos.ajustes().tipos.tar; return nuevaDe(ven) === PERS ? avPers() : t && t.on ? t.cuando || [] : []; };
  const avisoN = ven => { const l = nuevaN(ven).aviso; return Array.isArray(l) ? l : deSerie(ven); };
  const mismoAv = (a, b) => { const o = l => l.map(x => JSON.stringify(x)).sort().join(); return o(a) === o(b); };
  function ponAviso(l, ven) { const N = nuevaN(ven); if (mismoAv(l, deSerie(ven))) delete N.aviso; else N.aviso = l; pastillaPon(ven); }
  // the pill, again, without drawing the field: what is written in it and its caret stay
  function pastillaPon(ven) {
    const c = cajaN(ven), b = c && c.querySelector('.pp-nu'), i = campoN(ven); if (!b || !i) return;   // its window going away keeps the box, inert, without its field
    const p = pastillaN(ven), t = document.createElement('template'), pon = (n, k, v) => { if (n.getAttribute(k) !== v) n.setAttribute(k, v); }, dice = decod(p.t);
    t.innerHTML = p.h; if (b.innerHTML !== t.innerHTML) b.innerHTML = p.h;   // against what is there, not what was last written: a drawing changes it too
    pon(b, 'title', dice); pon(b, 'aria-label', 'Fecha, aviso y para quién: ' + dice); pon(i, 'placeholder', lemaN(ven)); clasesN(ven);
  }
  const decod = t => { const e = document.createElement('i'); e.innerHTML = t; return e.textContent; };
  function camposNueva(ven) {                  // its day, its hour or whose, just chosen
    const N = nuevaN(ven); if (!N.fecha) N.hora = '';
    if (!N.fecha || pasoN(N)) delete N.aviso;   // its aviso goes with its day, also a day gone past: never kept unseen (D-588, review of lot 5)
    pastillaPon(ven);
  }
  // a press outside is also the click on something: what it moves waits for that click, so what was pressed is still under the pointer
  function trasPulsar(f) {
    const G = window, una = () => { if (!f) return; const h = f; f = null; G.removeEventListener('click', una, true); G.removeEventListener('pointerup', sube, true); G.removeEventListener('pointercancel', sube, true); setTimeout(h, 0); };
    const sube = () => setTimeout(una, 0); G.addEventListener('click', una, true); G.addEventListener('pointerup', sube, true); G.addEventListener('pointercancel', sube, true);
  }
  const trasClic = f => (pulsa ? trasPulsar(f) : f());
  function abrirTodo(ven, tecla) {             // its window (portada.js); pressed again, it closes keeping what was chosen
    const C = EXT.portada && EXT.portada.campo; if (!C) { I().toast('No se ha cargado la ventana de la tarea. Recarga la Mesa.', { error: true }); return; }
    if (C.abierto(ven)) C.cerrar(true); else C.abrir(ven, tecla);
  }
  // whose a task is, changed in its card: a step of ⌘Z of its own; the same clients in another order is no change (D-837), and another
  // «whose» closes its eye (D-378)
  function decir(id, q) {
    const v = x => JSON.stringify(I().deQuien.quien(x)), C = CARD && CARD.id === id ? CARD : null, s0 = !!(C && C.sinDecir); let igual = false; if (C) C.sinDecir = false;
    return cambiar(id, x => { const a = v(x), n = ponerDe(x, q === PERS ? 'personal' : q); igual = v(n) === a; return igual ? null : n; }).then(bien => { if (C && !bien && !igual) C.sinDecir = s0; pintar(); quienCard(id); return avisoNace(id, C); });   // not written: it still has to be said
  }
  function deCard() {
    if (DQ) { if (performance.now() - DQ.t0 > 400) salirDQ(); return; }
    const id = CARD.id, r = TK.get(id); if (!r || CARD.ext) return;
    const nueva = CARD.sinDecir;               // from its «Trabajo»: it is said, the clients are left (D-873)
    abrirDQ({ ancla: () => ov && ov.querySelector('button.pp-ccli, .pp-cqz'), q: nueva ? null : esPersonal(r) ? PERS : clis(r), cara: 'quien', dos: !nueva, guarda: true, toca: nueva, foco: () => { focoQuien(); return null; }, poner: q => decir(id, q) });
  }
  // a personal task made in this card has its own aviso (avPers), unless it was given one there; work again there, it goes
  function avisoNace(id, C) {
    const r = TK.get(id), A = M.avisos, ref = 'tar|' + id; if (!C || !C.nace || C.id !== id || !r || r._b || !A || !A.propio || !A.cosa) return;
    const l = A.propio(ref);
    if (esPersonal(r)) { if (l == null) { C.avPers = avPers(); return avisoNueva(id, C.avPers); } }
    else if (C.avPers && JSON.stringify(l) === JSON.stringify(C.avPers)) { C.avPers = null; return A.cosa(ref, null).catch(() => null); }
  }
  let creandoCampo = false;                    // a second Enter while the first is being saved: nothing (review of lot 5)
  async function crearDesdeCampo(q, ven) {     // q: whose, once it has been asked
    if (creandoCampo) return; creandoCampo = true;
    try { await crearDesdeCampo0(q, ven); } finally { creandoCampo = false; }
  }
  // the client chosen for a new task was deleted before saving it: it is made without them, and says so, as what Finanzas makes (D-888)
  const decirSin = (pide, r) => { const t = r && I().deQuien.sin(I().deQuien.lista(pide), r); if (t) I().toast(t, { ms: 6000, key: 'pp-sincli' }); };
  async function crearDesdeCampo0(q, ven) {
    const inp = campoN(ven), txt = inp ? inp.value.trim() : '', N = nuevaN(ven), de = q !== undefined ? q : nuevaDe(ven);
    if (!txt) return;
    // nothing says whose it is: asked under the field (D-870). Closed without an answer, nothing is made and what is written stays
    if (de == null) { abrirDQ({ ancla: () => cajaN(ven), q: null, cara: 'pregunta', poner: x => crearDesdeCampo(x, ven), foco: () => campoN(ven) }); return; }
    const r = await nuevaTarea({ txt, fecha: N.fecha, hora: N.hora, ...comoDe(de), fotos: N.fotos }); if (!r) return;
    // its aviso, once the task is made: a personal one's own (D-876), or the one chosen (D-588, D-958), but not for a day gone past meanwhile: it can't arrive
    const suyo = de === PERS && N.aviso === undefined ? avPers() : null, pasa = r.fecha && M.avisos && M.avisos.paso && M.avisos.paso(r.hora ? I().madridISO(r.fecha, r.hora) : r.fecha);
    if (suyo || (Array.isArray(N.aviso) && r.fecha && !pasa)) await avisoNueva(r.id, suyo || N.aviso);
    if (de !== PERS) decirSin(de, r);
    vaciarNueva(ven);
    if (inp && inp.value.trim() === txt) inp.value = '';   // what was typed meanwhile stays
    pintar();
    const n = campoN(ven); if (n) n.focus();
    noSeVe(r, !ven);
  }
  let cerradaT = 0;
  const verCamp = id => { if (M.campanasUI && M.campanasUI.abrir) M.campanasUI.abrir(id, { t: 'pp' }); };
  // what a day of its window makes (D-584, D-585), whose its filter says (D-942)
  const diaCrear = () => { if (I().root().classList.contains('client')) return null; const f = deFiltro(); return { cliente: Array.isArray(f) ? f[0] || '' : '', personal: f === PERS, trabajo: !!f && f !== PERS && !f.length, donde: 'tareas', ve: true, hecha: r => noSeVe(r) }; };
  // something just made that the filter hides (the window's, or the client's of the page, when it was said to be another's, D-957): said, with how
  // to see it. Nothing goes away in silence
  function noSeVe(r, pag) {
    if (!r || (pag ? !st.tcli || conCli(r, st.tcli) : !EXT.portada || !EXT.portada.abierta('tareas') || pasaV(r))) return;
    I().toast(`«${r.txt}» está creada, pero el filtro no la enseña.`, { action: 'Quitar filtros', ms: 6000, key: 'pp-novev', onAction: () => { if (pag) st.tcli = null; else st.tf = { q: [], t: [], noh: false }; pintar(); } });
  }
  // the window of Tareas, in a view (D-938): opened in it, or closed with «lista»
  function verTareas(v) {
    const E = EXT.portada; if (!E) return;
    if (v !== 'semana' && v !== 'mes') { if (E.abierta('tareas')) E.venCerrar(true); return; }
    const era = st.vista; st.vista = v; if (E.abierta('tareas')) { pintar(); if (era !== v) arribaV(); } else E.venAbrir('tareas', { vista: v });
  }
  const arribaV = () => { const b = page && page.querySelector('.pt-v[data-t="tareas"] .pt-vb'); if (b) b.scrollTop = 0; };   // other days: from the top
  const deV0 = (el, id) => { const v = el.closest('.pt-v'); return v ? { de: `.pt-v[data-t="${v.dataset.t}"] [data-pp="tver"][data-id="${CSS.escape(id)}"]` } : undefined; };   // opened from the window, the focus goes back to it
  function alClic(e) {
    const X = I(); if (!X || !X.root) return;
    const root = X.root(); if (!root || !root.contains(e.target)) return;
    if (DQ && DQ.pop.contains(e.target)) return;   // its own clicks (dqClic)
    if (DQ && e.detail > 0 && dqDoble()) { e.preventDefault(); e.stopPropagation(); return; }   // the second click of a double one on «Trabajo», when it went to its other side (D-870): nothing under it opens
    if (M.calendario && M.calendario.movido && M.calendario.movido() && !e.target.closest('.pp-ck') && e.target.closest('.pp-fi, .pp-mt, .pp-sd, .pp-md, .pp-tareas .pp-tk, .pp-tareas [data-dz], .pp-tareas .pp-tv, .pp-sin, .pt-vb')) { e.preventDefault(); e.stopPropagation(); return; }   // the click that ends a move (D-373), also in the Lista (D-412); a checkbox's is never it (a move never starts on one)
    if (e.detail >= 2 && !CARD && Date.now() - cerradaT < DBL + 200) { e.preventDefault(); e.stopPropagation(); return; }   // the second click of the double click that closed a card: never on what was under it (D-209)
    if (st.on && e.target.closest('.tabs [data-act="client"]')) { if (e.target.closest('[data-act="client"]') && e.target.closest('[data-act="client"]').dataset.id === X.curClient) cerrar(); return; }   // another client: its tab opens it (and M.openClient closes the page)
    if (CARD && enCard(e.target)) { clicCard(e); return; }
    if (st.hh && st.on && !e.target.closest('.pp-hhw')) { st.hh = null; setTimeout(() => { if (st.on && !st.hh) pintar(); }, 0); }   // a click outside «Hechas hoy» closes it, and does what it does: drawn after this click (a checkbox keeps what it was given, review of lot 3)
    // a task or a note in small: a click opens it big (D-182); its checkbox and its photo, as before
    const it = st.on && page && page.contains(e.target) && !e.target.closest('.pp-ck, [data-pp="foto"], [data-pp="reprog"], [data-pp="tn-ojo"]') && e.target.closest('[data-tid]:not([data-tid="nueva"]), [data-nid]');
    if (it && TK.has(it.dataset.tid || it.dataset.nid)) { const hh = !!it.closest('.pp-hh'), id = it.dataset.tid || it.dataset.nid; abrirCard(id, deV0(it, id)); if (hh) { st.hh = null; pintar(); } return; }
    // the empty part of a day in Semana or Mes, or its «N más»: all of that day in its window (D-390), also of an empty day, to make
    // there: a task without a client or with the filter's, a session or a meeting (D-584)
    const dia = st.on && page && page.contains(e.target) && e.target.closest('.pp-sd[data-day], .pp-md[data-day]');
    if (dia && !e.target.closest('[data-pp], input, button, a')) {
      const d = dia.dataset.day;
      if (M.diaVentana) M.diaVentana.abrir({ dia: d, ancla: dia, crear: diaCrear(), items: () => (DIA_V.get(d) || []).map(x => ({ ...x, abrir: () => (x.camp ? verCamp(x.camp) : abrirCard(x.id, { de: `.pt-v [data-day="${CSS.escape(d)}"] [data-tid="${CSS.escape(x.id)}"], .pt-v [data-tid="${CSS.escape(x.id)}"][data-dias*="${CSS.escape(d)}"]` })) })) });   // a bar is the grid's, not the day's (D-632)
      return;
    }
    const a = e.target.closest('[data-pp]'); if (!a) return;
    const k = a.dataset.pp;
    if (k === 'tn-ojo' && st.on && page.contains(a)) { verTN(a.dataset.id); return; }   // a sporadic client's task or note (D-378)
    if (k === 'logo') { if (!root.classList.contains('client')) { if (st.on) { if (st.camp) { if (EXT.camp && EXT.camp.cerrar) EXT.camp.cerrar(); st.camp = null; st.campDe = null; st.campVc = null; ssSet(SS_CAMP, null); } if (st.esp) salirEsp(false); else if (!st.esp) pintar(); page.scrollTop = 0; } else abrir(); } return; }
    if (k.startsWith('cmp-') && st.on && page.contains(a) && st.camp && EXT.camp && EXT.camp.clic) { EXT.camp.clic(k, a, e); return; }   // a campaign's page (campanas.js, D-392)
    if (k.startsWith('ep-') && st.on && page.contains(a) && st.esp && EXT.ficha && EXT.ficha.pagClic) { EXT.ficha.pagClic(k, a, e); return; }   // its page (sesiones.js)
    if (!st.on || (!page.contains(a) && k !== 'fnav')) return;
    if (k === 'fnav') { const det = root.querySelector('.detail'); if (det._ppIr) det._ppIr(+a.dataset.d); return; }
    if (k === 'campana') { verCamp(a.dataset.cmp); return; }   // a monthly client's campaign, under its block (D-392)
    if (k.startsWith('pt-')) { if (EXT.portada) EXT.portada.clic(k, a, e); return; }   // the four cards (portada.js, D-906)
    if (k === 'mas') { st.abiertos.add(a.dataset.c); pintar(); return; }
    if (k === 'plegar') { st.plg[a.dataset.p] = !st.plg[a.dataset.p]; if (a.dataset.p === 'tareas') ssSet(SS_TAREAS, st.plg.tareas ? '1' : '0'); pintar(); const b = page.querySelector(`[data-pp="plegar"][data-p="${a.dataset.p}"]`); if (b) b.focus({ preventScroll: true }); return; }
    if (k === 'fila') { st.fila = +a.dataset.n; lsSet(LS_FILA, String(st.fila)); pintar(); return; }
    if (k === 'tvista') { verTareas(a.dataset.v); return; }
    if (k === 'hhoy') { const de = a.dataset.c; st.hh = st.hh === de ? null : de; pintar(); const b = page.querySelector(`[data-pp="hhoy"][data-c="${CSS.escape(de)}"]`); if (b) b.focus({ preventScroll: true }); return; }   // D-411
    if (k === 'nhechas') { st.nHechas = !st.nHechas; pintar(); const b = page.querySelector('[data-pp="nhechas"]'); if (b) b.focus({ preventScroll: true }); return; }   // D-385
    if (k === 'alcance') { st.alcance = a.dataset.r; lsSet(LS_ALC, st.alcance); pintar(); return; }
    if (k === 'tnav') { if (st.vista === 'semana') st.tsem += +a.dataset.d; else st.tmes += +a.dataset.d; pintar(); arribaV(); return; }
    if (k === 'tcli') { st.tcli = a.dataset.c || null; pintar(); return; }
    if (k === 'esp') { abrirCard(a.dataset.id, { de: `.clf[data-id="${CSS.escape(a.dataset.id)}"] .clf-b, .tj-b[data-pp="esp"][data-id="${CSS.escape(a.dataset.id)}"]` }); return; }
    if (k === 'es-ent') { if (!ESQ.has(a.dataset.c)) entregaMarcar(a.dataset.id, a.dataset.c, a.dataset.e); return; }   // its card is still closing: a second click does nothing (D-787)
    if (k === 'es-cob') { if (!ESQ.has(a.dataset.c)) cobrar(a.dataset.id); return; }
    if (k === 'sentrega') { abrirCard(a.dataset.id, { de: `[data-pp="sentrega"][data-id="${CSS.escape(a.dataset.id)}"]` }); return; }   // D-789
    if (k === 'esp-nuevo') { if (EXT.ficha && EXT.ficha.nuevo) EXT.ficha.nuevo(); return; }
    if (k === 'reprog') { reprogramar(a.dataset.id, a); return; }
    if (k === 'ntodo') { if (e.detail < 2) abrirTodo(enVen(a), !e.detail); return; }   // the second click of a double one doesn't close what the first opened
    if (k === 'foto') { verFoto(a.dataset.id, a.dataset.i); return; }
    if (k === 'cliente') { abrirCliente(a.dataset.c, a.dataset.key); return; }
    if (k === 'entrega') { const id = a.dataset.id; (async () => { await abrirCliente(a.dataset.c, a.dataset.key); if (M.entregasUI && M.entregasUI.abrir) setTimeout(() => M.entregasUI.abrir(id), 60); })(); return; }   // D-290
    if (k === 'cobro') { const c = a.dataset.c; if (espDe(c)) abrirEsp(c, { cobros: true }); else if (I().cob) I().cob.dlgCliente(c, 'cobros'); return; }   // its «Cobros» (D-235)
    if (k === 'abrir') { abrirPost(a.dataset.key, a.dataset.slot); return; }
    if (k === 'hs') { (async () => { const key = a.dataset.key; if (X.S && X.S.key === key) cerrar(); else if (!(await abrirTablero(() => irOpen(key)))) return; if (M.hs && M.hs.ver) M.hs.ver(true); })(); return; }
  }
  function marcarEnTexto(cas) {                // «[] » ↔ «[x] » in the note or the details, read: a step of the tasks' ⌘Z (D-204)
    const E = ES(), id = CARD && CARD.id, r = id && TK.get(id); if (!E || !r) return;
    const ln = +cas.dataset.ln, det = !!cas.closest('.pp-cd'), n = E.alternar(det ? r.detalles : r.txt, ln); if (n == null) return;
    const foco = document.activeElement === cas;
    cambiar(id, x => { if (det) x.detalles = n; else x.txt = n; return x; }).then(() => {
      pintar();
      if (foco && ov) { const b = ov.querySelector(`${det ? '.pp-cd' : '.pp-cn'} .pp-em.ca[data-ln="${ln}"]`); if (b) b.focus({ preventScroll: true }); }
    });
  }
  // a click on the card (D-209): open, a click writes where it is pressed (the title, the note, «Detalles», a subtask; the date
  // or the client also opens its control); what works with a click works as before (its checkbox, a checkbox or a link drawn
  // in the text, its photos, its buttons); a click outside or its × closes it, also writing (what is written goes in); the
  // second click of a double click never closes it nor moves the caret
  const seleccionando = () => { const s = getSelection(); return !!(s && !s.isCollapsed && s.anchorNode && enCard(s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentNode)); };
  function clicCard(e) {
    const t = e.target, c = ov.firstChild;
    if (CARD.pd) { CARD.pd = false; return; }   // the click that closed one of the mesa's menus, calendars or the «/» menu
    if (CARD.ext && CARD.ext.clic && CARD.ext.clic(e)) return;
    const a = t.closest('[data-pp]'), k = a && a.dataset.pp;
    if (k === 'ampliar') { if (e.detail < 2) ampliar(!CARD.amplia); return; }   // the second click of a double click: nothing
    if (k === 'cerrar') { if (e.detail < 2) cerrarCard(); return; }
    if ((k === 'fin' || k === 'fin-x') && CARD.ed) {   // a task's end (D-590): «– Fin», the next day; ×, none; a step of ⌘Z each
      const id = CARD.id;
      cambiar(id, x => { if (x.tipo !== 'tarea') return null; if (k === 'fin') { if (!x.fecha || x.fin) return null; x.fin = finNuevo(x); } else { if (!x.fin) return null; delete x.fin; } return x; })
        .then(ok => { if (!ok) return; pintar(); finCard(id, k === 'fin' ? '[data-pp="fin-fecha"]' : '[data-pp="fin"]'); });
      return;
    }
    const cas = t.closest('.pp-em.ca[data-ln]'); if (cas && !CARD.ed) { marcarEnTexto(cas); return; }   // a checkbox drawn in the text, read: marked (D-204)
    if (t.closest('a.pp-ea')) return;          // a link opens in another tab; the card stays (D-204)
    if (k === 'foto') { verFoto(a.dataset.id, a.dataset.i); return; }
    if (k === 'cmas') { nuevaSub(); return; }
    if (k === 'csx') { quitarSub(a.closest('.pp-csub')); return; }
    if (k === 'tn-ojo') { if (CARD && CARD.ed && CARD.id === a.dataset.id) guardarCard(false); verTN(a.dataset.id); return; }   // D-378; writing: what is written first
    if (k === 'lcli' && a.tagName === 'BUTTON') { if (a.dataset.dq === 'c-personal') decir(CARD.id, PERS).then(focoQuien); else deCard(); return; }   // whose it is (D-871, D-873)
    if (t.closest('.pp-ck, input, select, button, [contenteditable="plaintext-only"], .mx-sel, .mx-f')) return;
    if (e.detail >= 2) return;                 // the double click decides (alDobleClic)
    CARD.peq = false;
    if (!c.contains(t)) { cerrarCard(); return; }   // outside: closed at once, writing too
    if (CARD.ed || CARD.ext || seleccionando()) return;   // writing, the click is the field's; text being selected stays selected
    const ctl = t.closest('[data-pp="lfecha"], [data-pp="lcli"]');
    if (ctl) { editar(true, null, ctl.dataset.pp === 'lfecha' ? '.pp-cfecha' : '.pp-ccli'); return; }
    const sub = t.closest('.pp-csub[data-sid]');
    if (sub) { editar(true, null, `.pp-cst[data-sid="${CSS.escape(sub.dataset.sid)}"]`); return; }
    if (t.closest('[data-pp="ct"], [data-pp="cn"], .pp-cd')) editar(true, { x: e.clientX, y: e.clientY });
  }
  function alDobleClic(e) {
    if (CARD && enCard(e.target)) {            // writing, where it was double clicked (the double click that opened it: at the end)
      clearTimeout(CARD.cierre);
      if (CARD.ampT && Date.now() - CARD.ampT < DBL) return;   // the second click of a double click on «Ampliar», now under it (a sheet too)
      if (CARD.ext) { if (CARD.ext.dbl) CARD.ext.dbl(e); return; }
      if (e.target.closest('[data-pp="ampliar"], [data-pp="cerrar"], a.pp-ea, .pp-em.ca[data-ln]')) return;
      if (!CARD.ed && !e.target.closest('.pp-ck, [data-pp="foto"]')) editar(true, CARD.peq ? null : { x: e.clientX, y: e.clientY });
      return;
    }
    if (!st.on || !page || !page.contains(e.target)) return;
    if (e.target.closest('[data-pp="trango"]')) { if (st.vista === 'semana') st.tsem = 0; else st.tmes = 0; pintar(); arribaV(); }
  }
  function alCambiar(e) {
    if (!enCard(e.target) && !(st.on && page && page.contains(e.target))) return;
    const t = e.target;
    if (st.camp && !enCard(t) && EXT.camp && EXT.camp.cambio && EXT.camp.cambio(t)) return;   // a campaign's page (D-392)
    if (st.esp && !enCard(t) && EXT.ficha && EXT.ficha.pagCambio && EXT.ficha.pagCambio(t)) return;   // its page (D-377)
    if (CARD && CARD.ext && enCard(t) && CARD.ext.cambio && CARD.ext.cambio(e)) return;   // a session's sheet, a sporadic client's file (sesiones.js)
    // the card's date (D-182): saved at once, the card stays as it is (its control is finishing its gesture)
    if (t.matches('.pp-cfecha')) { const v = /^\d{4}-\d{2}-\d{2}$/.test(t.value) ? t.value : '', h = v && /^\d{2}:\d{2}$/.test(t.dataset.hora || '') ? t.dataset.hora : ''; if (!v) delete t.dataset.hora; horaSuf(t, h); cambiar(t.dataset.id, x => { if (v) moverInicio(x, v, h); else moverInicio(x, '', ''); return x; }).then(() => { pintar(); finCard(t.dataset.id); avisoCard(t.dataset.id); }); return; }   // its hour with it (D-384); its end moves with it (D-590)
    if (t.matches('[data-pp="fin-fecha"]') && CARD && enCard(t)) {   // a task's last day (D-590): never before its date; its own date is no end
      const id = CARD.id, r = TK.get(id), v = /^\d{4}-\d{2}-\d{2}$/.test(t.value) ? t.value : '';
      if (!r || !r.fin) return;
      if (!v || v === r.fin.fecha) { finCard(id); return; }
      if (!r.fecha || v < r.fecha) { I().toast('El fin no puede ser antes del inicio.', { key: 'fin-antes' }); finCard(id); return; }   // not taken: back to the one before
      cambiar(id, x => { if (v > x.fecha) x.fin = { fecha: v }; else delete x.fin; return x; }).then(() => { pintar(); finCard(id, v > r.fecha ? null : '[data-pp="fin"]'); });
      return;
    }
    if (t.matches('[data-pp="ttodas"]')) { st.ttodas = t.checked; pintar(); return; }
    if (t.matches('[data-pp="ck"]')) {
      const id = t.dataset.id;   // checked in its row: struck out a moment, then to «Hechas hoy» (with «Todas» it stays where it is) (D-411)
      if (!t.checked) hhQueda(id); else if (t.closest('.pp-tg') && !(st.ttodas && !t.closest('.pp-ep'))) hhSale(id);
      const enHH = t.closest('.pp-hhw'), de = enHH && st.hh;
      marcar(id, t.checked).then(() => { pintar(); if (de) hhFoco(de); }); return;
    }
    if (t.matches('[data-pp="csck"]')) {       // a subtask (D-183): the last one marks the task, as one step of ⌘Z (D-380)
      const f = t.closest('.pp-csub'); if (f) f.classList.toggle('hecha', t.checked);
      if (CARD && CARD.ed) { barraEd(); guardarCard(false); return; }
      const sid = t.dataset.sid; cambiar(t.dataset.id, x => { const y = (x.subtareas || []).find(z => z.id === sid); if (!y) return null; if (t.checked) y.hecha = true; else delete y.hecha; return x; });
      pintar();                                // the record changed already: the bar now, not after the write
    }
  }
  function alTeclear(e) {
    if (DQ) { dqTecla(e); return; }            // over everything of the page (D-870)
    if (EXT.portada && EXT.portada.campo && EXT.portada.campo.abierto()) return;   // the new task's window takes its keys, never the page under it (D-960)
    if (!(st.on && page) && !(CARD && CARD.tablero)) return;
    if ((e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) && st.on && !CARD && !menu) {   // its row of an agreement in Avisos: «Hecho» (D-537)
      const ab = document.activeElement && document.activeElement.closest && document.activeElement.closest('[data-acu]');
      if (ab && ab.dataset.acu && page.contains(ab) && puede()) { e.preventDefault(); e.stopPropagation(); const r = ab.getBoundingClientRect(); abrirMenu(r.left, r.bottom + 4, menuAcu(ab, true), ab); return; }
    }
    if (e.key === 'Escape' && st.hh && st.on && !CARD && !menu && !st.arr) {   // «Hechas hoy» closes, the focus back on its count (D-411); during a drag, Esc is the drag's
      e.preventDefault(); e.stopPropagation(); const de = st.hh; st.hh = null; pintar();
      const b = page.querySelector(`[data-pp="hhoy"][data-c="${CSS.escape(de)}"]`); if (b) b.focus({ preventScroll: true }); return;
    }
    if (st.camp && !CARD && EXT.camp && EXT.camp.tecla && EXT.camp.tecla(e)) return;   // a campaign's page: what is being written in it (D-392)
    if (st.esp && !CARD && EXT.ficha && EXT.ficha.pagTecla && EXT.ficha.pagTecla(e)) return;   // its name being written (D-377)
    if (e.key === 'Escape' && M.cobrosUI && M.cobrosUI.escCampo && M.cobrosUI.escCampo(e)) return;   // a payment's field changed: back to what is saved (D-234)
    if (menu && e.key === 'Escape') return;    // the menu closes on its own (its keys), never the card under it
    if (M.avisosUI && M.avisosUI.abierto && M.avisosUI.abierto()) return;   // the aviso's popover takes its keys, never the card under it (D-475)
    const t = e.target;
    if (CARD) {                                // the card: Esc goes back to reading or closes; Enter on it writes (D-182)
      const det = I().root().querySelector('.detail'), ctl = M.controles && M.controles.abierto && M.controles.abierto();
      if (e.key === 'Escape' && ES() && ES().menuAbierto()) return;   // the «/» menu closes on its own and «/…» stays (D-204)
      if (CARD.ext && CARD.ext.tecla && !ctl && !(det && !det.hidden) && CARD.ext.tecla(e)) return;
      // Esc closes it, writing too (what is written goes in) and widened too (D-209); what is open over it closes first
      if (e.key === 'Escape' && !ctl && !(det && !det.hidden) && !e.isComposing) { e.preventDefault(); e.stopImmediatePropagation(); cerrarCard(); return; }
      if ((e.key === ' ' || e.key === 'Enter') && t.matches && t.matches('.pp-em.ca[data-ln]') && enCard(t) && !CARD.ed) { e.preventDefault(); marcarEnTexto(t); return; }
      if (e.key === 'Enter' && !CARD.ed && t === ov.firstChild) { e.preventDefault(); editar(true); return; }
      if (e.key === 'Enter' && t.matches && t.matches('[data-pp="ct"]') && !e.isComposing) {   // the title is one line: Enter goes to the details
        e.preventDefault(); const d = ov.querySelector('[data-pp="cd"]'); if (d) { d.focus(); const g = getSelection(), rg = document.createRange(); rg.selectNodeContents(d); rg.collapse(false); g.removeAllRanges(); g.addRange(rg); } return;
      }
      if (t.matches && t.matches('[data-pp="cst"]') && !e.isComposing && !e.metaKey && !e.ctrlKey) {
        if (e.key === 'Enter') { e.preventDefault(); if (t.value.trim()) nuevaSub(t.closest('.pp-csub')); return; }
        if (e.key === 'Backspace' && !t.value) { e.preventDefault(); quitarSub(t.closest('.pp-csub'), 'antes'); return; }
      }
    }
    // ⌘Z / ⇧⌘Z: the tasks' own, never the hidden board's; a text being written undoes its own typing
    if ((e.metaKey || e.ctrlKey) && !e.altKey && String(e.key).toLowerCase() === 'z') {
      // right after «Tarea» of the «/» menu (its title still empty) or «[] » that became a subtask: the Mesa's (D-203, D-204)
      if (!e.shiftKey && CARD && CARD.cmdVolver && t && t.matches && t.matches('[data-pp="ct"]') && !t.textContent.trim()) { e.preventDefault(); e.stopImmediatePropagation(); volverDeTarea(); return; }
      if (!e.shiftKey && CARD && CARD.subPend && t && t.matches && t.matches('.pp-cst') && CARD.subPend.f.contains(t) && t.value === CARD.subPend.v) { e.preventDefault(); e.stopImmediatePropagation(); deshacerSub(); return; }
      const det = I().root().querySelector('.detail');
      // a date or time just chosen in a card or a sheet (a step): undone at once (D-397); «Nueva tarea»'s isn't a step
      const sinTxt = enCard(t) && M.controles && M.controles.sinTeclear && M.controles.sinTeclear(t);
      if ((t && (t.isContentEditable || (t.tagName === 'INPUT' && /^(text|search|)$/.test(t.type || '') && !sinTxt) || t.tagName === 'TEXTAREA')) || (det && !det.hidden)) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (CARD && CARD.tablero) { const L = e.shiftKey ? H.r : H.u, p = L[L.length - 1]; if (CARD.vc || !p || !p.some(x => x.id === CARD.id || /^(material|preguntas)$/.test((x.antes || x.despues || {}).tipo || ''))) return; }   // over the board: never a step of the hidden page
      if (!e.shiftKey && !CARD && EXT.portada && EXT.portada.z && EXT.portada.z()) return;   // a post approved in the start, the last thing done (D-924)
      deshacer(e.shiftKey); return;
    }
    if (!page || !page.contains(t)) return;
    if (t.matches('[data-pp="nueva"]') && e.key === 'Enter' && !e.isComposing && !(ES() && ES().menuDe(t))) { e.preventDefault(); crearDesdeCampo(undefined, enVen(t)); return; }
    if ((e.key === 'Enter' || e.key === ' ') && t.matches('[data-pp="tver"]')) { e.preventDefault(); const hh = !!t.closest('.pp-hh'); abrirCard(t.dataset.id, deV0(t, t.dataset.id)); if (hh) { st.hh = null; pintar(); } return; }   // from «Hechas hoy», it closes (D-411)
    if ((e.key === 'Enter' || e.key === ' ') && t.matches('span[data-pp="campana"]')) { e.preventDefault(); verCamp(t.dataset.cmp); }   // a deliverable of the window
  }
  function alEscribir(e) {                     // what is written in the card goes in after a pause (D-182, D-183)
    if (e.target.matches && e.target.matches('[data-pp="nueva"]')) clasesN(enVen(e.target));
    if (e.target.matches && e.target.matches('.pt-v [data-pp="nueva"]')) st.nuevaV.txt = e.target.value;   // half written in its window, it is there when it opens again (D-939)
    if (CARD && CARD.ext && enCard(e.target)) { if (CARD.ext.escribir) CARD.ext.escribir(e); return; }
    const p = e.target.closest && e.target.closest('[data-pp="ct"], [data-pp="cn"], [data-pp="cd"], [data-pp="cst"]'); if (!p || !CARD || !(st.on || CARD.tablero) || !enCard(p)) return;   // over the board too (D-219)
    if (p.dataset.pp === 'cst') { barraEd(); if (CARD.subPend && CARD.subPend.f.contains(p) && p.value !== CARD.subPend.v) CARD.subPend = null; }
    if (p.dataset.pp === 'ct' && CARD.cmdVolver && p.textContent.trim()) CARD.cmdVolver = null;
    clearTimeout(cardT); cardT = setTimeout(() => guardarCard(false), 400);
  }
  // «Hechas hoy · N» (D-411): the visto and how many, in the head of Tareas (its Lista) and of a sporadic client's page (de: 'pp' or
  // its id); a click opens them in a small window under it, each with its checkbox (unchecked, back to its group) and its text (its
  // card). Nothing done today, nothing
  function hhHTML(hoy, cli, de) {
    const l = hechasHoy(hoy, cli).filter(k => de === 'pp' || k.tipo === 'tarea'); if (!l.length) { if (st.hh === de) st.hh = null; return ''; }   // its page: its tasks, as the iPhone's (its sessions are in its agenda)
    const ab = st.hh === de, n = l.length, X = I();
    const ico = k => k.tipo === 'sesion' ? `<span class="pp-tses" title="${esReunion(k) ? 'Reunión' : 'Sesión'}">${esReunion(k) ? ICO.reunion : ICO.sesion}</span>` : '';
    const fila = k => `<div class="pp-hhf" data-tid="${esc(k.id)}"><input type="checkbox" class="pp-ck" data-pp="ck" data-id="${esc(k.id)}" checked aria-label="Hecha"><span class="pp-hht" data-pp="tver" data-id="${esc(k.id)}" tabindex="0" role="button">${ico(k)}${esc(k.txt)}</span><span class="pp-hha">${cli ? '' : avatarN(clis(k).filter(cliOk))}</span><span class="pp-hhh">${esc(X.localTime(k.hecha))}</span></div>`;
    return `<span class="pp-hhw"><button type="button" class="pp-hhb" data-pp="hhoy" data-c="${esc(de)}" aria-expanded="${ab}" aria-haspopup="dialog" title="${ab ? 'Cerrar' : 'Ver lo hecho hoy'}" aria-label="Hechas hoy: ${n}">${ICO.hecho}<span>${n}</span></button>`
      + (ab ? `<div class="pp-hh" role="dialog" aria-label="Hechas hoy"><p class="pp-hhc">Hechas hoy <span>${n}</span></p><div class="pp-hhl">${l.map(fila).join('')}</div></div>` : '') + `</span>`;
  }
  // unchecked in it: the focus on the next one, or on its count; with none left, on the head of Tareas (review of lot 3)
  function hhFoco(de) {
    if (!page) return;
    const b = page.querySelector(`[data-pp="hhoy"][data-c="${CSS.escape(de)}"]`), w = b && b.closest('.pp-hhw');
    const f = (w && w.querySelector('.pp-hh .pp-ck')) || b || (de === 'pp' ? page.querySelector('[data-pp="plegar"][data-p="tareas"]') : null);
    if (f) f.focus({ preventScroll: true });
  }
  // its window is fixed under its count: a column that scrolls (a sporadic client's page) never cuts it; it follows the count
  function hhColocar() {
    const w = page && page.querySelector('.pp-hh'); if (!w) return;
    const b = w.parentNode.querySelector('.pp-hhb'); if (!b) return;
    const r = b.getBoundingClientRect(), c = (b.closest('.pp-ep-p') || page).getBoundingClientRect(), m = 8;
    if (r.bottom < c.top || r.top > c.bottom) { st.hh = null; pintar(); return; }   // its count went out of sight: it closes (review of lot 3, round 2)
    w.style.maxHeight = ''; const W = w.offsetWidth, H = w.offsetHeight, abajo = innerHeight - m - (r.bottom + 6), arriba = r.top - 6 - m;
    const sube = H > abajo && arriba > abajo, alto = Math.max(120, Math.min(H, sube ? arriba : abajo));
    w.style.maxHeight = alto + 'px'; w.style.left = Math.round(Math.max(I().anchura.barra() + m, Math.min(innerWidth - m - W, r.right - W))) + 'px';
    w.style.top = Math.round(sube ? r.top - 6 - alto : r.bottom + 6) + 'px'; w.style.transformOrigin = sube ? 'bottom right' : 'top right';
  }
  // checked in its row (the Lista, Avisos, a sporadic client's page): struck out a moment, then it goes, folding (at once with
  // «reducir movimiento»); unchecked or undone meanwhile, it stays (D-411)
  function hhSale(id) { const r = TK.get(id); clearTimeout((SALE.get(id) || {}).t); SALE.set(id, { t: setTimeout(() => hhIrse(id), SALE_MS), g: r && !r.hecha ? grupoT(r, I().hoy()) : null }); }
  function hhQueda(id) { clearTimeout((SALE.get(id) || {}).t); SALE.delete(id); }
  const SALEN = new Set();   // the rows folding as they go: a drawing meanwhile never reuses one half folded (morfar keeps nodes)
  function hhCorta() { for (const el of SALEN) { for (const a of el.getAnimations()) a.cancel(); el.style.overflow = ''; } SALEN.clear(); }
  function hhIrse(id) {
    let hecho = false;
    const els = [], fin = () => { if (hecho) return; hecho = true; SALE.delete(id); for (const el of els) { SALEN.delete(el); for (const a of el.getAnimations()) a.cancel(); el.style.overflow = ''; } if (ocupada()) pendiente = true; else pintar(); };   // a drag under way keeps its marks (review of lot 3)
    const r = TK.get(id), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (st.on && page && r && hechaHoy(r, I().hoy()) && !quieto && !st.arr) els.push(...[...page.querySelectorAll(`.pp-tg[data-tid="${CSS.escape(id)}"]`)].filter(el => !(st.ttodas && el.matches('.pp-tg') && !el.closest('.pp-ep'))));   // with «Todas» its row of the Lista stays (round 2)
    if (!els.length) { fin(); return; }
    const cs = getComputedStyle(page), dm = cs.getPropertyValue('--d-m').trim(), ms = (/ms$/.test(dm) ? parseFloat(dm) : parseFloat(dm) * 1000) || 320, ease = cs.getPropertyValue('--ease-m').trim() || 'ease-out';
    for (const el of els) { SALEN.add(el); el.style.overflow = 'hidden'; el.animate([{ height: el.offsetHeight + 'px', opacity: 1 }, { height: '0px', minHeight: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0 }], { duration: ms, easing: ease, fill: 'forwards' }); }
    setTimeout(fin, ms + 20);
  }
  // «Hechas · N» at the end of a row of notes (D-385): folded in this visit; open, the notes done after it, dimmed
  function hechasHTML(l, nota) {
    if (!l.length) return '';
    return `<button type="button" class="pp-nhb" data-pp="nhechas" aria-expanded="${!!st.nHechas}" title="${st.nHechas ? 'Plegar las notas hechas' : 'Ver las notas hechas'}">${ICO.chev}Hechas <span>${l.length}</span></button>${st.nHechas ? l.map(nota).join('') : ''}`;
  }
  // a note, a task or a session eliminated (D-385): without asking, its notice with «Deshacer» a few seconds (as a session from
  // the board's calendar, D-285); ⌘Z too, in its place. «Deshacer» is that step of ⌘Z while it is the last one
  async function eliminar(id) {
    if (!st.on) await cargarTK();
    const r = TK.get(id); if (!r || r._b || !/^(tarea|nota|sesion)$/.test(r.tipo)) return false;
    const antes = copia(r);
    if (CARD && CARD.id === id) cerrarCard(true);
    if (!(await borrar(id))) return false;
    const paso = H.u[H.u.length - 1];
    if (st.on) pintar();
    const que = r.tipo === 'nota' ? 'Nota eliminada.' : r.tipo === 'tarea' ? 'Tarea eliminada.' : esReunion(r) ? 'Reunión eliminada.' : 'Sesión eliminada.';
    if (M.web && M.web.tocado) M.web.tocado();
    if (r.tipo === 'sesion') quitarLuego(id, antes);   // D-460
    I().toast(que, { action: 'Deshacer', ms: 6000, key: 'pp-eliminada', onAction: async () => { if (TK.has(id)) return; if (H.u[H.u.length - 1] === paso) await deshacer(false); else await hacer([{ id, despues: antes }]); if (st.on) pintar(); if (M.web && M.web.tocado) M.web.tocado(); } });
    return true;
  }
  // a session or a meeting eliminated goes from its web when its «Deshacer» runs out (D-460): not if it came back meanwhile, and only
  // the last time it was eliminated counts. If it couldn't go, the notice and the indicator say why (it stays to send)
  // A window that loses the turn (varias ventanas, lot 4) sends at once what was waiting, while it still writes (quitarYa, D-558)
  const QUITAR = new Map();
  function quitarAhora(id) {
    const q = QUITAR.get(id); if (!q) return Promise.resolve(null);
    clearTimeout(q.t); QUITAR.delete(id);
    if (TK.has(id) || !M.web || !M.web.quitarSesion) return Promise.resolve(null);
    return M.web.quitarSesion(q.antes).then(w => { if (w && w.ok === false) I().toast(w.txt, { error: true, queda: true, ms: 8000 }); return w; }).catch(() => null);
  }
  function quitarLuego(id, antes) {
    const v = QUITAR.get(id); if (v) clearTimeout(v.t);
    QUITAR.set(id, { antes, t: setTimeout(() => quitarAhora(id), (M.cfg && M.cfg.quitarMs) || 6000) });   // as long as its «Deshacer» (the battery shortens it)
  }
  const notaHecha = (id, v) => cambiar(id, x => { if (x.tipo !== 'nota') return null; if (v) x.hecha = ahoraISO(); else delete x.hecha; return x; }).then(r => { pintar(); if (M.web && M.web.tocado) M.web.tocado(); return r; });   // D-385
  // a task's hour chosen in its date's calendar (D-384): the card saves it if the task has a date (one
  // without a date takes it with its date, in its change)
  const horaSuf = (t, h) => { const s = t.parentNode && t.parentNode.querySelector('.pp-hsuf'); if (s) s.textContent = h ? '· ' + h : ''; };
  function alHora(e) {
    const t = e.target; if (!t || !t.matches) return;
    const h = /^\d{2}:\d{2}$/.test(t.dataset.hora || '') ? t.dataset.hora : '';
    if (t.matches('.pp-cfecha')) { if (!t.value) return; horaSuf(t, h); cambiar(t.dataset.id, x => { if (!x.fecha || (x.hora || '') === h) return null; if (h) x.hora = h; else delete x.hora; return x; }).then(() => { pintar(); avisoCard(t.dataset.id); }); }
  }
  function alMenu(e) {
    if (!st.on || !page || !page.contains(e.target)) return;
    const t = e.target.closest('[data-tid]:not([data-tid="nueva"])'), n = e.target.closest('[data-nid]');
    if (n) { e.preventDefault(); const id = n.dataset.nid, h = !!(TK.get(id) || {}).hecha, suya = !!n.closest('.pp-ep'); abrirMenu(e.clientX, e.clientY, [...(suya ? [h ? ['volver', 'Volver a notas', () => notaHecha(id, false)] : ['hecha', 'Hecha', () => notaHecha(id, true)]] : []), ['eliminar', 'Eliminar', () => eliminar(id)]]); return; }   // D-385; one left in «Sin fecha», without «Hecha»: it would stop being seen (D-761)
    const ab = e.target.closest('[data-acu]');
    if (ab && ab.dataset.acu) { e.preventDefault(); if (puede()) abrirMenu(e.clientX, e.clientY, menuAcu(ab)); return; }   // D-537; in pause, nothing to offer
    const eb = e.target.closest('[data-pp="esp"]');
    if (eb && TK.has(eb.dataset.id)) { e.preventDefault(); const id = eb.dataset.id; abrirMenu(e.clientX, e.clientY, menuEsp(id, e.clientX, e.clientY, botonDe(eb)), botonDe(eb)); return; }
    const mb = e.target.closest('.clf[data-pp="cliente"]');   // a monthly client's block (D-641): «Abrir», «Editar cliente…» and «Estado»
    if (mb && (I().CL || []).some(c => c.id === mb.dataset.c)) { e.preventDefault(); abrirMenu(e.clientX, e.clientY, menuCli(mb, e.clientX, e.clientY), botonDe(mb)); return; }
    if (!t) {   // a day of Semana or Mes: what its window makes (D-585)
      const dia = e.target.closest('.pp-sd[data-day], .pp-md[data-day]'), c = dia && diaCrear();
      if (c && M.diaVentana && M.diaVentana.menu && M.diaVentana.menu(e.clientX, e.clientY, c, dia.dataset.day, `.pt-v [data-day="${CSS.escape(dia.dataset.day)}"]`)) e.preventDefault();
      return;
    }
    if (!TK.has(t.dataset.tid)) return;
    e.preventDefault();
    const id = t.dataset.tid, r = TK.get(id), l = [];
    if (r.tipo === 'sesion') { abrirMenu(e.clientX, e.clientY, menuSesion(id)); return; }
    if ((r.fotos || []).length) l.push(['sinfotos', r.fotos.length === 1 ? 'Quitar la foto' : 'Quitar las fotos', async () => { await cambiar(id, x => { delete x.fotos; return x; }); pintar(); }]);
    l.push(['eliminar', 'Eliminar tarea', () => eliminar(id)]);   // D-385
    abrirMenu(e.clientX, e.clientY, l);
  }
  // a session's menu (right click and its «⋯»): «Quitar las fotos» if it has any (also where they were placed) and «Eliminar sesión» (D-385)
  function menuSesion(id, extra) {
    const r = TK.get(id), n = (r && r.fotos || []).length, l = [];
    if (n) l.push(['sinfotos', n === 1 ? 'Quitar la foto' : 'Quitar las fotos', async () => { await cambiar(id, x => { delete x.fotos; if (x.sesion) for (const a of x.sesion.apartados || []) { (a.pestanas || []).forEach(p => (p.items || []).forEach(i => { i.fotos = []; })); (a.grupos || []).forEach(g => { g.fotos = []; }); } return x; }); pintar(); }]);
    if (extra) l.push(...extra);
    if (EXT.sesion && EXT.sesion.duplicar) l.push(['duplicar', 'Duplicar sesión', () => EXT.sesion.duplicar(id)]);   // D-221
    l.push(['eliminar', 'Eliminar sesión', () => eliminar(id)]);
    return l;
  }
  // a sporadic client's: «Borrar esporádico», off while it has sessions, tasks or notes (D-201, D-207)
  // its block's right click adds «Estado» (x, y: where it opens, D-641); its page's «⋯» doesn't: its first row has the dropdown
  function menuEsp(id, x, y, foco) {
    const tiene = vivos().some(k => conCli(k, id) && k.tipo !== 'esporadico') || !!(I().cob && I().cob.vivos(id).length) || !!(I().camp && I().camp.vivas(id).length);   // a session shared with others too (D-217); its payments (D-234); its campaigns (D-391)
    // with its web sent from here (its print in 'enviados'), its web stays: said, the server is cleaned with tools/web.mjs (D-378)
    const web = M.web && M.web._sb ? M.web._sb() : null, X = I(), conWeb = !!(web && X.envHuella && X.envHuella({ key: 'cliente:' + id, client: id }, web._url));
    return [...(x != null ? [estItem(id, x, y, foco), '-'] : []), ['borrar', 'Borrar esporádico', async () => { if (CARD && CARD.id === id) cerrarCard(true); await borrar(id); pintar(); if (conWeb) X.toast('Borrado. Su web sigue con lo último que enviaste: pídele a Claude que la borre.', { ms: 9000 }); }, tiene, tiene ? 'Tiene sesiones, tareas, notas, cobros o campañas' : '']];
  }  // ---------- a client's state, changed on the Mac (D-641) ----------
  // A monthly client's block gets its menu: «Abrir», «Editar cliente…» and «Estado»; a sporadic one's adds «Estado» to its own.
  // «Estado» changes this same menu, in its place, to the five states with ✓ in its own. «Cancelado» asks its reason (it may
  // stay empty) and, with posts «Programado» from today on, Terminado or Cancelado say how many and that they stay in Zernio:
  // one more step of the same menu, in its place. No ⌘Z: it is changed again in the same menu
  // its record: a monthly one's (the core's, always fresh) or a sporadic one's (estado lives in it)
  const estRec = id => (I().CL || []).find(c => c.id === id) || (k => k && k.tipo === 'esporadico' && !k.pasado ? k : null)(TK.get(id));
  const CHEV = svg('<path d="m9 18 6-6-6-6"/>');   // Lucide chevron-right (ISC)
  function estItem(id, x, y, foco) {
    const E = I().estado, r = estRec(id);
    return ['estado', `Estado<span class="kb pp-mest">${E && r ? esc(E.nombre(E.de(r))) : ''}${CHEV}</span>`, () => menuEstados(id, x, y, foco), !E || !r];
  }
  const botonDe = b => b.querySelector('.clf-b') || b;   // a client's row is not a button: the focus goes to its name
  function menuCli(b, x, y) {
    const id = b.dataset.c;
    return [['abrir', 'Abrir', () => abrirCliente(id, b.dataset.key)], ['editar', 'Editar cliente…', () => { const C = I().cob; if (C && C.dlgCliente) C.dlgCliente(id, 'datos'); }], '-', estItem(id, x, y, botonDe(b))];
  }
  function menuEstados(id, x, y, foco) {
    const E = I().estado, r = estRec(id); if (!E || !r) return;
    const ya = E.de(r);
    abrirMenu(x, y, E.ciclo.map(k => ['est-' + k, `${esc(E.nombre(k))}<span class="pp-mck" aria-hidden="true"></span>`, () => estadoPedir(id, k, { x, y, foco }), false, '', k === ya]), foco);
    if (menu && menu.el) { menu.el.classList.add('pp-mests'); const on = menu.el.querySelector('[aria-checked="true"]'); if (on) on.focus(); }
  }
  // what changing it asks (o: {x, y} where the question opens, foco: where the focus goes back, alFin(hecho): a dropdown's value)
  async function estadoPedir(id, est, o = {}) {
    const X = I(), E = X.estado, r = estRec(id); if (!E || !r || !E.ok(est)) { if (o.alFin) o.alFin(false); return; }
    if (E.de(r) === est) { if (o.alFin) o.alFin(false); return; }
    const mens = (X.CL || []).some(c => c.id === id);
    const n = mens && (est === 'terminado' || est === 'cancelado') ? await E.programadas(id).catch(() => 0) : 0;
    if (est !== 'cancelado' && !n) { const ok = await estadoAplicar(id, est, ''); if (o.alFin) o.alFin(ok); return; }
    estadoPregunta(id, est, n, o);
  }
  async function estadoAplicar(id, est, motivo) {
    const X = I(), E = X.estado, r = estRec(id), antes = r ? E.de(r) : null, nombre = r ? r.name || r.txt : '';
    const res = await M.estadoCliente(id, est, { motivo });
    if (!res || res.error) { X.toast('No se pudo cambiar el estado: ' + ((res && res.error) || 'error'), { ms: 7000 }); return false; }
    const mens = (X.CL || []).some(c => c.id === id);
    const tab = mens && antes === 'activo' && est !== 'activo' ? ': sin pestaña arriba' : mens && est === 'activo' && antes !== 'activo' ? ': con su pestaña arriba' : '';
    X.toast(`«${nombre}» pasa a «${E.nombre(est)}»${tab}.`, { key: 'estado-cli' });
    if (st.on && page) pintar();
    return true;
  }
  // the question, in the place of the menu: its reason (Cancelado) and how many «Programado» stay in Zernio
  function estadoPregunta(id, est, n, o) {
    cerrarMenu();
    const X = I(), E = X.estado, r = estRec(id), root = X.root(), el = document.createElement('div');
    el.className = 'cpmenu pp-menu pp-estq'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', `Pasar a ${E.nombre(est)}`);
    const pl = n === 1 ? 'Tiene 1 publicación «Programado» de hoy en adelante: sigue en Zernio y la Mesa no la toca.' : `Tiene ${n} publicaciones «Programado» de hoy en adelante: siguen en Zernio y la Mesa no las toca.`;
    el.innerHTML = `<p class="pp-estq-t">Pasar «${esc(r.name || r.txt)}» a «${esc(E.nombre(est))}»</p>`
      + (est === 'cancelado' ? `<input type="text" class="pp-estq-m" maxlength="${E.MOTIVO_MAX}" placeholder="Motivo (opcional)" aria-label="Motivo (opcional)" autocomplete="off">` : '')
      + (n ? `<p class="pp-estq-p">${pl}</p>` : '')
      + `<div class="pp-estq-b"><button type="button" class="btn2" data-q="no">No</button><button type="button" class="btn" data-q="si">Pasar a ${esc(E.nombre(est))}</button></div>`;
    root.append(el);
    const rc = el.getBoundingClientRect(), A = I().anchura, x = o.x != null ? o.x : A.barra() + A.util() / 2 - rc.width / 2, y = o.y != null ? o.y : innerHeight / 3;
    el.style.left = `${Math.max(A.barra() + 8, Math.min(x, innerWidth - rc.width - 8))}px`; el.style.top = `${Math.max(8, Math.min(y, innerHeight - rc.height - 8))}px`;
    let hecho = false;
    const fin = async si => {
      if (hecho) return; hecho = true;
      const mot = si && est === 'cancelado' ? (el.querySelector('.pp-estq-m') || {}).value || '' : '';
      const f = m.foco; cerrarMenu();
      const ok = si ? await estadoAplicar(id, est, mot) : false;
      if (o.alFin) o.alFin(ok);
      if (f && f.isConnected) f.focus({ preventScroll: true });
    };
    const m = menu = { el, foco: o.foco, fuera: e => { if (!el.contains(e.target)) fin(false); }, tecla: e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fin(false); return; }
      if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('pp-estq-m') && !e.isComposing) { e.preventDefault(); e.stopPropagation(); fin(true); }
    } };
    el.addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) fin(b.dataset.q === 'si'); });
    document.addEventListener('pointerdown', m.fuera, true); document.addEventListener('keydown', m.tecla, true);
    window.addEventListener('blur', cerrarMenu); window.addEventListener('resize', cerrarMenu);
    (el.querySelector('.pp-estq-m') || el.querySelector('[data-q="si"]')).focus();
  }

  // «Reprogramar» of a session gone past: the mesa's calendar under the button; the new day, a step of ⌘Z (D-206)
  function reprogramar(id, b) {
    const r = TK.get(id); if (!r) return;
    pedirFecha(b.getBoundingClientRect(), { valor: r.fecha || '' }, v => { if (v && v !== r.fecha) cambiar(id, x => { moverInicio(x, v); return x; }).then(() => pintar()); });   // its end keeps the length (D-218)
  }
  // files over the page: only a task or «Nueva tarea» takes them; nothing reaches the hidden board's tray
  const conArchivos = e => [...((e.dataTransfer && e.dataTransfer.types) || [])].includes('Files');
  let sobre = null;
  const marcarSobre = el => { if (sobre && sobre !== el) sobre.classList.remove('pp-drop'); sobre = el; if (el) el.classList.add('pp-drop'); };
  const destino = e => { const t = e.target.closest && e.target.closest('[data-tid]'); return t && (t.dataset.tid === 'nueva' || (TK.has(t.dataset.tid) && TK.get(t.dataset.tid).tipo === 'tarea')) ? t : null; };   // a session's photos go in its sheet, to their own store (D-206)
  function alArrastrar(e) {                    // capture on the mesa: with the page open, files only go to the page's targets
    if (!(st.on || (CARD && CARD.tablero)) || !conArchivos(e)) return;   // over the board too: never to its tray
    if (CARD && CARD.ext && enCard(e.target)) { if (e.type !== 'dragleave') { e.preventDefault(); e.stopPropagation(); } if (CARD.ext.archivos) CARD.ext.archivos(e); else if (e.dataTransfer) e.dataTransfer.dropEffect = 'none'; return; }
    const dentro = page && page.contains(e.target);
    if (e.type === 'dragleave') { if (!dentro || !page.contains(e.relatedTarget)) marcarSobre(null); return; }
    e.preventDefault(); e.stopPropagation();
    const t = dentro ? destino(e) : null;
    if (e.type === 'dragover' || e.type === 'dragenter') { e.dataTransfer.dropEffect = t ? 'copy' : 'none'; marcarSobre(t); return; }
    marcarSobre(null);
    if (e.type !== 'drop' || !t || !puede()) return;
    const fs = [...e.dataTransfer.files].filter(esImagen); if (!fs.length) return;
    (async () => {
      const got = []; for (const f of fs) { try { got.push(await rebajar(f)); } catch (err) { /* one that can't be read doesn't go in */ } }
      if (!got.length) return;
      if (t.dataset.tid === 'nueva') { const v = enVen(t), N = nuevaN(v); N.fotos = N.fotos.concat(got); pintar(); const n = campoN(v); if (n) n.focus(); return; }
      await cambiar(t.dataset.tid, x => { x.fotos = (x.fotos || []).concat(got); return x; });
      pintar();
    })();
  }

  // ---------- mounting ----------
  function montar() {
    if (montada) return; montada = true;
    const X = I();
    X.estilo('mesa-pp-css', tarjetaCSS('#mesa') + ESTILO);
    colocar();
    const root = X.root();
    on(document, 'click', alClic, true);
    on(document, 'dblclick', alDobleClic);
    on(document, 'change', alCambiar); on(document, 'mx-hora', alHora);
    on(window, 'keydown', alTeclear, true);
    on(window, 'keydown', e => { if (e.key === 'Tab') ntabT = Date.now(); else if (!/^(Shift|Meta|Alt|Control|CapsLock)$/.test(e.key)) { ntabT = 0; ntabQuitar(); } }, true);   // its first key: no ring (D-614)
    on(document, 'focusin', e => { const t = e.target; if (!t.classList || !t.classList.contains('pp-nin') || Date.now() - ntabT > 400) return; ntab = true; ntabPoner(); });   // reached with Tab
    on(document, 'focusout', e => { if (e.target.classList && e.target.classList.contains('pp-nin')) ntabQuitar(); });
    on(window, 'pointerdown', () => { ntabT = 0; ntabQuitar(); pulsa = true; }, true); for (const n of ['pointerup', 'pointercancel']) on(window, n, () => setTimeout(() => { pulsa = false; }, 0), true);   // the pointer: no ring, also for a focus that comes right after a Tab
    on(document, 'input', alEscribir); on(document, 'focusin', focoCampo); on(document, 'focusout', focoCampo);
    on(document, 'compositionstart', e => { if (page && page.contains(e.target)) componiendo = true; });
    on(document, 'compositionend', () => { componiendo = false; retomar(); });
    for (const ty of ['pointerup', 'keyup', 'focusout']) on(document, ty, retomar, true);
    on(document, 'contextmenu', alMenu, true);
    on(document, 'scroll', () => { if (st.hh) hhColocar(); }, { capture: true, passive: true }); on(window, 'resize', () => { if (st.hh) hhColocar(); });   // «Hechas hoy» follows its count (D-411)
    // the click that closes a dropdown, the mesa's calendar, the «/» menu or a right-click menu doesn't count for the card (D-209)
    on(window, 'pointerdown', e => { if (CARD) CARD.pd = enCard(e.target) && !!((M.controles && M.controles.abierto && M.controles.abierto()) || menu || (DQ && !dqSuyo(e.target)) || (ES() && ES().menuAbierto())); }, true);
    on(window, 'pointerup', () => { if (CARD && CARD.pd) setTimeout(() => { if (CARD) CARD.pd = false; }, 0); }, true);   // its click, if any, came already
    for (const ty of ['dragenter', 'dragover', 'dragleave', 'drop']) on(document, ty, alArrastrar, true);
    // the shell is built again (a reload of the code) or «Vista cliente» changes: the logo follows
    const mo = new MutationObserver(() => { const r = I() && I().root && I().root(); if (r && r !== root) return; colocar(); });
    mo.observe(root, { attributes: true, attributeFilter: ['class'] });
    EV.push([{ removeEventListener: () => mo.disconnect() }, 'mo', null]);
    // up to date on its own: every minute (D-120's sweep), on coming back to the tab and with another tab's tasks
    tic = setInterval(() => { if (st.on && document.visibilityState === 'visible') refrescar(); }, 60000);
    on(document, 'visibilitychange', () => { if (st.on && document.visibilityState === 'visible') refrescar(); });
    let a720T = 0; const a720 = () => { clearTimeout(a720T); if (!st.on || st.vista !== 'semana' || !EXT.portada || !EXT.portada.abierta('tareas')) return; if (ocupada()) { pendiente = true; a720T = setTimeout(a720, 400); } else { pendiente = false; pintar(); } };   // busy (a date's calendar, the «/» menu…): again when it frees, they don't all call retomar
    on(n720(), 'change', a720);   // its bars cut by the new rows at once, not after the resize's wait (D-634)
    let rT = 0; on(window, 'resize', () => { if (CARD && CARD.amplia) colocarAmplia(); clearTimeout(rT); rT = setTimeout(() => { if (!st.on) return; if (ocupada()) pendiente = true; else pintar(); }, 120); });   // fewer clients a row when they don't fit
    if (document.readyState !== 'complete') on(window, 'load', () => { if (sinPortada() && st.on) pintar(); });   // portada.js didn't arrive: said once the page has finished loading
    on(document, 'mesa-cobros', () => { if (!st.on) return; if (ocupada()) pendiente = true; else pintar(); });   // the invoices changed (D-235)
    on(document, 'mesa-entregas', () => { if (!st.on) return; if (ocupada()) pendiente = true; else pintar(); });   // the deliveries changed (D-290)
    on(document, 'mesa-meses', () => { if (!st.on) return; if (ocupada()) pendiente = true; else pintar(); });   // a month's «Cómo fue» came in (D-362)
    try { bc = new BroadcastChannel('mesa-personal'); bc.onmessage = e => { if (!e.data || e.data.t !== 'tareas') return; if (st.on) refrescar(); else if (CARD && CARD.tablero) { cargarTK().then(() => pintarCard()); } avisar(); }; } catch (e) { bc = null; }
    // «Usar aquí» opens the board again: with the page open, it stays, with what the other tab saved
    on(document, 'click', e => { if (st.on && e.target.closest && e.target.closest('[data-act="takeover"]')) retomando = Date.now(); }, true);
    // opening a board (a tab, the skill through window.MESA, the battery) leaves the page; an import or «Usar aquí» don't
    for (const k of ['open', 'openClient', 'init']) {
      const f = M[k]; if (typeof f !== 'function' || f._pp) continue;
      const g = function (...a) {
        if (retomando && Date.now() - retomando < 10000) { retomando = false; quedarse++; const p = f.apply(this, a); Promise.resolve(p).catch(() => {}).finally(() => { quedarse--; if (st.on) refrescar(); }); return p; }
        if (st.on && !quedarse) cerrar();
        return f.apply(this, a);
      };
      g._pp = f; M[k] = g;
    }
    retomando = false;
    if (typeof M.importData === 'function' && !M.importData._pp) {
      const f = M.importData, g = async function (...a) { quedarse++; try { return await f.apply(this, a); } finally { quedarse--; if (st.on) refrescar(); avisar(); if (bc) { try { bc.postMessage({ t: 'tareas' }); } catch (e) { /* */ } } } };   // the other tabs' calendars too
      g._pp = f; M.importData = g;
    }
    // the mesa starts on the page: not in «Vista cliente» nor after a reload inside a client (this tab's session)
    if (!root.classList.contains('client') && ssGet(SS_CLI) !== '1') abrir({ recarga: true });
  }
  // what sesiones.js reads (one file, one page: never a name of window.MESA, D-206)
  // a sporadic client passed to a monthly one (D-207): the steps of ⌘Z that bring back one of its records bring it with its new client
  function remapH(f, sinId) {
    for (const L of [H.u, H.r]) { for (let i = L.length - 1; i >= 0; i--) { const paso = L[i]; if (sinId) for (let j = paso.length - 1; j >= 0; j--) if (paso[j].id === sinId) paso.splice(j, 1); if (!paso.length) { L.splice(i, 1); continue; } for (const p of paso) { if (p.antes) f(p.antes); if (p.despues) f(p.despues); } } }
  }
  const _p = {
    ojoTN, verTN, espCli,   // D-378
    espDatos, espDesde,   // a sporadic client's page, from one place (D-386)
    cerrada: () => { cerradaT = Date.now(); },   // a window just opened or closed: the second click of a double one does nothing (portada.js)
    espWeb: () => (st.on && st.esp && espCli(st.esp) ? st.esp : null),   // the sporadic client whose page is open: what its web sends (D-378)
    ve, desde, marcaDe, cobrar, corto,   // the four cards (portada.js)
    salirDQ, EXT, TK, I, esc, ICO, st, filaHTML, filaVoz, tarjetaCSS, cliTodos, pasaCF, cfPon, cfN, cfLeer, CF0, porUrgencia, avatar, avatarN, cliDe, clis, ponerDe, esPersonal, conCli, cliOk, esps, sesiones, tareas, notas, notasHechas, hechasHTML, hhHTML, sigueHoy, vivos, PERS, diaHora, tramo, tramoCli, ultDia, enTramo, marcaT, grupoT, moverInicio, finOk, finNuevo, finHTML, rangoT, conFin, fechaLarga, addD, dow, difD, acuHecho, acuerdoCuando, MESL,
    entregar, entregaMarcar, senVale, senDe, senAjusta, senPuede, SEN_ANTES, espGrupos, espFicha, espCabHTML, espCajasHTML, espVoz, espQueda, espQuieta: id => ESQ.has(id),   // the delivery of a session (D-782) and the sporadic clients' cards (D-786)
    hacer, cambiar, enmendar, escribir, deshacer, copia, hondo, nuevoId, ahoraISO, puede, borrar, marcar, rebajar, esImagen, verFoto, remapH, guardarCard, ampliar, colocarAmplia,
    hacerCamp, abrirCamp, salirCamp, vcPoner, prep, calcular, paso_, estadoDe, tipoTxt, esCarrusel, get D() { return D; }, get H() { return H; },   // a campaign's page (D-392)
    leer,   // the boards and the tasks, read (the iPhone's campaign, D-394): {CL, boards}
    seguir: async f => { quedarse++; try { return await f(); } finally { quedarse--; if (st.on) refrescar(); } },   // opened again with the page open, it stays (as «Usar aquí» of before): varias ventanas, lot 4 (D-562)
    pieza, piezasPintar,   // a piece another tab wrote (varias ventanas, lot 2: D-549)
    quitarYa: () => Promise.all([...QUITAR.keys()].map(quitarAhora)),   // what was waiting to go from its web, now (lot 4, D-558)
    pintar, refrescar, cargarTK, estadoEsp, cestPoner, estadoPedir, menuEstados, abrirCard, abrirEsp, salirEsp, cvistaPoner, tareasHTML, espDe, cerrarCard, quitarCard, pintarCard, editar, borrador, pedirFecha, comando, menuSesion, menuEsp,
    nuevaN, nuevaDe, vaciarNueva, campoN, camposNueva, cajaN, ponerNueva, crearDesdeCampo, avisoN, ponAviso, pasoN, cuandoN, diaN, pastillaPon, clasesN, trasClic, cosasV, pasaV, deV, tipoV, tramoV, TRAB, verTareas, verCamp, eliminar,   // the window of Tareas (portada.js, D-938 to D-944) and its field (sesiones.js)
    abrirMenu, cerrarMenu, ES, leerTxt, lsGet, lsSet, enCard, pocoMov, DBL, fotosURL, botonesCard, ponerCard, seleccionando, morfar,
    get CARD() { return CARD; }, get ov() { return ov; }, get page() { return page; },
    cardT: { quitar: () => { clearTimeout(cardT); cardT = null; }, poner: f => { clearTimeout(cardT); cardT = setTimeout(f, 400); } }
  };
  M.personal = {
    version: VERSION, abrir, cerrar, abierta: () => st.on, render: refrescar, _p,
    // a session's sheet over the board, from the posts' calendar (D-219): {de, vc, cli}
    abrirSesion: async (id, o = {}) => { if (!EXT.sesion) return false; if (!st.on) await cargarTK(); const r = TK.get(id); if (!r || r.tipo !== 'sesion') return false; return abrirCard(id, { ...o, tablero: !st.on }); },
    // a client's task from its calendars (D-586): in big, over the board or the page as a session; eliminated as in Tareas (D-385)
    abrirTarea: async (id, o = {}) => { if (!st.on) await cargarTK(); const r = TK.get(id); if (!r || r.tipo !== 'tarea') return false; return abrirCard(id, { ...o, tablero: !st.on }); },
    borrarTarea: async id => { if (!st.on) await cargarTK(); const r = TK.get(id); return r && r.tipo === 'tarea' ? eliminar(id) : false; },
    // the posts' calendar's right click (D-285), over the board: a session with that day and the client; a task in big with them,
    // made only once it has a title (D-204); a session duplicated (D-221) or deleted, this one with «Deshacer»
    nuevaSesion: async (o = {}) => { if (!EXT.sesion || !EXT.sesion.nueva) return false; if (!st.on) await cargarTK(); EXT.sesion.nueva({ desde: o.cliente ? { cliente: o.cliente } : null, fecha: o.fecha, hora: o.hora, clase: o.clase, campana: o.campana }); return true; },   // clase: 'reunion' (D-291); campana: of a campaign (D-392, D-584)
    nuevaTarea: async (o = {}) => { if (!st.on) await cargarTK(); return !!borrador({ cliente: o.cliente, clientes: o.clientes, personal: o.personal, fecha: o.fecha, de: o.de }); },
    // a day's window (calendario.js, D-584): a task with a title, that day and that client, made at once; the record or null
    // «¿Personal o trabajo?» for who makes a task somewhere else (the day's window, D-875): {ancla, foco, alElegir({personal} or {clientes})}
    pregunta: { abrir: o => abrirDQ({ ancla: o.ancla, foco: o.foco, q: null, cara: 'pregunta', poner: q => o.alElegir(comoDe(q)) }), abierta: () => !!DQ, suya: t => !!(DQ && t && DQ.pop.contains(t)), cerrar: () => cerrarDQ(false) },
    crearTarea: async (o = {}) => { if (!st.on) await cargarTK(); const r = await nuevaTarea({ txt: o.txt, fecha: o.fecha, hora: o.hora, cliente: o.cliente, clientes: o.clientes, personal: o.personal, cli: o.cli }); if (r && o.personal === true) await avisoNueva(r.id, avPers()); else decirSin(Array.isArray(o.clientes) ? o.clientes : [o.cliente], r); if (r && st.on && page) { if (ocupada()) pendiente = true; else pintar(); } return r; },   // the page open (Semana, Mes): drawn with it, and the window's list with it (ratón, lot 5)
    // «Nuevo cliente · Esporádico» of the symbol's menu (D-289): made as always (D-207), then the page on «Esporádicos»
    nuevoEsporadico: async nombre => {
      const n = String(nombre || '').trim().slice(0, 60); if (!n) return { error: 'Escribe el nombre del cliente.' };
      await cargarTK();
      if ([...(I().CL || []).map(c => c.name), ...esps().map(e => e.txt)].some(x => String(x).toLowerCase() === n.toLowerCase())) return { error: 'Ya hay un cliente con ese nombre.' };
      if (!puede()) return { error: 'La mesa está abierta en otra pestaña: pulsa «Usar aquí».' };
      const now = ahoraISO(), e2 = { id: nuevoId('es'), tipo: 'esporadico', txt: n, creada: now, at: now, estado: 'lead', estadoAt: now };   // born a lead (D-637)
      if (!(await hacer([{ id: e2.id, despues: e2 }]))) return { error: 'No se pudo guardar.' };
      cestPoner('esporadicos', 'lead');   // the filter lets it show (D-640, D-950)
      abrirEsp(e2.id);                           // its page (D-377)
      return { ok: true, id: e2.id };
    },
    duplicarSesion: async id => { if (!EXT.sesion || !EXT.sesion.duplicar) return false; if (!st.on) await cargarTK(); const r = TK.get(id); if (!r || r.tipo !== 'sesion') return false; await EXT.sesion.duplicar(id); return true; },
    borrarSesion: async id => { if (!st.on) await cargarTK(); const r = TK.get(id); return r && r.tipo === 'sesion' ? eliminar(id) : false; },   // from the board's calendar (D-285), as every other (D-385)
    eliminar, notaHecha: (id, v = true) => notaHecha(id, v),
    // o (the iPhone, D-267): the period and the «Tareas» switch to sum with, without changing this page's own
    datos: async o => { const d = await leer(); if (!o) return calcular(d); const g = Object.fromEntries(Object.keys(o).map(k => [k, st[k]])); Object.assign(st, o); try { return calcular(d); } finally { Object.assign(st, g); } },
    lista: async () => { await cargarTK(); return listaMovil(); },
    notasSueltas: async () => { await cargarTK(); return notasSueltas(); },   // D-761
    hechasHoy: async () => { await cargarTK(); return hechasHoyMovil(); },   // D-411
    alcances: { opciones: ALC.map(a => ({ a, corto: RANGO[a][1], largo: RANGO[a][0] })), leer: alcLeer },   // the scopes of the Lista (D-625)
    notasMovil: async () => { await cargarTK(); return notasMovil(); },   // D-386
    partes: { l: PARTES.map(([k, t, titulo]) => ({ k, t, titulo })), de: fecha => parteDe(fecha || '', I().hoy()), fecha: k => fechaDe(k, I().hoy()), repartir: (l, hechas) => repartir(l, hechas, I().hoy()) },   // the iPhone's Tareas in three parts (D-762 to D-766)
    arrastre: { zonas, vale: zonaVale, soltar: soltarZona, poner: (id, f) => aplicarZona(id, '', f) },   // dragging in the Lista (calendario.js, D-412); poner: on a day of its window, or without one (D-940)
    esporadicos: async () => { await cargarTK(); return espsMovil(); },   // the iPhone's «Esporádicos» (D-386)
    esporadico: async id => { await cargarTK(); try { await I().cob.leer(); } catch (e) { /* its payments say they failed */ } return espMovil(id); },   // its page (D-386)
    entrega: { de: entregaDe, poner: entregar },   // the delivery of a session, for the iPhone (D-785)
    valor: async id => { await cargarTK(); const r = TK.get(id); return r && !r._b ? copia(r) : null; },
    nuevoId: tipo => nuevoId(tipo === 'nota' ? 'nt' : tipo === 'sub' ? 'st' : 'tk'),   // a task's id before it is made (the iPhone's operation, D-267); a subtask's (D-272)
    campo: (id, campo, sid) => campoTarea(id, campo, sid), editar: (id, campo, v, fuera) => editarTarea(id, campo, v, fuera), enMano,   // the iPhone edits field by field (D-272)
    tareas: async () => { await leer(); return vivos().map(copia); },
    // «Deshacer» de lo eliminado en el iPhone (D-388): la tarea o la nota tal como era, si no está ya
    devolver: async (rec, fuera) => { await cargarTK(); if (!rec || typeof rec.id !== 'string' || !/^(tk|nt)[a-z0-9]{6,40}$/.test(rec.id) || !/^(tarea|nota)$/.test(rec.tipo) || TK.has(rec.id)) return false; return !!(await hacer([{ id: rec.id, despues: { ...rec, at: ahoraISO() } }], undefined, undefined, fuera)); },
    tarea: o => nuevaTarea(o), hecha: (id, v = true, fuera) => marcar(id, v, fuera), borrar, deshacer: () => deshacer(false), rehacer: () => deshacer(true),
    // the newest step, for the board's ⌘Z (D-373): only a move made in the calendar of that client (cli)
    mover, moverEnt, ultimo: (re, cli) => { const p = re ? H.r[H.r.length - 1] : H.u[H.u.length - 1]; return p && cli && p.cli === cli ? (re ? p.ut : p.n) || 0 : 0; },
    estado: () => ({ ...st, vista: EXT.portada && EXT.portada.abierta('tareas') ? st.vista : 'lista', abiertos: [...st.abiertos], plg: { ...st.plg }, nueva: { ...st.nueva, de: nuevaDicho(), fotos: st.nueva.fotos.length } }),
    set: o => { const { vista, ...r } = o || {}; if (r.plg) st.plg = r.plg; if (vista) verTareas(vista); Object.assign(st, r); pintar(); return refrescar(); },   // vista: «semana» or «mes» open its window there; «lista» closes it (D-938)
    _test: { rebajar, H: () => ({ u: H.u.length, r: H.r.length }), olvidar: () => { H.u = []; H.r = []; }, tk: id => copia(TK.get(id) || null) },   // tk: what the screen has, not read again
    _off: () => {
      clearInterval(tic); cerrarMenu(); cerrarDQ(false); quitarCard(); EV.forEach(([t, ty, f, o]) => t.removeEventListener(ty, f, o)); EV.length = 0;
      if (bc) { try { bc.close(); } catch (e) { /* */ } }
      for (const k of ['open', 'openClient', 'init', 'importData']) if (M[k] && M[k]._pp) M[k] = M[k]._pp;
      MINI.forEach(u => URL.revokeObjectURL(u)); MINI.clear();
    }
  };

  // ---------- style: only the mesa's tokens (D-131), its icons and stroke (D-168), its scale and weights (D-172) ----------
  const ESTILO = `
#mesa .brand.pp-logo{align-self:stretch;border:0;border-bottom:2px solid transparent;background:none;color:var(--ink);margin:0 11px 0 -7px;padding:2px 7px 0;font:inherit;cursor:pointer;transition:border-color var(--d1) var(--ease)}
#mesa .brand.pp-logo svg{transition:transform var(--d1) var(--ease)}
#mesa .brand.pp-logo:hover{border-bottom-color:var(--line-strong)}#mesa.pp-on .brand.pp-logo,#mesa.pp-on .brand.pp-logo:hover{border-bottom-color:var(--acc)}
#mesa .brand.pp-logo:active svg{transform:scale(.97)}
#mesa .brand.pp-logo:focus-visible{outline:2px solid var(--focus);outline-offset:-2px;border-radius:var(--r-xs)}
#mesa.client .brand.pp-logo{cursor:default;pointer-events:none;border-bottom-color:transparent}
#mesa.pp-on .tabs .tab.on{color:var(--mute);font-weight:400;border-bottom-color:transparent}
#mesa.pp-on .tabs .tedit{display:none}
#mesa.pp-on > :is(.bar,.main){display:none}
#mesa .pp{flex:1;min-height:0;overflow:auto;background:var(--bg);padding:6px 20px 32px;scrollbar-gutter:stable;}
#mesa .pp[hidden]{display:none}
#mesa .pp svg{stroke-width:var(--i-trazo)}#mesa .pp svg :is(path,rect,circle,line){vector-effect:non-scaling-stroke}
#mesa .pp :is(h2,h3,p){margin:0}#mesa .pp :is(h2,h3){text-wrap-style:balance}#mesa .pp p{text-wrap-style:pretty}
#mesa .pp :is(.pp-av,.pp-mas,.pp-ck,.pp-fold,.pp-tc,.pp-tfo):focus-visible{outline:2px solid var(--focus);outline-offset:2px}
#mesa .pp :is(.pp-ant,.pp-sig){font-size:0;position:relative}
#mesa .pp :is(.pp-ant,.pp-sig)::before{content:'';position:absolute;inset:0;margin:auto;width:16px;height:16px;background:currentColor;-webkit-mask:var(--i-chev-l) center/100% no-repeat;mask:var(--i-chev-l) center/100% no-repeat}
#mesa .pp .pp-sig::before{-webkit-mask-image:var(--i-chev-r);mask-image:var(--i-chev-r)}
#mesa .pp .ibtn:active:not(:disabled),#mesa .pp :is(button.pp-av,.pp-mas,button.pp-tfo):active{transform:scale(.97)}   /* D-171: every button shrinks when pressed */
#mesa .pp :is(button.pp-av,.pp-mas,button.pp-tfo){transition:background var(--d1) var(--ease),transform var(--d1) var(--ease)}
#mesa .pp .ibtn:disabled{color:var(--faint);background:none;cursor:default}
#mesa .pp-in{display:grid;grid-template-columns:minmax(0,1fr) 420px;grid-template-areas:"top top" "izq rail";gap:16px;max-width:1480px;margin:0 auto}
#mesa .pp-in.sin-rail{grid-template-columns:minmax(0,1fr);grid-template-areas:"top" "izq"}
#mesa .pp-in.solo-rail{grid-template-columns:minmax(0,1fr);grid-template-areas:"top" "izq" "rail"}
/* the day's date and the place of the four cards (D-906): here, and not in portada.js, so nothing moves when it arrives */
#mesa .pp-top{grid-area:top;min-width:0}
#mesa .pp-dia{margin:4px 4px 16px;font-size:33px;font-weight:800;line-height:1.08;letter-spacing:-.035em;color:var(--ink);text-wrap:balance}
#mesa .pt-fila{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
#mesa .pt-t{box-sizing:border-box;min-width:0;min-height:156px;border-radius:var(--r-lg);background:var(--panel);box-shadow:0 0 0 1px var(--pt-aro,var(--line2))}
:root[data-theme="dark"] #mesa .pt-t{--pt-aro:transparent}
#mesa .pt-mal{margin:0 4px;font-size:13.5px;color:var(--ink-2)}
/* ‹ › and the dates of Semana and Mes, in Tareas */
/* the columns and the folding panels (as the tray and the calendar, D-148) */
#mesa .pp-izq{grid-area:izq;display:flex;flex-direction:column;gap:16px;min-width:0;align-self:start}
#mesa .pp-rail{grid-area:rail;min-width:0;align-self:start}
#mesa .pp-phr{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 6px}
#mesa .pp-fold{display:inline-flex;align-items:center;gap:6px;border:0;background:none;border-radius:var(--r-pill);padding:3px 10px 3px 4px;font:inherit;color:var(--ink);cursor:pointer;transition:background var(--d1) var(--ease)}
#mesa .pp-fold::before{content:'';width:16px;height:16px;background:currentColor;-webkit-mask:var(--i-chev) center/100% no-repeat;mask:var(--i-chev) center/100% no-repeat;transition:transform var(--d-m) var(--ease-m)}
#mesa .pp-plg.fold .pp-fold::before{transform:rotate(-90deg)}
#mesa .pp-fold b{font-size:var(--cx-tit-fs);font-weight:var(--cx-tit-fw);letter-spacing:var(--cx-tit-ls)}
#mesa .pp-fold span{font-size:13px;color:var(--mute)}
#mesa .pp-fold:hover{background:var(--bg-2)}
#mesa .pp-fold:active{transform:scale(.97)}
/* that of Tareas (D-938): its triangle folds, its name opens its window; both where they were */
#mesa .pp-fold2,#mesa .pp-fold2:is(:hover,:active){padding:0;gap:0;background:none;transform:none;cursor:default}#mesa .pp-fold2::before{display:none}
#mesa :is(.pp-ftri,.pp-fnom){display:inline-flex;align-items:center;gap:6px;min-height:28px;margin:0;border:0;background:none;border-radius:var(--r-pill);font:inherit;color:inherit;cursor:pointer;transition:background var(--d1) var(--ease),transform var(--d1) var(--ease)}
#mesa .pp-ftri{padding:0 2px 0 4px}#mesa .pp-ftri::before{content:'';width:16px;height:16px;background:currentColor;-webkit-mask:var(--i-chev) center/100% no-repeat;mask:var(--i-chev) center/100% no-repeat;transition:transform var(--d-m) var(--ease-m)}#mesa .pp-plg.fold .pp-ftri::before{transform:rotate(-90deg)}
#mesa .pp-fnom{padding:0 10px 0 4px}#mesa :is(.pp-ftri,.pp-fnom):hover{background:var(--bg-2)}#mesa :is(.pp-ftri,.pp-fnom):active{transform:scale(.97)}#mesa .pp :is(.pp-ftri,.pp-fnom):focus-visible{outline:2px solid var(--focus);outline-offset:2px}
#mesa .pp-pc{animation:pp-dentro var(--d-m) var(--ease-m)}
@keyframes pp-dentro{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
#mesa .pp-tabs{display:flex;align-items:flex-start;gap:4px;position:relative;margin-bottom:-6px}
#mesa .pp-tabs::after{content:'';position:absolute;left:0;right:0;bottom:0;height:1px;background:var(--line);pointer-events:none}
#mesa .pp-tabs > .pp-plg{flex:0 1 auto;min-width:0;height:40px;padding:0;border:1px solid var(--line);border-bottom:0;border-radius:var(--r-md) var(--r-md) 0 0;background:var(--panel);display:flex;align-items:center}
#mesa .pp-tabs > .pp-plg .pp-fold{height:39px;border-radius:var(--r-md) var(--r-md) 0 0;padding:0 14px 0 8px}
#mesa .pp-tabs > .pp-plg .pp-fold:hover{background:var(--panel-2)}
#mesa .pp-tabs > .pp-plg .pp-fold2,#mesa .pp-tabs > .pp-plg .pp-fold2:hover{padding:0;background:none}#mesa .pp-tabs .pp-fold2 .pp-ftri{height:39px;padding-left:8px;border-radius:var(--r-md) 0 0 0}#mesa .pp-tabs .pp-fold2 .pp-fnom{height:39px;padding-right:14px;border-radius:0 var(--r-md) 0 0}#mesa .pp-tabs .pp-fold2 button:hover{background:var(--panel-2)}
#mesa .pp-clientes{background:var(--panel);border-radius:var(--r-lg);padding:8px 8px 8px}
#mesa .pp-tareas{background:var(--panel);border-radius:var(--r-lg);padding:8px 10px 10px}   /* one tone with Avisos and Clientes (D-371) */
#mesa .pp-gt{display:flex;align-items:baseline;gap:8px;font-size:13px;font-weight:800;color:var(--ink);padding:0 10px 6px;letter-spacing:-.02em}
#mesa .pp-gt span{font-weight:400;color:var(--mute);letter-spacing:0}
#mesa .pp-sub{font-size:12px;color:var(--mute);padding:8px 10px 2px}#mesa .pp-sub span{margin-left:4px}
#mesa .pp-nada{margin:0;font-size:12.5px;color:var(--mute);padding:6px 10px 18px}
#mesa .pp-lista{display:flex;flex-direction:column;gap:1px}
#mesa .pp-avs{display:inline-flex;align-items:center}
#mesa .pp-avs .pp-ava:first-child{position:relative;z-index:1;box-shadow:0 0 0 2px var(--panel)}#mesa .pp-avs .pp-ava + .pp-ava{margin-left:-7px}
#mesa .pp-tk.hecha .pp-tt,#mesa .pp-fi.hecha .pp-tt{text-decoration:line-through;color:var(--mute);font-weight:400}
#mesa .pp-mas{align-self:flex-start;border:0;background:none;border-radius:var(--r-pill);font:inherit;font-size:12.5px;font-weight:400;color:var(--ink-2);padding:4px 10px;margin:2px 0 0 112px;cursor:pointer}
#mesa .pp-mas:hover{background:var(--bg-2);color:var(--ink)}
#mesa .pp-orden{font-size:13px;color:var(--mute);padding:6px 10px}
/* the avatar: its photo, or its initial in its kit's colour */
#mesa .pp-ava{flex:none;width:32px;height:32px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;overflow:hidden;background:var(--bg-3);color:var(--ink-2);font-size:12.5px;font-weight:800;line-height:1}
#mesa .pp-ava.xs{width:20px;height:20px;font-size:10.5px}
#mesa .pp-avn{display:inline-flex;align-items:center;gap:3px;flex:none}#mesa .pp-avn > span:last-child{font-size:11px;font-weight:600;color:var(--mute);font-variant-numeric:normal}
#mesa .pp-ava img{width:100%;height:100%;object-fit:cover;display:block}
#mesa .pp-ava.kit{background:var(--pp-kit);color:var(--on-photo)}#mesa .pp-ava.kit.claro{color:var(--photo-ink)}
/* a client's row (D-946): its look is tarjetaCSS's, in two lines; with one to a row and 640 px, in one, its days under the ones of the head.
   Its width is the panel's (a container), so nothing measures it */
#mesa .pp-clientes{container-type:inline-size}
#mesa .pp-bw.clf{display:grid}
#mesa .clf-g{display:grid;grid-template-columns:minmax(0,1fr);gap:0 32px}
#mesa .clf-g>.clf{padding:16px 6px;border-top:1px solid var(--line);border-radius:0}#mesa .clf-g>.clf:hover{background:var(--panel-2)}
#mesa .clf .pp-ava{width:40px;height:40px}
#mesa .clf-b:focus-visible{outline:none}#mesa .clf:has(.clf-b:focus-visible){outline:2px solid var(--focus);outline-offset:-2px;border-radius:var(--r-md)}
#mesa button.clf-c{cursor:pointer}#mesa button.clf-c:hover span,#mesa .clf-cr:hover{text-decoration:underline;text-underline-offset:3px}#mesa :is(button.clf-c,.clf-cr):active{opacity:.7}#mesa :is(button.clf-c,.clf-cr):focus-visible{outline:2px solid var(--focus);outline-offset:3px}
#mesa .clf-f i{font-style:normal}#mesa .pt-bf.clf-f.act{color:var(--acc-ink-p)}#mesa .clf-cab{display:none}
#mesa .clf-cs{border-top:1px solid var(--line)}
@container (min-width:652px){#mesa .pp-clientes:not(.una) .clf-g{grid-template-columns:repeat(2,minmax(0,1fr))}}
@container (min-width:640px){
  #mesa .una .clf{grid-template-columns:192px minmax(0,1fr) 108px;gap:18px;min-height:92px;box-sizing:border-box;padding-block:8px}
  #mesa .una .clf-m{grid-column:2;grid-row:1}#mesa .una .clf-c{grid-column:3;justify-self:end;max-width:none}
  #mesa .una .clf-d i{height:20px;border-radius:5px}#mesa .una .clf-d span{display:none}
  #mesa .una>.pp-phr{display:grid;grid-template-columns:198px minmax(0,1fr) 108px;gap:18px;padding:0 6px 0 0}#mesa .una .pp-phl{flex-wrap:nowrap;gap:6px}#mesa .una .pp-pfn{grid-column:3;justify-self:end}#mesa .una .clf-f i{display:none}
  #mesa .una .clf-cab{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;font-size:12.5px;white-space:nowrap;text-align:center;color:var(--mute-p)}#mesa .clf-cab b{font-weight:600;color:var(--ink-2)}#mesa .clf-cab .hoy,#mesa .clf-cab .hoy b{color:var(--acc-ink-p)}#mesa .clf-cab .hoy{font-weight:600}
}
/* a sporadic client's card (D-786): two to a row while each has 320 px, as in the phone; one to a row, lying down from 900 */
#mesa .tj-c{container-type:inline-size;padding-top:4px}
#mesa .tj-g{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
#mesa .tj{--mute:var(--mute-p);--acc-ink:var(--acc-ink-p);border-radius:16px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2);transition:box-shadow var(--d1) var(--ease)}
#mesa .tj:has(>.tj-l>.tj-b:hover){box-shadow:inset 0 0 0 1px var(--line-strong)}
#mesa .tj-l{display:flex;flex-direction:column;flex:1 1 auto;min-width:0}
#mesa .tj-b{display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;flex:1 1 auto;width:100%;min-width:0;padding:12px 12px 11px;border:0;border-radius:16px;background:none;font:inherit;color:var(--ink);text-align:left;cursor:pointer}
#mesa .tj-b:focus-visible{outline:2px solid var(--focus);outline-offset:-2px}
#mesa .tj .pp-ava:not(.kit){background:var(--line)}
/* a sporadic client's card and its groups (D-786) */
#mesa .tje .tj-b{flex:none}#mesa .tje-g+.tje-g{margin-top:22px}#mesa .tje-g>.pp-gt{margin:0;padding:0 2px 8px;font-size:14px}
#mesa .tje-b,#mesa .tje-m{min-height:44px;transition:background var(--d1) var(--ease)}#mesa :is(.tje-b,.tje-m):hover{background:color-mix(in srgb,var(--panel) 55%,transparent)}#mesa :is(.tje-b,.tje-m):hover .tje-k{box-shadow:inset 0 0 0 1.6px var(--ink)}#mesa .tje-c.on .tje-b:hover .tje-k{box-shadow:none}
#mesa .tje-m+.tje-b{border-top-left-radius:0;border-bottom-left-radius:0}#mesa .tje-m{border-top-right-radius:0;border-bottom-right-radius:0}
#mesa :is(.tje-b,.tje-m):active{opacity:.7}#mesa :is(.tje-b,.tje-m):focus-visible{outline:2px solid var(--focus);outline-offset:-2px}
#mesa .tje-pie{margin-top:18px;padding-top:8px;border-top:1px solid var(--line2)}
#mesa .tje-mal{display:flex;align-items:center;gap:8px;margin:0 2px 14px;font-size:13px;color:var(--mute)}#mesa .tje-mal svg{flex:none;width:16px;height:16px}
@container (min-width:652px){#mesa .tj-g:not(.una){grid-template-columns:repeat(2,minmax(0,1fr))}}
@container (min-width:900px){
  #mesa .tj-g.una{gap:8px}
  #mesa .tj-g.una .tj-l{flex-direction:row;align-items:center;gap:20px}
  #mesa .tj-g.una .tj-v{display:none}
  #mesa .tj-g.una .tje .tj-b{display:block;flex:1 1 0;padding:10px 14px}#mesa .tj-g.una .tje-cs{flex:0 0 440px;padding:10px 12px 10px 0}
}
/* the sporadic clients' blocks */
#mesa .pp-cn{min-width:0;font-size:14px;font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#mesa .pp-pfn button{min-width:32px;padding:0 10px}
/* the tasks */
/* the field of a new task (D-956): its line, and under it its pill; in the window (.v), beside it */
#mesa .pp-nueva{margin:0 0 6px;border:1px solid transparent;border-radius:11px;background:var(--bg-2);font-size:14.5px;transition:border-color var(--d1) var(--ease),box-shadow var(--d1) var(--ease)}
#mesa .pp-nueva:focus-within{border-color:var(--pp-escr);box-shadow:none}
#mesa .pp-nl{display:flex;align-items:center;gap:9px;height:36px;padding:0 5px 0 11px}#mesa .pp-nl>svg{flex:none;width:17px;height:17px;color:var(--mute)}
#mesa .pp-nin{flex:1;min-width:0;height:30px;padding:0;border:0;background:none;font:inherit;color:var(--ink);outline:none;text-overflow:ellipsis}#mesa .pp-nin::placeholder{color:var(--mute);opacity:1}
#mesa .pp-nic{flex:none;display:grid;place-items:center;width:28px;height:28px;margin:0;padding:0;border:0;border-radius:9px;background:none;color:var(--ink-2);cursor:pointer;transition:background var(--d1) var(--ease),transform var(--d1) var(--ease)}#mesa .pp-nic svg{width:17px;height:17px}#mesa .pp-nic:hover{background:var(--bg-3);color:var(--ink)}
#mesa .pp-nch{display:none;min-width:0;padding:1px 7px 7px}#mesa .pp-nueva.con .pp-nch{display:flex}#mesa .pp-nueva.con .pp-nic{display:none}#mesa .pp-nueva.abi{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc)}
#mesa .pp-nu{display:inline-flex;align-items:center;min-width:0;max-width:100%;height:32px;margin:0;padding:0 8px 0 9px;border:0;border-radius:16px;background:var(--bg-3);font:inherit;font-size:13px;font-weight:600;letter-spacing:-.01em;white-space:nowrap;color:var(--ink);cursor:pointer;transition:background var(--d1) var(--ease),transform var(--d1) var(--ease)}#mesa .pp-nu:hover,#mesa .pp-nueva.abi .pp-nu{background:var(--line-strong)}
#mesa :is(.pp-nu,.pp-nic):active{transform:scale(.97)}#mesa :is(.pp-nu,.pp-nic):focus-visible{outline:2px solid var(--focus);outline-offset:2px}
#mesa .pp-nv{display:inline-flex;align-items:center;gap:6px;min-width:0;flex:0 0 auto}#mesa .pp-nv:last-of-type{flex:0 1 auto}#mesa .pp-nv em{min-width:0;overflow:hidden;text-overflow:ellipsis;font-style:normal}#mesa .pp-nv.va{font-weight:400;color:var(--ink-2)}#mesa .pp-nu:hover .va,#mesa .pp-nueva.abi .pp-nu .va{color:var(--ink)}
#mesa .pp-nv+.pp-nv::before{content:'';flex:none;width:1px;height:14px;margin:0 2px 0 7px;background:var(--mute);opacity:.6}#mesa .pp-nu svg{flex:none;width:15px;height:15px;color:var(--ink-2)}#mesa .pp-nu>svg{margin-left:3px;color:var(--mute)}#mesa .pp-nu .pp-ava{width:18px;height:18px;font-size:7.5px}
#mesa .pp-nueva.v{display:flex;align-items:center}#mesa .pp-nueva.v .pp-nl{flex:1 1 160px;min-width:0}#mesa .pp-nueva.v .pp-nch{flex:0 1 auto;padding:0 5px 0 0}
#mesa .pp .pp-nin:focus-visible{outline:0}
#mesa .pp-nueva.pp-ntab:focus-within{outline:2px solid var(--focus);outline-offset:-1px}   /* reached with Tab: the Mesa's ring, until its first key (D-614) */
#mesa .pp-tcl{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
#mesa .pp-tc{flex:none;display:inline-flex;align-items:center;justify-content:center;min-width:32px;height:32px;padding:0;border:0;border-radius:var(--r-pill);background:none;font:inherit;cursor:pointer;transition:box-shadow var(--d1) var(--ease),background var(--d1) var(--ease)}
#mesa .pp-tc.todos{padding:0 12px;font-size:12.5px;font-weight:400;color:var(--ink-2);background:var(--bg-3)}
#mesa .pp-tc.todos:hover{color:var(--ink)}
#mesa .pp-tc.pers{gap:6px;padding:0 13px 0 10px;font-size:12.5px;font-weight:400;color:var(--ink-2);background:var(--bg-3)}#mesa .pp-tc.pers svg{flex:none;width:14px;height:14px}#mesa .pp-tc.pers:hover{color:var(--ink)}#mesa .pp-tc.pers.on{background:var(--panel-2);color:var(--ink);font-weight:var(--w-on)}#mesa .pp-tc.pers span::after{content:attr(data-t);display:block;height:0;overflow:hidden;visibility:hidden;font-weight:var(--w-on)}   /* «Personal» (D-872): its bold's place kept */
#mesa .pp-tc.on{box-shadow:0 0 0 2px var(--panel),0 0 0 4px var(--acc)}
#mesa .pp-tc.todos.on{background:var(--panel-2);color:var(--ink);font-weight:var(--w-on)}
#mesa .pp-tc:not(.on):hover .pp-ava{box-shadow:0 0 0 2px var(--line-strong)}
#mesa .pp-tc:active{transform:scale(.97)}
#mesa .pp-tfila{display:flex;align-items:center;justify-content:space-between;gap:10px 16px;flex-wrap:wrap;margin:2px 0 10px}
#mesa .pp-tsw{display:inline-flex;align-items:center;gap:14px}
#mesa .pp-sw{min-height:32px}
#mesa .pp-rg button{padding:0 10px}
#mesa .pp-tv{display:block}
#mesa .pp-tv.dos{display:grid;grid-template-columns:minmax(0,1fr) 268px;gap:10px;align-items:start}
#mesa .pp-tk{display:flex;align-items:center;gap:10px;min-height:32px;padding:4px 10px;border-radius:var(--r-sm);font-size:13px}
#mesa .pp-tk:hover{background:var(--bg-3)}#mesa .pp-tareas .pp-tk:hover,#mesa .pp-ep-tn .pp-tk:hover{background:var(--bg-2)}
#mesa .pp-tk.pp-tg{display:grid;grid-template-columns:42px 32px minmax(0,1fr);align-items:center;column-gap:10px;min-height:36px;padding:3px 10px}   /* a row of Avisos (D-371), whose it is under its text (D-877) */
#mesa .pp-sinf .pp-tk.pp-tg{grid-template-columns:32px minmax(0,1fr)}#mesa .pp-sinf .pp-tfv{display:none}
#mesa .pp-tk.pp-tg.con-ojo{grid-template-columns:42px 32px minmax(0,1fr) 28px}#mesa .pp-sinf .pp-tk.pp-tg.con-ojo{grid-template-columns:32px minmax(0,1fr) 28px}   /* its eye (D-378) */
#mesa .pp-tqs{display:flex;align-items:center;gap:10px;min-width:0;margin-top:-2px}#mesa .pp-tqs .pp-pg{flex:none}   /* whose it is and its subtasks, one line (D-877) */
#mesa .pp-tqn{display:flex;align-items:center;gap:5px;min-width:0;font-size:12px;line-height:1.35;color:var(--mute)}#mesa .pp-tqn svg{flex:none;width:12px;height:12px}#mesa .pp-tqn span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#mesa .pp-tn-ojo{width:28px;height:28px;color:var(--mute)}#mesa .pp-tk .pp-tn-ojo:hover{background:var(--bg-3)}#mesa .pp-tn-ojo[aria-pressed="true"]{color:var(--ink)}#mesa .pp-tn-ojo svg{width:16px;height:16px}
#mesa .pp-pt .pp-tn-ojo{position:absolute;right:3px;bottom:3px;width:24px;height:24px;color:inherit;opacity:.55}#mesa .pp-pt .pp-tn-ojo[aria-pressed="true"]{opacity:.9}#mesa .pp-pt .pp-tn-ojo:hover{background:var(--postit-3)}#mesa .pp-pt:has(.pp-tn-ojo) .pp-ptx{padding-right:22px}
#mesa .pp-tg .pp-tf{font-size:12.5px;line-height:1.25}#mesa .pp-tck{display:inline-flex;justify-content:center}
#mesa .pp-tx{display:flex;align-items:center;gap:8px;min-width:0}#mesa .pp-tx > .pp-tt,#mesa .pp-tx > .pp-col{flex:1;min-width:0}
#mesa .pp-tgr + .pp-tgr{margin-top:14px}#mesa .pp-tgr .pp-gt{padding:4px 10px 4px}
#mesa .pp-tk.pp-mk-hoy{background:var(--chg-soft);box-shadow:inset 3px 0 0 var(--chg)}#mesa .pp-tk.pp-mk-hoy .pp-tf{color:var(--chg);font-weight:400}#mesa .pp-tk.pp-mk-man{box-shadow:inset 3px 0 0 var(--chg)}
#mesa .pp-tk.pp-mk-pasado{background:var(--red-soft);box-shadow:inset 3px 0 0 var(--red)}   /* D-300: a task not done, as a post not scheduled */
#mesa .pp-tk.pp-mk-hoy:hover{background:var(--chg-soft);box-shadow:inset 3px 0 0 var(--chg),inset 0 0 0 1px var(--chg)}#mesa .pp-tk.pp-mk-pasado:hover{background:var(--red-soft);box-shadow:inset 3px 0 0 var(--red),inset 0 0 0 1px var(--red)}
#mesa .pp-tt{flex:1;min-width:0}
#mesa .pp-tf{font-size:12px;color:var(--mute);white-space:nowrap}#mesa .pp-tf.rojo{color:var(--red);font-weight:400}
#mesa .pp-tf.pp-tfr{white-space:normal}   /* a task of several days: «4 – 6 dic» breaks after «–», «28 nov – 3 dic» before it (D-591) */
#mesa .pp-ck{appearance:none;-webkit-appearance:none;flex:none;width:15px;height:15px;margin:0;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--mute);background:none;cursor:pointer;position:relative;transition:background var(--d1) var(--ease),box-shadow var(--d1) var(--ease)}
#mesa .pp-ck:hover{box-shadow:inset 0 0 0 1.5px var(--ink)}
#mesa .pp-ck:checked{background:var(--acc);box-shadow:none}
#mesa .pp-ck:checked::before{content:'';position:absolute;inset:2.5px;background:var(--on-acc);-webkit-mask:var(--i-check) center/100% no-repeat;mask:var(--i-check) center/100% no-repeat}
#mesa .pp-sinf{border-left:1px solid var(--line);padding:0 0 6px 10px;align-self:stretch}   /* its column, by a line (D-371) */
#mesa .pp-sinf .pp-sub{padding:4px 10px 4px}#mesa .pp-sinf .pp-sub span{color:var(--mute)}
#mesa .pp-tfo{position:relative;flex:none;display:inline-flex;width:28px;height:28px;padding:0;border:0;border-radius:var(--r-xs);overflow:hidden;background:none;box-shadow:inset 0 0 0 1px var(--line);cursor:zoom-in}
#mesa .pp-tfo img{width:100%;height:100%;object-fit:cover;display:block}
#mesa .pp-tfo b{position:absolute;right:1px;bottom:1px;min-width:13px;height:13px;padding:0 3px;border-radius:var(--r-pill);background:var(--photo-chip-2);color:var(--on-photo);font-size:9.5px;font-weight:600;line-height:13px;text-align:center}
#mesa .pp-tfo.mini{width:20px;height:20px;margin-left:auto}
#mesa .pp-nueva .pp-tfo{flex:none;width:24px;height:24px;margin-right:7px;cursor:inherit}
#mesa .pp-drop{background:var(--acc-soft) !important;box-shadow:inset 0 0 0 1.5px var(--acc) !important}
/* Semana, Mes and «Sin fecha», in their window (D-938): each day its number and a line, without a box; the chips, the same in the day's window (.dv) and dragged */
#mesa .pp-sem{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:12px;min-height:100%}
#mesa .pp-sd{display:flex;flex-direction:column;gap:7px;min-width:0;min-height:150px;border-radius:12px}
#mesa .pp-sh{box-sizing:border-box;margin:0;padding:4px 4px 0;border-bottom:1px solid var(--line);background:var(--panel);font-size:13px;color:var(--mute);white-space:nowrap}#mesa .pp-sh b{font-size:15px;font-weight:800;color:var(--ink)}
#mesa .pp-sd > .pp-sh{position:sticky;top:0;z-index:1;flex:none;height:32px;line-height:22px;border-radius:12px 12px 0 0}#mesa .pp-sd.pas .pp-sh b{color:var(--mute)}#mesa .pp-sd.hoy .pp-sh,#mesa .pp-sd.hoy .pp-sh b{color:var(--acc-ink)}
#mesa .pp-sin{display:flex;flex-direction:column;gap:7px;min-width:0;border-radius:12px}#mesa .pp-sin h3{position:sticky;top:0;z-index:1;flex:none;box-sizing:border-box;height:32px;margin:0;padding:4px 4px 0;border-bottom:1px solid var(--line);border-radius:12px 12px 0 0;background:var(--panel);font-size:13.5px;font-weight:800;line-height:22px;color:var(--ink)}#mesa .pp-sin h3 span{margin-left:4px;font-weight:400;color:var(--mute)}#mesa .pp-sin .pp-nada{padding:4px;font-size:13px}
#mesa .pp-fi{position:relative;display:flex;align-items:flex-start;gap:6px;padding:6px 9px;border-radius:9px;background:var(--bg-2);font-size:13px;line-height:1.35;color:var(--ink);cursor:pointer}
#mesa .pp-fi.sigue-i,#mesa .pp-mt.sigue-i{border-top-left-radius:0;border-bottom-left-radius:0}#mesa .pp-fi.sigue-d,#mesa .pp-mt.sigue-d{border-top-right-radius:0;border-bottom-right-radius:0}
#mesa :is(.pp-fi,.pp-tk[data-nid]) .pp-tt{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;text-wrap-style:pretty}   /* a note left in «Sin fecha», three lines at most, as its post-it (D-761) */
#mesa .pp-fi .pp-tt i{font-style:normal;color:var(--red);font-weight:400}
#mesa .pp-fi .pp-tt em,#mesa .pp-mt .pp-mh{font-style:normal;font-weight:600;color:inherit}
#mesa .pp-fi .pp-ck{margin-top:2px;width:13px;height:13px}#mesa .pp-fi .pp-ava.xs{width:18px;height:18px;font-size:8px;margin-left:auto}#mesa .pp-fi .pp-avn{margin-left:auto}#mesa .pp-fi .pp-avn .pp-ava.xs{margin-left:0}#mesa .pp-fi .pp-avs .pp-ava + .pp-ava{margin-left:-6px}
#mesa .pp-fi > .pp-tt,#mesa .pp-fi > .pp-col{flex:1 1 auto;min-width:0}
#mesa :is(.pp-fi,.pp-mt).ses{background:var(--acc-soft)}#mesa :is(.pp-fi,.pp-mt).camp{background:var(--chg-soft)}#mesa :is(.pp-fi,.pp-mt).venc{background:var(--red-soft);box-shadow:inset 3px 0 0 var(--red)}
#mesa .pp-fi.ses:not(.hecha) .pp-tt,#mesa .pp-mt.ses:not(.hecha) .pp-mx{font-weight:600}#mesa .pp-fi.ses .pp-tt em,#mesa .pp-mt.ses .pp-mh{font-weight:400}#mesa .pp-fi.ses:not(.hecha) .pp-tses,#mesa .pp-mt.ses:not(.hecha) svg{color:var(--ty-ses-ink)}#mesa .pp-fi.camp .pp-tses,#mesa .pp-mt.camp svg{color:var(--chg)}
/* its checkbox, under the mouse or with the focus, in its client's circle's place; without a circle, the first line fades under it. Always there without a mouse (D-938) */
@media (hover:hover){#mesa .pt-v .pp-fi .pp-ck{position:absolute;z-index:1;top:7px;right:9px;width:16px;height:16px;margin:0;opacity:0}#mesa .pt-v .pp-fi:is(:hover,:has(.pp-ck:focus-visible)) .pp-ck{opacity:1}#mesa .pt-v .pp-fi:is(:hover,:has(.pp-ck:focus-visible)):has(.pp-ck) :is(.pp-ava,.pp-avn){visibility:hidden}#mesa .pt-v .pp-fi:is(:hover,:has(.pp-ck:focus-visible)):has(.pp-ck):not(:has(.pp-ava)) .pp-tt{-webkit-mask:linear-gradient(to left,transparent 20px,#000 34px) 0 0/100% 19px no-repeat,linear-gradient(#000,#000) 0 19px/100% 100% no-repeat;mask:linear-gradient(to left,transparent 20px,#000 34px) 0 0/100% 19px no-repeat,linear-gradient(#000,#000) 0 19px/100% 100% no-repeat}#mesa .pt-v .pp-fb .pp-ck{top:7px}}
#mesa .pp-fi.cghost .pp-ck{display:none}
#mesa .pp-fi:hover,#mesa .pp-mt:hover{background:var(--bg-3)}#mesa :is(.pp-fi,.pp-mt):is(.ses,.camp,.venc):hover{background:color-mix(in srgb,var(--ink) 12%,var(--panel))}#mesa :is(.pp-fi,.pp-mt):focus-visible,#mesa .pp-fi:has(.pp-tt:focus-visible){outline:2px solid var(--focus);outline-offset:1px}
#mesa .pt-v :is(.pp-sd,.pp-md,.pp-sin).pp-dropd{background:var(--acc-soft);box-shadow:inset 0 0 0 2px var(--acc);transition:none}#mesa .pt-v .pp-dropd > :is(.pp-sh,h3){background:none}   /* where it lands (D-373, D-940) */
/* dragging in the Lista (D-412): each group where it goes, as a day of Semana; the empty ones drawn while it lasts, a dashed place */
#mesa .pp-tman{display:flex;flex-direction:column;gap:1px;margin-top:1px}
#mesa .pp-tgr + .pp-dzs{margin-top:14px}
#mesa .pp-dzv{height:36px;margin:2px 0 4px;border:1.5px dashed var(--line-strong);border-radius:var(--r-sm)}
#mesa .pp-tareas [data-dz]:not(.pp-sinf),#mesa .pp-tareas .pp-sinf.pp-dropd{border-radius:var(--r-md)}
#mesa .pp-tareas [data-dz].pp-dropd{background:var(--acc-soft);outline:2px solid var(--acc);outline-offset:-2px;box-shadow:none;transition:none}
#mesa .pp-tareas [data-dz].pp-dropd .pp-dzv{border-color:transparent}#mesa .pp-tareas .pp-sinf.pp-dropd{border-color:transparent}
#mesa.calmv .pp-tareas .pp-tk{pointer-events:none}
#mesa .pp-tk.cghost{position:fixed;left:0;top:0;margin:0;flex:none;max-width:480px}#mesa.calmv .pp-tk.cghost{box-shadow:var(--shadow-drag)}
#mesa .pp-tareas .pp-tk.cmoving{opacity:.35}#mesa .pp-tk.cghost{background:var(--panel-2);border-radius:var(--r-sm);cursor:grabbing}
#mesa .pp-mesg{border-radius:12px;overflow:hidden;background:var(--line)}
#mesa .pp-mcab,#mesa .pp-mgrid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:1px}#mesa .pp-mgrid{padding-top:1px}
#mesa .pp-mcab span{padding:6px 8px;background:var(--panel);font-size:12.5px;line-height:1.3;color:var(--mute)}
#mesa .pp-md{box-sizing:border-box;display:flex;flex-direction:column;gap:4px;min-width:0;min-height:104px;padding:6px;background:var(--panel)}
/* each day under the mouse, in --d1 and gone at once (D-313, A49-10) */
#mesa .pp-sd:hover,#mesa .pp-sd:hover > .pp-sh,#mesa .pp-md:hover{background:var(--cx-hov);transition:background-color var(--d1) var(--ease)}
@media (prefers-reduced-motion:reduce){#mesa .pp-sd:hover,#mesa .pp-sd:hover > .pp-sh,#mesa .pp-md:hover{transition:none}}
#mesa .pp-mn{padding:0 3px;font-size:13px;font-weight:800;color:var(--ink)}#mesa .pp-md.hoy .pp-mn{color:var(--acc-ink)}#mesa .pp-md.fuera .pp-mn{color:var(--cx-otro);font-weight:400}
#mesa .pp-mt{display:flex;align-items:center;gap:4px;box-sizing:border-box;min-width:0;padding:3px 4px 3px 7px;border-radius:7px;background:var(--bg-2);font-size:12px;line-height:16px;color:var(--ink);cursor:pointer}#mesa .pp-mx{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#mesa .pp-mt .pp-ava.xs{width:16px;height:16px;font-size:7px;margin:0}#mesa .pp-mt .pp-avs .pp-ava + .pp-ava{margin-left:-7px}#mesa .pp-mt svg{width:13px;height:13px;margin-right:4px;vertical-align:-2px}
#mesa .pp-mt img{width:14px;height:14px;border-radius:3px;object-fit:cover;vertical-align:-3px;margin-right:4px}
/* something of several days, one bar over its days, in its own lane (D-632, D-633): each lane's room kept in every day of its week
   (.pp-car, under the day's number), the bar laid over it from its grid's own place. Its top is the day's padding, its number's line
   and the gap: Semana 32 + 7, Mes 6 + 18 + 4; the number's line fixed in px (HE2 to HE4 watch that the bar falls on its room) */
#mesa .pp-sem,#mesa .pp-mgrid{position:relative}
#mesa .pp-car{flex:none;height:calc(var(--pn) * 37px - 7px)}#mesa .pp-mcar{height:calc(var(--pn) * 26px - 4px)}
#mesa .pp-md > .pp-mn{height:18px;line-height:18px}
#mesa .pp-fi.pp-fb{position:absolute;top:calc(39px + var(--pr) * 37px);left:0;right:0;height:30px;box-sizing:border-box;align-items:center;padding:0 9px;min-width:0}
#mesa .pp-fb .pp-ava.xs,#mesa .pp-fb .pp-avn{margin-left:auto}#mesa .pp-fb .pp-tt{display:block;flex:0 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#mesa .pp-fb .pp-ck{margin-top:0}
#mesa .pp-mt.pp-mb{position:absolute;top:calc(28px + var(--pr) * 26px);left:6px;right:6px;height:22px}
#mesa .pp-mb.sigue-i{left:0}#mesa .pp-mb.sigue-d{right:0}
#mesa .pp-fb.sigue-i{padding-left:13px}#mesa .pp-fb.sigue-d{padding-right:13px}#mesa .pp-mb.sigue-i{padding-left:11px}#mesa .pp-mb.sigue-d{padding-right:11px}
#mesa .pp-md > .pp-mt{flex:none;height:22px}
#mesa .pp-mt.hecha{color:var(--mute)}#mesa .pp-mt.hecha .pp-mx{text-decoration:line-through}
#mesa .pp-mm{padding:0 7px;font-size:12px;color:var(--mute)}
/* the notes: small post-its in a row above the list */
#mesa .pp-pn{display:flex;gap:8px;margin:0 0 12px;overflow-x:auto;padding:2px 2px 4px;margin-left:-2px}
#mesa .pp-pt{position:relative;display:flex;flex:0 0 172px;height:64px;padding:8px 10px;min-width:0;border-radius:var(--r-xs);background:var(--postit-2);color:var(--postit-ink);box-shadow:var(--shadow-xs);font-size:12px;line-height:1.35}
#mesa .pp-ptx{flex:1;margin:0;min-width:0;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-wrap;overflow-wrap:anywhere}
#mesa .pp-ptx .pp-el{display:block}
#mesa .pp-pt{cursor:pointer;transition:box-shadow var(--d1) var(--ease)}#mesa .pp-pt:hover{box-shadow:var(--shadow-xs),0 0 0 1px var(--postit-3)}
#mesa .pp-nhb{flex:none;align-self:center;display:inline-flex;align-items:center;gap:6px;padding:5px 10px 5px 6px;border:0;border-radius:var(--r-pill);background:none;font:inherit;font-size:12.5px;font-weight:400;color:var(--mute);cursor:pointer;transition:background var(--d1) var(--ease)}
#mesa .pp-nhb:hover{background:var(--bg-2);color:var(--ink-2)}#mesa .pp-nhb span{font-weight:400}
#mesa .pp-nhb svg{width:14px;height:14px;transform:rotate(-90deg);transition:transform var(--d-m) var(--ease-m)}#mesa .pp-nhb[aria-expanded="true"] svg{transform:none}
/* «Hechas hoy · N» (D-411): its count beside «Lista · Semana · Mes», and what was done today in a small window under it */
#mesa .pp-phd{display:inline-flex;align-items:center;gap:8px;min-width:0}
#mesa .pp-hhw{position:relative;display:inline-flex}
#mesa .pp-hhb{display:inline-flex;align-items:center;gap:5px;height:32px;padding:0 11px 0 9px;border:0;border-radius:var(--r-pill);background:var(--bg-2);font:inherit;font-size:12.5px;font-weight:600;color:var(--mute);cursor:pointer;transition:background var(--d1) var(--ease),color var(--d1) var(--ease),transform var(--d1) var(--ease)}
#mesa .pp-hhb:hover{background:var(--bg-3);color:var(--ink)}#mesa .pp-hhb:active{transform:scale(.97)}#mesa .pp-hhb[aria-expanded="true"]{background:var(--bg-3);color:var(--ink)}
#mesa .pp-hhb svg{width:14px;height:14px}
#mesa .pp-hhb:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
#mesa .pp-hh{position:fixed;top:0;left:0;z-index:6;width:min(300px,(100vw - var(--md-barra, 0px)) - 16px);max-height:min(360px,60vh);display:flex;flex-direction:column;padding:10px 6px 6px;border-radius:var(--r-md);background:var(--panel-2);border:1px solid var(--line2);box-shadow:var(--shadow-lg);text-align:left;animation:pp-hh-in var(--d2) var(--ease);transform-origin:top right}
@keyframes pp-hh-in{from{opacity:0;transform:scale(.97)}}
@media (prefers-reduced-motion:reduce){#mesa .pp-hh{animation:none}#mesa .pp-hhb{transition:none}#mesa .pp-hhb:active{transform:none}}
#mesa .pp .pp-hhc{margin:0;padding:0 8px 6px;font-size:14px;line-height:1.3;font-weight:800;color:var(--ink);letter-spacing:-.02em}#mesa .pp-hhc span{margin-left:4px;font-weight:400;color:var(--mute);letter-spacing:0}
#mesa .pp-hhl{min-height:0;overflow:auto;display:flex;flex-direction:column;gap:1px}
#mesa .pp-hhf{display:grid;grid-template-columns:16px minmax(0,1fr) minmax(22px,max-content) 38px;align-items:center;column-gap:8px;min-height:34px;padding:3px 8px;border-radius:var(--r-sm);font-size:13px}
#mesa .pp-hhf:hover{background:var(--cx-hov)}
#mesa .pp-hht{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-decoration:line-through;color:var(--mute);cursor:pointer;outline:none}
#mesa .pp-hht:focus-visible{border-radius:var(--r-xs);box-shadow:0 0 0 2px var(--focus)}
#mesa .pp-hha{display:inline-flex;justify-content:center}   /* its place kept without a client: the times line up */
#mesa .pp-hhh{justify-self:end;font-size:11.5px;color:var(--mute);white-space:nowrap}
#mesa .pp-hht .pp-tses{display:inline-flex;vertical-align:-2px;margin-right:5px}#mesa .pp-hht .pp-tses svg{width:13px;height:13px}
#mesa .pp-pt.hecha .pp-el.hecha .pp-et{color:var(--mute)}
#mesa .pp-pt.hecha{--pp-tinta:var(--mute);--pp-marca:var(--mute);--pp-raya:var(--line);background:var(--panel-2);color:var(--mute);box-shadow:inset 0 0 0 1px var(--line2)}
#mesa .pp-pt.hecha:hover{box-shadow:inset 0 0 0 1px var(--line)}
#mesa .pp [data-pp="tver"]{cursor:pointer;outline:none}#mesa .pp :is(.pp-tk,.pp-fi){cursor:pointer}
#mesa .pp [data-pp="tver"]:focus-visible{outline:2px solid var(--focus);outline-offset:2px;border-radius:var(--r-xs)}
/* sessions (D-206): as a task, with the clapperboard and their time; «Reprogramar» when one went past */
#mesa .pp-tses{flex:none;display:inline-flex;width:15px;height:15px;color:var(--mute)}#mesa .pp-tses svg{width:15px;height:15px}
#mesa .pp-fi .pp-tses{margin-top:1px;width:13px;height:13px}#mesa .pp-fi .pp-tses svg{width:13px;height:13px}
#mesa .pp-tk.ses:not(.hecha) .pp-tt{font-weight:600}#mesa .pp-tk.ses:not(.hecha) .pp-tses{color:var(--ty-ses-ink)}   /* D-226: a session stands out among the tasks; in Semana and Mes, with its background too (D-938) */
/* the sporadic clients (E2, D-207): «Mensuales · Esporádicos» next to the title, their blocks, «+ Esporádico» */
#mesa .pp-phl{display:inline-flex;align-items:center;gap:12px;min-width:0;flex-wrap:wrap}
#mesa .cpmenu .pp-mest{display:inline-flex;align-items:center;gap:2px}#mesa .cpmenu .pp-mest svg{width:14px;height:14px;margin-right:-4px}#mesa .cpmenu.pp-mests button{padding-right:32px;position:relative}#mesa .cpmenu.pp-mests button[aria-checked="true"]{font-weight:var(--w-on)}#mesa .cpmenu.pp-mests button[aria-checked="true"] .pp-mck{position:absolute;right:10px;top:50%;width:14px;height:14px;margin-top:-7px;background:var(--acc-ink);-webkit-mask:var(--i-check) center/contain no-repeat;mask:var(--i-check) center/contain no-repeat}#mesa .cpmenu.pp-estq{width:292px;min-width:0;padding:14px;gap:10px}#mesa .pp-estq-t{margin:0;font-size:13px;font-weight:800;color:var(--ink);letter-spacing:-.02em}#mesa .pp-estq-p{margin:0;font-size:12.5px;line-height:1.45;color:var(--ink-2)}#mesa .pp-estq-m{width:100%;box-sizing:border-box;min-height:32px;padding:0 10px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--panel);font:400 13px var(--font);color:var(--ink)}#mesa .pp-estq-m:focus{outline:0;border-color:var(--ink);box-shadow:0 0 0 3px var(--ring)}#mesa .pp-estq-b{display:flex;justify-content:flex-end;gap:8px;margin-top:2px}#mesa .cpmenu.pp-estq .pp-estq-b button{justify-content:center;min-height:32px;border-radius:var(--r-pill);font-weight:600;padding:0 14px}#mesa .cpmenu.pp-estq .pp-estq-b .btn{background:var(--acc);color:var(--on-acc)}#mesa .cpmenu.pp-estq .pp-estq-b .btn:hover{background:var(--acc-hover)}#mesa .cpmenu.pp-estq .pp-estq-b .btn2{border:1px solid var(--line);background:var(--panel-2)}#mesa .cpmenu.pp-estq .pp-estq-b .btn2:hover{border-color:var(--line-strong);background:var(--bg)}   /* the segmented controls' track beside it */
#mesa .pp-esn{margin:6px 0 2px 8px}
#mesa .pp-bw{display:flex;flex-direction:column;min-width:0;border-radius:var(--r-md);transition:background var(--d1) var(--ease)}
#mesa .pp-cmas:disabled,#mesa .pp-cmas:disabled:hover,#mesa .pp-cmas:disabled:active{color:var(--faint);background:none;cursor:default;transform:none}
#mesa .pp-clientes > .pp-phr{flex-wrap:wrap}
/* a task or a note big (D-182): one card over the page, to read; a double click writes in it */
#mesa .pp-ov{position:absolute;inset:0;z-index:4;background:var(--scrim);display:flex;align-items:center;justify-content:center;padding:16px}
#mesa .pp-ov.entra{animation:pp-ovin var(--d2) var(--ease)}#mesa .pp-ov.entra .pp-card{animation:pp-cardin var(--d2) var(--ease)}
#mesa .pp-ov.sale{pointer-events:none;animation:pp-ovout var(--d1) var(--ease) forwards}#mesa .pp-ov.sale .pp-card{animation:pp-cardout var(--d1) var(--ease) forwards}
@keyframes pp-ovin{from{opacity:0}}@keyframes pp-ovout{to{opacity:0}}
@keyframes pp-cardin{from{opacity:0;transform:scale(.97)}}@keyframes pp-cardout{to{opacity:0;transform:scale(.97)}}
#mesa .pp-ov svg{stroke-width:var(--i-trazo)}#mesa .pp-ov svg :is(path,rect,circle,line){vector-effect:non-scaling-stroke}
#mesa .pp-card{position:relative;width:min(560px,100%);max-height:calc(100% - 32px);overflow:auto;background:var(--panel);color:var(--ink);border-radius:var(--r-lg);box-shadow:var(--shadow-lg);padding:22px 24px 20px;outline:none}
#mesa .pp-ch{display:flex;align-items:flex-start;gap:12px}
#mesa .pp-ch .pp-ck{margin-top:6px;width:17px;height:17px}
#mesa .pp-ct{flex:1;min-width:0;margin:-2px 0 -2px -6px;padding:3px 6px;border-radius:var(--r-sm);font-size:20px;font-weight:800;line-height:1.3;text-wrap:pretty;overflow-wrap:anywhere;outline:none;letter-spacing:-.02em}
#mesa .pp-card.hecha .pp-ct{text-decoration:line-through;color:var(--mute)}
#mesa .pp-cm{display:flex;flex-wrap:wrap;align-items:center;gap:6px 16px;min-height:28px;margin:10px 0 0 29px;font-size:12.5px;color:var(--ink-2)}
#mesa .pp-cm > span{display:inline-flex;align-items:center;gap:6px}#mesa .pp-cm svg{flex:none;width:14px;height:14px;color:var(--mute)}
#mesa .pp-cm .rojo{color:var(--red);font-weight:400}#mesa .pp-cm .rojo svg{color:var(--red)}
#mesa .pp-cmf :is(.mx-sel,.mx-f){min-height:28px;height:28px;border-color:transparent;background:var(--bg-2);border-radius:var(--r-pill)}
#mesa .pp-cmf :is(.mx-sel,.mx-f):hover{border-color:var(--line-strong)}
#mesa .pp-cm > .pp-cmf:has(>.pp-ccli){min-width:0;max-width:100%}#mesa .pp-ccli{position:relative;display:inline-flex;align-items:center;min-width:0;max-width:100%;height:28px;padding:0 30px 0 10px;border:1px solid transparent;border-radius:var(--r-pill);background:var(--bg-2);font:inherit;font-size:12.5px;color:var(--ink);text-align:left;cursor:pointer;transition:border-color var(--d1) var(--ease)}#mesa .pp-ccli:hover{border-color:var(--line-strong)}#mesa .pp-ccli span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#mesa .pp-ccli::after{content:'';position:absolute;right:9px;top:50%;width:14px;height:14px;margin-top:-7px;background:var(--mute);-webkit-mask:var(--i-chev) center/contain no-repeat;mask:var(--i-chev) center/contain no-repeat}
#mesa .pp-cqb{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 12px 0 10px;border:1px solid var(--line-strong);border-radius:var(--r-pill);background:var(--panel-2);font:inherit;font-size:12.5px;color:var(--ink);cursor:pointer;transition:background var(--d1) var(--ease)}#mesa .pp-cqb svg{width:13px;height:13px}#mesa .pp-cqb:hover{background:var(--bg-2)}   /* nobody has said whose it is: asked in its card (D-873) */
/* «¿Personal o trabajo?» and its clients (D-870, D-871): over a card too. Its size is its own; only its list scrolls */
#mesa .pp-dq{position:fixed;z-index:80;box-sizing:border-box;width:304px;max-width:calc((100vw - var(--md-barra, 0px)) - 16px);max-height:calc(100vh - 16px);display:flex;flex-direction:column;margin:0;padding:12px;background:var(--panel-2);color:var(--ink);border:1px solid var(--line2);border-radius:var(--r-md);box-shadow:var(--shadow-lg);font:13px/1.35 var(--font);opacity:0;transform:translateY(-6px) scale(.98);transform-origin:top left;transition:opacity var(--d2) var(--ease),transform var(--d-m) var(--ease-m)}
#mesa .pp-dq.arriba{transform:translateY(6px) scale(.98);transform-origin:bottom left}#mesa .pp-dq.on{opacity:1;transform:none}
#mesa .pp-dqt{margin:0 0 10px;font-size:14.5px;font-weight:800;letter-spacing:-.01em}
#mesa .pp-dq2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#mesa .pp-dqg{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:42px;border:1px solid var(--line-strong);border-radius:var(--r-sm);background:var(--panel-2);font:inherit;font-size:13.5px;font-weight:600;color:var(--ink);cursor:pointer;transition:background var(--d1) var(--ease),transform var(--d1) var(--ease)}#mesa .pp-dqg svg{width:16px;height:16px}#mesa .pp-dqg:hover{background:var(--bg-2)}#mesa .pp-dqg:active{transform:scale(.98)}
#mesa .seg.pp-dqseg{flex:none;display:grid;grid-template-columns:1fr 1fr;margin-bottom:10px}#mesa .pp-dqseg button{display:inline-flex;align-items:center;justify-content:center;gap:6px}#mesa .pp-dqseg svg{width:14px;height:14px}
#mesa .pp-dqq{flex:0 1 auto;min-height:0;display:flex;flex-direction:column}#mesa .pp-dqq[hidden]{display:none}#mesa .pp-dq.arriba .pp-dqq[hidden]{display:flex;visibility:hidden}   /* over what it hangs from, it keeps its height: its two buttons stay under the pointer */
#mesa .pp-dqbs{flex:none;display:flex;flex-wrap:wrap;gap:6px;min-height:28px;max-height:96px;overflow-y:auto;margin-bottom:8px;scrollbar-width:thin}
#mesa .pp-dqb{display:inline-flex;align-items:center;gap:6px;min-width:0;max-width:100%;height:28px;padding:0 9px 0 10px;border:0;border-radius:var(--r-pill);background:var(--ink);color:var(--bg);font:inherit;font-size:12.5px;font-weight:600;cursor:pointer}#mesa .pp-dqb span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#mesa .pp-dqb svg{flex:none;width:11px;height:11px;opacity:.75}#mesa .pp-dqb:hover svg{opacity:1}
#mesa .pp-dqv{align-self:center;color:var(--mute);font-size:12.5px}
#mesa .pp-dql{position:relative;flex:1 1 auto;min-height:64px;max-height:290px;margin:0 -7px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}#mesa .pp-dql.sigue{-webkit-mask-image:linear-gradient(#000 calc(100% - 26px),transparent);mask-image:linear-gradient(#000 calc(100% - 26px),transparent)}#mesa .pp-dql.antes{-webkit-mask-image:linear-gradient(transparent,#000 26px);mask-image:linear-gradient(transparent,#000 26px)}#mesa .pp-dql.antes.sigue{-webkit-mask-image:linear-gradient(transparent,#000 26px,#000 calc(100% - 26px),transparent);mask-image:linear-gradient(transparent,#000 26px,#000 calc(100% - 26px),transparent)}
#mesa .pp-dql:focus-visible{outline:none}#mesa .pp-dql:focus-visible .mx-o.act{box-shadow:inset 0 0 0 2px var(--focus)}   /* with the keyboard, the ring goes on the option it is on */
#mesa .pp-dql .mx-o{padding-left:8px}#mesa .pp-dql .mx-gl{padding-left:8px}
#mesa .pp-dqok{flex:none;width:100%;min-height:36px;margin-top:10px;font-size:13.5px}#mesa .pp-dq:not(.arriba) .pp-dqq[hidden]+.pp-dqok{margin-top:0}
/* the end's piece (finHTML, D-218, D-590): here, where it is drawn for a session's sheet and a task's card */
#mesa .pp-hj-clx{flex:none;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border:0;padding:0;border-radius:50%;background:none;color:var(--mute);cursor:pointer;transition:background var(--d1) var(--ease),color var(--d1) var(--ease)}
#mesa .pp-hj-clx svg{width:13px;height:13px}#mesa .pp-hj-clx:hover{background:var(--bg-3);color:var(--ink)}#mesa .pp-hj-clx:active{transform:scale(.97)}
#mesa .pp-hj-clx:focus-visible{outline:2px solid var(--focus);outline-offset:1px}
#mesa .pp-hj-fin{flex:none;opacity:0;pointer-events:none;margin:0 0 0 -2px;padding:0 9px;min-height:26px;border:0;border-radius:var(--r-pill);background:none;font:inherit;font-size:12.5px;font-weight:400;color:var(--acc-ink);white-space:nowrap;cursor:pointer;transition:opacity var(--d1) var(--ease),background var(--d1) var(--ease),transform var(--d1) var(--ease)}
#mesa .pp-hj-fin:hover{background:var(--acc-soft)}#mesa .pp-hj-fin:active{transform:scale(.97)}#mesa .pp-hj-fin:focus-visible{outline:2px solid var(--focus);outline-offset:1px}
#mesa .pp-hj-gu{flex:none;color:var(--mute);margin:0 -1px}
#mesa .pp-hj-ff{display:inline-flex;min-width:0}
#mesa .pp-hj-ff.mismo .mx-cal:not(#mx){opacity:0;pointer-events:none;transition:opacity var(--d1) var(--ease)}
#mesa .pp-hj-ff.mismo{order:1}#mesa .pp-hj-ff.mismo ~ .pp-hj-finx{order:2}   /* its kept place after the end's time: «12:00 – 14:00» reads together (D-231) */   /* the end the same day: its calendar only with the pointer over it or the focus, its place kept (D-231) */
#mesa .pp-hj-ff.mismo .mx-in:not(#mx){width:0;padding:0}#mesa .pp-hj-ff.mismo .mx-in:not(#mx):focus-visible{width:10.2ch;padding:0 2px 0 10px}
#mesa .pp-cfh{display:inline-flex;align-items:center;gap:6px;min-width:0}#mesa .pp-cfz{display:inline-flex;align-items:center;gap:6px;min-width:0}#mesa .pp-cfz:empty{display:none}
#mesa .pp-cfh:hover .pp-hj-fin,#mesa .pp-cfh:focus-within .pp-hj-fin{opacity:1;pointer-events:auto}
/* a task's card (D-615): «– Fin» keeps no place while it can't be seen (D-231 keeps a session's, in sesiones.js): in the row with no
   width nor its gap (Tab and Shift+Tab reach it, and the focus it is given after taking an end away does not get lost), it grows
   with the pointer over the date or the focus in it, and only what it takes moves */
#mesa .pp-cfh .pp-cfz:has(>.pp-hj-fin){margin-left:-6px;transition:margin var(--d2) var(--ease)}#mesa .pp-cfh:is(:hover,:focus-within) .pp-cfz:has(>.pp-hj-fin){margin-left:0}
#mesa .pp-cfh .pp-hj-fin{max-width:0;padding-inline:0;margin-left:0;overflow:hidden;transition:opacity var(--d1) var(--ease),background var(--d1) var(--ease),transform var(--d1) var(--ease),max-width var(--d2) var(--ease),padding var(--d2) var(--ease),margin var(--d2) var(--ease)}
#mesa .pp-cfh:is(:hover,:focus-within) .pp-hj-fin{max-width:4em;padding-inline:9px;margin-left:-2px}   /* it grows and shrinks, in the flow: the client moves with it and Shift+Tab reaches it */
@media (prefers-reduced-motion:reduce){#mesa .pp-cfh .pp-hj-fin,#mesa .pp-cfh .pp-cfz:has(>.pp-hj-fin),#mesa .pp-hj-fin,#mesa .pp-hj-ff.mismo .mx-cal:not(#mx){transition:none}#mesa .pp-hj-fin:active,#mesa .pp-hj-clx:active{transform:none}}
#mesa .pp-cfo{display:flex;flex-wrap:wrap;gap:6px;margin:14px 0 0 29px}#mesa .pp-cfo .pp-tfo{width:56px;height:56px;border-radius:var(--r-sm)}
/* what is written in the page (D-213, 6-A): the field being written, one line of 1 px in terracotta at 50 %, no background
   nor ring; the others in a card being written look as read (nothing moves going from reading to writing) */
#mesa{--pp-escr:color-mix(in oklab,var(--acc-ink) 50%,transparent)}
#mesa .pp-card.ed .pp-ct:focus,#mesa .pp-card.ed .pp-cd:focus,#mesa .pp-card.ed .pp-cn:focus,#mesa .pp-cst:focus,#mesa .pp-ov .escribiendo,#mesa .pp-pl-ein{background:none;box-shadow:inset 0 0 0 1px var(--pp-escr);border-radius:var(--r-sm);outline:none}
#mesa .pp-col{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
#mesa .pp-tl{display:flex;align-items:center;gap:6px;min-width:0}#mesa .pp-col .pp-tt{flex:0 1 auto;min-width:0}#mesa .pp-fi .pp-tl{align-items:flex-start}
#mesa .pp-tdet{flex:none;display:inline-flex;width:14px;height:14px;color:var(--mute)}#mesa .pp-tdet svg{width:14px;height:14px}#mesa .pp-fi .pp-tdet{margin-top:1px}
#mesa .pp-pg{display:flex;align-items:center;gap:6px;font-size:11px;line-height:1;color:var(--mute)}
#mesa .pp-pb{position:relative;flex:none;width:64px;height:3px;border-radius:var(--r-pill);background:var(--line2);overflow:hidden}
#mesa .pp-pb i{position:absolute;inset:0 auto 0 0;border-radius:inherit;background:var(--acc)}#mesa .pp-pg.todo .pp-pb i{background:var(--ok)}#mesa .pp-fi .pp-pb{width:44px}
#mesa .pp-cd{margin:16px 0 0 19px;padding:8px 10px;min-height:22px;border-radius:var(--r-sm);cursor:text;font-size:14px;line-height:1.5;color:var(--ink-2);white-space:pre-wrap;overflow-wrap:anywhere;outline:none}
#mesa .pp-cd.vacio{color:var(--mute)}
#mesa .pp-card.ed .pp-cd:empty::before{content:attr(data-ph);color:var(--mute)}
#mesa .pp-cs{margin:14px 0 0 29px}
#mesa .pp-cspie{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:6px}#mesa .pp-cspie > .pp-cmas{margin-top:0}
#mesa .pp-csh{display:inline-flex;align-items:center;gap:8px;font-size:12px;color:var(--mute);font-variant-numeric:tabular-nums}#mesa .pp-csh.todo .pp-pb i{background:var(--ok)}   /* the count at the foot (D-380) */
#mesa .pp-csub{display:flex;align-items:center;gap:10px;min-height:32px;padding:0 6px;margin-left:-6px;border-radius:var(--r-sm);font-size:13.5px}
#mesa .pp-csub > span{flex:1;min-width:0;overflow-wrap:anywhere}#mesa .pp-csub.hecha > span,#mesa .pp-csub.hecha .pp-cst{text-decoration:line-through;color:var(--mute)}
#mesa .pp-cst{flex:1;min-width:0;height:28px;border:0;border-radius:var(--r-xs);padding:0 8px;margin-left:-8px;font:inherit;font-size:13.5px;color:var(--ink);background:none;outline:none}
#mesa .pp-csx{flex:none;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border:0;padding:0;background:none;border-radius:var(--r-xs);color:var(--mute);cursor:pointer;transition:background var(--d1) var(--ease)}
#mesa .pp-csx:hover{background:var(--bg-3);color:var(--ink)}#mesa .pp-csx svg{width:14px;height:14px}
#mesa .pp-cmas{display:inline-flex;align-items:center;gap:6px;margin:6px 0 0 -4px;padding:5px 8px;border:0;background:none;border-radius:var(--r-pill);font:inherit;font-size:12.5px;font-weight:400;color:var(--acc-ink);cursor:pointer;transition:background var(--d1) var(--ease),transform var(--d1) var(--ease)}
#mesa .pp-cmas svg{width:14px;height:14px}#mesa .pp-cmas:hover{background:var(--acc-soft)}#mesa .pp-cmas:active{transform:scale(.97)}
#mesa :is(.pp-cmas,.pp-csx):focus-visible{outline:2px solid var(--focus);outline-offset:2px}
#mesa .pp-card.nota{width:min(440px,100%);min-height:280px;display:flex;background:var(--postit-2);color:var(--postit-ink);border-radius:var(--r-sm);padding:0;overflow:hidden;overflow:clip}
#mesa .pp-cn{flex:1;min-width:0;margin:-6px -8px;padding:6px 8px;border-radius:var(--r-sm);font-size:16px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;outline:none}
/* a note's text is what scrolls, leyendo y escribiendo, with the card's padding: its buttons stay where they are and its marks never
   leave it (D-453; .pp-cn is also a client's name in the page, nowrap and overflow hidden) */
#mesa .pp-card.nota > .pp-cn{margin:0;padding:22px 92px 22px 24px;border-radius:0;overflow:auto;overscroll-behavior:contain;text-overflow:clip;min-height:0}
#mesa .pp-card.nota.ed .pp-cn{cursor:text}
#mesa .pp-card.nota.ed .pp-cn:focus{box-shadow:none}   /* writing a note: no box, the caret is enough (D-453; D-213 elsewhere) */
/* widen (D-205): the icon on the top right; widened, the whole page under the mesa's header */
/* top right: the eye, widen and the × (D-209), 32 px buttons with 18 px icons, side by side, drawn as the mesa's × */
#mesa .pp-cbs{display:inline-flex;align-items:center;flex:none}
#mesa .pp-card > .pp-cbs,#mesa .pp-ch > .pp-cbs{position:absolute;top:19px;right:16px;z-index:2}
#mesa .pp-cb{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;color:var(--ink-2)}
#mesa .pp-cb:hover{background:var(--bg-2);color:var(--ink)}
#mesa .pp-cb svg{width:18px;height:18px}
#mesa .pp-cb:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
#mesa .pp-ch{padding-right:60px}
#mesa .pp-card.nota .pp-cb{color:color-mix(in oklab,var(--postit-ink) 62%,var(--postit-2))}
#mesa .pp-card.nota .pp-cb:hover{background:var(--postit-3);color:var(--postit-ink)}
#mesa .pp-cb.pp-tn-ojo{width:32px;height:32px}#mesa .pp-cb.pp-tn-ojo svg{width:18px;height:18px}#mesa .pp-cb.pp-tn-ojo[aria-pressed="false"]{color:var(--mute)}   /* its eye in the card, as its buttons (D-378) */
#mesa .pp-card.nota .pp-cb.pp-tn-ojo[aria-pressed="false"]{color:color-mix(in oklab,var(--postit-ink) 62%,var(--postit-2))}#mesa .pp-card.nota .pp-cb.pp-tn-ojo[aria-pressed="true"]{color:var(--postit-ink)}
#mesa .pp-cb.pp-tn-ojo:hover{color:var(--ink)}#mesa .pp-card.nota .pp-cb.pp-tn-ojo:hover{color:var(--postit-ink)}
#mesa .pp-ch:has(.pp-tn-ojo){padding-right:100px}#mesa .pp-card.nota:has(.pp-tn-ojo) > .pp-cn{padding-right:128px}   /* three buttons, not two */
/* read, a click writes where it is pressed (D-209): the text cursor says so; the date and the client open their control */
#mesa .pp-card .pp-ct,#mesa .pp-card .pp-cn,#mesa .pp-card .pp-cd,#mesa .pp-csub > span{cursor:text}
#mesa .pp-cml{cursor:pointer;border-radius:var(--r-xs)}#mesa .pp-cml:hover{color:var(--ink)}#mesa .pp-cml.vacio{color:var(--mute);opacity:0;transition:opacity var(--d1) var(--ease)}#mesa .pp-cml.vacio svg{color:inherit}#mesa .pp-cml.vacio:hover{color:var(--ink)}
#mesa .pp-cm:hover .pp-cml.vacio,#mesa .pp-card:focus-visible .pp-cml.vacio,#mesa .pp-cm:focus-within .pp-cml.vacio{opacity:1}   /* «Fecha» and «Cliente» of a task without them, only with the pointer over them or the focus, their place kept (D-231) */
#mesa .pp-ov.amplia{padding:0;background:var(--bg);align-items:stretch;justify-content:stretch}
#mesa .pp-ov.amplia .pp-card{width:100%;max-width:none;max-height:none;height:100%;min-height:0;border-radius:0;box-shadow:none;padding:44px 56px 48px}#mesa .pp-ov.amplia .pp-card:focus-visible{outline-offset:-2px}
#mesa .pp-ov.amplia .pp-card.nota{padding:0;background:var(--postit-2)}#mesa .pp-ov.amplia .pp-card.nota > .pp-cn{padding:52px 64px 48px}
#mesa .pp-card.nota.amplia > .pp-cbs{background:var(--postit-2);border-radius:var(--r-sm)}   /* widened, the text runs under its buttons as it scrolls */
#mesa .pp-card.amplia > .pp-cbs{top:16px;right:16px}#mesa .pp-card.amplia .pp-ch > .pp-cbs{top:46px;right:48px}
#mesa .pp-card.amplia:not(.nota){display:grid;grid-template-columns:minmax(0,1fr) minmax(260px,470px);column-gap:56px;align-content:start}
#mesa .pp-card.amplia > .pp-ch,#mesa .pp-card.amplia > .pp-cm,#mesa .pp-card.amplia > .pp-cfo{grid-column:1 / -1}
#mesa .pp-card.amplia > .pp-cd{grid-column:1;margin-top:24px}
#mesa .pp-card.amplia > .pp-cs{grid-column:2;margin:30px 0 0}
#mesa .pp-card.amplia .pp-ct{font-size:26px}#mesa .pp-card.amplia .pp-ch .pp-ck{margin-top:10px}
#mesa .pp-card.amplia .pp-cn{font-size:16px}
/* clip, never only hidden: Safari moved this hidden place to show the field that takes the focus, and that scroll closed the calendar just open (D-900) */
#mesa .pp-fpick{position:fixed;width:1px;overflow:hidden;overflow:clip;opacity:0;pointer-events:none;z-index:-1}
/* a task's photo, big */
#mesa .detail[data-dlg="pp-foto"] .card.dlg{max-width:min((100vw - var(--md-barra, 0px)) * .94,980px);width:auto;padding:12px 12px 10px}
@media (prefers-reduced-motion:reduce){#mesa .pp-bw{transition:none}#mesa .pp-cml.vacio{transition:none}#mesa .pp-pc{animation:none}#mesa .pp-ov.entra .pp-card{animation-name:pp-ovin}#mesa .pp-ov.sale .pp-card{animation:none}#mesa .pp-dq,#mesa .pp-dq.arriba{transform:none;transition:opacity .12s linear}#mesa .pp-cmas:active{transform:none}#mesa .pp :is(.pp-fold,.ibtn,.pp-tc,button.pp-av,.pp-mas,button.pp-tfo):active,#mesa .brand.pp-logo:active svg{transform:none}}
@media (max-width:1399px){#mesa .pt-t{min-height:172px}}
@media (max-width:1099px){#mesa .pt-fila{grid-template-columns:repeat(2,minmax(0,1fr))}#mesa .pt-t{min-height:156px}}
@media (max-width:719px){#mesa .pt-fila{grid-template-columns:minmax(0,1fr);gap:12px}#mesa .pp-dia{font-size:28px;margin-bottom:12px}}
@media (max-width:900px){#mesa .pp-sem{grid-template-columns:repeat(4,minmax(0,1fr));min-height:0}#mesa .pp-sd{min-height:110px}}
@media (max-width:720px){
  #mesa .pp{padding:4px 12px 24px}
  #mesa .pp-in{grid-template-columns:minmax(0,1fr);grid-template-areas:"top" "izq" "rail"}

  #mesa .pp-tv.dos{grid-template-columns:minmax(0,1fr)}#mesa .pp-sinf{border-left:0;border-top:1px solid var(--line);padding:6px 0 0}#mesa .pp-tk.pp-tg{column-gap:8px}#mesa .pp-sinf .pp-tk.pp-tg{grid-template-columns:42px 32px minmax(0,1fr)}#mesa .pp-sinf .pp-tfv{display:block}#mesa .pp-sinf .pp-tk.pp-tg.con-ojo{grid-template-columns:42px 32px minmax(0,1fr) 28px}#mesa .pp-md{min-height:52px}#mesa .pp-mt{font-size:10.5px}
  #mesa .pp-ov.amplia .pp-card{padding:28px 16px 32px}#mesa .pp-ov.amplia .pp-card.nota > .pp-cn{padding:56px 20px 32px}#mesa .pp-card.amplia .pp-ch{padding-right:68px}#mesa .pp-card.amplia .pp-ch:has(.pp-tn-ojo){padding-right:104px}#mesa .pp-card.amplia .pp-ch > .pp-cbs{top:30px;right:8px}
  #mesa .pp-card.amplia:not(.nota){grid-template-columns:minmax(0,1fr)}#mesa .pp-card.amplia > .pp-cs{grid-column:1;margin:14px 0 0 29px}
}
`;
  // the mesa never waits for this file: this file waits for the mesa's shell (put in the body when the mesa opens)
  (function esperarShell() {
    if (document.documentElement.hasAttribute('data-movil')) return;   // the iPhone (D-267): no page, only its sums and its tasks
    const listo = () => { const X = I(); return !!(X && X.shellReady && X.shellReady() && X.idbAll && X.estilo); };
    if (listo()) return montar();
    let t = 0; const mo = new MutationObserver(() => { if (listo()) { mo.disconnect(); clearInterval(t); montar(); } });
    mo.observe(document.body || document.documentElement, { childList: true });
    t = setInterval(() => { if (listo()) { mo.disconnect(); clearInterval(t); montar(); } }, 250);
  })();
  (window.MESA_CARGA = window.MESA_CARGA || {}).personal = 'ok';   // it ran to the end: a module that throws while loading is told apart (D-115)
})();
