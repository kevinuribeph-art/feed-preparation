// movil.js · 1.0 · la cara de la Mesa en el iPhone (D-267 a D-270). movil.html (<html data-movil>) carga el mismo núcleo que la
// Mesa del Mac y esta cara, hecha para el dedo: Hoy, Clientes y Tareas; el mes de cada cliente (lista, calendario e historias); la
// publicación (fotos, fecha y hora, estado, caption, contexto y nota plegados, lo que dijo el cliente). Aquí no hay ninguna regla de
// la Mesa: estados, avisos, captions, vencidas, pasos y fechas de Madrid salen del núcleo (M._in.movil, M.personal, M.web, M.nube).
// Mirar nunca coge la Mesa; cambiar (fecha, hora, estado, un caption, tareas y notas) es una operación que el núcleo aplica con la
// Mesa cogida un momento (lote 4, más abajo).
(function () {
  'use strict';
  const VERSION = '1.66';   // 1.66: a window you confirm goes into the button he pressed, which becomes its tick (D-1202 to D-1206). 1.65: a photo whose thumbnail can't be read any more is read or brought again (D-1213). 1.64: the boxes, the +, the eye, the bell and copying move their drawing, a row waits for its tick, and every button sinks to 0,96 (D-1193 to D-1198). 1.63: the screens come in and go, the month from its side, the marks of the choosers slide and a task's box fills (D-1106, D-1108, D-1113, D-1114). 1.62: the monthly client's card, the new one (D-953). 1.61: a symbol beside «Caption» copies the chosen caption (D-901). 1.60: what is written in the bar without making it stays in this iPhone and comes back after a reload (D-896). 1.59: making a task, turning the wheel only looks: nobody touched, no client (D-884); a personal one's aviso not lost with a day gone by (D-885); an aviso that opens Tareas takes the filter off if it hides something there (D-886); the app's «Trabajo» over what the icon had left (D-887); no deleted client in a new appointment (D-888); two quick taps on a wheel, as in Finanzas (D-891). 1.58: in Tareas, a personal task says nothing below and a work one its briefcase and clients; «Personal» in the filter; a new task asks «¿Personal o trabajo?» and «¿Para quién?», with several clients touched on the wheel, also in its card (D-860 to D-866). 1.57: a task's «A su hora» («Ese día» without one), and «Antes o a su hora» in «Avisos» (D-856, D-857). 1.56: «N de Finanzas» while another device has the Mesa (D-848). 1.55: a task of several clients, their names; the queue -ops14 (a task's hour, clients, personal, and making one with all of it; D-834, D-837). 1.54: whose tasks are seen, on a wheel from a pill beside the title of Tareas, instead of the strip of clients (D-830, D-831). 1.53: a bigger hour that keeps its place on turning the phone and is read as seen on creating; the client, on a wheel (rueda.js) in its three places (D-799 to D-801). 1.52: nothing is drawn nor read until the Mesa has opened; the bar of Tareas, empty, folds on changing part; #tareas/semana/<day>, of an aviso, goes where that day is (D-794 to D-796). 1.51: the figures of Hoy, in ink (D-798). 1.50: the sporadic clients' cards, the core's, in their groups; a session's delivery, in its page, its card and Hoy, with its own queue (D-784 to D-790). 1.49: «Inicio», the first part of Clientes: the core's groups, a row per client; back at the same height (D-776 to D-781). 1.48: the monthly clients' cards, those of the core, by what is urgent; the title says the part (D-768, D-770, D-772). 1.47: Tareas in three parts, «Hoy», «Esta semana» and «Sin fecha», without notes or 1S · 1M · 3M; what is made is born with its part's day (D-762 to D-767). 1.46: the state's pill always there, and «Activos» and «En pausa» always in its sheet (D-759). 1.45: an invoice this iPhone paid, the Mac undid and paid again, is a conflict and it's asked (D-757). 1.44: the reason of a state that can't be set wraps inside its option in the sheet «Estado» (D-756). 1.42: «Efectivo» in the sheet «Cobros», with its «Deshacer» of both fields, in its own queue (cobEfectivo, mesa-movil-ops12, D-735). 1.41: on returning to the app and every minute, a new day of Madrid repaints (D-678); a «Deshacer» keeps its photos in memory while queued (D-682); the server that doesn't answer, said so (D-683). 1.40: the client strip of Tareas only sideways (its touch zones no longer make it overflow up and down), its edges fading where clients are left, the one tapped going to the centre and staying put when the screen is drawn again (D-649); each wheel of the hour takes its half, what slides as wide as it (D-650); a touched row darkens its tint or fills, without the outline and hiding its line and the next one's (D-651). 1.39: «Avisos» by what they are — one row per thing with its summary and its page (#avisos/<cosa>), «Este iPhone» below, each box by avAjuste in its new queue mesa-movil-ops11, a post's or a story's «Aviso» row saying what would reach that one (D-646). 1.38: a client's state — the pill «Activos N ⌄» of «Clientes» and its sheet, remembered by this tab; the row «Estado» on a «Solo contenido» client's page and a sporadic client's, its sheet and question, its own operation cliEstado in its new queue mesa-movil-ops10 (D-640, D-642). 1.37: «Más adelante» of Tareas, up to 1S · 1M · 3M (its segmented control in its head, remembered in this device; D-625); 1.36: Enter in the bar of Tareas keeps the field and the keyboard; the dark segmented control a shade lighter; «Hasta» with its switch by its label and «Hasta el …» in a session; mal() with its icon sized (D-618); the row «Vídeo» never disabled while preparing, retouched in its place, «Esperando a la red» and its «Reintentar», two clashing videos with their size and upload time (D-619); weights with pesoTxt (D-617). 1.35: a reel's video uploaded from its page (the row «Vídeo» and its sheet: «Subir vídeo», «Cambiar vídeo», «Quitar vídeo»), the same upload as the Mac (video.js) and its own operation videoPoner in its new queue mesa-movil-ops9 (D-605). 1.34: a reel's video in its post's page, its ▶ in its cover's place; a redraw doesn't stop it (video.js, D-601). 1.33: «Hasta» in a task's sheet, its own operation tareaFin in its new queue mesa-movil-ops8; Hoy and Tareas say a task's days (D-592). 1.32: Tareas' bar shows Tarea · Nota · Sesión · Reunión when touched (no «+ Nuevo», no note button); a session or a meeting opens its sheet with the bar's name, date and client; a task with a date has its bell, and a new session's sheet its «Aviso» row, whose operation goes bound to its own (tras); a client's calendar day has its own bar (D-580 to D-582). 1.31: a post's «Del cliente» only with something to read (`caja` from web.js), else the line «Escribir al cliente» that opens its field (D-574); 1.30 went in the ?v= only. 1.29: «Factura de …» says a concept as written, from the core (cob.nombreFrase, D-526); the cobro line of «Clientes» never splits an amount and wraps without leaving a word alone where the browser can (text-wrap: pretty). 1.28: «Ajustes» (#ajustes): Apariencia, Avisos, Sincronización (only with something to say, from the cloud notice), Versión with «Buscar versión nueva» and Cuenta with «Cerrar sesión»; Hoy's header keeps only the gear (the bell and the pill go); «Avisos» goes back to «‹ Ajustes»; «los Ajustes del iPhone» in the texts (D-520 to D-523). 1.27: a delivery («Fecha», «Hecha», «Eliminar», three of 72 px), a late invoice («Fecha», «Cobrado»), an agreement («Fecha», «Hecho») and a campaign's late deliverable («Hecho») slide in Hoy, and a «Solo contenido» client's deliveries on its page («Fecha», «Eliminar»); one date sheet without hours; tapping an agreement or a delivery's text opens its sheet, and «Cobros» gives «Cambiar fecha»; the new operations in the seventh queue, mesa-movil-ops7 (D-508, D-509). 1.26: in Hoy a task slides («Hecha», «Eliminar»), and so do a session or a meeting («Fecha», «Eliminar»), a post («Fecha», «Cancelar»), a delivery («Hecha») and a late invoice («Cobrado»), with their page's functions; what leaves is already out of its list and its figure, and saving reads Hoy again before drawing (D-504 to D-506). 1.25: a session or a meeting slides in Tareas, a sporadic client's page and a «Solo contenido» one's («Fecha», «Eliminar»), and a post in the month's list and the calendar's day («Fecha», «Cancelar»): the sheet and the question of their page, read before opening; the engine moves rows made with fila(), a sheet closes the open row, and what is being saved is already seen in its row (D-500 to D-502). 1.24: what «Bloqueo de LaLiga» and «Algo caduca» are, under their boxes: the server's guard and the month's copy (D-481, D-482). 1.23: the avisos on the iPhone — the bell in Hoy, «Avisos» (#avisos), the «Aviso» row and sheet, what Zernio said, queue mesa-movil-ops6 (D-474, D-475). 1.22: a session or a meeting eliminated from its page, with its question, in its own queue (mesa-movil-ops5, D-460); cancelling a post asks in the step of its reason (D-461); the campaign's brief in its sheet «Brief» by groups (D-462) and its actions one row each (D-463); an empty question opens ready to write (D-464); drawing the page never takes the sheets out of the document. 1.21: «Editar» beside the arrow (D-451); «Clientes» in one line and a value with its note under it (D-452). 1.20: lot 6 — a campaign changed from the iPhone (D-423), «Clientes» with its lines and «Marcar cobrada» (D-424), a session or meeting made here (D-425), a delivery's box (D-426), «Eliminar» in terracotta (D-427), «Nuevo» icons (D-428); its fourth queue. 1.19: «Hechas hoy · N» folded at the end of Tareas and of a sporadic client's tasks, from the core (D-411). 1.18: a post's row cuts its name, never its type (D-415). 1.17: the separator marked with its drawn caret (D-401). 1.16: a campaign's page in one column (#cmp/<id>), its line on top of a sporadic client's page, a «Solo contenido» one's and a month, a deliverable marked done (campEnt, its own queue) and its brief answered (D-394); a campaign's deliverable in Hoy (D-392). 1.15: the sporadic clients and their page (D-386); «Tareas · Notas» (D-387); swiping a row (D-388); a short sheet holds the page behind (D-389). 1.14: a meeting's questions in its sheet, marked and answered (sesPregunta, D-383); a task's hour in Tareas (D-384). 1.13: a meeting's icon in Tareas, from the core (D-382). 1.12: an invoice's amount with its IVA (D-374). 1.11: a thumbnail that doesn't load is drawn again once from the photo kept (D-369). 1.10: «Del cliente» is read again on opening a post and on coming back to the month, never showing another client's thread; the month arrows come computed by the core (D-365). 1.9: el aviso del «Cómo fue» del mes pasado, como lo da el núcleo, sin verse pulsado (D-362). 1.8: la marca de cambios del Mac desde el último envío a la web, junto al estado de cada publicación y bajo su título (D-355; D-287 la dejó para este encargo). 1.7: la página de un cliente de solo contenido en #cli/<cliente>; una ruta vieja de su mes lleva a ella (D-312). 1.6: las marcas del Mac en Hoy y en Tareas, leídas del núcleo (D-300); el aviso en terracota, el error con su triángulo rojo en un disco blanco (D-303). 1.5: «Acuerdos» en Hoy, el aviso de renegociar (D-288); un cliente de solo contenido cuenta y lista sus entregas, y una pasada sale en Hoy (D-290). 1.4: «Cancelar · Guardar» tapa las marcas dibujadas al deslizar la hoja (D-286, probado en el iPhone). 1.3: la hoja sigue al teclado (resize y scroll del visualViewport), el campo del ordenador en notas, «Detalles» y textos de una sesión (D-286) y las marcas de estado del Mac (D-287). 1.2: las listas se leen como en el Mac: viñeta y número en terracota y el separador «⸻» como una línea (D-283). 1.1: los ajustes tras probarla en el iPhone (D-271), editar tareas (D-272) y la sesión entera (D-275)
  const M = window.MESA, D = document, W = window;
  const fallo = t => { (W.MESA_CARGA = W.MESA_CARGA || {}).movil = 'fallo'; const p = D.getElementById('arranque'); if (p) p.textContent = t; };
  if (!M || !M._in || !M._in.movil || !M._in.movil.activo) { fallo('No se pudo cargar la Mesa. Cierra la app y vuelve a abrirla.'); return; }
  const X = () => M._in, MV = () => M._in.movil;

  // ---------- el tema: el elegido en este iPhone («Apariencia», D-271 punto 11) o, sin elegir, el del iPhone; tema.js lo pinta antes ----------
  const MQ = W.matchMedia ? W.matchMedia('(prefers-color-scheme: dark)') : null, K_TEMA = 'mesa-movil-tema';
  const temaElegido = () => { try { const v = W.localStorage.getItem(K_TEMA); return v === 'claro' || v === 'oscuro' ? v : null; } catch (e) { return null; } };
  const oscuro = () => { const t = temaElegido(); return t ? t === 'oscuro' : !!(MQ && MQ.matches); };
  const tema = () => {
    const t = temaElegido(), o = oscuro(), r = D.documentElement;
    if (o) r.dataset.theme = 'dark'; else if (t) r.dataset.theme = 'light'; else delete r.dataset.theme;
    D.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute('content', (t ? o : /dark/.test(m.getAttribute('media') || '')) ? '#15110E' : '#F4EFE8'));
  };
  const alCambiarTema = () => { tema(); };   // el iPhone cambió de modo (la cara ya existe; «Ajustes» dice lo elegido, no el modo)
  tema(); if (MQ) { if (MQ.addEventListener) MQ.addEventListener('change', alCambiarTema); else if (MQ.addListener) MQ.addListener(alCambiarTema); }
  const POCO = W.matchMedia ? W.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  // ---------- iconos (Lucide, ISC; un trazo) ----------
  const P = {
    estado: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="1"/>',   // Lucide circle-dot: el estado de un cliente, al deslizar su tarjeta (D-643)
    campanaSi: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/><path d="M4 2C2.8 3.7 2 5.7 2 8"/><path d="M22 8c0-2.3-.8-4.3-2-6"/>',   // con sus ondas: va a sonar (D-1196)
    campana: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',   // Lucide bell: los avisos (D-474)
    engranaje: '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',   // Lucide «settings»: «Ajustes», en la cabecera de Hoy (D-522)
    menos: '<path d="M5 12h14"/>',   // Lucide «minus»: the steppers of a campaign's sheets (D-423)
    basura: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',   // Lucide trash-2 (D-388)
    volver: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>',   // Lucide undo-2 (D-388)
    casa: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    gente: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    tareas: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="m9 12 2 2 4-4"/>',
    foto: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',   // Lucide image: a post, as on the Mac's page
    paquete: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"/><path d="m7.5 4.27 9 5.15"/>',
    abajo: '<path d="m6 9 6 6 6-6"/>', arriba: '<path d="m18 15-6-6-6 6"/>', izq: '<path d="m15 18-6-6 6-6"/>', der: '<path d="m9 18 6-6-6-6"/>',
    reloj: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    grafica: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    euro: '<path d="M4 10h12"/><path d="M4 14h9"/><path d="M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2"/>',
    ojo: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
    nubeok: '<path d="m17 15-5.5 5.5L9 18"/><path d="M5 17.743A7 7 0 1 1 15.71 10h1.79a4.5 4.5 0 0 1 1.5 8.742"/>',
    nubeoff: '<path d="m2 2 20 20"/><path d="M5.782 5.782A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.307-.193"/><path d="M21.532 16.5A4.5 4.5 0 0 0 17.5 10h-1.79A7.008 7.008 0 0 0 10 5.07"/>',
    nube: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
    alerta: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    copiar: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',   // Lucide copy: el caption elegido (D-901)
    subir: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
    fuera: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',   // Lucide external-link: abre fuera (D-312)
    cal: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
    cliente: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
    maletin: '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',   // Lucide briefcase, el de Finanzas: una tarea de trabajo (D-860)
    nota: '<path d="M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8Z"/><path d="M15 3v4a2 2 0 0 0 2 2h4"/>',
    msg: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    claqueta: '<path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z"/><path d="m6.2 5.3 3.1 3.9"/><path d="m12.4 3.4 3.1 4"/><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
    gira: '<path d="M21 12a9 9 0 1 1-6.219-8.56"/>',
    mac: '<path d="M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z"/><path d="M20.054 15.987H3.946"/>',
    movil: '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>',
    chispa: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', xcirc: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>', mas: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    historias: '<path d="M10.1 2.182a10 10 0 0 1 3.8 0"/><path d="M13.9 21.818a10 10 0 0 1-3.8 0"/><path d="M17.609 3.721a10 10 0 0 1 2.69 2.7"/><path d="M2.182 13.9a10 10 0 0 1 0-3.8"/><path d="M20.279 17.609a10 10 0 0 1-2.7 2.69"/><path d="M21.818 10.1a10 10 0 0 1 0 3.8"/><path d="M3.721 6.391a10 10 0 0 1 2.7-2.69"/><path d="M6.391 20.279a10 10 0 0 1-2.69-2.7"/>',
    hijo: '<path d="m15 10 5 5-5 5"/><path d="M4 4v7a4 4 0 0 0 4 4h12"/>',
    ojoNo: '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
    sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    luna: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    bandera: '<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/>',   // Lucide flag: a campaign and its hitos (D-394)
    tablero: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',   // Lucide layout-grid: a post of its board (D-394)
    recarga: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>'
  };
  const ic = (n, sw = 1.75) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${P[n] || ''}</svg>`;
  const suena = t => t !== 'Sin aviso' && t !== 'Apagado', icAviso = t => ic(suena(t) ? 'campanaSi' : 'campana');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lsG = k => { try { return W.localStorage.getItem(k); } catch (e) { return null; } };
  const lsS = (k, v) => { try { if (v == null) W.localStorage.removeItem(k); else W.localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };

  // ---------- fechas: el día y la hora de Madrid salen del núcleo; aquí solo se escriben ----------
  const DS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], DL = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const MES = () => X().MONTHS;
  const cap1 = t => t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
  const minus1 = t => t ? t.charAt(0).toLowerCase() + t.slice(1) : t;
  const dow = d => new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10))).getUTCDay();
  const addD = (d, n) => { const t = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10) + n)); return t.toISOString().slice(0, 10); };
  // el último día de una tarea tras mover su fecha a `f` (D-592): la regla del núcleo (moverInicio, personal.js), nunca aquí; sin fecha, sin fin
  const finTras = (o, f) => { const P = M.personal && M.personal._p; if (!f || !o.fecha || !o.fin || !P || !P.moverInicio) return ''; const c = { tipo: 'tarea', fecha: o.fecha, fin: { fecha: o.fin } }; P.moverInicio(c, f); return c.fin && c.fin.fecha > f ? c.fin.fecha : ''; };
  const hoy = () => X().hoy();
  const corto = d => d ? `${+d.slice(8, 10)} ${MES()[+d.slice(5, 7) - 1].slice(0, 3)}` : '';
  const diaCab = d => `${cap1(DS[dow(d)])} ${+d.slice(8, 10)}`;
  const fechaLarga = d => `${cap1(DL[dow(d)])} ${+d.slice(8, 10)} de ${MES()[+d.slice(5, 7) - 1]}`;
  const relativo = d => { const h = hoy(); return d === h ? 'Hoy' : d === addD(h, 1) ? 'Mañana' : d === addD(h, -1) ? 'Ayer' : ''; };
  const diaCorto = d => relativo(d) || corto(d);
  const campoFecha = f => !f || !f.dia ? 'Sin fecha' : `${relativo(f.dia) || cap1(DS[dow(f.dia)]) + ' ' + corto(f.dia)}${f.hora ? ' · ' + f.hora : ''}`;
  const horaDe = ms => { try { return X().localTime(new Date(ms).toISOString()); } catch (e) { return ''; } };
  const mesNombre = m => cap1(MES()[+m.slice(5, 7) - 1]);
  const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const ordinal = n => n.toLocaleString('es-ES');

  // ---------- el estilo: los tokens de la Mesa (una sola fuente, M._in.movil.tokens) y el dibujo de la v3 ----------
  const CSS_V3 = `:root[data-theme="dark"] #movil{--sep:var(--line)}
#movil *{box-sizing:border-box}
#movil{--sep:var(--line2);
  --sa-t:env(safe-area-inset-top,0px);--sa-b:env(safe-area-inset-bottom,0px);
  --tap:44px;--pad:16px;
  --st-aprobado:var(--ok);--st-programado:var(--ok);--st-publicado:var(--mute);--st-noaprobado:var(--red);--st-cancelado:var(--faint);
  position:relative;min-height:100vh;min-height:100dvh;display:flex;flex-direction:column;
  background:var(--bg);color:var(--ink);font:15px/1.42 var(--font);
  -webkit-font-smoothing:antialiased;-webkit-text-size-adjust:100%;font-kerning:normal;}
:where(#movil) button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
#movil b,#movil strong{font-weight:600}
/* D-743: in dark, the small terracotta text on a card or a tinted background, under 4.5:1 with the new tone, keeps the one it had; in light both are the same */
#movil :is(.lista,.cal,.grupo,.cap-b,.cli,.op,.nueva,.vacio,.selcal,.estado-op,.mv-ficha,.mv-ced,.mv-cest,.mv-subs,.mv-tot>div,.mv-clw,.mv-cbf,.mv-cl,.pp-sm,.paso.ahora .ic,.mk-hoy,.mk-pasado){--acc-ink:var(--acc-ink-p)}
#movil :is(.fila,.campo,.op,.cli,.tarea):active{--mute:var(--mute-p)}
#movil .top{position:sticky;top:0;z-index:20;padding-top:var(--sa-t);background:color-mix(in srgb,var(--bg) 88%,transparent);-webkit-backdrop-filter:saturate(1.6) blur(18px);backdrop-filter:saturate(1.6) blur(18px);border-bottom:1px solid transparent}
#movil .top.linea{border-bottom-color:var(--line2)}
#movil .top-in{height:48px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:0 8px}
#movil .top-t{font-weight:800;font-size:17px;letter-spacing:-.02em;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:56vw}
#movil .top-l{justify-self:start;display:flex;align-items:center}
#movil .top-r{justify-self:end;display:flex;align-items:center;gap:4px}
#movil .back{display:flex;align-items:center;gap:2px;height:var(--tap);padding:0 8px 0 2px;color:var(--acc-ink);font-size:17px}
#movil .back svg{width:26px;height:26px}
#movil .mono{width:30px;height:30px;border-radius:8px;display:block;margin-left:8px}
#movil .ib{width:var(--tap);height:var(--tap);display:grid;place-items:center;border-radius:12px;color:var(--ink-2)}
#movil .ib svg{width:23px;height:23px}
#movil .nube{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 11px 0 9px;border-radius:999px;font-size:13px;font-weight:500;color:var(--ink-2);background:var(--bg-2);margin-right:8px;white-space:nowrap}
#movil .nube svg{width:16px;height:16px}
#movil .nube.ok{color:var(--ok);background:var(--ok-soft)}
#movil .nube.off{color:var(--chg);background:var(--chg-soft)}
#movil .main{flex:1;padding:0 0 calc(76px + var(--sa-b))}
#movil .main.sin-tabs{padding-bottom:calc(24px + var(--sa-b))}
#movil .titulo{padding:6px var(--pad) 2px}
#movil .titulo h1{margin:0;font-weight:800;font-size:32px;line-height:1.08;letter-spacing:-.025em}
#movil .titulo p{margin:6px 0 0;color:var(--mute);font-size:15px}
#movil .titulo p .acc{color:var(--acc-ink);font-weight:400}#movil .titulo p .roja{color:var(--red);font-weight:400}
#movil .sec{margin:26px 0 0}
#movil .sec-h{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:0 var(--pad) 10px}
#movil .sec-h h2{margin:0;font-size:19px;font-weight:800;letter-spacing:-.02em}
#movil .sec-h .n{color:var(--mute);font-weight:500;margin-left:6px}
#movil .mv-escli{padding:0 var(--pad);margin-top:14px}#movil .mv-escli .lnk{color:var(--acc-ink);font-size:15px;font-weight:400;min-height:var(--tap);display:flex;align-items:center;padding:0}
#movil .sec-h .lnk{color:var(--acc-ink);font-size:15px;font-weight:400;min-height:var(--tap);display:flex;align-items:center}
#movil .sec-h.roja h2{color:var(--red)}
#movil .cifras{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:18px var(--pad) 0}
#movil .cifra{position:relative;text-align:left;min-height:84px;padding:12px 14px 12px;border-radius:16px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2)}
#movil .cifra .v{display:block;font-weight:800;font-size:30px;line-height:1;letter-spacing:-.04em}
#movil .cifra .k{display:block;margin-top:8px;font-size:14px;line-height:1.25;color:var(--ink-2)}
#movil .cifra:not(.on) .v{color:var(--ink)}#movil .cifra.roja .v{color:var(--red)}
#movil .cifra.on{background:var(--ink);color:var(--on-ink);box-shadow:none}
#movil .cifra.on .k{color:color-mix(in srgb,var(--on-ink) 78%,transparent)}
#movil .cifra.on.roja .v{color:var(--rojo-tinta)}
#movil .lista{margin:0 var(--pad);border-radius:16px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2);overflow:hidden}
#movil .fila{position:relative;display:flex;align-items:center;gap:12px;width:100%;min-height:64px;padding:10px 12px 10px 12px;text-align:left}
#movil .fila+.fila::before{content:'';position:absolute;left:84px;right:0;top:0;height:1px;background:var(--sep)}
#movil .lista.chica .fila+.fila::before{left:52px}
#movil .fila .ft{flex:none;width:60px;height:60px;border-radius:10px;overflow:hidden;position:relative;background:var(--cell-ph)}
#movil .fila .ft.r{height:60px;width:60px}
#movil .fila .tx{flex:1;min-width:0}
#movil .fila .t1{display:block;font-weight:400;font-size:16px;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#movil .fila .t2{margin-top:3px;font-size:14px;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#movil .fila.mv-acu .t2{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3}#movil .fila .tz{white-space:nowrap}
#movil .fila .t2 .acc{color:var(--acc-ink);font-weight:400}
#movil .fila .t2 .roja{color:var(--red);font-weight:400}
#movil .fila .chev{flex:none;width:20px;height:20px;color:var(--faint)}
#movil .fila .hr{flex:none;font-size:15px;font-weight:400;color:var(--ink-2);text-align:right;min-width:44px}
#movil .fila.mk-hoy,#movil .tarea.mk-hoy{background:var(--chg-soft);box-shadow:inset 3px 0 0 var(--chg)}#movil .fila:is(.mk-hoy,.mk-man) .hr{color:var(--chg)}#movil :is(.fila,.tarea).mk-man{box-shadow:inset 3px 0 0 var(--chg)}
#movil .fila.mk-pasado,#movil .tarea.mk-pasado{background:var(--red-soft);box-shadow:inset 3px 0 0 var(--red)}#movil .fila:is(.mk-hoy,.mk-pasado) .ft.ico{background:transparent}
#movil .fila.hecha .t1{text-decoration:line-through;color:var(--mute);font-weight:400}   /* D-300: the Mac's marks, from the core; a task done, struck out */
#movil .av{flex:none;width:22px;height:22px;border-radius:50%;display:inline-grid;place-items:center;font-size:11px;font-weight:800;color:#fff}
#movil .av.g{width:40px;height:40px;font-size:17px}
#movil .ty{display:inline-flex;align-items:center;vertical-align:2px;margin-left:4px;height:22px;padding:0 8px;border-radius:6px;font-size:12px;font-weight:400;flex:none}
#movil .ty.foto{background:var(--ty-foto);color:var(--ty-foto-ink)}
#movil .ty.carr{background:var(--ty-carr);color:var(--ty-carr-ink)}
#movil .ty.reel{background:var(--ty-reel);color:var(--ty-reel-ink)}
#movil .ty.collab{background:var(--ty-collab);color:var(--ty-collab-ink)}
#movil .ty.hist{background:color-mix(in srgb,var(--story) 14%,var(--panel-2));color:color-mix(in srgb,var(--story) 70%,var(--ink))}
#movil .es{display:inline-flex;align-items:center;gap:6px;font-size:14px;color:var(--ink-2);white-space:nowrap}
/* las marcas de estado del Mac (D-081), salidas del núcleo (estIco, D-287): ✓ Programado, ✓✓ Publicado, ✕ Cancelado y un punto del color de
   su estado para el resto; al tamaño del iPhone. Solo .edot y .eico: un icono nuevo en <i> dentro de .es no se pinta (lección 244) */
#movil .es>.edot{display:inline-block;width:9px;height:9px;border-radius:50%;flex:none}
#movil :is(.es,.hh)>.e-empezar{background:var(--st-empezar-aro)}#movil :is(.es,.hh)>.e-captions{background:var(--st-captions)}#movil :is(.es,.hh)>.e-aprobar{background:var(--st-aprobar)}
#movil :is(.es,.hh)>.e-noaprobado{background:var(--red)}#movil :is(.es,.hh)>.e-aprobado{background:var(--ok)}
#movil .es>.eico{display:inline-flex;flex:none;width:14px;height:13px;color:var(--ok)}
#movil .es>.eico.e-publicado{width:17px}#movil .es>.eico.e-cancelado{width:12px;color:var(--red)}
#movil .es>.eico svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;overflow:visible}
#movil .es>.eico .h{display:none}
#movil .fila .t2 .es{display:inline}#movil .fila .t2 .es>i{vertical-align:middle;margin:-2px 6px 0 0}   /* en una fila, si no cabe, se acorta el nombre del estado, nunca la marca entera (lección 216) */
#movil .pill{display:inline-flex;align-items:center;gap:7px;height:30px;padding:0 12px 0 10px;border-radius:999px;background:var(--bg-2);font-size:14px;font-weight:600}
#movil .cli{display:block;width:100%;text-align:left;padding:14px 14px 14px;border-radius:18px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2)}
#movil .clis{display:grid;gap:10px;padding:0 var(--pad)}
#movil .cli-h{display:flex;align-items:center;gap:12px}
#movil .cli-h .nm{flex:1;min-width:0}
#movil .cli-h .nm b{display:block;font-size:17px;font-weight:800;letter-spacing:-.02em}
#movil .cli-h .nm span{display:block;font-size:14px;color:var(--mute)}
#movil .cli-h .chev{width:20px;height:20px;color:var(--faint)}
#movil .tramos{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin:14px 0 8px}
#movil .tramos i{height:6px;border-radius:3px;background:var(--bg-3)}
#movil .tramos i.h{background:var(--ink-2)}
#movil .tramos i.a{background:var(--acc)}
#movil .seg{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;margin:14px var(--pad) 0;padding:3px;border-radius:12px;background:var(--bg-2)}
#movil .seg button{position:relative;isolation:isolate;height:36px;border-radius:9px;font-size:15px;font-weight:400;color:var(--ink-2)}
#movil .seg button.on{color:var(--ink);font-weight:var(--w-on)}
#movil .seg button.on::before{content:'';position:absolute;inset:0;z-index:-1;border-radius:9px;background:var(--panel-2);box-shadow:var(--shadow-sm)}   /* la pastilla, aparte: se desliza (D-1113) */
:root[data-theme="dark"] #movil .seg button.on::before,#movil[data-theme="dark"] .seg button.on::before{background:color-mix(in srgb,var(--panel-2) 86%,var(--ink))}
#movil .mesnav{display:flex;align-items:center;justify-content:space-between;padding:4px 6px 0 var(--pad)}
#movil .mesnav h1{margin:0;font-weight:800;font-size:32px;line-height:1.08;letter-spacing:-.025em}
#movil .mesnav .flechas{display:flex}
#movil .pasos{margin:12px var(--pad) 0}
#movil .pasos .tramos{margin:0 0 8px}
#movil .pasos p{margin:0;font-size:14px;color:var(--mute)}
#movil .pasos p .acc{color:var(--acc-ink);font-weight:400}
#movil .dia{padding:20px var(--pad) 8px;display:flex;align-items:baseline;gap:8px}
#movil .dia b{font-size:16px;font-weight:800}
#movil .dia span{font-size:14px;color:var(--mute)}
#movil .dia.hoy b{color:var(--acc-ink)}
#movil .dia .hs{margin-left:auto;font-size:14px;color:var(--mute);display:inline-flex;align-items:center;gap:6px}
#movil .dia .hs i{width:8px;height:8px;border-radius:50%;background:var(--story)}
#movil .cal{margin:14px var(--pad) 0;border-radius:16px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2);padding:8px 6px 10px}
#movil .cal-s{display:grid;grid-template-columns:repeat(7,1fr);text-align:center;font-size:12px;font-weight:400;color:var(--mute);padding:4px 0 6px}
#movil .cal-g{display:grid;grid-template-columns:repeat(7,1fr);row-gap:2px}
#movil .cd{height:52px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:5px;padding-top:6px;border-radius:12px;font-size:15px;font-weight:600}
#movil .cd.otro{color:var(--faint)}
#movil .cd.hoy .n{background:var(--acc);color:var(--on-acc);font-weight:800}
#movil .cd.sel{background:var(--bg-2)}
#movil .cd .n{width:28px;height:28px;display:grid;place-items:center;border-radius:50%}
#movil .cd .p{display:flex;gap:3px}
#movil .cd .p i{width:6px;height:6px;border-radius:50%}
#movil .cd .p i.foto{background:#D9876F}
#movil .cd .p i.carr{background:#9A7BAA}
#movil .cd .p i.reel{background:#6E9A76}
#movil .cd .p i.collab{background:#3F7A4C}
#movil .cd .p i.hist{background:var(--story)}
#movil .leyenda{display:flex;flex-wrap:wrap;gap:6px 14px;padding:10px var(--pad) 0;font-size:13px;color:var(--mute)}
#movil .leyenda span{display:inline-flex;align-items:center;gap:6px}
#movil .leyenda i{width:8px;height:8px;border-radius:50%}
#movil .hgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:0 var(--pad)}
#movil .hc{position:relative;aspect-ratio:9/16;border-radius:12px;overflow:hidden;background:var(--cell-ph)}
#movil .hc .ph{position:absolute;inset:0}
#movil .hc .hh{position:absolute;left:8px;bottom:8px;right:8px;display:flex;align-items:center;justify-content:space-between;color:#fff;font-size:13px;font-weight:600;text-shadow:0 1px 2px rgba(0,0,0,.4)}
#movil .hc .hh>.edot{width:9px;height:9px;border-radius:50%;box-shadow:0 0 0 1.5px rgba(255,255,255,.9)}   /* las marcas del Mac sobre la foto (D-287): el punto con su aro, ✓ ✓✓ ✕ con su trazo blanco */
#movil .hc .hh>.eico{display:inline-flex;width:14px;height:13px;color:var(--ok)}#movil .hc .hh>.eico.e-publicado{width:17px}#movil .hc .hh>.eico.e-cancelado{width:12px;color:var(--red)}
#movil .hc .hh>.eico svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;overflow:visible}#movil .hc .hh>.eico .h{stroke:#fff;stroke-width:5}
#movil .hc .tit{position:absolute;left:10px;right:10px;top:42%;color:#fff;font-weight:800;font-size:15px;line-height:1.1;letter-spacing:-.01em;text-shadow:0 1px 8px rgba(0,0,0,.25)}
#movil .car{position:relative;margin:4px 0 0;background:var(--stage)}
#movil .car .ph{aspect-ratio:4/5;width:100%}
#movil .car .cnt{position:absolute;right:12px;top:12px;height:26px;padding:0 10px;border-radius:999px;background:var(--photo-chip);color:#fff;font-size:13px;font-weight:600;display:flex;align-items:center}
#movil .puntos{display:flex;justify-content:center;gap:6px;padding:10px 0 0}
#movil .puntos i{width:6px;height:6px;border-radius:50%;background:var(--line-strong)}
#movil .puntos i.on{background:var(--ink);width:18px;border-radius:3px}
#movil .pub-h{padding:14px var(--pad) 0}
#movil .pub-h h1{margin:0;font-size:26px;font-weight:800;letter-spacing:-.02em;line-height:1.1}
#movil .pub-h .sub{display:flex;align-items:center;gap:8px;margin-top:8px;color:var(--mute);font-size:15px}
#movil .mkweb{display:inline-block;width:10px;height:10px;margin-left:6px;vertical-align:-1px;flex:none}#movil .mkweb svg,#movil svg.mkweb{display:block;width:10px;height:10px}
#movil .mkweb circle:nth-child(1),#movil svg.mkweb circle:nth-child(1){fill:#FFCF1F}#movil .mkweb circle:nth-child(2),#movil svg.mkweb circle:nth-child(2){fill:#1F5FD6}#movil .mkweb circle:nth-child(3),#movil svg.mkweb circle:nth-child(3){fill:#E3262B}
#movil .pub-web{margin:8px 0 0;font-size:15px;line-height:1.4;color:var(--mute)}#movil .pub-web b{font-weight:400;color:var(--ink)}#movil .pub-web svg.mkweb{display:inline-block;margin:0 4px 0 0}
#movil .grupo{margin:18px var(--pad) 0;border-radius:16px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2);overflow:hidden}
#movil .campo{position:relative;display:flex;align-items:center;gap:12px;width:100%;min-height:54px;padding:0 12px 0 14px;text-align:left}
#movil .campo+.campo::before{content:'';position:absolute;left:14px;right:0;top:0;height:1px;background:var(--sep)}
#movil .campo .k{flex:none;width:104px;color:var(--mute);font-size:15px}
#movil .campo .v{flex:1;min-width:0;font-size:16px;font-weight:400;display:flex;align-items:center;gap:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#movil .campo .chev{flex:none;width:20px;height:20px;color:var(--faint)}
#movil .campo.solo .v{color:var(--ink-2);font-weight:400}
#movil .aviso{display:flex;gap:10px;margin:12px var(--pad) 0;padding:12px 14px;border-radius:14px;background:var(--chg-soft);color:var(--chg);font-size:14px;line-height:1.4}
#movil .aviso svg{flex:none;width:18px;height:18px;margin-top:1px}
#movil .aviso.rojo{background:var(--red-soft);color:var(--red)}
#movil .cap{margin:18px var(--pad) 0}
#movil .cap-h{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
#movil .cap-h h2{margin:0;font-size:19px;font-weight:800;letter-spacing:-.02em}
#movil .cap-h .lnk{color:var(--acc-ink);font-weight:400;min-height:var(--tap);display:flex;align-items:center}
#movil .mv-copia{display:grid;place-items:center;flex:none;width:var(--tap);height:var(--tap);margin-right:auto;border-radius:10px;color:var(--acc-ink)}   /* junto al título (D-901) */
#movil .mv-copia svg{grid-area:1/1;width:20px;height:20px}#movil .mv-copia:active{background:var(--bg-2)}
#movil .cap-b{padding:14px 16px;border-radius:16px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2);font-size:16px;line-height:1.5;white-space:pre-line}
#movil .cap-b .tono{display:block;margin-top:12px;font-size:14px;color:var(--mute)}
#movil .cap-b .tono b{color:var(--acc-ink);font-weight:400}
#movil .hilo{display:grid;gap:10px;margin:0 var(--pad)}
#movil .msg{max-width:88%;padding:10px 14px 11px;border-radius:18px;font-size:15px;line-height:1.42}
#movil .msg .q{display:block;font-size:13px;color:var(--mute);margin-bottom:3px}
#movil .msg.cli{justify-self:start;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2);border-bottom-left-radius:6px}
#movil .msg.yo{justify-self:end;background:var(--ink);color:var(--on-ink);border-bottom-right-radius:6px}
#movil .msg.yo .q{color:color-mix(in srgb,var(--on-ink) 70%,transparent)}
#movil .resp{display:flex;align-items:flex-end;gap:8px;margin:12px var(--pad) 0}
#movil .resp textarea{flex:1;min-height:46px;max-height:140px;resize:none;padding:12px 14px;border-radius:22px;border:1px solid var(--line);background:var(--panel-2);color:var(--ink);font:16px/1.35 var(--font);outline:none}
#movil .resp textarea::placeholder{color:var(--faint)}
#movil .enviar{flex:none;width:46px;height:46px;border-radius:50%;background:var(--acc);color:var(--on-acc);display:grid;place-items:center}
#movil .enviar svg{width:22px;height:22px}
#movil .velo{position:fixed;inset:0;background:var(--scrim);z-index:50}
#movil .hoja{position:fixed;left:0;right:0;bottom:0;z-index:60;background:var(--panel);border-radius:22px 22px 0 0;padding:8px var(--pad) calc(16px + var(--sa-b));box-shadow:var(--shadow-lg)}
#movil .hoja .asa{width:38px;height:5px;border-radius:3px;background:var(--line-strong);margin:0 auto 12px}
#movil .hoja h2{margin:0 0 4px;font-size:22px;font-weight:800;letter-spacing:-.02em}
#movil .hoja .ex{margin:0 0 14px;color:var(--mute);font-size:15px}
#movil .hoja .grupo{margin:0}
#movil .botones{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px}
#movil .btn{height:52px;border-radius:14px;font-size:17px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:8px}
#movil .btn.pri{background:var(--acc);color:var(--on-acc)}
#movil .btn.sua{background:var(--bg-2);color:var(--ink)}
#movil .btn.ancho{grid-column:1/-1}
#movil .prog{display:grid;gap:14px;margin:6px 0 4px}
#movil .paso{display:flex;align-items:center;gap:12px;font-size:16px}
#movil .paso .ic{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--bg-2);color:var(--mute)}
#movil .paso .ic svg{width:16px;height:16px}
#movil .paso.hecho .ic{background:var(--ok);color:#fff}
#movil .paso.ahora .ic{background:var(--acc-soft);color:var(--acc-ink)}
#movil .paso.ahora{font-weight:400}
#movil .paso .t{flex:1}
#movil .paso .s{color:var(--mute);font-size:14px}
#movil .gira{animation:mv-gira 1s linear infinite}
@keyframes mv-gira{to{transform:rotate(360deg)}}
#movil .estados{display:grid;gap:8px}
#movil .estado-op{display:flex;align-items:center;gap:12px;min-height:54px;padding:0 14px;border-radius:14px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2);font-size:16px;font-weight:400;text-align:left;width:100%}
#movil .estado-op .es{font-size:16px;color:var(--ink);font-weight:400;flex:1;min-width:0;white-space:normal}   /* D-756: in the lists a state never breaks; here its reason does (it pushed the sheet to the right) */
#movil .estado-op .es>.edot{width:11px;height:11px;margin:0 3px}#movil .estado-op .es>.eico{width:17px;justify-content:center}#movil .estado-op .es>.eico svg{width:14px}#movil .estado-op .es>.eico.e-publicado svg{width:17px}#movil .estado-op .es>.eico.e-cancelado svg{width:12px}   /* en la hoja, cada marca en una caja de 17 px: el texto de las opciones, alineado */
#movil .estado-op.on{box-shadow:inset 0 0 0 2px var(--ink)}
#movil .estado-op .ck{width:22px;height:22px;color:var(--ink)}
#movil .estado-op .sub{font-size:13px;color:var(--mute);font-weight:400}
#movil .op{margin:12px var(--pad) 0;padding:14px 16px 12px;border-radius:18px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2)}
#movil .op.on{box-shadow:inset 0 0 0 2px var(--acc)}
#movil .op-h{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}
#movil .op-h b{font-size:15px;font-weight:800;letter-spacing:-.02em}
#movil .op-h .elegido{display:inline-flex;align-items:center;gap:6px;color:var(--acc-ink);font-size:14px;font-weight:400}
#movil .op-h .elegido svg{width:18px;height:18px}
#movil .op p{margin:0;font-size:16px;line-height:1.5;white-space:pre-line}
#movil .op-a{display:flex;gap:8px;margin-top:12px}
#movil .op-a .btn{height:44px;font-size:15px;padding:0 16px;flex:1}
#movil .editor textarea{width:100%;min-height:220px;padding:14px 16px;border-radius:16px;border:1.5px solid var(--acc);background:var(--panel-2);color:var(--ink);font:16px/1.5 var(--font);outline:none;resize:none;box-shadow:0 0 0 4px var(--ring)}
#movil .editor{margin:12px var(--pad) 0}
#movil .cuenta{display:flex;justify-content:space-between;margin-top:8px;color:var(--mute);font-size:14px}
#movil .nueva{display:flex;align-items:center;gap:8px;margin:16px var(--pad) 0;padding:0 6px 0 14px;height:52px;border-radius:14px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2)}
#movil .nueva input{flex:1;min-width:0;border:0;background:none;font:16px var(--font);color:var(--ink);outline:none}
#movil .nueva input::placeholder{color:var(--faint)}
#movil .nueva .ib{width:40px;height:40px;color:var(--mute)}
#movil .nueva .ib svg{width:21px;height:21px}
#movil .chip{flex:none;display:inline-flex;align-items:center;gap:7px;height:36px;padding:0 14px 0 10px;border-radius:999px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2);font-size:14px;font-weight:500;white-space:nowrap}
#movil .chip.on{background:var(--ink);color:var(--on-ink);box-shadow:none;font-weight:var(--w-on);letter-spacing:-.02em}
#movil .chip.solo{padding:0 14px}
#movil .tarea{display:flex;align-items:flex-start;gap:12px;width:100%;min-height:56px;padding:13px 14px 12px;text-align:left;position:relative}
#movil .tarea+.tarea::before{content:'';position:absolute;left:52px;right:0;top:0;height:1px;background:var(--sep)}
#movil .casilla{flex:none;width:26px;height:26px;border-radius:8px;box-shadow:inset 0 0 0 1.75px var(--line-strong);display:grid;place-items:center;margin-top:-2px}
#movil .casilla svg{width:18px;height:18px;opacity:0}
#movil .tarea.hecha .casilla{background:var(--ink);box-shadow:none;color:var(--on-ink)}
#movil .tarea.hecha .casilla svg{opacity:1}
#movil .tarea.hecha .tt{text-decoration:line-through;color:var(--faint)}
#movil .mv-pq .casilla.on{background:var(--ink);box-shadow:none;color:var(--on-ink)}#movil .mv-pq .casilla.on svg{opacity:1}
#movil .mv-pqg h3{color:var(--mute)}#movil .mv-pqb{flex:1;min-width:0;display:block;text-align:left}#movil .tarea .mv-pqb .tt{font-weight:400}#movil .tarea .mv-pqb .tm{display:block;color:var(--ink-2);white-space:pre-wrap;overflow-wrap:anywhere}#movil .tarea .mv-pqb .tm.vac{color:var(--mute)}
#movil .tarea .tx{flex:1;min-width:0}
#movil .tarea .tt{font-size:16px;line-height:1.35}
#movil .tarea .tm{display:flex;align-items:center;gap:8px;margin-top:5px;font-size:14px;color:var(--mute)}
#movil .tarea .tm .roja{color:var(--red);font-weight:400}
#movil .tarea .tm .acc{color:var(--acc-ink);font-weight:400}
#movil .tarea .tm svg{width:15px;height:15px}
#movil .nota-ic{flex:none;width:26px;height:26px;display:grid;place-items:center;color:var(--brass);margin-top:-2px}
#movil .nota-ic svg{width:22px;height:22px}
#movil .tabs{position:fixed;left:0;right:0;bottom:0;z-index:25;padding-bottom:var(--sa-b);background:color-mix(in srgb,var(--panel) 86%,transparent);-webkit-backdrop-filter:saturate(1.6) blur(18px);backdrop-filter:saturate(1.6) blur(18px);border-top:1px solid var(--line2)}
#movil .tabs-in{height:56px;display:grid;grid-template-columns:repeat(3,1fr)}
#movil .tab{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:11px;font-weight:400;color:var(--mute)}
#movil .tab svg{width:25px;height:25px}
#movil .tab.on{color:var(--ink);font-weight:var(--w-on)}
#movil .tab .badge{position:absolute;margin:-18px 0 0 22px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:var(--red);color:#fff;font-size:11px;font-weight:800;display:grid;place-items:center}
#movil .tab{position:relative}
#movil .entrar{flex:1;display:flex;flex-direction:column;justify-content:center;padding:calc(var(--sa-t) + 24px) 24px calc(var(--sa-b) + 24px)}
#movil .entrar .logo{width:64px;height:64px;border-radius:16px;margin:0 0 22px}
#movil .entrar h1{margin:0;font-size:30px;font-weight:800;letter-spacing:-.025em}
#movil .entrar .ex{margin:8px 0 26px;color:var(--mute);font-size:16px}
#movil .fld{display:block;margin:0 0 12px}
#movil .fld span{display:block;font-size:14px;font-weight:400;color:var(--ink-2);margin:0 0 6px}
#movil .fld input{width:100%;height:52px;padding:0 14px;border-radius:14px;border:1px solid var(--line);background:var(--panel-2);color:var(--ink);font:16px var(--font);outline:none}
#movil .fld input:focus{border-color:var(--acc);box-shadow:0 0 0 4px var(--ring)}
#movil .llave{display:flex;align-items:center;gap:10px;margin:14px 0 0;padding:12px 14px;border-radius:14px;background:var(--bg-2);font-size:14px;color:var(--ink-2)}
#movil .llave svg{width:22px;height:22px;flex:none}
#movil .pie{margin-top:18px;text-align:center;font-size:14px;color:var(--mute)}
#movil .toast{position:fixed;left:var(--pad);right:var(--pad);bottom:calc(76px + var(--sa-b));z-index:45;display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:14px;background:var(--acc);color:var(--on-acc);font-size:15px;box-shadow:var(--shadow-md)}
#movil .toast svg{width:20px;height:20px;flex:none;color:currentColor}
#movil .toast.error svg{box-sizing:border-box;padding:3px;border-radius:50%;background:var(--on-acc);color:var(--red-fijo)}   /* D-303: on the terracotta, white; an error's triangle red in a white disc (5.59:1) */
#movil .ph{background:var(--g)}
#movil .ft .ph,#movil .hc .ph{position:absolute;inset:0}
#movil .car .ph{display:block}
#movil .pub-h .ty{margin-left:0}
#movil .campo.pl .v.vista{font-weight:400;color:var(--mute);font-size:15px}
#movil .selcal{border-radius:16px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2);padding:4px 6px 8px}
#movil .selcal-h{display:flex;align-items:center;justify-content:space-between;padding:0 0 0 10px}
#movil .selcal-h b{font-size:17px;font-weight:800}
#movil .selcal-h span{display:flex}
#movil .selcal .cal-s{padding:0 0 2px}
#movil .selcal-g{display:grid;grid-template-columns:repeat(7,1fr);row-gap:2px}
#movil .sd{height:40px;display:grid;place-items:center;font-size:17px;font-weight:600;border-radius:50%;width:40px;margin:0 auto}
#movil .sd.otro{color:var(--faint)}
#movil .sd.sel{background:var(--acc);color:var(--on-acc);font-weight:var(--w-on)}
#movil .ruedas{position:relative;display:flex;align-items:center;justify-content:center;gap:4px;margin-top:10px;height:170px;border-radius:16px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2);overflow:hidden}
#movil .ruedas .banda{position:absolute;left:12px;right:12px;top:50%;height:44px;margin-top:-22px;border-radius:12px;background:var(--bg-2)}
#movil .rueda{position:relative;display:flex;flex-direction:column;align-items:center;width:84px}
#movil .ruedas .dos{position:relative;font-size:25px;font-weight:800}
#movil .hoja{max-height:calc(100dvh - var(--sa-t) - 8px);overflow-y:auto;overscroll-behavior:contain}
#movil .cifras.c5{grid-template-columns:repeat(6,1fr)}
#movil .cifras.c5 .cifra{grid-column:span 2;min-height:78px;padding:11px 12px}
#movil .cifras.c5 .cifra:nth-child(n+4){grid-column:span 3}
#movil .cifras.c5 .cifra .v{font-size:28px}
#movil .sub-h{padding:14px var(--pad) 8px;font-size:16px;font-weight:800;color:var(--ink-2);letter-spacing:-.02em}
#movil .sub-h .num{color:var(--mute);font-weight:500;margin-left:4px}
#movil .top-l,#movil .top-r{display:grid;align-items:center}
#movil .top-l>*,#movil .top-r>*{grid-area:1/1}
#movil .top-l>*{justify-self:start}#movil .top-r>*{justify-self:end}
#movil .top-g{visibility:hidden;pointer-events:none;max-width:34vw;overflow:hidden}
#movil .top.ajusta .top-in{grid-template-columns:auto minmax(0,1fr) auto}
#movil .top.ajusta .top-g{display:none}
#movil .mv-tit{display:flex;align-items:center;justify-content:space-between;gap:12px}
#movil .mv-tit h1{min-width:0}
#movil .mv-sw{flex:none;display:inline-flex;align-items:center;gap:10px;min-height:var(--tap);padding:0 0 0 8px;font-size:15px;color:var(--ink-2)}
#movil .mv-sw i{position:relative;flex:none;width:51px;height:31px;border-radius:16px;background:var(--line-strong);transition:background var(--d2) var(--ease)}
#movil .mv-sw i::after{content:'';position:absolute;left:2px;top:2px;width:27px;height:27px;border-radius:50%;background:var(--knob);box-shadow:var(--shadow-xs),0 2px 6px rgba(0,0,0,.16);transition:transform var(--d2) var(--ease-m)}
#movil .mv-sw[aria-checked="true"] i{background:var(--sw-on)}
#movil .mv-sw[aria-checked="true"] i::after{transform:translateX(20px)}
/* las marcas de una nota o unos detalles al leer (escritura.js, D-202–D-204, D-283): su hoja de estilo va bajo #mesa */
#movil .pp-el{display:flex;min-width:0}
#movil .pp-ei,#movil .pp-em{flex:none;white-space:pre}
#movil .pp-em.vi,#movil .pp-em.ca{color:transparent}
#movil .pp-emk{position:relative;display:inline-block;color:transparent}
#movil .pp-em.vi .pp-emk::before{content:'';position:absolute;left:50%;top:50%;width:.3em;height:.3em;margin:-.15em 0 0 -.15em;border-radius:50%;background:var(--acc-ink)}
#movil .pp-el.se{position:relative;height:1.1em;margin:.25em 0}#movil .pp-el.se::before{content:'';position:absolute;left:0;right:0;top:50%;height:1px;background:var(--line-strong)}
#movil .pp-em.ca .pp-emk::before{content:'';position:absolute;right:-.02em;top:50%;width:.8em;height:.8em;margin:-.4em 0 0;box-sizing:border-box;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--ink-2)}
#movil .pp-em.ca.on .pp-emk::before{background:var(--acc);box-shadow:none}
#movil .pp-em.ca.on .pp-emk::after{content:'';position:absolute;right:.1em;top:50%;width:.56em;height:.56em;margin:-.28em 0 0;background:var(--on-acc);-webkit-mask:var(--i-check) center/100% no-repeat;mask:var(--i-check) center/100% no-repeat}
#movil .pp-el.ca .pp-et{padding-left:.22em}
#movil .pp-em.ca{display:inline-block;width:1.3em;overflow:hidden}
#movil .pp-em.ca .pp-emk::before{left:0;right:auto}
#movil .pp-em.ca.on .pp-emk::after{left:.12em;right:auto}
#movil .pp-em.nu{color:var(--acc-ink);font-weight:600}   /* las listas como en el Mac (D-283) */
#movil .pp-et{flex:1;min-width:0}
#movil .pp-el.hecha .pp-et{text-decoration:line-through;color:var(--mute)}
#movil .pp-ea{color:var(--acc-ink);text-decoration:underline;text-underline-offset:2px;overflow-wrap:anywhere}
#movil .hoja .txt .pp-el{white-space:normal}
#movil .estado-op .mv-ico{flex:none;width:24px;height:24px;display:grid;place-items:center;color:var(--ink-2)}
#movil .estado-op .mv-ico svg{width:22px;height:22px}
#movil .estado-op .mv-tt{flex:1;min-width:0}#movil .mv-cest-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap}#movil .mv-cest{position:relative;display:inline-flex;align-items:center;gap:5px;height:34px;padding:0 10px 0 13px;border-radius:999px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2);font-size:14px;font-weight:600;color:var(--ink);letter-spacing:0}#movil .mv-cest::after{content:'';position:absolute;inset:-5px -2px}#movil .mv-cest .num{font-weight:400;color:var(--mute)}#movil .mv-cest svg{width:15px;height:15px;color:var(--mute)}#movil .estado-op .mv-cest-n{color:var(--mute);font-weight:400}
#movil .estado-op .mv-tt .sub{display:block}
#movil .mv-pubs{display:flex;align-items:center;gap:6px;width:calc(100% - 2 * var(--pad));min-height:var(--tap);margin:16px var(--pad) 0;padding:0 2px;text-align:left;font-size:16px}
#movil .mv-pubs b{font-weight:800}
#movil .mv-pubs .n{color:var(--mute)}
#movil .mv-pubs .r{margin-left:auto;color:var(--mute);font-size:14px}
#movil .mv-pubs .chev{flex:none;width:20px;height:20px;color:var(--faint);transition:transform var(--d2) var(--ease)}
#movil .mv-pubs[aria-expanded="true"] .chev{transform:rotate(180deg)}
#movil .hoja .mv-ttxt{font-size:17px;font-weight:400;line-height:1.35}
#movil .mv-desp{padding:4px 6px 10px}
#movil .mv-desp.estados{padding:8px 8px 10px}
#movil .mv-desp .lbl{margin:8px 4px 2px}
#movil .campo .v .av{width:24px;height:24px;font-size:11px}
#movil .mv-subh{display:flex;gap:6px;align-items:baseline}
#movil .mv-subh .num{color:var(--mute);font-weight:500}
#movil .mv-barra{height:4px;border-radius:2px;background:var(--bg-3);overflow:hidden;margin:0 0 8px}
#movil .mv-barra i{display:block;height:100%;background:var(--acc);border-radius:2px}
#movil .mv-subs{display:grid}
#movil .mv-sub{display:flex;align-items:center;gap:10px;min-height:var(--tap);border-bottom:1px solid var(--sep)}
#movil .mv-sub .casilla{margin:0}
#movil .mv-sub input{flex:1;min-width:0;min-height:var(--tap) !important;border:0 !important;background:none !important;padding:0 !important;box-shadow:none !important;font:16px/1.35 var(--font);color:var(--ink)}
#movil .mv-sub.hecha .casilla{background:var(--ink);box-shadow:none;color:var(--on-ink)}
#movil .mv-sub.hecha .casilla svg{opacity:1}
#movil .mv-sub.hecha input{color:var(--mute);text-decoration:line-through}
#movil .mv-subx{flex:none;width:var(--tap);height:var(--tap);color:var(--faint)}
#movil .hoja [data-ed-mas]{display:inline-flex;align-items:center;gap:6px;margin:4px 0 0 -12px}
#movil .hoja [data-ed-mas] svg{width:18px;height:18px}
#movil .mv-ses-h{display:flex;align-items:flex-start;gap:8px;padding:14px 6px 0 var(--pad)}
#movil .mv-ses-h h1{flex:1;min-width:0;margin:0;font-size:26px;font-weight:800;letter-spacing:-.02em;line-height:1.12;overflow-wrap:anywhere}
#movil .grupo.mv-selim-g{margin-top:28px;margin-bottom:8px}
#movil .grupo.mv-selim-g .campo.mv-selim{justify-content:center;padding:0 14px;color:var(--acc-ink);font-size:17px;font-weight:600}
#movil .grupo.mv-selim-g .campo.mv-selim:disabled{color:var(--mute)}
#movil .hoja .mv-conf-t{text-align:center;margin-top:8px;text-wrap:balance;overflow-wrap:anywhere}
#movil .hoja .ex.mv-conf-x{text-align:center;margin:6px 8px 18px;text-wrap:balance}
#movil .hoja .pie:has(>.botones.mv-conf){border-top-color:transparent}
#movil .botones.mv-conf{grid-template-columns:minmax(0,1fr)}
#movil .hoja textarea.mv-conf-mt::placeholder{color:var(--mute)}
#movil main .mv-cacc .mv-ca .tt{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#movil .mv-cacc .mv-cg{padding-top:14px}
#movil .mv-cmas.mv-che{gap:17px;padding-left:19px;color:var(--mute);font-weight:400}#movil .mv-cmas.mv-che .chev{display:inline-flex;color:var(--mute)}#movil .mv-cmas.mv-che .chev svg{width:16px;height:16px}
#movil .campo.mv-selim:active:not(:disabled),#movil .hoja .mv-bfg:active,#movil .mv-cmas.mv-che:active{background:var(--bg-2)}
#movil .hoja .mv-bfg{display:flex;align-items:center;gap:8px;width:100%;min-height:var(--tap);margin-top:6px;padding:0 2px 0 19px;text-align:left;font-size:15px;color:var(--mute)}#movil .hoja .mv-bfg .chev{margin-right:9px}
#movil .hoja .mv-bfg b{color:var(--ink);font-weight:400;min-width:0;overflow-wrap:anywhere}
#movil .hoja .mv-bfg .chev{display:inline-flex;flex:none;color:var(--mute)}#movil .hoja .mv-bfg .chev svg{width:16px;height:16px}
#movil .hoja .mv-pq.mv-bq .mv-pqb .tm:not(.vac){color:var(--ink-2)}
#movil .hoja .lista.mv-bfp{margin-top:14px}
#movil .hoja .mv-conf-z{margin:12px 2px 0;color:var(--acc-ink);font-size:15px;line-height:1.35}
#movil .mv-ses-h .lnk,#movil .mv-sap-h .lnk{min-height:var(--tap);padding:0 10px;color:var(--acc-ink);font-weight:400;flex:none}
#movil .mv-ses-sub{display:flex;align-items:center;gap:8px;padding:8px var(--pad) 0;color:var(--mute);font-size:15px}
#movil .mv-ses-sub .ty svg{width:14px;height:14px;margin-right:4px}
#movil .mv-avs{flex:none;display:inline-flex}#movil .mv-avs .av+.av{margin-left:-6px}#movil .mv-avs .av{box-shadow:0 0 0 2px var(--panel-2)}   /* «Clientes», en una línea: hasta tres avatares, uno sobre otro (D-452) */
#movil .mv-sap{margin:18px 0 0;border-top:1px solid var(--line2)}
#movil .mv-sap-h{display:flex;align-items:center;gap:4px;padding:0 6px 0 var(--pad)}
#movil .mv-sap-b{flex:1;min-width:0;display:flex;align-items:center;gap:8px;min-height:52px;text-align:left}
#movil .mv-sap-b h2{margin:0;font-size:19px;font-weight:800;letter-spacing:-.02em;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#movil .mv-sap-b .n{color:var(--mute);font-weight:500;font-size:16px}
#movil .mv-sap-b .oj{display:inline-grid;color:var(--faint)}#movil .mv-sap-b .oj svg{width:17px;height:17px}
#movil .mv-sap-b .chev{margin-left:auto;flex:none;width:20px;height:20px;color:var(--faint);transition:transform var(--d2) var(--ease)}
#movil .mv-sap.abierto .mv-sap-b .chev{transform:rotate(180deg)}
#movil .mv-stx{margin:0 var(--pad) 6px}
#movil .mv-spl{margin:6px var(--pad) 10px}
#movil .mv-spl h3,#movil .mv-mat h3{margin:10px 0 8px;font-size:16px;font-weight:800;letter-spacing:-.02em}#movil .mv-spl h3 .num,#movil .mv-mat h3 .num{color:var(--mute);font-weight:500}
#movil .mv-spl .lista{margin:0}
#movil .mv-spl .tarea .casilla{margin-top:-2px}
#movil .mv-sref{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}
#movil .mv-sf{position:relative;display:inline-block;flex:none;height:56px;aspect-ratio:var(--r);border-radius:8px;overflow:hidden;background:var(--cell-ph)}
#movil .mv-sf img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
#movil .mv-mood{columns:2;column-gap:6px}#movil .mv-mood .mv-sf{display:block;width:100%;height:auto;margin:0 0 6px;break-inside:avoid}
#movil .mv-sref .hueco>span,#movil .mv-srej .hueco>span{display:none}#movil .mv-sref .hueco svg{width:16px;height:16px}
#movil .mv-srej{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin:0 var(--pad) 10px}#movil .mv-srej .mv-sf{width:100%;height:auto;aspect-ratio:1}
#movil .mv-mat{margin:0 var(--pad) 10px}
#movil .mv-matb{display:flex;align-items:center;gap:12px;font-size:14px;font-weight:600;color:var(--ink-2)}#movil .mv-matb .mv-barra{flex:1;margin:0;height:5px}
#movil .mv-fichas{display:flex;flex-wrap:wrap;gap:8px}
#movil .mv-ficha{position:relative;display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 14px;border-radius:999px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2);font-size:15px;font-weight:500;color:var(--ink)}
#movil .mv-ficha::after{content:'';position:absolute;inset:-4px -2px}
#movil .mv-ficha svg{width:16px;height:16px}
#movil .mv-ficha.on{background:var(--ink);color:var(--on-ink);box-shadow:none;padding-left:10px}
#movil .mv-ficha.hijo{padding-left:10px}#movil .mv-ficha.hijo .hj{color:var(--mute);display:inline-grid}#movil .mv-ficha.hijo.on .hj{color:color-mix(in srgb,var(--on-ink) 70%,transparent)}
#movil .mono-w{position:relative;flex:none;display:inline-block;width:30px;height:30px;margin-left:8px}
#movil .mono-w .mono{position:absolute;inset:0;margin:0}
#movil .mono-w .mono-ll{clip-path:inset(var(--vacio,0%) 0 0 0);transition:clip-path .35s var(--ease)}
#movil .mono-w.trabaja>.mono:not(.mono-ll){filter:grayscale(1);opacity:.3}
#movil .mono-w.mini{width:22px;height:22px;margin:0 8px 0 0}
#movil .mono-w.mini .mono{width:22px;height:22px;border-radius:6px}
#movil .mono-w[hidden]{display:none}
#movil .top-fila{display:inline-flex;align-items:center}
#movil .mv-gira{flex:none;display:inline-block;width:18px;height:18px;border-radius:50%;border:2px solid var(--line-strong);border-top-color:var(--acc);animation:mv-gira .9s linear infinite;vertical-align:-3px}
#movil .cap-h h2 .mv-gira{margin-left:6px}
#movil .tarea.mv-nueva .mv-gira{margin:2px 4px 0}
#movil .campo[aria-busy="true"]:disabled .v{color:var(--ink)}
#movil .mv-tira{display:flex;gap:8px;overflow-x:auto;margin:0 calc(-1 * var(--pad));padding:0 var(--pad);scrollbar-width:none;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch}
#movil .mv-tira::-webkit-scrollbar{display:none}
#movil .mv-tira{scroll-snap-type:x proximity;scroll-padding-inline:var(--pad)}
#movil .mv-tf{scroll-snap-align:start;position:relative;flex:none;height:140px;aspect-ratio:var(--r);border-radius:12px;overflow:hidden;background:var(--cell-ph)}
#movil .mv-tf img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}`;
  const CSS_MAS = `
@font-face{font-family:"Mesa Grotesk";src:url("kits/fonts/SchibstedGrotesk-Medium.woff2") format("woff2");font-weight:500;font-display:swap}
#movil{--sa-l:env(safe-area-inset-left,0px);--sa-r:env(safe-area-inset-right,0px);--rojo-tinta:#FF9AA0}
:root[data-theme="dark"] #movil{--rojo-tinta:#B3263A}
#movil[hidden]{display:none}
#movil :where(button,a,[role=button]){touch-action:manipulation}
#movil :where(button,[tabindex]):focus-visible{outline:2px solid var(--focus);outline-offset:2px;border-radius:12px}
#movil .hoja h2[tabindex="-1"]:focus-visible{outline:none}   /* el título de una hoja se enfoca solo para que VoiceOver la lea: abierta con Intro (la barra, D-580), sin aro */
#movil :where(button):disabled{cursor:default}
#movil .main,#movil .top-in,#movil .tabs-in{width:100%}
#movil .main{min-width:0}
/* una pantalla que entra o se va (D-1106) */
#movil.mv-va{overflow-x:clip}#movil .mv-sal{position:fixed;inset:0;z-index:30;overflow:hidden;pointer-events:none}#movil.mv-entra .mv-sal{z-index:0;background:var(--bg)}
#movil .hoja .selcal{overflow-x:clip}
#movil .mv-sal>.top,#movil .mv-sal>.main,#movil.mv-entra>.top,#movil.mv-entra>.main{background:var(--bg);-webkit-backdrop-filter:none;backdrop-filter:none}
#movil.mv-entra>.main{position:relative;z-index:1}#movil.mv-entra>.top,#movil.mv-entra>.main{box-shadow:-10px 0 30px rgba(22,17,14,.18)}
#movil .mono{width:30px;height:30px}
#movil .top-r{min-width:0}
#movil .nube{max-width:min(44vw,240px);min-width:0;overflow:hidden}#movil .nube .num{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#movil .nube .q{white-space:nowrap}#movil .nube svg{flex:none}
#movil .nube.err{color:var(--red);background:var(--red-soft)}
#movil .nube .q{color:var(--red);font-weight:400}
#movil button.nube{cursor:pointer}
#movil .ft img,#movil .hc img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
#movil .ft.ico{display:grid;place-items:center;color:var(--mute);background:var(--bg-2)}
#movil .ft.ico.roja{background:var(--red-soft);color:var(--red)}
#movil .ft.ico span{width:26px;height:26px;display:block}
#movil .ft .tyi{position:absolute;right:4px;top:4px;width:18px;height:18px;padding:2px;border-radius:5px;background:var(--photo-chip);color:#fff;display:grid}
#movil .ft .tyi svg{width:14px;height:14px}
#movil .mi.cargando,#movil .mi:not([src]){opacity:0}
#movil .mi{transition:opacity var(--d2) var(--ease)}
#movil .hueco{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:var(--mute);font-size:13px;background:var(--cell-ph)}
#movil .hueco svg{width:22px;height:22px}
#movil .hueco[hidden]{display:none}
#movil .fila .t2{display:block}
#movil .tarea .tm{flex-wrap:wrap;row-gap:4px;column-gap:10px}
#movil .tarea .tm>*{white-space:nowrap}
#movil .tarea .tm .cn{display:inline-flex;align-items:center;gap:6px;min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis}
#movil .top-in{grid-template-columns:minmax(max-content,1fr) minmax(0,auto) minmax(max-content,1fr);column-gap:6px}#movil .top-r{justify-self:end}#movil .top-t{max-width:none;min-width:0}#movil .back{min-width:0;max-width:34vw}#movil .back>span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#movil .fila{touch-action:manipulation}
#movil .fila:active{background:var(--bg-2)}#movil .fila.inf{cursor:default}#movil .fila.inf:active{background:none}#movil .fila.mk-hoy:active{background:var(--chg-soft)}#movil .fila.mk-pasado:active{background:var(--red-soft)}
/* D-651 (sustituye en parte D-300): a row touched is a clean rectangle the list itself rounds at its corners, first, middle, last or
   only. A marked one darkens its tint (a tenth of its colour) with no outline; a plain one, or tomorrow's (only its bar), fills
   with --bg-2 and keeps its bar. In both, its own line above and the line of the row below hide while the finger is down. On the
   darker tint, the hour, the state in colour and the grey line under the name go 15 % towards the ink, so none goes below 4.5:1.
   A row open or moving with its swipe buttons (dz-on) doesn't show the touch nor hide lines; one that does nothing (inf), neither */
#movil :not(.dz-on)>.fila.mk-hoy:not(.inf):active{background:color-mix(in srgb,var(--chg-soft) 90%,var(--chg))}
#movil :not(.dz-on)>.fila.mk-pasado:not(.inf):active{background:color-mix(in srgb,var(--red-soft) 90%,var(--red))}
#movil :not(.dz-on)>.fila.mk-hoy:not(.inf):active .hr{color:color-mix(in srgb,var(--chg) 85%,var(--ink))}
#movil :not(.dz-on)>.fila:is(.mk-hoy,.mk-pasado):not(.inf):active .t2{color:color-mix(in srgb,var(--mute-p) 85%,var(--ink))}
#movil :not(.dz-on)>.fila:is(.mk-hoy,.mk-pasado):not(.inf):active .t2 .acc{color:color-mix(in srgb,var(--acc-ink) 85%,var(--ink))}
#movil :not(.dz-on)>.fila:is(.mk-hoy,.mk-pasado):not(.inf):active :is(.t2 .roja,.hr.roja){color:color-mix(in srgb,var(--red) 85%,var(--ink))}
/* dark: a plain row, a choice of a sheet and an Ajustes row lighten towards the ink, like a marked one does, instead of --bg-2, which there
   is barely darker than the list (1.08:1, and it cut the list's border along the row); the same recipe as the dark segmented control */
:root[data-theme="dark"] #movil :not(.dz-on)>.fila:not(.inf,.mk-hoy,.mk-pasado):active,#movil[data-theme="dark"] :not(.dz-on)>.fila:not(.inf,.mk-hoy,.mk-pasado):active,
:root[data-theme="dark"] #movil .campo.mv-selim:active:not(:disabled),#movil[data-theme="dark"] .campo.mv-selim:active:not(:disabled),
:root[data-theme="dark"] #movil button.campo.mv-aj-f:active:not(:disabled),#movil[data-theme="dark"] button.campo.mv-aj-f:active:not(:disabled){background:color-mix(in srgb,var(--panel-2) 90%,var(--ink))}
#movil :is(.fila,.mv-dzw,.tarea)+.fila:not(.inf):active::before,#movil .fila:not(.inf):active+:is(.fila,.mv-dzw,.tarea)::before,
#movil .mv-dzw:not(.dz-on):has(>.fila:not(.inf):active)::before,#movil .mv-dzw:not(.dz-on):has(>.fila:not(.inf):active)+:is(.fila,.mv-dzw,.tarea)::before,
#movil .campo.mv-selim:active:not(:disabled)::before,#movil .campo.mv-selim:active:not(:disabled)+.campo::before,
#movil button.campo.mv-aj-f:active:not(:disabled)::before,#movil button.campo.mv-aj-f:active:not(:disabled)+.campo::before,
#movil .mv-cmas.mv-che:active::before{background:transparent}
#movil .fila .hr.roja{color:var(--red)}
#movil .t1 .ty{vertical-align:1px}
#movil .mv-pt{display:flex;align-items:center;min-width:0}#movil .mv-pn{display:flex;flex-wrap:wrap;min-width:0;height:20px;overflow:hidden}#movil .mv-pnom{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#movil .mv-pmes{flex:none;white-space:pre}#movil .mv-pt>.ty{margin-left:8px}   /* a post's row (D-415): its month goes first, whole (to a hidden second line; the screen says the month), then its name is cut; never its type */
#movil .vacio{margin:18px var(--pad) 0;padding:22px 18px;border-radius:16px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2);color:var(--mute);font-size:15px;text-align:center}
#movil .vacio b{display:block;color:var(--ink);font-size:16px;font-weight:400;margin-bottom:4px}
#movil .mal{margin:18px var(--pad) 0;padding:16px;border-radius:16px;background:var(--red-soft);color:var(--red);font-size:15px;display:flex;align-items:center;gap:12px}
#movil .mal span{flex:1}#movil .mal svg{flex:none;width:20px;height:20px}   /* cada mal() (resto 21, D-618): su icono iba sin tamaño */
#movil .mal button{flex:none;height:var(--tap);padding:0 14px;border-radius:12px;background:var(--panel-2);color:var(--ink);font-weight:600}
#movil .cifra:disabled{opacity:1}
#movil .cifra:disabled .v,#movil .cifra:disabled .k{color:var(--faint)}
#movil .cifra:active:not(:disabled){transform:scale(.96)}
#movil .cifra{transition:transform var(--d1) var(--ease),background var(--d1) var(--ease)}
#movil .mas{display:block;width:100%;min-height:var(--tap);color:var(--acc-ink);font-weight:400;font-size:15px}

#movil .av{background:var(--ink-2);color:var(--bg);overflow:hidden}
#movil .av[style]{color:#fff}
#movil .av img{width:100%;height:100%;object-fit:cover;display:block}
#movil .av.claro{color:var(--ink)}
#movil .mesnav h1{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#movil .ib:disabled{color:var(--faint)}
#movil .seg button{min-height:var(--tap)}
#movil .cd{position:relative;height:52px}
#movil .cd.vacio-d{color:var(--faint)}
#movil .cd.otro{pointer-events:none}
#movil .hc{display:block;width:100%;padding:0;text-align:left}
#movil .hc .hh{text-shadow:0 1px 2px rgba(0,0,0,.45)}
#movil .hc.cancelada{opacity:.45}
#movil .car{overflow:hidden}
#movil .car .tira{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none;overscroll-behavior-x:contain}
#movil .car .tira::-webkit-scrollbar{display:none}
#movil .car .lam{position:relative;flex:none;width:100%;scroll-snap-align:center;scroll-snap-stop:always;background:var(--stage)}
#movil .car .lam img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
#movil .car .cnt{z-index:2;pointer-events:none}
#movil .puntos i{transition:width var(--d2) var(--ease),background var(--d2) var(--ease)}
#movil .pub-h .es.toca{color:var(--mute)}
#movil .campo:disabled .v,#movil .campo.mv-vd[aria-disabled="true"] .v{color:var(--mute)}
#movil .campo:disabled .chev,#movil .campo.mv-vd[aria-disabled="true"] .chev{opacity:0}
#movil .campo .por{display:block;font-size:13px;color:var(--mute);font-weight:400}
#movil .campo .v.dos{display:block;white-space:normal}#movil .campo:has(.v.dos){padding-top:8px;padding-bottom:8px}   /* un valor con su nota debajo (la fecha y «Ya está publicada…» o «Hasta el…», D-618): dos líneas, a la izquierda (D-452) */
#movil .campo.pl .v.vista{white-space:nowrap}
#movil .campo.pl.abierto{align-items:flex-start;padding-top:15px;padding-bottom:15px}
#movil .campo.pl.abierto .v.vista{white-space:pre-line;overflow:visible;text-overflow:clip;color:var(--ink-2);display:block}
#movil .campo.pl.abierto .chev{transform:rotate(180deg)}
#movil .campo .chev{transition:transform var(--d2) var(--ease)}
#movil .cap-b.vacia{color:var(--mute);font-size:15px}
#movil .cap-b .marcas b{color:var(--ink)}
#movil .aviso.gris{background:var(--bg-2);color:var(--ink-2)}
#movil .sec-h .n.acc{color:var(--acc-ink);font-weight:400}
#movil .decision{margin:0 var(--pad) 10px;font-size:15px;color:var(--ink-2)}
#movil .decision b{color:var(--ink)}
#movil .resp .enviar:disabled{opacity:.45}
#movil .resp .nota-r{flex-basis:100%;color:var(--mute);font-size:14px}
#movil .resp{flex-wrap:wrap}
#movil .resp-err{margin:8px var(--pad) 0;color:var(--red);font-size:14px}#movil .resp-err.antes{margin-bottom:10px}
#movil .solo-mac{margin:10px var(--pad) 0;font-size:14px;color:var(--mute)}
#movil .op-a .btn:disabled{opacity:.5}
#movil .op .vacia{color:var(--mute)}
#movil .tarea .casilla{touch-action:manipulation;position:relative}
#movil .tarea .casilla::after,#movil .chip::after,#movil .nube::after,#movil .nueva-meta .chip::after{content:'';position:absolute;inset:-9px}
#movil .chip,#movil .nube{position:relative}
#movil .chip::after{inset:-4px -2px}#movil .nube::after{inset:-7px -2px}
#movil .nueva .ib{position:relative}#movil .nueva .ib::after{content:'';position:absolute;inset:-2px}
#movil .tarea .tx{cursor:pointer}
#movil .tarea .tm .av{width:20px;height:20px;font-size:10px}
#movil .tarea.nota .tt{font-weight:400}
#movil .nueva .ib.puesta{color:var(--acc-ink)}
#movil .nueva-meta{display:flex;flex-wrap:wrap;gap:8px;margin:8px var(--pad) 0}
#movil .mv-nb[data-nb="t"] .nueva-meta{margin-bottom:6px}   /* lo de la tarea que se crea, aparte de los filtros de debajo */
#movil .nueva-meta .chip{height:32px;font-size:13px}
#movil .nueva-meta .chip svg{width:14px;height:14px}
#movil .seg.mv-nb-tipos{margin:8px var(--pad) 0}
#movil .mv-nb[data-nb="d"]{margin-top:20px}#movil .mv-nb[data-nb="d"] .seg.mv-nb-tipos{margin:0 var(--pad)}#movil .mv-nb[data-nb="d"] .nueva{margin-top:8px}
#movil .mv-nb [data-nb-pl][hidden]{display:none}
#movil .nueva-meta .chip.mv-nb-avno{color:var(--mute)}
#movil .chip .av{width:20px;height:20px;font-size:10px}
/* Tareas en tres partes (D-762, D-767), y el selector de Clientes, el mismo (D-780): a la derecha de cada fila, su hora, su día o «hace N días»; debajo, a todo el ancho, lo demás */
#movil .seg.mv-tkp{grid-auto-columns:auto}#movil .seg.mv-tkp button{padding:0 6px;white-space:nowrap}
#movil .seg.mv-tkp button::after{content:attr(data-t);display:block;height:0;overflow:hidden;visibility:hidden;font-weight:var(--w-on)}   /* lo que mide elegida: al cambiar de parte ninguna se mueve */
#movil .mv-nb+.mv-tks{margin-top:18px}
/* el título de Tareas y su filtro, en una línea (D-831): el título nunca se corta ni baja de línea, del mismo tamaño en las tres partes (el más largo, «Tareas de la semana», deja sitio a la pastilla
   a 375 px; tumbado, el de todos), y la pastilla se queda el hueco que sobra: un nombre largo acaba en «…». La fila mide lo mismo con ella y sin ella */
#movil .mv-tkt{display:flex;align-items:center;justify-content:space-between;gap:8px}
#movil .mv-tkt h1{flex:none;font-size:clamp(20px,6.4vw,28px);line-height:34px;white-space:nowrap}
#movil .mv-tfil{position:relative;flex:0 1 auto;min-width:0;display:inline-flex;align-items:center;gap:5px;height:34px;padding:0 12px 0 9px;border-radius:999px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2);font-size:14px;font-weight:600;color:var(--ink)}
#movil .mv-tfil::after{content:'';position:absolute;inset:-5px -2px}
#movil .mv-tfil:active{background:var(--bg-2)}
#movil .mv-tfil span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#movil .mv-tfil svg{flex:none;width:15px;height:15px;color:var(--mute)}
#movil .mv-tks .sec-h.roja .n{color:var(--red)}
#movil .mv-tx{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:12px;align-items:baseline}
#movil .mv-tx .tt{min-width:0;overflow-wrap:anywhere}#movil .mv-tx .tm{grid-column:1/-1}
#movil .mv-td{font-size:14px;font-weight:600;color:var(--ink);white-space:nowrap}#movil .mv-td.roja{color:var(--red)}
#movil .tarea.hecha .mv-tx .tt{color:var(--mute)}
#movil .tarea .tm .mv-tkt{display:inline-flex;align-items:center;gap:6px}
#movil .tarea.mv-1{min-height:52px;padding:15px 14px 13px}
#movil .tabs .tab{min-height:56px}
#movil .tabs .tab:active svg{transform:scale(.92)}
#movil .tabs .tab svg{transition:transform var(--d1) var(--ease)}
#movil .velo{opacity:0;transition:opacity .28s var(--ease)}
#movil .velo.on{opacity:1}
#movil .hoja{transform:translateY(105%);transition:transform .34s var(--ease-m);will-change:transform;touch-action:pan-y}
#movil .hoja.on{transform:none}
#movil .hoja .asa{touch-action:none;padding:8px 0;margin:-8px auto 4px;width:60px;height:21px;background:none;position:relative}
#movil .hoja .asa::after{content:'';position:absolute;left:11px;right:11px;top:8px;height:5px;border-radius:3px;background:var(--line-strong)}
#movil .hoja .pie{position:sticky;bottom:calc(-16px - var(--sa-b));margin:16px calc(-1 * var(--pad)) calc(-16px - var(--sa-b));padding:12px var(--pad) calc(16px + var(--sa-b));background:var(--panel);border-top:1px solid var(--line2)}
#movil .hoja .pie .botones{margin-top:0}
#movil .hoja textarea,#movil .hoja input[type=text]{width:100%;min-height:52px;padding:13px 14px;border-radius:14px;border:1px solid var(--line);background:var(--panel-2);color:var(--ink);font:16px/1.4 var(--font);outline:none;resize:none}
#movil .hoja textarea:focus,#movil .hoja input:focus{border-color:var(--acc);box-shadow:0 0 0 4px var(--ring)}
#movil .hoja .lbl{display:block;font-size:14px;font-weight:400;color:var(--ink-2);margin:14px 0 6px}
#movil .hoja .txt{font-size:16px;line-height:1.5;white-space:pre-line;color:var(--ink)}
#movil .hoja .txt .marca-x{color:var(--mute);text-decoration:line-through}
#movil .btn:disabled{opacity:.5}
#movil .btn:active:not(:disabled){transform:scale(.96)}
#movil .btn{transition:transform var(--d1) var(--ease),opacity var(--d1) var(--ease)}
/* every button sinks when pressed (D-1198); the rows, the switches and the tabs, as always */
#movil :is(.ib,.lnk,.chip,.seg button,.enviar,.back,button.nube,.casilla,.sd,.cd,.mal button,.mv-copia,.mv-tfil,.mv-ficha,.mv-cest,.mv-av-ch,.mv-av-hb,.mv-av-cb,.mv-tacc){transition:transform var(--d1) var(--ease)}#movil :is(.ib,.lnk,.chip,.seg button,.enviar,.back,button.nube,.casilla,.sd,.cd,.mal button,.mv-copia,.mv-tfil,.mv-ficha,.mv-cest,.mv-av-ch,.mv-av-hb,.mv-av-cb,.mv-tacc):active:not(:disabled){transform:scale(.96)}
@media (prefers-reduced-motion:reduce){#movil :is(.btn,.cifra,.mv-dosb button,.ib,.lnk,.chip,.seg button,.enviar,.back,button.nube,.casilla,.sd,.cd,.mal button,.mv-copia,.mv-tfil,.mv-ficha,.mv-cest,.mv-av-ch,.mv-av-hb,.mv-av-cb,.mv-tacc):active:not(:disabled){transform:none}}
#movil .estado-op:disabled{opacity:.55}
#movil .estado-op .porque{display:block;font-size:13px;color:var(--red);font-weight:400;text-wrap:balance}#movil .estado-op:disabled .es{padding:7px 0}   /* only an option with its reason (D-756): the others keep their 54 px */
#movil .toast{transform:translateY(12px);opacity:0;transition:transform .3s var(--ease),opacity .3s var(--ease);pointer-events:none}
#movil .toast.on{transform:none;opacity:1}
#movil .toast.sin-tabs{bottom:calc(20px + var(--sa-b))}#movil.teclado .toast,#movil.teclado .toast.sin-tabs{bottom:calc(var(--kb,0px) + 12px)}   /* con el teclado abierto (se queda tras crear, D-618), el aviso encima de él */
#movil .ver{position:fixed;inset:0;z-index:70;background:#000;display:flex;flex-direction:column;touch-action:pan-y}
#movil .ver .lam{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
#movil .ver img{max-width:100%;max-height:100%;object-fit:contain}
#movil .ver .vtop{position:absolute;left:0;right:0;top:0;z-index:2;padding:calc(var(--sa-t) + 8px) 8px 8px 16px;display:flex;align-items:center;gap:10px;color:#fff;background:linear-gradient(rgba(0,0,0,.55),transparent)}
#movil .ver .vtop .t{flex:1;font-size:15px;font-weight:600;text-shadow:0 1px 2px rgba(0,0,0,.4)}
#movil .ver .vtop .t span{display:block;font-weight:400;font-size:13px;opacity:.85}
#movil .ver .vtop .ib{color:#fff}
#movil .ver .barras{display:flex;gap:4px;padding:0 16px 8px;position:absolute;left:0;right:0;top:calc(var(--sa-t) + 4px);z-index:3}
#movil .ver .barras i{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,.35)}
#movil .ver .barras i.on{background:#fff}
#movil .ver .lado{position:absolute;top:20%;bottom:20%;width:34%;z-index:1}
#movil .ver .lado.i{left:0}#movil .ver .lado.d{right:0}
#movil .ver .vpie{position:absolute;left:0;right:0;bottom:0;z-index:2;padding:16px 16px calc(var(--sa-b) + 16px);color:#fff;font-size:14px;background:linear-gradient(transparent,rgba(0,0,0,.55))}
#movil .lugar{min-height:40vh;display:grid;place-items:center;color:var(--mute);font-size:15px}
#movil .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
#movil .rueda{height:170px;width:84px;overflow:hidden;position:relative;outline:none}
#movil .rueda:focus-visible{box-shadow:0 0 0 2px var(--focus);border-radius:10px}
/* D-799: la hora, con filas de 40: tres horas enteras y las de los bordes difuminadas (solo lo que gira: ni la banda ni el aro del foco) */
#movil .rueda-in{height:100%;overflow-y:auto;scroll-snap-type:y mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none;padding:65px 0;overscroll-behavior:contain;-webkit-mask-image:linear-gradient(to bottom,transparent,#000 26%,#000 74%,transparent);mask-image:linear-gradient(to bottom,transparent,#000 26%,#000 74%,transparent)}
#movil .rueda-in::-webkit-scrollbar{display:none}
#movil .rueda-in span{height:40px;display:grid;place-items:center;font-size:22px;font-weight:500;color:var(--ink);scroll-snap-align:center;opacity:calc(1 - var(--d,0) * .32);transform:scale(calc(1 - var(--d,0) * .08));font-variant-numeric:tabular-nums}
#movil .rueda-in span.sel{font-weight:800;font-size:25px}
#movil .ruedas .banda{pointer-events:none}
/* D-650: each wheel takes its half, up to the box's edge: what slides (.rueda-in) is as wide as its half, so a finger anywhere on the
   left moves the hours and on the right the minutes (it was only as wide as the digits, 29 px). The numbers stay where they were: each
   keeps its 84 px column at the inner edge of its half (the 4 px gap, now inside), and the focus ring still goes round that column */
#movil .ruedas{gap:0}
#movil .ruedas .rueda{flex:1 1 0;width:auto;min-width:0}
#movil .ruedas .rueda-in{align-self:stretch}
#movil .ruedas .rueda-in span{width:84px}
#movil .ruedas .rueda[data-rueda="h"] .rueda-in span{margin:0 4px 0 auto}
#movil .ruedas .rueda[data-rueda="m"] .rueda-in span{margin:0 auto 0 4px}
#movil .ruedas .rueda:focus-visible{box-shadow:none;border-radius:0}
#movil .ruedas .rueda:focus-visible::after{content:'';position:absolute;top:0;bottom:0;width:88px;border-radius:12px;box-shadow:inset 0 0 0 2px var(--focus);pointer-events:none}
#movil .ruedas .rueda[data-rueda="h"]:focus-visible::after{right:2px}
#movil .ruedas .rueda[data-rueda="m"]:focus-visible::after{left:2px}
/* D-800: el cliente, en una rueda (rueda.js, la pieza de Finanzas, que manda): aquí, solo su caja, su banda, sus colores y sus medidas. Sin difuminar: la
   pieza ya apaga lo que se aleja. --tope lo pone ella en cada nombre que no cabe: se encoge hasta --suelo y, si aún no cabe, va en dos líneas */
#movil .mv-rcd{padding:8px 8px 10px}
#movil .mv-rcli{--fila:40px;--ve:206px;--esq:12px;--tam:20px;--tam-sel:23px;--suelo:15.5px;position:relative;width:100%;max-width:560px;height:var(--ve);margin:0 auto;border-radius:16px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2);overflow:hidden}
#movil .mv-rcli-b{position:absolute;left:12px;right:12px;top:50%;height:calc(var(--fila) + 4px);margin-top:calc(var(--fila)/-2 - 2px);border-radius:var(--esq);background:var(--bg-2);pointer-events:none}
#movil .mv-rcli .rcol{position:relative;height:100%;padding:calc((var(--ve) - var(--fila))/2) 0;overflow:hidden scroll;scroll-snap-type:y mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none;overscroll-behavior:contain;-webkit-user-select:none;user-select:none;outline:none}
#movil .mv-rcli .rcol::-webkit-scrollbar{display:none}
#movil .mv-rcli .rcol:focus-visible{border-radius:16px;box-shadow:inset 0 0 0 2px var(--focus)}
#movil .mv-rcli .rcol>div{height:var(--fila);display:flex;align-items:center;justify-content:center;padding:0 20px;scroll-snap-align:center;font-size:min(var(--tam),var(--tope,100px));font-weight:500;line-height:1.2;color:var(--ink);will-change:transform}
#movil .mv-rcli .rcol .sel{font-size:min(var(--tam-sel),var(--tope,100px));font-weight:600}
#movil .mv-rcli .r-antes{flex:none;display:flex;margin-right:6px;font-style:normal}
#movil .mv-rcli [role="option"]>span{min-width:0;padding:0 4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#movil .mv-rcli .r-dos>span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;white-space:normal;overflow-wrap:anywhere;text-wrap:balance}
@media (max-height:560px){#movil .mv-rcli{--fila:34px;--ve:176px;--esq:10px;--tam:18px;--tam-sel:21px;--suelo:14px}}
#movil .sd{touch-action:manipulation;position:relative}
#movil .sd::after{content:'';position:absolute;inset:-2px}
#movil .sd:disabled{color:var(--line-strong);cursor:default}
#movil .sd.otro{visibility:visible;color:var(--faint)}
#movil .cd .p i.f,#movil .leyenda i.f{background:#D9876F}#movil .cd .p i.c,#movil .leyenda i.c{background:#9A7BAA}#movil .cd .p i.r,#movil .leyenda i.r{background:#6E9A76}#movil .cd .p i.co,#movil .leyenda i.co{background:#3F7A4C}#movil .cd .p i.h,#movil .leyenda i.h{background:var(--story)}   /* los colores de la v3 por tipo */
#movil .hoja .lnk{min-height:var(--tap);padding:0 12px;display:inline-flex;align-items:center;color:var(--acc-ink);font-weight:400}
@media (max-height:700px){#movil .sd{height:36px;width:36px}#movil .ruedas,#movil .rueda{height:130px}#movil .rueda-in{padding:52px 0;-webkit-mask-image:none;mask-image:none}#movil .rueda-in span{height:26px;font-size:19px}#movil .rueda-in span.sel{font-size:21px}#movil .ruedas .banda{height:30px;margin-top:-15px;border-radius:10px}#movil .ruedas .dos{font-size:23px}}
#movil .hoja{bottom:var(--kb,0px);max-height:calc(100dvh - var(--kb,0px) - var(--sa-t) - 8px)}
#movil .hoja:has(.pie){scroll-padding-bottom:110px}
#movil.teclado .hoja{padding-bottom:16px}#movil.teclado .hoja .pie{bottom:-16px;margin-bottom:-16px;padding-bottom:16px}
#movil .tarea .tm .cn>span:last-child,#movil .campo .v.vista{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#movil .tarea .tm .cn{display:inline-flex}
#movil .tarea .tm .mv-trab>svg{flex:none}
/* de quién es una tarea (D-862, D-863): «¿Personal o trabajo?», «Personal» | «Trabajo» sobre la rueda, los elegidos en burbujas y su marca. La marca no ocupa sitio (su margen lo devuelve):
   el nombre no se mueve al marcarlo, y su hueco está reservado en todas las filas, así que rueda.js ya mide los nombres sin él. Las burbujas, en una línea que se desliza: con una más, la rueda no se mueve bajo el dedo */
#movil .mv-dosb{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0 4px}
#movil .mv-dosb button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:92px;padding:16px 8px;border-radius:16px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line);font-size:17px;font-weight:600;color:var(--ink);touch-action:manipulation;transition:transform var(--d1) var(--ease)}
#movil .mv-dosb button:active{transform:scale(.96)}
#movil .mv-dosb svg{width:24px;height:24px}
#movil .mv-dq .seg{margin:0}#movil .mv-hueco{visibility:hidden}
#movil .mv-dq .seg button{display:flex;align-items:center;justify-content:center;gap:7px}
#movil .mv-dq .seg svg{flex:none;width:18px;height:18px}
#movil .mv-burb{display:flex;align-items:center;gap:6px;height:48px;overflow:auto hidden;scrollbar-width:none;overscroll-behavior-x:contain}
#movil .mv-burb::-webkit-scrollbar{display:none}
#movil .mv-bu{flex:none;display:inline-flex;align-items:center;gap:7px;max-width:72%;height:32px;padding:0 12px 0 5px;border-radius:999px;background:var(--bg-2);box-shadow:inset 0 0 0 1px var(--line);font-size:14.5px;font-weight:600;color:var(--ink)}
#movil .mv-bu>span:last-child,#movil .nueva-meta .chip>span:last-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#movil .mv-bu0{font-size:14px;color:var(--mute)}
#movil .nueva-meta .chip{max-width:100%}
#movil .mv-cper{flex:none;display:inline-grid;place-items:center;width:22px;height:22px}#movil .mv-cper svg{width:19px;height:19px}
#movil .mv-rcli.mv-vs .rcol>div{padding:0 36px}
#movil .mv-rcli .mv-on::after{content:'';flex:none;width:20px;height:20px;margin:0 -22px 0 2px;border-radius:50%;background:var(--acc) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 6 9 17l-5-5'/%3E%3C/svg%3E") center/12px no-repeat}
#movil .sd.hoyd:not(.sel){box-shadow:inset 0 0 0 1.5px var(--line-strong)}
#movil .selcal-pie{display:flex;justify-content:space-between;padding:4px 6px 0}
#movil .estado-op .av{flex:none}
#movil .cuenta .sobra{color:var(--red);font-weight:400}
#movil .estado-op.on,#movil .estado-op.on .es{font-weight:var(--w-on)}
/* revisiones del lote B */
#movil .top.sin-t .top-in{grid-template-columns:auto 1fr auto}#movil .top.sin-t .nube{max-width:none}
#movil .top:has(.back) .nube:has(.q) :is(.num,.qp){display:none}#movil .top:has(.back) .nube{gap:4px;min-width:44px;justify-content:center}
#movil .hoja .lbl.mv-subh{display:flex;justify-content:space-between;align-items:baseline}
#movil .mv-subs{background:var(--panel-2);border-radius:16px;box-shadow:inset 0 0 0 1px var(--line2);padding:0 4px 0 14px}
#movil .mv-sub{align-items:flex-start}#movil .mv-sub:last-child{border-bottom:0}
#movil .mv-sub .casilla{position:relative;margin-top:9px}#movil .mv-sub .casilla::after{content:'';position:absolute;inset:-9px}
#movil .mv-sub .mv-subx{margin-top:0}
#movil .hoja .mv-sub textarea{flex:1;min-width:0;min-height:var(--tap) !important;height:auto;border:0 !important;border-radius:0;background:none !important;padding:11px 0 !important;box-shadow:none !important;font:16px/1.35 var(--font);color:var(--ink);overflow:hidden;resize:none}
#movil .hoja .mv-sub.hecha :is(input,textarea){color:var(--mute);text-decoration:line-through}
#movil .hoja textarea[data-ed="detalles"]{max-height:40vh;overflow-y:auto}
#movil .ty.ses{background:var(--ty-ses);color:var(--ty-ses-ink)}
#movil .mv-sap-b .oj{color:var(--mute)}
#movil .mv-sap-h.con-ed{position:relative;padding-right:44px}   /* «Editar» a la izquierda de la flecha, en la fila del título (D-451) */
#movil .mv-sap-h.con-ed .mv-sap-b .chev{position:absolute;right:0;top:50%;box-sizing:content-box;padding:12px 6px 12px 18px;margin:-22px 0 0}   /* the arrow where it always is, with its 44 px to fold */
#movil .mv-sap-h.con-ed .mv-sap-b .chev{transform:none}#movil .mv-sap-h.con-ed .mv-sap-b .chev svg{transform:rotate(180deg)}   /* open: only its icon turns, its box stays where it is */
#movil .mv-sap-h.con-ed .mv-sap-e{padding-right:6px}
#movil .mv-mk{flex:none;display:inline-grid;place-items:center;width:18px;height:18px;margin:3px 2px 0 4px;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--line);color:var(--on-acc)}
#movil .mv-mk.on{background:var(--acc);box-shadow:none}#movil .mv-mk svg{width:11px;height:11px}
#movil .mv-scl .nm{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#movil .mv-mat h3{margin:20px 0 8px}#movil .mv-mat h3:first-of-type{margin-top:12px}
#movil .mv-ficha .hj svg{width:15px;height:15px}
#movil .hoja :is([data-ed-abre="cliente"],[data-ct-abre="cliente"]) .v>span:last-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#movil .mv-pubs b{font-weight:400;color:var(--ink-2)}
#movil .mv-desp .selcal{background:none;box-shadow:none;padding:0 2px 6px}
#movil .hoja .pie .mv-desc-t{margin:0 0 10px;font-size:15px;font-weight:400;color:var(--ink);text-align:center}
#movil .btn.mv-desc{background:var(--red-soft);color:var(--red)}
@media (prefers-reduced-motion:reduce){#movil .mono-w .mono-ll{transition:none}#movil .mv-gira{animation:none;border-color:var(--acc)}#movil .mv-sw i,#movil .mv-sw i::after{transition:none}#movil .hoja,#movil .velo,#movil .toast,#movil .mi,#movil .puntos i,#movil .campo .chev{transition:opacity .2s linear}#movil .hoja{transform:none;opacity:0}#movil .hoja.on{opacity:1}#movil .gira{animation:none}}
#movil .car .lam{aspect-ratio:var(--r,.8)}
@media (orientation:landscape) and (max-height:500px){#movil .car .lam{aspect-ratio:auto;height:70vh}#movil .car .lam img{object-fit:contain}#movil .hoja{max-height:calc(100dvh - 8px)}
  #movil .car,#movil .car .lam{background:var(--bg)}#movil .car{margin-left:calc(-1 * var(--sa-l));margin-right:calc(-1 * var(--sa-r))}#movil .car .cnt{right:max(12px,calc(50% - 35vh * var(--r,.8) + 12px))}
  #movil .tabs-in{height:44px}#movil .tabs .tab{min-height:44px;flex-direction:row;gap:6px;font-size:13px}#movil .tabs .tab .badge{position:static;margin:-12px 0 0 -2px}#movil .tab svg{width:21px;height:21px}#movil .main{padding-bottom:calc(60px + var(--sa-b))}
  #movil .titulo h1,#movil .mesnav h1{font-size:24px}#movil .toast{bottom:calc(56px + var(--sa-b))}}
#movil .main{padding-left:var(--sa-l);padding-right:var(--sa-r)}
#movil .top-in{padding-left:calc(8px + var(--sa-l));padding-right:calc(8px + var(--sa-r))}
#movil .tabs-in{padding-left:var(--sa-l);padding-right:var(--sa-r)}
#movil .hoja{padding-left:calc(var(--pad) + var(--sa-l));padding-right:calc(var(--pad) + var(--sa-r))}
#movil .hoja .pie{margin-left:calc(-1 * (var(--pad) + var(--sa-l)));margin-right:calc(-1 * (var(--pad) + var(--sa-r)));padding-left:calc(var(--pad) + var(--sa-l));padding-right:calc(var(--pad) + var(--sa-r))}
#movil .hoja .selcal,#movil .hoja .ruedas{max-width:560px;margin-left:auto;margin-right:auto}
#movil .toast{left:calc(var(--pad) + var(--sa-l));right:calc(var(--pad) + var(--sa-r))}
#movil .ver .vtop{padding-left:calc(16px + var(--sa-l));padding-right:calc(8px + var(--sa-r))}
#movil .ver .barras,#movil .ver .vpie{padding-left:calc(16px + var(--sa-l));padding-right:calc(16px + var(--sa-r))}
#movil .cap-t,#movil .op p,#movil .hoja .txt,#movil .decision{max-width:68ch}
#movil .msg{max-width:min(88%,68ch)}
#movil .editor{max-width:calc(68ch + 2 * var(--pad))}
/* el teclado (D-286): la hoja sigue al visualViewport (--vvh su alto, --kb lo que tapa el teclado, con lo que iOS desplazó la vista); las hojas donde se
   escribe (una nota, una tarea, el texto de una sesión) van de arriba abajo, así el teclado no las mueve: con él, de arriba a encima */
#movil .hoja{max-height:calc(var(--vvh,100dvh) - var(--sa-t) - 8px)}
#movil .hoja.mv-grande{display:flex;flex-direction:column;height:calc(var(--vvh,100dvh) - var(--sa-t) - 8px)}
#movil .hoja.mv-grande>*{flex-shrink:0}
#movil .hoja.mv-grande>.pie{margin-top:auto}
#movil .hoja.mv-grande>:has(+ .pie){margin-bottom:16px}
@media (orientation:landscape) and (max-height:500px){#movil .hoja{max-height:calc(var(--vvh,100dvh) - 8px)}#movil .hoja.mv-grande{height:calc(var(--vvh,100dvh) - 8px)}}
#movil .velo{touch-action:none}
/* escribir con el campo del ordenador (escritura.js; su hoja de estilo va bajo #mesa: lección 244) */
#movil .mv-cedw{position:relative;isolation:isolate}#movil .hoja .pie{z-index:2}   /* las marcas dibujadas, dentro de su campo: al deslizar, «Cancelar · Guardar» las tapa (D-286, probado en el iPhone) */
#movil .mv-ced{display:block;width:100%;min-height:52px;padding:13px 14px;border-radius:14px;border:1px solid var(--line);background:var(--panel-2);color:var(--ink);font:16px/1.5 var(--font);white-space:pre-wrap;overflow-wrap:anywhere;outline:none;caret-color:var(--acc);-webkit-user-select:text;user-select:text;cursor:text}
#movil .mv-ced:focus{border-color:var(--acc);box-shadow:0 0 0 4px var(--ring)}
#movil .mv-ced[data-ed="txt"]{min-height:160px}
#movil .mv-ced[data-sc]{min-height:200px}
#movil .mv-ced:empty::before{content:attr(data-ph);color:var(--mute);pointer-events:none}
#movil .mv-ced[aria-disabled="true"]{color:var(--mute);cursor:default}
#movil ::highlight(pp-em){color:transparent}
#movil ::highlight(pp-en){color:var(--acc-ink)}
#movil ::highlight(pp-es){color:transparent}
#movil ::highlight(pp-eh){color:var(--mute);text-decoration:line-through}
#movil ::highlight(pp-ea){color:var(--acc-ink);text-decoration:underline}
#movil .pp-ecapa{position:absolute;left:0;top:0;width:0;height:0;overflow:visible;pointer-events:none;z-index:1}
#movil .pp-ecm{position:absolute;pointer-events:none}
#movil .pp-ecm.gris{background:var(--pp-efondo,var(--panel-2));opacity:.45}
#movil .pp-ecm.vi::before{content:'';position:absolute;left:50%;top:50%;width:.3em;height:.3em;margin:-.15em 0 0 -.15em;border-radius:50%;background:var(--acc-ink)}
#movil .pp-ecm.se::before{content:'';position:absolute;left:0;right:0;top:50%;height:1px;background:var(--line-strong)}
#movil .pp-ecm.se.on::before{height:2px;margin-top:-.5px;background:var(--acc-ink)}
#movil .pp-ecm.pp-ecur{width:2px;border-radius:1px;background:var(--acc-ink);animation:mv-ecur 1.06s steps(1) infinite}
@keyframes mv-ecur{50%{opacity:0}}
@media (prefers-reduced-motion:reduce){#movil .pp-ecm.pp-ecur{animation:none}}
#movil [contenteditable][data-es-barra]{caret-color:transparent}
#movil .pp-ecm.ca{pointer-events:auto;cursor:pointer}
#movil .pp-ecm.ca::before{content:'';position:absolute;right:-.02em;top:50%;width:.8em;height:.8em;margin:-.4em 0 0;box-sizing:border-box;border-radius:50%;box-shadow:inset 0 0 0 1.5px currentColor;opacity:.75}
#movil .pp-ecm.ca.on::before{background:var(--acc);box-shadow:none;opacity:1}
#movil .pp-ecm.ca.on::after{content:'';position:absolute;right:.1em;top:50%;width:.56em;height:.56em;margin:-.28em 0 0;background:var(--on-acc);-webkit-mask:var(--i-check) center/100% no-repeat;mask:var(--i-check) center/100% no-repeat}
/* el menú «/» del iPhone: lo que se puede tocar, de 48 px, sin las teclas del ordenador */
#movil .pp-sm{position:fixed;z-index:70;display:flex;flex-direction:column;width:288px;max-width:calc(100vw - 16px);padding:6px;background:var(--panel-2);border:1px solid var(--line2);border-radius:16px;box-shadow:var(--shadow-lg);animation:mv-smin .18s var(--ease)}
#movil .pp-sm.arriba{animation-name:mv-smup}
@keyframes mv-smin{from{opacity:0;transform:translateY(-3px)}}@keyframes mv-smup{from{opacity:0;transform:translateY(3px)}}
#movil .pp-sm[hidden]{display:none}
#movil .pp-smg{display:flex;flex-direction:column;gap:1px}
#movil .pp-sm hr{margin:5px 8px;border:0;border-top:1px solid var(--line)}
#movil .pp-sm .pp-smo{display:flex;align-items:center;gap:12px;width:100%;min-height:48px;padding:6px 8px;border-radius:12px;text-align:left}
#movil .pp-sm .pp-smo.act,#movil .pp-sm .pp-smo:active{background:var(--bg-2)}
#movil .pp-smi{flex:none;display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:10px;background:var(--bg-2);color:var(--ink-2)}
#movil .pp-smo.act .pp-smi{background:var(--panel)}
#movil .pp-smi svg{width:18px;height:18px;stroke-width:1.75}
#movil .pp-smt{display:flex;flex-direction:column;min-width:0;line-height:1.3}
#movil .pp-smt b{font-size:16px;font-weight:400;color:var(--ink)}
#movil .pp-smm{font-weight:400;color:var(--mute)}
#movil .pp-smt>span{font-size:14px;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#movil .pp-smp{display:none}
@media (prefers-reduced-motion:reduce){#movil .pp-sm{animation:none}}
/* a sporadic client's page (D-386): its title with «+ Nuevo», the groups of its agenda, «Hechas · N», its totals and invoices */
#movil .titulo.mv-et{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}#movil .titulo.mv-et .mv-nuevo{margin-top:-4px}
#movil .titulo.mv-et>div{min-width:0}#movil .titulo.mv-et h1{overflow-wrap:anywhere}
#movil .mv-nuevo{flex:none;display:inline-flex;align-items:center;gap:6px;min-height:var(--tap);padding:0 2px;color:var(--acc-ink);font-size:16px;font-weight:400}
#movil .mv-nuevo svg{width:18px;height:18px}#movil .mv-nuevo:disabled{color:var(--mute)}
#movil .mv-esg{margin:14px var(--pad) 8px;font-size:14px;font-weight:800;color:var(--mute);letter-spacing:-.02em}#movil .sec-h+.mv-esg{margin-top:0}
#movil .mv-esg .num{font-weight:400;margin-left:4px}
#movil .mv-hechas{display:flex;align-items:center;gap:6px;min-height:var(--tap);margin:10px var(--pad) 0;padding:0 2px;font-size:15px;font-weight:400;color:var(--mute)}
#movil .mv-hechas svg{width:16px;height:16px}#movil .mv-hechas .num{font-weight:400}#movil .mv-hechas+.lista{margin-top:4px}
#movil .mv-tot{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 var(--pad) 10px}
#movil .mv-tot>div{padding:12px 14px;border-radius:14px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2)}
#movil .mv-tot span{display:block;font-size:13px;color:var(--mute)}#movil .mv-tot b{display:block;margin-top:2px;font-size:19px;font-weight:800;letter-spacing:-.02em}
#movil .mv-tot .pend b{color:var(--acc-ink)}
#movil .fila.mv-fac{min-height:56px;padding:10px 14px}#movil .lista .fila.mv-fac+.fila.mv-fac::before{left:14px}
/* una campaña (D-394): su línea, sus fechas, sus entregables, su brief, sus acciones y creadores, sus números */
#movil .mv-cl{margin:18px var(--pad) 0}#movil .mv-cl .ft.ico{background:var(--acc-soft);color:var(--acc-ink)}#movil .mv-cl .ft.ico span{width:22px;height:22px}
#movil .mv-csh h2{display:flex;align-items:baseline;gap:0}#movil .mv-csh .oj{display:inline-grid;align-self:center;margin-left:8px;color:var(--mute)}#movil .mv-csh .oj svg{width:17px;height:17px}
#movil .mv-cf-hoy{display:flex;align-items:center;gap:8px;padding:12px 14px 6px;font-size:13px;color:var(--acc-ink)}#movil .mv-cf-hoy b{font-weight:400}#movil .mv-cf-hoy i{flex:1;border-top:1px dashed currentColor;opacity:.55}
#movil .mv-cf-r{position:relative;display:flex;align-items:center;gap:10px;width:100%;min-height:48px;padding:4px 12px 4px 14px;text-align:left;font-size:16px}
#movil .mv-cf-r+.mv-cf-r::before{content:'';position:absolute;left:14px;right:0;top:0;height:1px;background:var(--sep)}
#movil .mv-cf-d{flex:none;width:84px;color:var(--mute);font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}@media (max-width:389px){#movil .mv-cf-d{width:76px}#movil .mv-cf-r{gap:8px}}#movil .mv-cn .mv-barra{background:var(--line)}
#movil .mv-cf-i{flex:none;width:18px;height:18px;color:var(--mute)}#movil .mv-cf-r.h .mv-cf-i{color:var(--acc-ink)}#movil .mv-cf-i svg{width:18px;height:18px;display:block}
#movil .mv-cf-t{flex:1;min-width:0;display:flex;align-items:baseline;gap:5px}#movil .mv-cf-n{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#movil .mv-cf-t b{font-weight:400}#movil .mv-cf-s{flex:none;color:var(--mute);font-size:14px;white-space:nowrap}
#movil .mv-cf-r .chev{flex:none;width:18px;height:18px;color:var(--faint)}
#movil .mv-cmas{position:relative;display:flex;align-items:center;width:100%;min-height:var(--tap);padding:0 14px;text-align:left;color:var(--acc-ink);font-size:15px;font-weight:400}
#movil .lista>*+.mv-cmas::before,#movil .lista>*+.mv-ci::before{content:'';position:absolute;left:14px;right:0;top:0;height:1px;background:var(--sep)}
#movil .mv-ci{position:relative;margin:0;padding:12px 14px;font-size:14px;color:var(--mute);overflow-wrap:anywhere}
#movil .mv-cg{position:relative;margin:0;padding:12px 14px 0;font-size:14px;color:var(--mute)}#movil .mv-cg b{color:var(--ink);font-weight:400}
#movil .mv-cg+.tarea::before{display:none}#movil .tarea+.mv-cg::before{content:'';position:absolute;left:14px;right:0;top:0;height:1px;background:var(--sep)}
#movil .casilla.mv-cc{border-radius:50%}#movil .tarea .casilla.mv-cc.on{background:var(--ink);box-shadow:none;color:var(--on-ink)}#movil .tarea .casilla.mv-cc.on svg{opacity:1}
#movil .mv-ce.hecha .tt{color:var(--mute)}#movil button.mv-ce{color:inherit}
#movil .mv-ctb{flex:none;width:26px;height:26px;display:grid;place-items:center;color:var(--mute);margin-top:-2px}#movil .mv-ctb svg{width:18px;height:18px}
#movil .mv-cp{flex:none;align-self:center;padding:3px 8px;border-radius:7px;background:var(--chg-soft);color:var(--chg);font-size:12px;font-weight:400;white-space:nowrap}#movil .mv-cp.no{background:var(--red-soft);color:var(--red)}
#movil .mv-cfeed{margin-top:10px}
#movil .hoja[data-cmp-mas] .lista,#movil .hoja[data-cmp-mas] .mv-esg{margin-left:0;margin-right:0}   /* in its sheet, the list goes to the sheet's edge */
#movil .mv-pq.mv-cq .mv-pqb .tm{color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#movil .mv-ck{flex:none;width:26px;height:26px;display:grid;place-items:center;color:var(--ok);margin-top:-2px}#movil .mv-ck svg{width:18px;height:18px}#movil .mv-ca.hecha .mv-ck{color:var(--mute)}#movil .mv-ca.hecha .tt{color:var(--mute);text-decoration:line-through}
#movil .mv-ck2{padding-left:14px}#movil .tarea.mv-ck2+.tarea.mv-ck2::before{left:14px}#movil .mv-ck2 .tt{font-weight:400}
#movil .mv-cn{position:relative;padding:14px 14px 12px}#movil .lista>*+.mv-cn::before,#movil .lista>*+.mv-cna::before{content:'';position:absolute;left:14px;right:0;top:0;height:1px;background:var(--sep)}
#movil .mv-cnv{display:flex;align-items:baseline;flex-wrap:wrap;gap:0 6px;margin:0 0 8px;font-size:15px;color:var(--mute)}#movil .mv-cnv b{font-size:26px;font-weight:800;letter-spacing:-.04em;color:var(--dato)}#movil .mv-cnv b.acc{color:var(--acc-ink)}
#movil .mv-cnv .oj,#movil .mv-cna .oj{display:inline-grid;align-self:center;color:var(--mute)}#movil .mv-cnv .oj svg,#movil .mv-cna .oj svg{width:16px;height:16px}
#movil .mv-barra.ink i{background:var(--ink)}
#movil .mv-cna{position:relative;display:flex;align-items:center;gap:6px;margin:0;padding:12px 14px;font-size:14px;color:var(--mute)}
#movil .mv-cnp{margin:2px 0 0;font-size:14px;color:var(--mute)}#movil .mv-cnp .acc{color:var(--acc-ink);font-weight:400}#movil .mv-cnp .pend{color:var(--chg);font-weight:400}#movil .mv-cnp .roja{color:var(--red);font-weight:400}
/* lo que se cambia desde el iPhone (D-423 a D-426): el «+» y el ojo de cada apartado, las filas que se tocan y se deslizan, sus hojas,
   los bloques de «Clientes» con su campaña y su cobro, los cobros por cobrar y la casilla de una entrega */
#movil .mv-csh{align-items:center}#movil .mv-csb{flex:none;display:flex;align-items:center;gap:8px;margin:-10px -10px -10px 0}
#movil .mv-cadd{color:var(--acc-ink)}#movil .mv-cadd svg{width:22px;height:22px}#movil .mv-cadd:disabled{color:var(--mute);opacity:.5}
#movil .mv-cojo{color:var(--mute)}#movil .mv-cojo.on{color:var(--ink-2)}#movil .mv-cojo svg{width:21px;height:21px}#movil .mv-cojo:disabled{opacity:.5}
#movil .mv-ctit{cursor:pointer;border-radius:8px;-webkit-tap-highlight-color:transparent}#movil .mv-ctit:active{background:var(--bg-2)}#movil .mv-ctit:focus-visible{outline:2px solid var(--focus);outline-offset:3px}
#movil .mv-cld{cursor:pointer;touch-action:manipulation}#movil .mv-cld:active{background:var(--bg-2)}
#movil .mv-ca.idea .mv-ck{color:var(--mute)}
#movil .mv-dzw>.mv-cf-r{transform:translateX(var(--dx,0px));transition:transform var(--d-m) var(--ease-m)}#movil .mv-dzw.dz-mueve>.mv-cf-r{transition:none}
@media (prefers-reduced-motion:reduce){#movil .mv-dzw>.mv-cf-r{transition:none}}
#movil .mv-cf .mv-dzw+.mv-cf-r::before,#movil .mv-cf .mv-cf-r+.mv-dzw::before,#movil .mv-cf .mv-dzw+.mv-dzw::before,#movil .mv-dzw.k14+.mv-dzw.k14::before,#movil .mv-dzw.k14+.tarea::before,#movil .tarea+.mv-dzw.k14::before{left:14px}
#movil .mv-cf .mv-dzw+.mv-cf-r::before,#movil .mv-cf .mv-cf-r+.mv-dzw::before{content:'';position:absolute;right:0;top:0;height:1px;background:var(--sep);z-index:1;pointer-events:none}
#movil .mv-cg+.mv-dzw::before{display:none}#movil .mv-cf .mv-cf-r+.tarea.mv-nueva::before,#movil .mv-cf .mv-dzw+.tarea.mv-nueva::before{content:'';position:absolute;left:14px;right:0;top:0;height:1px;background:var(--sep)}#movil .mv-dzw+.mv-cg::before{content:'';position:absolute;left:14px;right:0;top:0;height:1px;background:var(--sep)}
#movil .mv-cxch{display:flex;flex-wrap:wrap;gap:8px;margin:2px 0 4px}
#movil .hoja .grupo.mv-cxg{margin:14px 0 0}   /* a sheet's group goes without margin (.hoja .grupo): this one, under its field */
#movil .seg.mv-cxseg{margin:4px 0 10px}
#movil .mv-cxn{display:flex;align-items:center;justify-content:center;gap:16px;padding:6px 0 4px}#movil .mv-cxn b{min-width:96px;text-align:center;font-size:22px;font-weight:800;letter-spacing:-.04em;color:var(--dato)}
#movil .mv-cxn .ib,#movil .mv-cxn2 .ib,#movil .mv-cxl .ib{border-radius:50%;background:var(--panel);box-shadow:inset 0 0 0 1px var(--line2);color:var(--ink)}#movil .mv-cxn2 .ib:disabled,#movil .mv-cxl .ib:disabled{color:var(--mute);opacity:.5}
#movil .mv-cxn .ib svg,#movil .mv-cxn2 .ib svg,#movil .mv-cxl .ib svg{width:20px;height:20px}#movil .hoja .mv-cxl .ib{background:var(--panel-2)}   /* on the sheet, not its colour */
#movil .mv-cxn2{flex:none;display:flex;gap:6px;margin-left:auto}#movil .campo .v+.mv-cxn2{margin-left:8px}
#movil .campo .k.mv-cxk{width:auto;flex:1;color:var(--ink)}
#movil .mv-cxl{display:flex;align-items:center;justify-content:center;gap:16px;margin:10px 0 6px}
#movil .hoja .mv-cxl input[type=text]{width:150px;text-align:center;font-size:40px;font-weight:800;letter-spacing:-.04em;min-height:64px;color:var(--dato)}
#movil .mv-cxld{text-align:center}
#movil .hoja .lnk.mv-cxdel{display:flex;margin:14px auto 0;padding:0 12px;color:var(--acc-ink);font-weight:400}#movil .hoja .lnk.mv-cxdel:disabled{color:var(--mute)}
#movil .mv-clw{border-radius:18px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2);overflow:hidden}
/* a client's card in «Clientes» slides (D-643): its button in the card's corners; open, the card meets it square */
#movil .mv-dzw.mv-dzc{border-radius:18px}#movil .mv-dzc>.cli:focus-visible{outline-offset:-2px}#movil .clis>.mv-dzw.mv-dzc::before{display:none}
#movil .mv-dzw.mv-dzc>.cli,#movil .mv-dzw.mv-dzc>.mv-clw{transform:translateX(var(--dx,0px));transition:transform var(--d-m) var(--ease-m)}
#movil .mv-dzw.mv-dzc.dz-mueve>.cli,#movil .mv-dzw.mv-dzc.dz-mueve>.mv-clw{transition:none}
#movil .mv-dzw.mv-dzc.dz-on>.cli,#movil .mv-dzw.mv-dzc.dz-on>.mv-clw{border-top-right-radius:0;border-bottom-right-radius:0}
@media (prefers-reduced-motion:reduce){#movil .mv-dzw.mv-dzc>.cli,#movil .mv-dzw.mv-dzc>.mv-clw{transition:none}}
#movil .mv-clw>.cli{background:none;box-shadow:none;border-radius:0}#movil .mv-clw :focus-visible{outline-offset:-2px}
#movil .mv-clx{display:grid;grid-template-columns:minmax(0,1fr);margin:0 14px;border-top:1px solid var(--sep)}   /* a long name is cut, never out of its block */
#movil .mv-clc{display:flex;align-items:center;gap:8px;min-height:var(--tap);text-align:left;font-size:14px;color:var(--mute);touch-action:manipulation}
#movil .mv-clc+.mv-clc{border-top:1px solid var(--sep)}
#movil .mv-clc svg{flex:none;width:16px;height:16px}
#movil .mv-clc>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#movil .mv-clc{color:var(--ink)}#movil .mv-clc svg{color:var(--acc-ink)}#movil .mv-clc .m{color:var(--mute)}
/* «Inicio» (D-778): a row per client, what asks for it under its name; at the right its other reasons or, up to date, its day */
#movil .seg+.mv-in,#movil .mv-inco+.mv-in{margin-top:18px}
#movil .fila.mv-inf{gap:10px;min-height:56px;padding:9px 10px 9px 12px}#movil .fila.mv-inf+.fila.mv-inf::before{left:54px}
#movil .mv-inf:disabled{pointer-events:none}   /* it opens nothing: it doesn't light up either */
#movil .fila.mv-inf:focus-visible{outline-offset:-3px}   /* inside: the list cuts what sticks out */
#movil .mv-inf .av{width:32px;height:32px;font-size:13px}#movil .mv-int{flex:1;min-width:0}
#movil .mv-inh{display:flex;align-items:flex-start;gap:7px}
#movil .mv-inn{min-width:0;font-size:16px;font-weight:800;line-height:1.25;letter-spacing:-.02em;color:var(--ink);overflow-wrap:anywhere}
#movil .mv-intg{flex:none;margin-top:1px;padding:1px 7px;border-radius:6px;background:var(--bg-3);font-size:12px;font-weight:600;line-height:1.35;color:var(--ink-2);white-space:nowrap}
#movil .mv-inm{display:flex;align-items:flex-start;gap:6px;margin-top:1px;font-size:13.5px;line-height:1.35;color:var(--ink-2)}
#movil .mv-inm.pide{color:var(--acc-ink)}#movil .mv-inm.tarde{color:var(--red)}#movil .mv-inf:active .mv-inm.pide{color:color-mix(in srgb,var(--acc-ink) 70%,var(--ink))}
#movil .mv-inm>svg{flex:none;width:15px;height:15px;margin-top:1.5px}#movil .mv-inm>span{min-width:0;overflow-wrap:anywhere;text-wrap:pretty}
#movil .mv-inm>.mv-inx{display:flex}#movil .mv-inz{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#movil .mv-inc{flex:none;white-space:pre}   /* a long title is cut, never how long ago; without it, two lines */
#movil .mv-inm>.mv-inl{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
#movil .mv-ino{flex:none;display:flex;gap:6px;color:var(--mute)}#movil .mv-ino svg{display:block;width:16px;height:16px}#movil .mv-ino .tarde{color:var(--red)}
#movil .mv-ind{flex:none;font-size:13.5px;color:var(--ink-2);white-space:nowrap}#movil .mv-inf .chev,#movil .mv-inf .chev svg{width:16px;height:16px}
#movil .mv-inco{display:flex;align-items:center;gap:8px;margin:18px var(--pad) 0;font-size:14px;color:var(--mute)}#movil .mv-inco svg{flex:none;width:16px;height:16px}
/* a monthly client's card (D-946): its pieces and their look, the core's (tarjetaCSS) */
#movil .clis .tj-b{padding:12px 12px 13px}#movil .mv-clw .tj-b{padding-bottom:11px}#movil .mv-clw .mv-clx.tj-x2{margin:0 12px}
#movil .cli.clf{padding:13px 12px 14px}#movil .clf .av{width:40px;height:40px;font-size:14px}#movil .clf-b:focus-visible{outline:none}#movil .clf:has(.clf-b:focus-visible){outline:2px solid var(--focus);outline-offset:-2px;border-radius:18px}
#movil :is(.clf-b,.clf-c){position:relative}#movil .clf-b::after{content:'';position:absolute;inset:-10px 0 -14px}#movil .clf-c::after{content:'';position:absolute;inset:-9px -10px}#movil .clf-cr::after{inset:-14px -12px}#movil :is(button.clf-c,.clf-cr):active{opacity:.6}
#movil .tj-h .av{width:32px;height:32px;font-size:13px}
/* a sporadic client's card (D-786): its two boxes, the core's (tarjetaCSS) */
#movil .tje-g{margin-top:22px}#movil .tje .tj-b{padding-bottom:12px}#movil .tje-b,#movil .tje-m{min-height:52px}#movil .tje-m{padding-left:11px;padding-right:11px}#movil .tje-k{width:22px;height:22px}#movil .tje-k svg{width:15px;height:15px}
#movil .tje-x>b{font-size:15px}#movil .tje-s{font-size:13px}#movil :is(.tje-b,.tje-m):active:not(:disabled){background:color-mix(in srgb,var(--panel) 60%,transparent)}#movil :is(.tje-b,.tje-m):disabled:not([aria-busy]){opacity:.55}
#movil .tje .mv-clx.tj-x2:first-child{border-top:0}
#movil .mv-sen .casilla{margin:0 -2px 0 0}#movil .mv-sen .casilla.on{background:var(--ok);box-shadow:none;color:var(--panel-2)}#movil .mv-sen .casilla.on svg{opacity:1}#movil .campo .por.roja{color:var(--red)}
#movil .mv-cbf{display:grid;gap:2px;margin-top:10px;padding:14px;border-radius:14px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2)}
#movil .mv-cbf .t1{font-size:16px;color:var(--ink)}#movil .mv-cbf .t2{font-size:14px;color:var(--mute)}#movil .mv-cbf .roja{color:var(--red)}#movil .mv-cbf .acc{color:var(--acc-ink)}
#movil .hoja .lnk.mv-cbm{padding:0;font-weight:400}#movil .mv-cbl{display:flex;flex-wrap:wrap;column-gap:24px;justify-self:start}#movil .mv-cbl.tres{gap:8px 14px}
#movil .botones.cobro{grid-template-columns:auto auto 1fr}#movil .botones.cobro .btn{padding:0 10px;white-space:nowrap}   /* «Cerrar», «Efectivo» and «Marcar cobrada», the widest (D-735) */
@media (max-width:359px){#movil .botones.cobro{grid-template-columns:1fr 1fr}#movil .botones.cobro .btn.pri{grid-column:1/-1;order:-1}}#movil .mv-cbm{justify-self:start;min-height:var(--tap);margin-bottom:-8px;color:var(--acc-ink);font-size:15px;font-weight:400}#movil .mv-cbm:disabled{color:var(--mute)}
#movil .tarea.mv-enr.hecha .tt{color:var(--mute)}
#movil .mv-enf{flex:none;align-self:center;margin:-10px -10px -10px 0;color:var(--mute)}#movil .mv-enf svg{width:18px;height:18px;display:block}
#movil .fila.mv-fac .t2 .roja{color:var(--red);font-weight:400}#movil .fila.mv-fac .t2 .acc{color:var(--acc-ink);font-weight:400}
/* a row that slides to the left (D-388): it follows the finger; its buttons, only in the width it uncovers */
#movil .mv-dzw{position:relative;overflow:hidden;touch-action:pan-y}
#movil .mv-dzw>.tarea{transform:translateX(var(--dx,0px));transition:transform var(--d-m) var(--ease-m)}
#movil .mv-dzw>.mv-dza{position:absolute;top:0;right:0;bottom:0;display:flex;width:max(0px,calc(-1 * var(--dx,0px)));overflow:hidden;transition:width var(--d-m) var(--ease-m)}
#movil .mv-dzw.dz-sale{transition:height var(--d-m) var(--ease-m),opacity var(--d-m) var(--ease);pointer-events:none}
#movil .mv-dzw.dz-mueve>.tarea,#movil .mv-dzw.dz-mueve>.mv-dza{transition:none}
#movil .mv-dzb{flex:1 0 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:0;font-size:13px;line-height:1.15;font-weight:600;text-align:center;overflow:hidden;touch-action:manipulation}
#movil .mv-dzb svg{width:20px;height:20px;flex:none}#movil .mv-dzb span{flex:none;width:76px;white-space:normal}#movil .mv-dzb:first-child:nth-last-child(n+3) span,#movil .mv-dzb:first-child:nth-last-child(n+3)~.mv-dzb span{width:64px}#movil .mv-dzb:active,#movil .mv-dzb[aria-busy="true"]{filter:brightness(.9)}
#movil .mv-dzb.elim{background:var(--acc);color:var(--on-acc)}   /* «Eliminar», en terracota: el rojo, solo para lo que va tarde (D-427) */
#movil .mv-dzb.gris{background:var(--ink-2);color:var(--on-ink)}:root[data-theme="dark"] #movil .mv-dzb.gris,#movil[data-theme="dark"] .mv-dzb.gris{background:var(--bg-3);color:var(--ink)}
#movil .mv-dzw+.tarea::before,#movil .tarea+.mv-dzw::before,#movil .mv-dzw+.mv-dzw::before{content:'';position:absolute;left:52px;right:0;top:0;height:1px;background:var(--sep);z-index:1;pointer-events:none}
@media (prefers-reduced-motion:reduce){#movil .mv-dzw>.tarea,#movil .mv-dzw>.mv-dza{transition:none}#movil .mv-dzw.dz-sale{transition:opacity var(--d2) var(--ease)}}
/* a row made with fila() slides too (D-500): its wrapper says so (mv-dzf) and keeps its line where a .fila has it (84 px, not a task's 52) */
#movil .mv-dzw>.fila{transform:translateX(var(--dx,0px));transition:transform var(--d-m) var(--ease-m)}
#movil .mv-dzw.dz-mueve>.fila{transition:none}
#movil .mv-dzw.dz-on>.fila:not(.mk-hoy):not(.mk-pasado):not(.mk-man):active{background:none}
/* in Hoy a marked row slides too (D-504, D-507): its bar is its group's and stays still, drawn by its wrapper; the row keeps its tint,
   and a touch darkens it with no outline (D-651) */
#movil .mv-dzw:has(>.fila:is(.mk-hoy,.mk-man,.mk-pasado))::after{content:'';position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--chg);z-index:2;pointer-events:none}
#movil .mv-dzw:has(>.fila.mk-pasado)::after{background:var(--red)}
#movil .mv-dzw>.fila:is(.mk-hoy,.mk-man,.mk-pasado){box-shadow:none}
/* a delivery gone past on its client's page, the same (D-509): its red bar stays still while it slides */
#movil .mv-dzw:has(>.tarea.mv-enr.mk-pasado)::after{content:'';position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--red);z-index:2;pointer-events:none}
#movil .mv-dzw>.tarea.mv-enr.mk-pasado{box-shadow:none}
#movil .mv-dzw.dz-on>.fila.mk-man:active{background:none}
/* the first row of a list folding away: the line of the next one isn't left on top of the list (D-507) */
#movil .lista>.mv-dzw.dz-sale:first-child+*::before{display:none}
#movil .mv-dzw.mv-dzf+.mv-dzw.mv-dzf::before,#movil .mv-dzw.mv-dzf+.fila::before,#movil .fila+.mv-dzw.mv-dzf::before{content:'';position:absolute;left:84px;right:0;top:0;height:1px;background:var(--sep);z-index:1;pointer-events:none}
@media (prefers-reduced-motion:reduce){#movil .mv-dzw>.fila{transition:none}}
#movil .fila>.mv-gira{margin:0 1px}   /* the ring (18 px) in its arrow's place (20 px): the hour beside it doesn't move while it is saved (D-503) */
/* «Deshacer» in a notice (D-388): the notice lets this button be pressed */
#movil .toast .mv-tacc{margin-left:auto;flex:none;min-height:var(--tap);padding:0 4px 0 12px;color:var(--on-acc);font-size:15px;font-weight:800}#movil .toast.on .mv-tacc{pointer-events:auto}#movil .toast .mv-tacc:active{opacity:.7}
/* the avisos (D-474, D-475): their screen (from «Ajustes», D-520), the row «Aviso» of each thing and its sheet; the boxes as a task's */
/* «Ajustes» (D-520, D-521): sus listas, como las del iPhone; cada fila, su nombre a la izquierda y su valor a la derecha */
#movil .mv-aj .lista.mv-aj-l{margin-top:22px}#movil .mv-aj .titulo h1:focus{outline:none}
#movil .mv-aj-f .v{flex:none;max-width:100%}#movil .mv-aj-f .v.dos{flex:1 1 auto}
#movil .mv-aj-f .mv-aj-val{flex:1 1 0;min-width:0;text-align:right;font-size:16px;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#movil .mv-aj-sync[data-k="off"] .mv-aj-val{color:var(--chg)}#movil .mv-aj-sync[data-k="err"] .mv-aj-val{color:var(--red)}
#movil .mv-aj-acc .mv-aj-t,#movil .mv-aj-salir .mv-aj-t{color:var(--acc-ink)}
#movil .mv-aj-sync .mv-aj-val{white-space:normal;text-wrap:balance;line-height:1.3;padding:8px 0}#movil .mv-aj-q{display:block}
#movil .mv-aj-p{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
#movil div.campo.mv-aj-f{padding-right:18px}#movil .mv-aj-l :focus-visible{outline-offset:-2px}
#movil .top-r .mv-eng{margin-right:-4px}#movil .mv-aj-salir:disabled{opacity:.6}
#movil button.campo.mv-aj-f:active:not(:disabled){background:var(--bg-2)}
#movil .sec.mv-av-s{margin-top:22px}#movil .mv-av-s .sec-h{padding-bottom:8px}
#movil .campo.mv-av-f{min-height:56px}#movil .mv-av-f .casilla{position:relative;margin-top:0}
#movil .mv-av-f[aria-checked="true"] .casilla,#movil .mv-av-f .casilla[aria-checked="true"]{background:var(--ink);box-shadow:none;color:var(--on-ink)}
#movil .mv-av-f[aria-checked="true"] .casilla svg,#movil .mv-av-f .casilla[aria-checked="true"] svg{opacity:1}
#movil .mv-av-tp>.casilla{touch-action:manipulation}#movil .mv-av-tp>.casilla::after{content:'';position:absolute;inset:-9px}
#movil .campo.mv-av-tp,#movil .campo.mv-av-tp:has(.v.dos){padding-top:0;padding-bottom:0}   /* .campo:has(.v.dos) would add 8 + 8 px (revisión estética, M1) */
#movil .mv-av-tb{flex:1;min-width:0;align-self:stretch;display:flex;align-items:center;gap:12px;min-height:56px;padding:8px 0;text-align:left}
#movil .mv-av-tb:disabled .v{color:var(--mute)}#movil .mv-av-tb:disabled .chev{opacity:0}#movil .mv-av-tb[aria-busy="true"]:disabled .v{color:var(--ink)}
#movil .mv-av-tp>.casilla:disabled:not([aria-busy="true"]),#movil .mv-av-f:disabled:not([aria-busy="true"]) .casilla{opacity:.55}
#movil .campo.mv-av-pr{justify-content:center;color:var(--acc-ink);font-size:16px;font-weight:600}#movil .campo.mv-av-pr:disabled{color:var(--mute)}
#movil .campo.mv-av-no .v{color:var(--mute);font-size:15px;font-weight:400}
#movil .campo.mv-av-sw .mv-sw{padding:0}
#movil .campo.mv-hasta{display:grid;grid-template-columns:104px minmax(0,1fr);column-gap:12px}#movil .campo.mv-hasta .k{width:auto;justify-self:start}#movil .campo.mv-hasta .k,#movil .campo.mv-hasta .mv-sw{grid-row:1;grid-column:1}#movil .campo.mv-hasta>.v{grid-row:1;grid-column:2}#movil .campo.mv-hasta .mv-sw{padding:0;justify-self:end}   /* el interruptor en la columna de la etiqueta, el día bajo los demás y su flecha al final (resto 19, D-618) */#movil .campo.mv-hasta .mv-hasta-f{align-self:stretch;min-height:var(--tap)}#movil .campo.mv-hasta .mv-hasta-f:disabled{color:var(--mute)}#movil .campo.mv-hasta .mv-hasta-f .chev{margin-left:auto}   /* «Hasta» de una tarea (D-592): su último día, que abre su calendario, y el interruptor */
#movil .mv-av-rd{flex:none;width:22px;height:22px;color:var(--acc-ink)}#movil .mv-av-rd svg{width:22px;height:22px;display:block}
#movil .hoja .grupo.mv-av-g1{margin-top:14px}#movil .hoja .mv-av-max{margin:8px 0 0}#movil .hoja .mv-av-off{margin:12px 0 0}
#movil .mv-av-pz{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:2px 12px 14px 52px;font-size:16px;color:var(--mute)}
#movil .hoja .mv-av-pz input.mv-av-n{width:54px;min-height:var(--tap);padding:0 8px;border-radius:12px;border:0;background:var(--bg-2);text-align:center;font:600 16px/1 var(--font);color:var(--ink)}
#movil .mv-av-ch{position:relative;display:inline-flex;align-items:center;gap:4px;min-height:var(--tap);padding:0 10px;border-radius:12px;background:var(--bg-2);color:var(--ink);font-size:16px;font-weight:600}#movil .mv-av-ch svg{width:16px;height:16px}
#movil .mv-av-hl{display:inline-flex;align-items:center;gap:6px}   /* «a las 18:00», junto: si no cabe, baja entero */
#movil .mv-av-desp{padding:0 12px 12px 52px}#movil .mv-av-desp.estados{padding:0 12px 12px 52px}#movil .mv-av-desp .ruedas{margin-top:0}
#movil .mv-av-desp .estado-op{min-height:var(--tap)}#movil .mv-av-ut{flex:1}
#movil .hoja .lnk.mv-av-suh{display:flex;margin:4px auto 0}
#movil .mv-av-in{padding:4px 8px 10px}#movil .mv-av-in>.grupo{margin:0;box-shadow:inset 0 0 0 1px var(--line2)}#movil .mv-av-in>.grupo+.grupo{margin-top:10px}
#movil .hoja.mv-av-sobre{z-index:80}#movil .velo.mv-av-sobre{z-index:79}   /* over the stories' viewer */
#movil .mv-av-zr{display:block;margin-top:4px}
#movil .campo .por[hidden]{display:none}#movil .hoja .resp-err.mv-av-err{margin:10px 0 0}
#movil .mv-av-cb{justify-self:start;display:inline-flex;align-items:center;gap:6px;min-height:var(--tap);margin:2px 0 -8px;text-align:left;font-size:15px;color:var(--ink)}#movil .mv-av-cb .k{color:var(--mute)}#movil .mv-av-cb svg{flex:none;width:16px;height:16px;color:var(--mute)}#movil .mv-av-cb:disabled{color:var(--mute)}
#movil .ver .vpie .mv-av-hb{display:flex;align-items:center;gap:8px;max-width:100%;min-height:var(--tap);margin-top:6px;padding:0 14px;border-radius:999px;background:rgba(255,255,255,.16);color:#fff;font-size:14px;font-weight:600;text-align:left}
#movil .campo.mv-vd .v.mv-vd-sin{font-weight:400;color:var(--mute)}#movil .campo.mv-vd .mv-vd-mal{display:block;color:var(--red)}   /* D-605: el vídeo de un reel */
#movil .campo.mv-vd .mv-vd-barra{position:absolute;left:14px;right:12px;bottom:6px;height:3px;border-radius:2px;background:var(--line2);overflow:hidden}#movil .campo.mv-vd.con-barra{padding-bottom:16px}   /* la barra con aire bajo sus dos líneas y sobre el borde (D-619) */
#movil .campo.mv-vd .mv-vd-barra i{display:block;height:100%;background:var(--acc);transition:width .3s ease-out}
@media (prefers-reduced-motion:reduce){#movil .campo.mv-vd .mv-vd-barra i{transition:none}}
.mv-vd-in{position:fixed;left:-200px;top:0;width:1px;height:1px;opacity:0;pointer-events:none}
#movil .ver .vpie .mv-av-hb svg{flex:none;width:18px;height:18px}#movil .ver .vpie .mv-av-hb span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#movil .ver .vpie .mv-av-hb:disabled{opacity:.6}
`;
  const estilo = (id, css) => { let s = D.getElementById(id); if (!s) { s = D.createElement('style'); s.id = id; D.head.appendChild(s); } s.textContent = css; };
  // la copia de una hoja que se acaba de confirmar se ve como ella, pero no es una hoja abierta: nada la busca, ni aquí ni en la app (D-1203)
  const conCopia = css => css.replace(/\.hoja(?![\w-])/g, ':is(.hoja,.hoja-v)');
  estilo('movil-css', MV().tokens('#movil') + '\n' + conCopia(CSS_V3 + (M.personal && M.personal._p && M.personal._p.tarjetaCSS ? M.personal._p.tarjetaCSS('#movil') : '') + CSS_MAS));

  // ---------- la raíz ----------
  const raiz = D.createElement('div'); raiz.id = 'movil'; raiz.hidden = true; raiz.setAttribute('aria-live', 'off');
  const capas = D.createElement('div'); capas.className = 'capas';
  capas.addEventListener('touchstart', () => {}, { passive: true });   // sin un oyente de toque, iOS no pinta :active (el menú «/» va aquí)
  // con una hoja abierta, la página de detrás no se mueve (D-389): Safari deja pasar a la página el gesto que la hoja no puede
  // usar (una hoja corta, o la que llegó a su final). Un dedo sobre la hoja o su velo solo desplaza lo que, dentro de la hoja, puede
  // desplazarse en ese sentido (la hoja larga, una rueda, una tira de fotos, un texto largo); lo demás no va a ningún sitio. Arrastrar
  // la hoja para cerrarla (arrastrable) ya lo frena ella
  let TC = null;
  capas.addEventListener('touchstart', e => { const t = e.touches[0]; TC = e.touches.length === 1 && t ? { x: t.clientX, y: t.clientY } : null; }, { passive: true });
  capas.addEventListener('touchmove', e => {
    if (e.touches.length === 1 && !TC) { const t0 = e.touches[0]; TC = { x: t0.clientX, y: t0.clientY }; return; }   // two fingers and one let go: from here
    if (!TC || e.touches.length !== 1 || !e.cancelable || e.defaultPrevented) return;
    const el = e.target && e.target.closest ? e.target : null, h = el && el.closest('.hoja'); if (!h && !(el && el.closest('.velo'))) return;   // un aviso, nada
    const t = e.touches[0], dx = t.clientX - TC.x, dy = t.clientY - TC.y;
    if (Math.abs(dx) < 3 && Math.abs(dy) < 3) return;   // aún sin sentido: se decide con el primer movimiento de verdad (el navegador no desplaza antes)
    const cam = el.closest('input, textarea, [contenteditable]:not([contenteditable="false"])'); if (cam && (cam === D.activeElement || cam.contains(D.activeElement))) return;   // the caret and the selection in the field in use are iOS's (its long press and drag)
    if (h && desplazaEn(el, h, dx, dy)) return;
    e.preventDefault();
  }, { passive: false });
  // ¿algo entre el dedo y la hoja (ella incluida) se puede desplazar hacia donde va el dedo?
  function desplazaEn(el, h, dx, dy) {
    const vert = Math.abs(dy) >= Math.abs(dx);
    for (let n = el; n; n = n.parentElement) {
      const cs = W.getComputedStyle(n);
      if (vert && /(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 1 && (dy < 0 ? n.scrollTop + n.clientHeight < n.scrollHeight - 1 : dy > 0 && n.scrollTop > 0)) return true;
      if (!vert && /(auto|scroll)/.test(cs.overflowX) && n.scrollWidth > n.clientWidth + 1 && (dx < 0 ? n.scrollLeft + n.clientWidth < n.scrollWidth - 1 : dx > 0 && n.scrollLeft > 0)) return true;
      if (n === h) return false;
    }
    return false;
  }
  D.body.appendChild(raiz);

  // ---------- el estado de la nube, siempre a la vista (D-255, D-268) ----------
  const ST = { fase: 'apagada', vistoA: null, sinSubir: 0, opsN: 0, red: navigator.onLine !== false };
  const sinRed = () => !ST.red || ST.fase === 'sin_conexion';
  // what's off says why, as the chip (D-683): no network on the iPhone, or the server that doesn't answer
  const noRed = () => X().caida('cambiar', '', ST.red), noCrear = () => X().caida('crear', '', ST.red);
  // lo que dice el aviso de la nube (su texto, su icono y su acción): el aviso de arriba y la fila «Sincronización» de «Ajustes» salen
  // de aquí (D-520); con todo bien, nada (D-271, punto 8): ni «Al día» ni «Guardado» (basta el aviso breve al guardar); lo que baja o
  // se guarda lo enseña el monograma (punto 10)
  const sinSubirN = () => ST.sinSubir + (ST.guardando ? 0 : ST.opsN);
  // what was changed in Finanzas and hasn't come in (D-848): only while another device has the Mesa and it doesn't answer, or after a minute.
  // With the Mesa free this iPhone takes it by itself and nothing is said
  const deFinanzas = () => { const b = ST.buzon; return b && b.n > 0 && !ST.guardando && (b.nueva || (b.de && (b.callado || b.hace >= 60))) ? b.n : 0; };
  function chipDe() {
    const e = ST, q = sinSubirN(), f = deFinanzas();
    const d = (k, ico, t, a) => ({ k, ico, t, a: a || (q ? 'sinsubir' : 'nube'), cola: q, lbl: t + (q ? `, ${q} sin subir` : '') });
    switch (e.fase) {
      case 'sin_conexion': return d('off', 'nubeoff', X().caida(q ? 'chipCola' : 'chip', '', e.red));   // la hora, en la hoja «La nube»; la red o el servidor, del núcleo (D-683)
      case 'sin_sesion': return d('off', 'nubeoff', 'Entra otra vez', 'entrar');
      case 'sin_codigo': return d('off', 'alerta', 'Falta el código', 'codigo');
      case 'otra_cuenta': return d('err', 'alerta', 'Otra cuenta', 'otracuenta');
      case 'vieja': return d('off', 'recarga', 'Versión nueva', 'version');
      case 'apagada': return d('off', 'nubeoff', 'Sin nube');
      default: if (!e.red) return d('off', 'nubeoff', q ? 'Sin red' : 'Sin conexión');   // el iPhone sin red, antes de que la nube lo note
        return q ? { k: 'err', ico: 'alerta', t: `${q} sin subir`, a: 'sinsubir', cola: 0, lbl: plural(q, 'cambio sin subir', 'cambios sin subir') } : f ? { k: 'off', ico: 'mac', t: `${f} de Finanzas`, a: 'sinsubir', cola: 0, lbl: `${plural(f, 'cambio', 'cambios')} de Finanzas sin entrar en la Mesa` } : null;
    }
  }
  function chip() {
    const c = chipDe(); if (!c) return '';
    const cola = c.cola ? ` <span class="q"><span class="qp">· </span>${c.cola}<span class="qt"> sin subir</span></span>` : '';
    return `<button type="button" class="nube${c.k ? ' ' + c.k : ''}" data-a="${c.a}" aria-label="${esc(c.lbl)}">${ic(c.ico)}<span class="num">${c.t}</span>${cola}</button>`;
  }
  const pintarChip = () => { raiz.querySelectorAll('.top-r [data-chip],.top-l [data-chip-g]').forEach(x => { x.innerHTML = chip(); }); ajSync(); if (RUTA.p === 'ajustes') ajBuscarPintar(); ajustarTitulo(); };   // «Recargar» counts what is not uploaded
  // el título de la barra va centrado si cabe así; si no, ocupa el hueco que dejan los lados (como iOS)
  function ajustarTitulo() { raiz.querySelectorAll('.top').forEach(t => { const x = t.querySelector('.top-t'); if (!x || !x.textContent) return; t.classList.remove('ajusta'); if (x.scrollWidth > x.clientWidth + 1) t.classList.add('ajusta'); }); }

  // ---------- el monograma que se llena (D-271, punto 10) ----------
  // Fuentes: guardar (sus pasos: coger, aplicar, subir y soltar), las fotos que bajan (el pegamento las cuenta) y las filas que trae
  // una mirada larga (una página tras otra). Solo se vacía si el trabajo dura más de 0,4 s: una mirada corta no lo toca.
  const TRAB = { guardar: null, fotos: { pend: 0, hechas: 0 }, filasHasta: 0, filasP: 0, visible: false, p: 1, que: '', t0: 0, tim: 0 };
  function pintarMono() {
    const on = TRAB.visible, p = Math.max(0, Math.min(1, TRAB.p));
    raiz.querySelectorAll('[data-mono]').forEach(w => {
      w.classList.toggle('trabaja', on); w.style.setProperty('--vacio', on ? ((1 - p) * 100).toFixed(1) + '%' : '0%');
      if (w.classList.contains('mini')) w.hidden = !on;
      if (!w.closest('.top-g')) { if (on) { w.setAttribute('role', 'img'); w.setAttribute('aria-label', `${TRAB.que} · ${Math.round(p * 100)} %`); } else if (w.classList.contains('mini')) w.removeAttribute('aria-label'); else { w.removeAttribute('role'); w.removeAttribute('aria-label'); } }
    });
  }
  function trabajo() {
    const g = TRAB.guardar, f = TRAB.fotos, filas = Date.now() < TRAB.filasHasta, activo = g != null || f.pend > 0 || filas;
    if (activo) {
      TRAB.p = g != null ? g : f.pend > 0 ? f.hechas / (f.hechas + f.pend) : TRAB.filasP; TRAB.que = g != null ? 'Guardando' : 'Bajando la Mesa';
      if (!TRAB.t0) { TRAB.t0 = Date.now(); clearTimeout(TRAB.tim); TRAB.tim = setTimeout(() => { if (TRAB.t0) { TRAB.visible = true; pintarMono(); ajustarTitulo(); } }, 400); }
      if (TRAB.visible) pintarMono();
    } else if (TRAB.t0) {
      TRAB.t0 = 0; clearTimeout(TRAB.tim);
      if (TRAB.visible) { TRAB.p = 1; pintarMono(); TRAB.tim = setTimeout(() => { TRAB.visible = false; pintarMono(); ajustarTitulo(); }, 450); }
    }
  }
  D.addEventListener('mesa-bajan-fotos', e => { const d = e.detail || {}; TRAB.fotos = { pend: +d.pend || 0, hechas: +d.hechas || 0 }; trabajo(); });

  // ---------- las fotos: cada una a su tamaño en pantalla, 3 como mucho a la vez (nunca el original) ----------
  // La miniatura de la Mesa (1.600 px) es la foto: se decodifica una a una, se dibuja al tamaño que se ve (por la densidad del iPhone)
  // y se suelta. El recorte es el de la publicación (vista.recortes, del núcleo). Una que aún no ha llegado (D-256) lo dice.
  const MINIS = new Map(), COLA = [], DPR = Math.min(3, W.devicePixelRatio || 1); let decodificando = 0;
  const claveMini = (id, px, r) => id + '|' + px + '|' + (r ? [r.x, r.y, r.w, r.h].map(v => v.toFixed(4)).join(',') : '');
  // sin miniatura = el hueco (D-271, punto 1): `pendiente` de M.files dice que el original sigue arriba, no que falte la miniatura
  const pendiente = id => { const b = M.thumbBlobs && M.thumbBlobs[id]; return !b || b === X().hueco(); };
  function miniDe(id, px, r, blob) {
    const k = claveMini(id, px, r); if (MINIS.has(k)) return MINIS.get(k);
    const p = new Promise((res, rej) => { COLA.push({ id, px, r, blob, res, rej }); correrMinis(); });
    MINIS.set(k, p); p.catch(() => MINIS.delete(k));
    return p;
  }
  // la foto de una tarea o de una sesión (D-271, punto 1): la nube la baja al verse, una a una; aquí se dibuja como las demás
  async function miniArch(a, k, ruta, px) {
    const id = a + '|' + k + '|' + ruta, c = claveMini(id, px, null); if (MINIS.has(c)) return MINIS.get(c);
    const b = M.nube && M.nube.archivo ? await M.nube.archivo(a, k, ruta) : null;
    return b ? miniDe(id, px, null, b) : null;   // sin ella todavía: nada guardado, se pide otra vez cuando llegue
  }
  function correrMinis() {
    while (decodificando < 3 && COLA.length) {
      const t = COLA.shift(); decodificando++;
      hacerMini(t).then(t.res, t.rej).finally(() => { decodificando--; correrMinis(); });
    }
  }
  async function hacerMini({ id, px, r, blob }) {
    const b = blob || (M.thumbBlobs && M.thumbBlobs[id]); if (!b) throw new Error('sin foto');
    const bm = await createImageBitmap(b).catch(e => { const N = X().NUBE; if (!blob && N && N.reponerMini) N.reponerMini(id); throw e; });   // it can't be read any more: read or brought again, and drawn when it comes (D-1213)
    try {
      const sx = r ? r.x * bm.width : 0, sy = r ? r.y * bm.height : 0, sw = r ? r.w * bm.width : bm.width, sh = r ? r.h * bm.height : bm.height;
      const k = Math.min(1, (px * DPR) / Math.max(1, sw)), cw = Math.max(1, Math.round(sw * k)), ch = Math.max(1, Math.round(sh * k));
      const c = D.createElement('canvas'); c.width = cw; c.height = ch;
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bm, sx, sy, sw, sh, 0, 0, cw, ch);
      const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.86)); c.width = c.height = 0;
      if (!blob) throw new Error('no se pudo dibujar');
      return URL.createObjectURL(blob);
    } finally { if (bm.close) bm.close(); }
  }
  const olvidarMini = id => { for (const [k, p] of [...MINIS]) if (k.startsWith(id + '|')) { MINIS.delete(k); p.then(u => setTimeout(() => URL.revokeObjectURL(u), 3000), () => {}); } };
  // un <img class="mi" data-id data-px data-r> se llena al acercarse a la vista
  const vigia = 'IntersectionObserver' in W ? new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { vigia.unobserve(e.target); llenar(e.target); } }), { rootMargin: '300px 0px' }) : null;
  function llenar(img) {
    const id = img.dataset.id, px = +img.dataset.px || 120, r = img.dataset.r ? JSON.parse(img.dataset.r) : null, hue = img.parentNode && img.parentNode.querySelector('.hueco');
    if (img.dataset.alm) { miniArch(img.dataset.alm, img.dataset.k, img.dataset.ruta, px).then(u => { if (!u) { if (hue) hue.hidden = false; return; } if (hue) hue.hidden = true; if (img.isConnected) { img.src = u; img.classList.remove('cargando'); } }, () => { if (hue) hue.hidden = false; }); return; }
    if (pendiente(id)) { if (hue) hue.hidden = false; return; }
    if (hue) hue.hidden = true;
    miniDe(id, px, r).then(u => { if (img.isConnected) { img.src = u; img.classList.remove('cargando'); } }, () => { if (hue) hue.hidden = false; });
  }
  function vigilarFotos(el) { el.querySelectorAll('img.mi:not([src])').forEach(i => { if (vigia) vigia.observe(i); else llenar(i); }); }
  D.addEventListener('mesa-foto-llego', e => {   // una miniatura bajó (lote 4 del traspaso): se vuelve a dibujar donde se ve
    const id = e.detail && e.detail.id; if (!id) return;
    olvidarMini(id); raiz.querySelectorAll(`img.mi[data-id="${CSS.escape(id)}"]`).forEach(i => { i.removeAttribute('src'); llenar(i); });
  });
  D.addEventListener('mesa-foto-rota', e => {   // una miniatura que ya no carga se hace otra vez desde lo guardado, una vez (D-369); si vuelve a fallar, el gris del núcleo
    const im = e.detail && e.detail.img; if (!im || !im.classList.contains('mi') || im.dataset.rehecha) return;
    e.preventDefault(); im.dataset.rehecha = '1'; im.removeAttribute('src');
    olvidarMini(im.dataset.id || im.dataset.alm + '|' + im.dataset.k + '|' + im.dataset.ruta);   // its drawing, made again from the photo kept
    llenar(im);
  });
  D.addEventListener('mesa-archivo-llego', e => {   // una foto de una tarea o de una sesión bajó: donde se ve, se rellena en su sitio
    const d = e.detail || {}; if (!d.a) return;
    raiz.querySelectorAll(`img.mi[data-alm="${CSS.escape(d.a)}"][data-k="${CSS.escape(String(d.k))}"][data-ruta="${CSS.escape(d.ruta)}"]:not([src])`).forEach(llenar);
  });
  const HUECO = `<span class="hueco" hidden>${ic('nube')}<span>Llega en un momento</span></span>`;
  const foto = (id, px, r) => id ? `<img class="mi cargando" data-id="${esc(id)}" data-px="${px}"${r ? ` data-r='${esc(JSON.stringify(r))}'` : ''} alt="">${HUECO}` : '';
  const fotoArch = (a, k, ruta, px) => `<img class="mi cargando" data-alm="${esc(a)}" data-k="${esc(k)}" data-ruta="${esc(ruta)}" data-px="${Math.round(px)}" alt="">${HUECO}`;
  const cargarMinis = ids => { const l = [...new Set(ids.filter(Boolean))]; return l.length ? X().loadThumbs(l).catch(() => []) : Promise.resolve([]); };

  // ---------- piezas comunes ----------
  const TY = { Foto: 'foto', Carrusel: 'carr', Reel: 'reel', 'Collab Reel': 'collab', 'Trial Reel': 'reel' };
  const ty = t => `<span class="ty ${TY[t.k] || (t.reel ? 'reel' : 'foto')}">${esc(t.txt)}</span>`;
  const marcaEst = k => X().estIco(k, ' aria-hidden="true"');   // la del Mac, del núcleo (D-287): también para lo que arma el iPhone (lo que tocaría, un cambio que se guarda)
  const est = e => `<span class="es ${esc(e.k)}">${marcaEst(e.k)}${esc(e.txt)}</span>`;
  // la marca de cambios del Mac desde el último envío a la web (D-355), junto al estado; su texto, para el lector
  const MK_WEB = '<svg viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="5"/><circle cx="5" cy="5" r="3.4"/><circle cx="5" cy="5" r="1.45"/></svg>';
  const mkWeb = p => p.web && p.web.cambios.length ? `<i class="mkweb" role="img" aria-label="${esc('Cambió desde que la enviaste: ' + X().listaY(p.web.cambios))}">${MK_WEB}</i>` : '';
  // el monograma: su capa de color se llena de abajo arriba mientras el iPhone baja algo o guarda (D-271, punto 10); en las pantallas
  // con «‹ atrás», uno pequeño a la derecha de la barra que solo sale entonces (variante B)
  const mono = mini => `<span class="mono-w${mini ? ' mini' : ''}" data-mono${mini ? ' hidden' : ''}><img class="mono" src="portal/marca/monograma.svg" alt="${mini ? '' : 'Uribe Visuals'}" width="30" height="30"><img class="mono mono-ll" src="portal/marca/monograma.svg" alt="" aria-hidden="true" width="30" height="30"></span>`;
  function top(o = {}) {
    const izq = o.atras ? `<button type="button" class="back" data-a="atras" data-destino="${esc(o.destino || prevDe() || 'clientes')}" aria-label="Volver a ${esc(o.atras)}">${ic('izq', 2)}<span>${esc(o.atras)}</span></button>` : mono(false);
    const mini = o.atras ? mono(true) : '';
    // cada lado reserva, sin verse, lo que ocupa el otro: el título va centrado con estado o sin él y no salta (D-271, punto 8)
    const fant = h => `<span class="top-g" aria-hidden="true" inert>${h}</span>`;
    const ext = o.extra || '', est = k => o.r || (o.sinChip ? '' : `<span ${k}>${chip()}</span>`);   // sinChip: lo dice la página («Ajustes», D-520)
    const g = o.t || o.atras ? fant : () => '';   // sin título no hay nada que centrar: sin lados fantasma (la píldora de Hoy no se sale, revisión del lote B)
    return `<header class="top${o.linea ? ' linea' : ''}${o.t || o.atras ? '' : ' sin-t'}"><div class="top-in"><div class="top-l">${izq}${g(`<span class="top-fila">${mini}${est('data-chip-g')}${ext}</span>`)}</div><div class="top-t">${esc(o.t || '')}</div><div class="top-r"><span class="top-fila">${mini}${est('data-chip')}${ext}</span>${g(izq)}</div></div></header>`;
  }
  function tabs(on) {
    const n = TAREAS_PASADO;
    const t = (k, i, txt) => `<button type="button" class="tab${on === k ? ' on' : ''}" data-ir="${k}"${on === k ? ' aria-current="page"' : ''}>${ic(i, on === k ? 2 : 1.75)}${txt}${k === 'tareas' && n ? `<span class="badge num" aria-label="${plural(n, 'tarea se ha pasado', 'tareas se han pasado')}">${n}</span>` : ''}</button>`;
    return `<nav class="tabs" aria-label="Secciones"><div class="tabs-in">${t('hoy', 'casa', 'Hoy')}${t('clientes', 'gente', 'Clientes')}${t('tareas', 'tareas', 'Tareas')}</div></nav>`;
  }
  const trozos = t => { const l = String(t || '').split(' · '); return l.map((p, i) => `<span class="tz">${esc(p)}${i < l.length - 1 ? ' ·' : ''}</span>`).join(' '); };   // breaks only between its pieces
  const fila = o => `<button type="button" class="fila${o.cls || ''}" ${o.a}>${o.izq || ''}<span class="tx"><span class="t1">${o.t1}</span><span class="t2">${o.t2}</span></span>${o.hr ? `<span class="hr num${o.hrRoja ? ' roja' : ''}">${esc(o.hr)}</span>` : ''}${o.gira ? GIRA : `<span class="chev">${ic('der')}</span>`}</button>`;   // gira: se está guardando, el aro en el sitio de su flecha (D-501)
  const miniFila = (id, ico) => `<span class="ft">${foto(id, 60)}${ico ? `<span class="tyi">${ico}</span>` : ''}</span>`;
  const icoFila = (n, roja) => `<span class="ft ico${roja ? ' roja' : ''}"><span>${ic(n)}</span></span>`;
  const iniciales = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w.charAt(0)).join('').toUpperCase();
  const KIT = new Map();
  function av(cid, g) {
    const c = (X().CL || []).find(x => x.id === cid) || (M.personal && M.personal._p && M.personal._p.cliDe(cid)) || { name: '?' };
    const f = c.foto && M.files && M.files[c.foto], col = KIT.get(cid);
    const fondo = col ? ` style="background:${esc(col)}"` : '';
    return `<span class="av${g ? ' g' : ''}" aria-hidden="true"${fondo}>${f && f.thumbUrl ? `<img src="${f.thumbUrl}" alt="">` : esc(iniciales(c.name).slice(0, 1))}</span>`;
  }
  const nombreCli = cid => { const c = (X().CL || []).find(x => x.id === cid) || (M.personal && M.personal._p && M.personal._p.cliDe(cid)); return c ? c.name || c.txt || cid : cid; };
  const tramos = k => { const L = X().PASOS, i = Math.max(0, L.findIndex(x => x[0] === k)); return `<div class="tramos" role="img" aria-label="${esc((L[i] || [k, k])[1])}">${L.map((_, j) => `<i class="${j < i ? 'h' : j === i ? 'a' : ''}"></i>`).join('')}</div>`; };
  const vacio = (t, s) => `<div class="vacio"><b>${esc(t)}</b>${s ? esc(s) : ''}</div>`;
  const mal = (t, a) => `<div class="mal" role="alert">${ic('alerta')}<span>${esc(t)}</span><button type="button" data-a="${a || 'reintentar'}">Reintentar</button></div>`;

  // ---------- la navegación: #hoy, #clientes, #tareas, #cli/<cliente> (solo contenido, D-312), #mes/<tablero>/<vista>[/<mes>], #pub/<tablero>/<id>, #cap/…, #ret/…/<k>, #his/<tablero>/<id> ----------
  const leerRuta = () => { const p = decodeURIComponent((location.hash || '#hoy').slice(1)).split('/'); return { p: p[0] || 'hoy', a: p[1] || '', b: p[2] || '', c: p[3] || '' }; };
  let RUTA = leerRuta();
  // atrás (D-271, punto 3): cada entrada guarda de dónde se vino (history.state.prev). Abrir algo apila; cambiar de vista o de mes
  // dentro de un cliente sustituye la entrada (conserva su prev); las pestañas empiezan de cero. «‹ X» vuelve con history.back()
  // solo si la entrada anterior es X; si no, va a X sin apilar: así el botón y el gesto de Safari hacen lo mismo.
  const rutaAhora = () => decodeURIComponent((location.hash || '#hoy').slice(1));
  const prevDe = () => (history.state && typeof history.state.prev === 'string' ? history.state.prev : null);
  const entrada = () => location.hash + JSON.stringify(history.state); let AQUI = '';   // la entrada de ahora: abrir otra vez su misma dirección la deja igual, marca incluida; «atrás» nunca (D-886)
  let Y_CLI = null, Y_VA = null;   // Clientes, donde se dejó: {v: su parte, y}. «Atrás» vuelve a esa altura aunque haya que leer otra vez (D-779): Y_VA, al dibujarse
  const ir = (h, modo) => {   // modo: nada = apilar; 'sustituir' = la misma entrada con su prev; 'raiz' = la misma entrada, sin prev
    if (!modo) paso('entra'); else if (PASO && PASO.visto) pasoFin();   // abrir algo entra; lo demás, al momento (D-1106)
    const u = '#' + h.split('/').map(encodeURIComponent).join('/');
    Y_VA = null; if (!modo) Y_CLI = RUTA.p === 'clientes' ? { v: CVISTA, y: W.scrollY } : Y_CLI; else if (modo === 'raiz') Y_CLI = null;
    if (modo === 'sustituir') history.replaceState({ prev: prevDe() }, '', u); else if (modo === 'raiz') history.replaceState({ prev: null }, '', u); else history.pushState({ prev: rutaAhora() }, '', u);
    AQUI = entrada(); RUTA = leerRuta(); W.scrollTo(0, 0); pintar();
  };
  W.addEventListener('popstate', () => {
    const vu = VUELTA; VUELTA = null; if (vu && performance.now() - vu.t < 800) paso('sale', { y: vu.y }); else pasoFin();   // solo «‹ X»: el gesto de Safari ya trae su movimiento (D-1106)
    cerrarHojas(true); RUTA = leerRuta();
    if (!history.state || entrada() === AQUI) { if (!history.state) history.replaceState({ prev: null }, '', location.href); LLEGA = RUTA.p === 'tareas' ? { d: tkDia(RUTA.b) ? RUTA.b : '', p: parteTk(), t: performance.now() } : null; }   // sin nuestra marca, o la misma entrada otra vez: un enlace, el de un aviso
    AQUI = entrada();
    Y_VA = RUTA.p === 'clientes' && Y_CLI && Y_CLI.v === CVISTA ? Y_CLI : null; if (Y_VA) Y_CLI = null;
    pintar();
  });
  const atras = dest => { dest = dest || 'hoy'; if (prevDe() === dest) { VUELTA = { y: W.scrollY, t: performance.now() }; history.back(); } else { paso('sale'); ir(dest, 'raiz'); } };
  const avanzar = h => ir(h);
  // a dónde vuelve cada pantalla y cómo se llama ese sitio
  const cmpNombre = pv => { const id = pv.slice(4); return L.cmp && L.cmp.id === id && L.cmp.nombre ? L.cmp.nombre : 'Campaña'; };   // back to the campaign it came from (D-394)
  const volverMes = () => { const pv = prevDe(); return pv === 'hoy' ? { atras: 'Hoy', destino: 'hoy' } : pv && /^cmp\//.test(pv) ? { atras: cmpNombre(pv), destino: pv } : { atras: 'Clientes', destino: 'clientes' }; };
  function volverPub(v, p) {
    const pv = prevDe();
    if (pv === 'hoy') return { atras: 'Hoy', destino: 'hoy' };
    if (pv && /^cmp\//.test(pv)) return { atras: cmpNombre(pv), destino: pv };   // a post of a campaign's deliverables (D-394)
    if (pv && pv.startsWith(`mes/${v.key}/`)) { const m = pv.split('/')[3]; return { atras: mesNombre(/^\d{4}-\d{2}$/.test(m || '') ? m : p.mes), destino: pv }; }
    return { atras: mesNombre(p.mes), destino: `mes/${v.key}/lista/${p.mes}` };
  }

  // ---------- lo leído (todo del núcleo); lo que falla se dice, nunca se enseña como vacío ----------
  const L = { hoy: null, clientes: null, tareas: null, vista: null, cli: null, esp: null, cmp: null, lin: {}, conv: null, error: {} };
  let TAREAS_PASADO = 0;
  async function leerHoy() {
    const n0 = ++HOY_N;   // numbered (D-507): an older read never replaces a newer one that already finished
    try {
      leerFallos();   // lo que dijo Zernio (D-472): si trae algo, el núcleo avisa (mesa-avisos) y Hoy se pinta otra vez
      // the invoices and the agreements read first (D-509): in Safari Hoy was drawn between reading the invoices and the agreements, without
      // its «Renegociar el acuerdo», and nothing drew it again
      try { await X().cob.leer(); } catch (e) { /* its invoices say they failed */ }
      const a0 = AVT, R = await M.personal.datos({ modo: 'semana', desp: 0, avTareas: a0 });
      await cargarMinis(R.items.filter(x => x.tipo === 'post').map(x => x.s.photos && x.s.photos[0]));
      try { if (M.web && M.web.leerRespuestas) await M.web.leerRespuestas(); } catch (e) { /* sin web: sin «ha contestado» */ }
      if (a0 !== AVT || n0 < HOY_OK) return;   // el interruptor cambió mientras se leía, o ya acabó una lectura más nueva: vale la suya
      HOY_OK = n0; L.hoy = R; L.error.hoy = '';
      for (const [k, v] of HOY_SALE) if (v.n < n0) HOY_SALE.delete(k);   // applied before this read started: it already sees it
    } catch (e) { if (n0 > HOY_OK) L.error.hoy = 'No se pudo leer Hoy.'; }   // an older read that fails doesn't hide a newer one
  }
  let CLI_N = 0, CLI_OK = 0;   // numbered, as Hoy's (D-507): an older read never replaces a newer one
  async function leerClientes() {
    const n0 = ++CLI_N;
    leerFallos();   // as in Hoy: what Zernio said is in the cards too (D-769); if it brings something, they are read again (clientesAlDia)
    try {
      try { if (X().cob && X().cob.leer) await X().cob.leer(); } catch (e) { /* without its payments, no payment line nor what is urgent about them (D-770) */ }
      const R = await M.personal.datos({ modo: 'mes', desp: 0, avTareas: false }), boards = (await X().idbAll('boards')) || [];
      await cargarMinis((X().CL || []).map(c => c.foto));
      for (const c of X().CL || []) if (!KIT.has(c.id) && M.personal._p && M.personal._p.kitColor) { KIT.set(c.id, null); M.personal._p.kitColor(c.id, { boards }).then(v => { if (v) { KIT.set(c.id, v); if (RUTA.p === 'clientes') pintar(); } }, () => {}); }
      const esps = M.personal.esporadicos ? await M.personal.esporadicos() : [];   // the sporadic clients, with their next appointment (D-386)
      for (const id of [...R.filas.map(f => f.c.id), ...esps.map(e => e.id)]) await leerLineas(id, true);   // its campaign in progress, under it (D-424)
      if (n0 < CLI_OK) return;
      CLI_OK = n0; L.clientes = { R, boards, esps, sinCob: !!(X().cob && X().cob.mal && X().cob.mal()) }; L.error.clientes = '';   // sinCob: made without its payments (D-781)
    } catch (e) { if (n0 > CLI_OK) L.error.clientes = 'No se pudo leer los clientes.'; }
  }
  // Clientes in sight, read again when its cards got old: the moment of a post passed (they say its hour, «Siguiente: foto, hoy 19:00») or
  // Zernio said something, or its payments couldn't be read. Each minute, on coming back to the app and on entering it; what is in use waits (pintarSiQuieto)
  function clientesAlDia() {
    const C = L.clientes; if (RUTA.p !== 'clientes' || !C || !(C.viejo || C.sinCob || X().ahora() >= C.R.hasta)) return false;
    leerClientes().then(pintarSiQuieto); return true;
  }
  async function leerTareas() {
    try { L.tareas = await M.personal.lista(); L.sueltas = await M.personal.notasSueltas(); L.hechasHoy = M.personal.hechasHoy ? await M.personal.hechasHoy() : []; TAREAS_PASADO = L.tareas.filter(x => x.grupo === 'pasado' && !x.hecha).length; L.error.tareas = ''; }
    catch (e) { L.error.tareas = 'No se pudo leer las tareas.'; }
  }
  async function leerMes(key) {
    try {
      const v = await MV().mirar(key);
      if (v && v.sinMeses && v.client) { L.vista = null; L.error.mes = ''; ir('cli/' + v.client, 'sustituir'); return; }   // una ruta vieja de un cliente de solo contenido: su página (D-312)
      if (!v || v.error) throw new Error((v && v.error) || 'sin tablero');
      await leerLineas(v.client, true);   // its campaign in progress, at the top of its month (D-394)
      L.vista = v; L.error.mes = '';
      leerConv(v.key);
    } catch (e) { L.vista = null; L.error.mes = NO_MES; }
  }
  async function leerCli(id) {   // la página de un cliente de solo contenido (D-312): la vista sale del núcleo
    try { const v = await MV().cliente(id); if (!v || v.error) throw new Error((v && v.error) || 'sin cliente'); L.cli = v; L.error.cli = ''; await leerLineas(id, false); }
    catch (e) { L.cli = null; L.error.cli = 'No se pudo abrir este cliente.'; }
  }
  async function leerEsp(id) {   // la página de un esporádico (D-386): la vista sale del núcleo (personal.js), la misma que la del Mac
    try { const v = M.personal.esporadico ? await M.personal.esporadico(id) : null; L.esp = v || { id, falta: true }; L.error.esp = ''; if (v) await leerLineas(id, false); }
    catch (e) { L.esp = null; L.error.esp = 'No se pudo abrir este cliente.'; }
  }
  // a campaign (D-394): its page and the lines of a client's campaigns come from campanas.js (M.campanasUI.movil), as the Mac's
  const CMPV = () => M.campanasUI && M.campanasUI.movil;
  async function leerCmp(id) {
    if (!CMPV()) { L.cmp = null; L.error.cmp = 'No se pudo leer la campaña: recarga la Mesa.'; return; }
    try { const v = await CMPV().vista(id); L.cmp = v || { id, fuera: true }; L.error.cmp = ''; }
    catch (e) { L.cmp = null; L.error.cmp = 'No se pudo leer la campaña.'; }
    cmpHojaAlDia();
  }
  async function leerLineas(cli, enMarcha) {   // its campaigns' lines at the top of its page or its month; failing, none (the page says the rest)
    const k = cli + (enMarcha ? '|m' : '');
    try { L.lin[k] = CMPV() ? await CMPV().lineas(cli, { enMarcha }) : []; } catch (e) { L.lin[k] = []; }
  }
  const lineasDe = (cli, enMarcha) => L.lin[cli + (enMarcha ? '|m' : '')] || [];
  // una sesión entera (D-275): la vista sale de sesiones.js. Su lectura, aparte: {v} (null si ya no está) o {error}; la usa también
  // su fila deslizada, que lee antes de abrir su hoja (D-501)
  const SES_FALTA = ['Esta sesión ya no está', 'Se quitó en otro aparato.'], NO_MES = 'No se pudo abrir este mes.';
  async function sesLee(id) {
    if (!(M.sesiones && M.sesiones.movil)) return { error: 'No se pudo leer la sesión: recarga la Mesa.' };
    try { return { v: (await M.sesiones.movil.vista(id)) || null }; } catch (e) { return { error: 'No se pudo leer la sesión.' }; }
  }
  async function leerSes(id, entra) {
    const r = await sesLee(id); L.ses = r.error ? null : r.v || { id, falta: true }; L.error.ses = r.error || '';
    if (entra && L.ses && !L.ses.falta && M.web && M.web.enSuWeb) M.web.enSuWeb(id).then(l => { if (l) SES_WEB.set(id, l); }).catch(() => null);   // for its question (D-460): read each time its page opens, never written
  }
  const SES_WEB = new Map();   // a session's id → the clients whose web has it now (read from the server when its page opens)
  // lo que dijo el cliente (D-244, R2): solo leer. Cada lectura lleva su número y su tablero: la que llega tarde, o la de otro
  // tablero, no se pinta ni se marca leída (en una colab las publicaciones de los dos clientes tienen el mismo id). Se relee al
  // abrir cada publicación y al volver al mes (D-365); sin red, lo de antes se queda y lo dice
  let convN = 0;
  async function leerConv(key) {
    const n = ++convN, B = X().S;
    if (!B || B.key !== key) return false;
    let c = null, mal = false;
    try { c = M.web && M.web.conversacion ? await M.web.conversacion(B) : null; }
    catch (e) { mal = true; }
    if (n !== convN) return false;   // superseded: the newer read says how it went
    if (!mal) L.conv = c ? { ...c, key } : null;
    else if (L.conv && L.conv.key === key && L.conv.porSlot) L.conv = { ...L.conv, deAntes: true };
    else L.conv = { key, error: 'No se pudo leer lo que dijo el cliente.' };
    if ((RUTA.p === 'pub' || RUTA.p === 'mes') && RUTA.a === key) pintarSiQuieto();
    return mal;   // true only if this read, the latest one, failed
  }
  const conv = () => (L.conv && L.vista && L.conv.key === L.vista.key ? L.conv : null);   // nunca la de otro tablero
  async function relerConv() { const key = RUTA.a, B = await aqui(); return !!(B && B.key === key && RUTA.a === key) && leerConv(key); }

  // ---------- Hoy (D-180, D-212, D-236) ----------
  const GRUPOS = [['acuerdos', 'Acuerdos'], ['pasado', 'Se ha pasado'], ['hoy', 'Hoy'], ['espera', 'Esperando al cliente'], ['falta', 'Falta programar']];   // «Acuerdos», as the Mac's (D-288)
  const CIFRAS = [['pasado', 'Se ha pasado'], ['hoy', 'Hoy'], ['man', 'Mañana'], ['espera', 'Esperando al cliente'], ['falta', 'Falta programar']];
  // «Inicio · Mensuales · Esporádicos» de Clientes (D-386, D-776): esta pestaña recuerda la última; una nueva, «Inicio»
  const K_CV = 'mesa-movil-cvista', ssG = k => { try { return W.sessionStorage.getItem(k); } catch (e) { return null; } }, ssS = (k, v) => { try { W.sessionStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };
  const CVS = [['inicio', 'Inicio', 'Clientes'], ['mensuales', 'Mensuales', 'Mensuales'], ['esporadicos', 'Esporádicos', 'Esporádicos']], cvDe = v => (CVS.find(x => x[0] === v) || CVS[0])[0];   // cada parte: su nombre y su título (D-772)
  let CVISTA = cvDe(ssG(K_CV));
  // the state shown in each list of Clientes (D-640, the Mac's, with the core's rule): this tab remembers it; a new one, «Activos»
  const K_CEST = 'mesa-movil-cest';
  let CEST = (() => { let c = null; try { c = JSON.parse(ssG(K_CEST) || 'null'); } catch (e) { /* */ } return { mensuales: c && typeof c.mensuales === 'string' ? c.mensuales : 'activo', esporadicos: c && typeof c.esporadicos === 'string' ? c.esporadicos : 'activo' }; })();
  const cestPoner = (kind, k) => { if (CEST[kind] === k) return; CEST = { ...CEST, [kind]: k }; ssS(K_CEST, JSON.stringify(CEST)); };
  function cestDe(kind, ests) { const E = X().estado; if (!E) return { k: null, l: [], menu: [], ver: false }; const r = E.vista(ests, CEST[kind]); if (r.k !== CEST[kind] && ests.length) cestPoner(kind, r.k); return r; }
  // a client's state as it is seen: the one being saved, if any (D-642)
  const estAhora = (id, est0) => { const o = enCurso(null, id, 'cliEstado'); return o && o.valor ? o.valor.estado : est0; };
  const estsYa = () => { const m = new Map(); for (const id of [...L.clientes.R.filas.map(f => f.c.id), ...(L.clientes.esps || []).map(e => e.id)]) { const e = estAhora(id, ''); if (e) m.set(id, e); } return m; };   // those being saved
  function cestLista() {   // the list of Clientes shown and its states
    const C = L.clientes, esp = CVISTA === 'esporadicos', Es = X().estado; if (!C) return null;
    // a card, with the state being saved too: one put on pause stops asking at once (D-773)
    const estF = f => Es ? Es.de(f.c) : 'activo', filas = C.R.filas.map(f => { const e = estAhora(f.c.id, estF(f)); return e === estF(f) ? f : C.R.con(f, e); }), E = C.esps || [], estE = e => estAhora(e.id, e.estado || 'activo');
    const kind = esp ? 'esporadicos' : 'mensuales', ce = cestDe(kind, esp ? E.map(estE) : filas.map(estF));
    return { kind, ce, filas: ce.k ? filas.filter(f => estF(f) === ce.k) : filas, esps: ce.k ? E.filter(e => estE(e) === ce.k) : E };
  }
  let FILTRO = null, VER_TODO = {}, AVT = false;   // AVT: el interruptor «Tareas» de Hoy, apagado al abrir la app (D-271, punto 2; D-180)
  const mkFila = x => `${x.marca ? ' mk-' + x.marca : ''}${x.hecha ? ' hecha' : ''}`;   // la marca del núcleo, como en los Avisos del Mac (D-287, D-300)
  // Hoy se desliza (D-504): lo que sale de Hoy mientras se guarda (eliminada, hecha, cancelada, entregada o cobrada) ya está fuera por su
  // id, como citaFuera: el reparto de los grupos es del núcleo (personal.js) y aquí no se copia. También lo ya aplicado que Hoy aún no ha
  // vuelto a leer: sin eso, entre aplicar su operación y releer, otro pintado devolvía la fila con su cifra, o con su hora o su texto de antes
  // (D-507). Se apunta al aplicarse (hoyAplicada) y se olvida cuando lo ve una lectura de Hoy que empezó después
  // lot 3b (D-509): a delivery's deadline and eliminating it, an invoice's due day, an agreement's date to renegotiate and a campaign's
  // deliverable done (its slot is its campaign: a deliverable is told by its «ent», opS)
  let HOY_N = 0, HOY_OK = 0; const HOY_SALE = new Map(), HOY_CAMPOS = new Set(['tareaEliminar', 'citaEliminar', 'tarea', 'estado', 'entHecha', 'cobCobrada', 'cobEfectivo', 'fecha', 'sesInicio', 'tareaFecha', 'tareaTexto', 'entFecha', 'entEliminar', 'cobVence', 'acuRenegociar', 'campEnt', 'tareaFin', 'trabEntregado', 'trabLimite']);
  // an invoice paid, by transfer or in cash (D-735): two operations of one same field — the new one replaces the other, and either is «being saved»
  const campoBase = c => (c === 'cobEfectivo' ? 'cobCobrada' : c === 'tareaClientes' || c === 'tareaPersonal' ? 'tareaCliente' : c);   // de quién es una tarea, un solo campo (D-837)
  const opK = (key, slot, campo) => `${key || ''}|${slot}|${campoBase(campo)}`, opS = o => o.campo === 'campEnt' ? o.slot + '|' + ((o.valor || {}).ent || '') : o.slot;
  const SALE_HOY = { tareaEliminar: () => true, citaEliminar: () => true, tarea: v => !!v.hecha, estado: v => v.v === 'cancelado', entHecha: v => !!v.entregada, cobCobrada: v => !!v.cobrada, cobEfectivo: v => !!v.cobrada, entEliminar: () => true, acuRenegociar: v => !v.renegociar || !X().cob.renegAvisa(v.renegociar, hoy()), campEnt: v => !!v.hecho, trabEntregado: v => !!v.entregada };   // «Hecho» to its next period, past the line's days too (D-537)
  const saleDeHoy = op => !!op && !!SALE_HOY[op.campo] && SALE_HOY[op.campo](op.valor || {});
  function hoyAplicada(op) {
    const k = opK(op.key, opS(op), op.campo); HOY_SALE.delete(k);
    if (op.campo === 'tareaDevolver') HOY_SALE.delete(opK(op.key, op.slot, 'tareaEliminar'));   // its «Deshacer»
    if (op.campo === 'entDevolver') HOY_SALE.delete(opK(op.key, op.slot, 'entEliminar'));   // D-509
    if (HOY_CAMPOS.has(op.campo)) HOY_SALE.set(k, { ...op, n: HOY_N });
  }
  // each paint of Hoy reads the queue once (DZ-5): the last live operation of each field; and a post's boards: its own and, in a colab,
  // its partner's of the same month (their two copies share an id, and the core joins them in one row, F-5)
  function hoyCtx() {
    const m = new Map(); for (const o of opsLeer()) if (o.estado === 'nueva') m.set(opK(o.key, opS(o), o.campo), o);
    const viva = (key, slot, campo) => m.get(opK(key, slot, campo)) || null, hecha = (key, slot, campo) => HOY_SALE.get(opK(key, slot, campo)) || null, op = (key, slot, campo) => viva(key, slot, campo) || hecha(key, slot, campo);
    const keys = x => { const mes = (String(x.B.key).match(/-(\d{4}-\d{2})$/) || [])[1]; return [...new Set([x.B.key, ...(mes ? (x.clientes || []).map(c => c + '-' + mes) : [])])]; };
    // a post's date and state being saved (viva) or applied and not yet read again (gira false: already saved, without its ring)
    const pub = x => { let fecha = null, estado = null, gira = false; for (const k of keys(x)) { const f = viva(k, x.s.id, 'fecha'), e = viva(k, x.s.id, 'estado'); if (f || e) gira = true; fecha = f || hecha(k, x.s.id, 'fecha') || fecha; estado = e || hecha(k, x.s.id, 'estado') || estado; } return fecha || estado ? { fecha, estado, gira } : null; };
    return { viva, hecha, op, keys, pub };
  }
  function hoyFuera(x, V) {
    if (x.tipo === 'sesion') return saleDeHoy(V.op(null, x.k.id, 'citaEliminar'));
    if (x.tipo === 'tarea') return saleDeHoy(V.op(null, x.k.id, 'tareaEliminar')) || saleDeHoy(V.op(null, x.k.id, 'tarea'));
    if (x.tipo === 'post') return V.keys(x).some(k => saleDeHoy(V.op(k, x.s.id, 'estado')));
    if (x.tipo === 'entrega') return saleDeHoy(V.op(null, x.r.id, 'entHecha')) || saleDeHoy(V.op(null, x.r.id, 'entEliminar'));   // D-505, D-509
    if (x.tipo === 'sentrega') return saleDeHoy(V.op(null, x.k.id, 'trabEntregado')) || saleDeHoy(V.op(null, x.k.id, 'citaEliminar'));   // D-789
    if (x.tipo === 'cobro') return saleDeHoy(V.op(null, x.r.id, 'cobCobrada'));
    if (x.tipo === 'acuerdo') return !!x.a.id && saleDeHoy(V.op(null, x.a.id, 'acuRenegociar'));   // «Hecho» (D-509)
    if (x.tipo === 'centrega') return saleDeHoy(V.op(null, x.c.id + '|' + x.e.id, 'campEnt'));
    return false;
  }
  const hoyK = id => { const x = L.hoy && (L.hoy.items || []).find(y => y.k && y.k.id === id); return x ? x.k : null; };   // a task or a session of Hoy, its record
  const hoyCuando = (dia, hora, enMedio) => (dia ? [corto(dia), hora].filter(Boolean).join(' ') : enMedio ? 'sin fecha' : 'Sin fecha');
  function lineaAviso(x, V) {
    V = V || hoyCtx();
    const quien = x.clientes.map(nombreCli).join(x.tipo === 'sesion' || x.tipo === 'tarea' ? ' · ' : ' × '), cls = mkFila(x);
    if (x.tipo === 'entrega') {   // una entrega pasada sin entregar (D-290): su mes, para mirarla
      const r = x.r, que = r.que || 'Entrega sin título';
      // its new deadline being saved (with its ring, it doesn't slide, D-503) or saved and not yet read again: already the new one, with
      // its state of then from the core (D-509)
      const fv = V.viva(null, r.id, 'entFecha'), fo = fv || V.hecha(null, r.id, 'entFecha'), fe = fo ? (fo.valor || {}).fecha || r.fecha : r.fecha;
      const pas = !fo || X().ent.estado({ ...r, fecha: fe }, hoy()) === 'pasada';
      const f = fila({ cls: pas ? cls : '', a: `data-ir="cli/${esc(r.cliente)}"`, izq: icoFila('paquete', pas), t1: esc(que), t2: `${esc(quien)} · ${pas ? `<span class="roja">sin entregar · ${esc(corto(fe))}</span>` : `antes del ${esc(corto(fe))}`}`, gira: !!fv });   // su página (D-312)
      if (fv) return f;
      const b = (a, c, i, t) => dzB(a, c, i, t, que, `data-id="${esc(r.id)}"`);
      return dzEnv('ent:' + r.id, f, b('dzentfecha', 'gris', 'cal', 'Fecha') + b('dzenthecha', 'gris', 'check', 'Hecha') + b('dzentelim', 'elim', 'basura', 'Eliminar'), true);   // «Fecha» · «Hecha» (its box's, D-505) · «Eliminar» (D-509)
    }
    if (x.tipo === 'sentrega') {   // a session past its date to deliver (D-789): it opens its page; as a delivery, its new date being saved is already the new one
      const k = x.k, que = k.txt || 'Sesión', fv = V.viva(null, k.id, 'trabLimite'), fo = fv || V.hecha(null, k.id, 'trabLimite'), fe = fo ? (fo.valor || {}).fecha || '' : x.dia, pas = !!fe && fe < hoy();
      const f = fila({ cls: pas ? cls : '', a: `data-ir="ses/${esc(k.id)}"`, izq: icoFila('paquete', pas), t1: esc(que), t2: `${esc(x.clientes.map(nombreCli).join(' · '))} · ${pas ? `<span class="roja">sin entregar · ${esc(corto(fe))}</span>` : fe ? `antes del ${esc(corto(fe))}` : 'sin fecha'}`, gira: !!fv });
      if (fv) return f;
      const b = (a, i, t) => dzB(a, 'gris', i, t, que, `data-id="${esc(k.id)}"`);
      return dzEnv('sen:' + k.id, f, b('dzsenfecha', 'cal', 'Fecha') + b('dzsenhecha', 'check', 'Entregada'), true);
    }
    if (x.tipo === 'centrega') {   // un entregable de una campaña (D-392): vencido sin hacer, o esperando al cliente; abre su campaña (D-394)
      const apr = x.e.estado === 'aprobar', pas = x.cat === 'pasado';
      const f = fila({ cls, a: `data-ir="cmp/${esc(x.c.id)}"`, izq: icoFila('bandera', pas && !apr), t1: esc(x.e.nombre || 'Entregable'), t2: `${esc(x.c.nombre || 'Campaña')}${quien ? ' · ' + esc(quien) : ''} · ${apr ? '<span class="acc">por aprobar</span>' : pas ? `<span class="roja">sin hacer · ${esc(corto(x.dia))}</span>` : esc(corto(x.dia))}` });
      // gone past without being done, «Hecho» (D-509): the operation of its page (campEnt, D-394), with «Deshacer»; one waiting for the
      // client doesn't slide
      return pas && !apr ? dzEnv(`cent:${x.c.id}:${x.e.id}`, f, dzB('dzcenthecho', 'gris', 'check', 'Hecho', x.e.nombre || 'Entregable', `data-c="${esc(x.c.id)}" data-id="${esc(x.e.id)}"`), true) : f;
    }
    if (x.tipo === 'informe') {   // el «Cómo fue» del mes pasado (D-362): lo dice el núcleo; lo carga Claude, no se abre nada
      const mt = (M.personal._p && M.personal._p.MESL ? M.personal._p.MESL : [])[+x.mes.slice(5, 7) - 1] || x.mes;
      return `<div class="fila inf">${icoFila('grafica')}<span class="tx"><span class="t1">Falta el «Cómo fue» de ${esc(mt)}</span><span class="t2">${esc(x.clientes.map(nombreCli).join(' · '))}</span></span></div>`;
    }
    if (x.tipo === 'acuerdo') {   // renegociar (D-288): lo dice el núcleo (personal.js); tocarlo abre su hoja y se desliza (D-509)
      // its new date being saved (with its ring, it doesn't slide) or saved and not yet read again: already the new one, unmarked until
      // Hoy is read again (as a post, D-507)
      const id = x.a.id || '', rv = id ? V.viva(null, id, 'acuRenegociar') : null, ro = rv || (id ? V.hecha(null, id, 'acuRenegociar') : null), nd = ro ? (ro.valor || {}).renegociar || '' : '';
      const acC = y => M.personal._p && M.personal._p.acuerdoCuando ? M.personal._p.acuerdoCuando(y) : corto(y.dia);
      const pas = !ro && x.cat === 'pasado', cu = ro ? acC({ ...x, a: { ...x.a, renegociar: nd }, dia: nd, n: X().cob.difDias(hoy(), nd) }) : acC(x);
      // its line, up to three lines, broken only between its pieces (one by stretches says its period and the next amount, D-538)
      const f = fila({ cls: (ro ? '' : cls) + ' mv-acu', a: `data-a="acuerdo" data-id="${esc(id)}" data-c="${esc(x.c.id)}"`, izq: icoFila('reloj', pas), t1: 'Renegociar el acuerdo', t2: `<span class="tz">${esc(quien)} ·</span> ${pas ? `<span class="roja">${trozos(cu)}</span>` : trozos(cu)}`, gira: !!rv });
      if (rv || !id) return f;
      const b = (a, c, i, t) => dzB(a, c, i, t, 'Renegociar el acuerdo de ' + quien, `data-id="${esc(id)}" data-c="${esc(x.c.id)}"`);
      return dzEnv('acu:' + id, f, b('dzacufecha', 'gris', 'cal', 'Fecha') + b('dzacuhecho', 'gris', 'check', 'Hecho'), true);   // «Fecha» · «Hecho» (D-509)
    }
    if (x.tipo === 'cobro') {
      const C = X().cob, r = x.r, nf = r.factura ? 'Factura ' + r.factura : 'Factura de ' + C.nombreFrase(r);
      // its new due day being saved (with its ring, it doesn't slide) or saved and not yet read again: already the new one, with its state
      // of then from the core (D-509)
      const vv = V.viva(null, r.id, 'cobVence'), vo = vv || V.hecha(null, r.id, 'cobVence'), e = vo ? C.estado({ ...r, vence: (vo.valor || {}).vence || r.vence }, hoy()) : { k: 'retrasada', dias: x.dias };
      const ret = e.k === 'retrasada', t2 = ret ? `<span class="roja">${esc(e.dias === 1 ? 'retrasada 1 día' : `retrasada ${e.dias} días`)}</span>` : esc('vence el ' + corto((vo.valor || {}).vence));
      const f = fila({ cls: ret ? cls : '', a: `data-a="cobros" data-c="${esc(r.cliente)}"`, izq: icoFila('euro', ret), t1: `${esc(nf)} · ${esc(C.impTxt(r))}`, t2: `${esc(quien)} · ${t2}`, gira: !!vv });
      if (vv || !r.id || r.virtual) return f;
      const b = (a, c, i, t) => dzB(a, c, i, t, nf, `data-id="${esc(r.id)}"`);
      return dzEnv('cob:' + r.id, f, b('dzcobvence', 'gris', 'cal', 'Fecha') + b('dzcobrado', 'gris', 'check', 'Cobrado'), true);   // «Fecha» (D-509) · «Cobrado», its sheet's «Marcar cobrada» (D-505)
    }
    if (x.tipo === 'tarea' || x.tipo === 'sesion') {
      const ses = x.tipo === 'sesion', k = x.k;
      const reu = ses && k.sesion && k.sesion.clase === 'reunion';   // a meeting, its own drawing and word (D-291)
      // what is being saved, already seen with its ring (D-504): a session's new start (sesIni, D-501), a task's new text or date; meanwhile
      // the row doesn't slide (D-503) and its mark is the core's for what it will be (D-300)
      const i0 = ses ? sesIni(k) : null, tv = ses ? null : V.viva(null, k.id, 'tareaTexto'), fv = ses ? null : V.viva(null, k.id, 'tareaFecha');
      // its last day being saved or saved and not yet read again (D-592, tareaFin): the row already with its new days
      const fiv = ses ? null : V.viva(null, k.id, 'tareaFin'), fo = fiv || (ses ? null : V.hecha(null, k.id, 'tareaFin'));
      const fe = !ses && !fo ? V.viva(null, k.id, 'tareaFecha') || V.hecha(null, k.id, 'tareaFecha') : null, fm = fe && k.fin && k.fin.fecha ? finTras({ fecha: k.fecha, fin: k.fin.fecha }, fe.valor || '') : '';   // a new date moves its last day (the core's rule)
      const kf = fo ? { ...k, fin: fo.valor ? { fecha: fo.valor } : null } : fe ? { ...k, fin: fm ? { fecha: fm } : null } : k;
      const gira = !!((i0 && i0.op) || tv || fv || fiv);
      // applied and not yet read again (D-507): its new value, without its ring (it is saved)
      const ia = ses && !(i0 && i0.op) ? V.hecha(null, k.id, 'sesInicio') : null, tex = tv || (ses ? null : V.hecha(null, k.id, 'tareaTexto')), fop = fv || (ses ? null : V.hecha(null, k.id, 'tareaFecha'));
      const nuevo = !!((i0 && i0.op) || ia || fop);
      const dia = i0 && i0.op ? i0.fecha : ia ? (ia.valor || {}).fecha || '' : fop ? fop.valor || '' : x.dia, hora = i0 && i0.op ? i0.hora : ia ? ('hora' in (ia.valor || {}) ? ia.valor.hora || '' : x.hora) : fop ? '' : x.hora;
      const mk = (nuevo || fo) && M.personal._p && M.personal._p.marcaT ? M.personal._p.marcaT({ ...kf, fecha: dia || null }, hoy()) : x.marca, pas = nuevo || fo ? mk === 'pasado' : x.cat === 'pasado';
      const rg = !ses && !nuevo && M.personal._p && M.personal._p.rangoT ? M.personal._p.rangoT(kf) : '';   // a task of several days, its days (D-592)
      const t2 = `${reu ? 'Reunión' : ses ? 'Sesión' : 'Tarea'}${quien ? ' · ' + esc(quien) : ''}${nuevo ? ' · ' + esc(hoyCuando(dia, hora, true)) : rg ? ` · ${pas ? `<span class="roja">${esc(rg)}</span>` : esc(rg)}${x.hora ? ' · ' + esc(x.hora) : ''}` : pas ? ` · <span class="roja">${esc(corto(x.dia))}</span>` : x.hora ? ' · ' + esc(x.hora) : ''}`;
      const titulo = tex ? tex.valor : k.txt;
      const f = fila({ cls: `${mk ? ' mk-' + mk : ''}${x.hecha ? ' hecha' : ''}`, a: `data-a="tver" data-id="${esc(k.id)}"`, izq: icoFila(reu ? 'gente' : ses ? 'claqueta' : 'tareas', pas), t1: esc(titulo), t2, gira });
      if (gira) return f;
      // a session or a meeting: «Fecha» · «Eliminar», those of its page (D-501); a task: «Hecha» · «Eliminar» (here it has no box), and a
      // done one only «Eliminar», as in Tareas (D-388)
      if (ses) return dzSes(k.id, titulo, f);
      const b = (a, c, i, t) => dzB(a, c, i, t, titulo, `data-id="${esc(k.id)}"`);
      return dzEnv(k.id, f, (x.hecha ? '' : b('dzthecha', 'gris', 'check', 'Hecha')) + b('dzelim', 'elim', 'basura', 'Eliminar'), true);
    }
    if (x.tipo === 'historias') return fila({ a: `data-ir="mes/${esc(x.B.key)}/hist"`, izq: icoFila('historias'), t1: esc(plural(x.n, 'historia', 'historias')), t2: `${esc(quien)} · ${esc(plural(x.sin, 'sin programar', 'sin programar'))}` });
    const s = x.s, tp = X().tipoPost(s), esOtro = tp.txt === 'Foto' ? '' : tp.ico;
    const e0 = x.e === 'publicado' || !x.e ? null : { k: x.e, txt: (X().ESTADOS.find(z => z[0] === x.e) || [x.e, x.e])[1] }, estado = e0 ? est(e0) : '';
    const tyTxt = isReelTxt(s.type) ? s.type : tp.txt, a = `data-ir="pub/${esc(x.B.key)}/${esc(s.id)}"`, izq = miniFila(s.photos && s.photos[0], esOtro), t1 = `${esc(s.name)} <span class="ty ${TY[tyTxt] || 'foto'}">${esc(tyTxt)}</span>`;
    // its date or its state being saved (D-504): already the new one, with its ring and without «vencida» (as in the month's list, D-502);
    // meanwhile it doesn't slide (D-503); it changes group when Hoy is read again
    const o = V.pub(x);
    if (o) {
      // on its day, today or tomorrow, it keeps its mark and its hour on the right, as at rest; gone past, on another day or with another
      // state, unmarked until Hoy is read again (the core's mark then; never «vencida» while saving, D-502) and with its date written (D-507).
      // Being saved, with its ring and without sliding (D-503); applied and not yet read again, as it is now and sliding
      const { fVer, eVer } = pubVer({ fecha: { dia: x.dia, hora: x.hora } }, e0 || { k: x.e, txt: '' }, o), eTxt = eVer.txt ? est(eVer) : '';
      const suyo = fVer.dia === x.dia && !o.estado && (x.cat === 'hoy' || x.cat === 'man');
      const f = suyo ? fila({ cls, a, izq, t1, t2: eTxt, hr: fVer.hora || '', gira: o.gira }) : fila({ a, izq, t1, t2: `${esc(hoyCuando(fVer.dia, fVer.hora))}${eTxt ? ' · ' + eTxt : ''}`, gira: o.gira });
      return o.gira || (o.estado && (o.estado.valor || {}).v === 'publicado') ? f : dzPub({ key: x.B.key }, { id: s.id, nombre: s.name }, f);
    }
    let t2;
    if (x.cat === 'pasado') { const z = !x.mano && x.marca !== 'pasado' ? zDe(s, x.B) : null; t2 = `${esc(diaCorto(x.dia))}${x.hora ? ' ' + esc(x.hora) : ''} · ${x.mano ? '<span class="roja">publicar a mano</span>' : x.marca === 'pasado' ? '<span class="roja">sin programar</span>' : `<span class="roja">${z ? zPalabra(z) : 'vencida'}</span>`}`; }   // lo que dijo Zernio, en vez de «vencida» (D-472)
    else if (x.cat === 'espera') { const w = M.web && M.web.contestado ? M.web.contestado(x.B.client, s.id) : ''; t2 = `${w ? `<span class="acc">${esc(cap1(w))} en su web</span>` : x.e === 'noaprobado' ? '<span class="roja">Pidió cambios</span>' : estado} · ${esc(corto(x.dia))}${x.lleva ? ` · lleva ${x.lleva} días` : ''}`; }
    else if (x.cat === 'falta') t2 = `${esc(corto(x.dia))} · ${estado}${x.aMano ? ' · se programa a mano' : ''}`;
    else t2 = x.mano ? '<span class="acc">publicar a mano</span>' : estado;
    // it slides: «Fecha» · «Cancelar», those of its page (D-502); its key carries its board, as in a colab two clients' posts share an id.
    // In Hoy a cancelled post isn't listed (personal.js); a published one only if Zernio said it failed (below); what its page allows is
    // checked again on tapping (pubLeida)
    const f = fila({ cls, a, izq, t1, t2, hr: x.cat === 'hoy' || x.cat === 'man' ? x.hora : '' });
    // one the core keeps as published (it went on its own and Zernio said afterwards that it failed, D-472) doesn't slide: its page doesn't
    // move it either (D-507)
    return X().estadoDe && X().estadoDe(s) === 'publicado' ? f : dzPub({ key: x.B.key }, { id: s.id, nombre: s.name }, f);
  }
  const isReelTxt = t => /reel/i.test(String(t || ''));
  function pantHoy() {
    const R = L.hoy, h = hoy();
    const sw = `<button type="button" class="mv-sw" role="switch" aria-checked="${AVT}" data-a="avt"><span>Tareas</span><i aria-hidden="true"></i></button>`;   // como en la página del Mac (D-180)
    const engranaje = `<button type="button" class="ib mv-eng" data-ir="ajustes" aria-label="Ajustes">${ic('engranaje')}</button>`;   // «Ajustes» (D-522): en el sitio de la campana y la píldora
    let html = top({ extra: engranaje }) + `<main class="main" id="contenido"><div class="titulo"><div class="mv-tit"><h1>Hoy</h1>${sw}</div><p>${esc(fechaLarga(h))}</p></div>`;
    if (!R) return html + (L.error.hoy ? mal(L.error.hoy) : `<div class="lugar">Leyendo…</div>`) + '</main>' + tabs('hoy');
    // the five figures are the core's (D-212), less what is leaving Hoy while it is saved (D-506): counted by its id, as its list
    const V = hoyCtx(), sale = R.items.filter(x => !x.hecha && hoyFuera(x, V)), cifra = k => Math.max(0, (R.cifras[k] || 0) - sale.filter(x => x.cat === k).length);
    html += `<div class="cifras c5" role="group" aria-label="Resumen">${CIFRAS.map(([k, t]) => { const n = cifra(k); return `<button type="button" class="cifra${k === 'pasado' && n ? ' roja' : ''}${FILTRO === k ? ' on' : ''}" data-a="filtro" data-k="${k}" aria-pressed="${FILTRO === k}"${n || FILTRO === k ? '' : ' disabled'}><span class="v num">${n}</span><span class="k">${t}</span></button>`; }).join('')}</div>`;
    const por = c => R.items.filter(x => x.cat === c && !hoyFuera(x, V)), linea = x => lineaAviso(x, V);
    let alguno = false;
    for (const [k, t] of GRUPOS) {
      if (FILTRO && FILTRO !== k && !(k === 'hoy' && FILTRO === 'man')) continue;
      const l = k === 'hoy' ? (FILTRO === 'man' ? [] : por('hoy')) : por(k), lm = k === 'hoy' && FILTRO !== 'hoy' ? por('man') : [];
      if (!l.length && !lm.length) continue;
      alguno = true;
      const tope = VER_TODO[k] || FILTRO ? Infinity : k === 'falta' ? 3 : 8;
      if (k === 'hoy') {
        html += `<section class="sec"><div class="sec-h"><h2>${FILTRO === 'man' ? 'Mañana' : 'Hoy'} <span class="n num">${FILTRO === 'man' ? lm.length : l.length || ''}</span></h2></div>`;
        if (FILTRO !== 'man') html += l.length ? `<div class="lista">${l.map(linea).join('')}</div>` : `<p class="solo-mac" style="margin-top:0">Nada para hoy</p>`;
        if (lm.length) html += `${FILTRO === 'man' ? '' : `<div class="sub-h">Mañana <span class="num">${lm.length}</span></div>`}<div class="lista">${lm.map(linea).join('')}</div>`;
        html += `</section>`; continue;
      }
      html += `<section class="sec"><div class="sec-h${k === 'pasado' ? ' roja' : ''}"><h2>${t} <span class="n num">${l.length}</span></h2>${l.length > tope ? `<button type="button" class="lnk" data-a="vertodo" data-k="${k}">Ver las ${l.length}</button>` : ''}</div><div class="lista">${l.slice(0, tope).map(linea).join('')}</div></section>`;
    }
    if (!alguno) html += vacio('Nada pendiente', FILTRO ? 'Con este filtro no hay avisos.' : 'Todo está al día.');
    return html + '</main>' + tabs('hoy');
  }

  // ---------- Clientes ----------
  // a client's state (D-642): its row «Estado» on the page of a client of «Solo contenido» and of a sporadic one, and its sheet, as a
  // post's; «Cancelado» asks its reason (optional) and, with posts «Programado» from today on, Terminado or Cancelado say how many: its
  // question, the next step of the same sheet. One operation (cliEstado, its own queue), with the core's rule
  const EST_SUB = { lead: 'Contacto o propuesta: aún no hay trabajo', activo: 'Trabajando con él: todo, como hoy', pausa: 'Parado un tiempo; solo sus cobros', terminado: 'Trabajo acabado; se guarda todo', cancelado: 'Se fue; con su motivo' };
  function estFila(id, est0) {
    const E = X().estado; if (!E) return '';
    const o = enCurso(null, id, 'cliEstado'), est = o && o.valor ? o.valor.estado : est0, off = sinRed();
    return `<div class="grupo mv-estg"><button type="button" class="campo" data-a="cliest" data-c="${esc(id)}"${off || o ? ' disabled' : ''}${o ? ' aria-busy="true"' : ''}><span class="k">Estado</span><span class="v">${esc(E.nombre(est))}</span>${o ? GIRA : `<span class="chev">${ic('der')}</span>`}</button></div>`;
  }
  function pantClientes() {
    const C = L.clientes;
    let html = top() + `<main class="main" id="contenido">`;
    // the part in the title (D-772): the bar below already says «Clientes»
    const esp = CVISTA === 'esporadicos', ini = CVISTA === 'inicio', tit = CVS.find(x => x[0] === CVISTA)[2];
    if (!C) return html + `<div class="titulo"><h1>${tit}</h1></div>` + (L.error.clientes ? mal(L.error.clientes) : `<div class="lugar">Leyendo…</div>`) + '</main>' + tabs('clientes');
    let G = null; try { G = C.R.inicio(estsYa()); } catch (e) { console.error('Mesa · Inicio', e); }   // on its own: the other two parts never fall with it (D-781)
    const cuantos = { inicio: G ? G.reduce((n, g) => n + g.l.length, 0) : '', mensuales: C.R.filas.length, esporadicos: (C.esps || []).length };
    // the three parts (D-207, D-776): this tab remembers the last one, without a step back (D-386). Its name, loose, and its number in a span: so the app reads them
    const seg = `<div class="seg mv-tkp" role="tablist" aria-label="Clientes">${CVS.map(([k, t]) => `<button type="button" role="tab" class="${CVISTA === k ? 'on' : ''}" aria-selected="${CVISTA === k}" data-a="cvista" data-v="${k}" data-t="${`${t} ${cuantos[k]}`.trim()}">${t} <span class="num">${cuantos[k]}</span></button>`).join('')}</div>`;
    if (ini) return html + `<div class="titulo"><h1>${tit}</h1></div>` + seg + (G ? inicioHTML(G) : mal('No se pudo preparar «Inicio».')) + '</main>' + tabs('clientes');
    const Q = cestLista(), filas = Q.filas, E = Q.esps;   // only the state chosen (D-640)
    const n0 = (Q.ce.l.find(x => x.k === Q.ce.k) || {}).n || 0, pill = Q.ce.ver ? `<button type="button" class="mv-cest" data-a="cest" aria-haspopup="dialog" aria-label="${esc(`${X().estado.plural(Q.ce.k)}: ${n0}. Cambiar el estado que se ve`)}">${esc(X().estado.plural(Q.ce.k))} <span class="num">${n0}</span>${ic('abajo')}</button>` : '';
    html += `<div class="titulo"><div class="mv-cest-h"><h1>${tit}</h1>${pill}</div></div>`;
    html += seg;
    // the sporadic ones by how their work stands (D-786): the core's groups, with what this iPhone is still saving
    if (esp) {
      if (!E.length) return html + vacio('Sin esporádicos', 'Se dan de alta en el escritorio.') + '</main>' + tabs('clientes');
      let GE = null; const PP = M.personal._p, ov = espOv(); try { GE = PP.espGrupos(E, ov); } catch (e) { console.error('Mesa · Esporádicos', e); }
      return html + (C.sinCob ? SIN_COB() : '') + (GE ? GE.map(g => `<section class="sec tje-g" data-sec="${g.k}" aria-labelledby="mv-esg-${g.k}"><div class="sec-h"><h2 id="mv-esg-${g.k}">${esc(g.t)} <span class="n num">${g.l.length}</span></h2></div><div class="clis">${g.l.map(f => espFila(f, PP, ov)).join('')}</div></section>`).join('') : mal('No se pudieron preparar los esporádicos.')) + '</main>' + tabs('clientes');
    }
    if (!filas.length) return html + vacio('Sin clientes todavía', 'Se dan de alta en el escritorio.') + '</main>' + tabs('clientes');
    // the card, its order and its words, the core's, as in the Mac (D-946 to D-951); it opens its month
    const P = M.personal._p, U = new Map(C.R.urgencia().map(u => [u.id, u]));
    html += `<div class="clis" style="margin-top:18px">${P.porUrgencia(filas, C.R).map(f => dzCli(f.c.id, f.c.name, cliFila(f, U.get(f.c.id), P))).join('')}</div>`;
    return html + '</main>' + tabs('clientes');
  }
  // what a monthly client opens, from its card and from «Inicio» (D-779): its month in course in «Lista», or its last one; the page of one of
  // «Solo contenido»; who never had a month, nothing
  function abreCli(f) {
    if (f.cont) return `data-ir="cli/${esc(f.c.id)}"`;
    const m = f.meses[0], B = m.B, b = B || L.clientes.boards.filter(b => b.client === f.c.id).sort((a, b) => String(b.month).localeCompare(String(a.month)))[0];
    return b ? `data-ir="mes/${esc(b.key)}/lista/${esc(B ? m.m : '')}"` : 'disabled';
  }
  // «Inicio» (D-776 to D-778): who is in each group and its words, the core's (R.inicio); here, only its row. The icons, those each thing already has in Hoy
  const INI_ICO = { pub: 'foto', historias: 'historias', mes: 'cal', entrega: 'paquete', centrega: 'bandera', sesion: 'claqueta', reunion: 'gente', cobro: 'euro', acuerdo: 'reloj', tarea: 'tareas', espera: 'msg' };
  const SIN_COB = () => `<div class="mv-inco" role="status">${ic('alerta')}<span>No se pudieron leer los cobros.</span></div>`;   // unread payments aren't «nobody owes anything» (D-781)
  function inicioHTML(G) {
    if (!L.clientes.R.filas.length && !(L.clientes.esps || []).length) return vacio('Sin clientes todavía', 'Se dan de alta en el escritorio.');
    return (L.clientes.sinCob ? SIN_COB() : '')
      + G.map(g => `<section class="sec mv-in" data-sec="${g.k}" aria-labelledby="mv-in-${g.k}"><div class="sec-h"><h2 id="mv-in-${g.k}">${esc(g.t)} <span class="n num">${g.l.length}</span></h2></div><div class="lista">${g.l.map(iniFila).join('')}</div></section>`).join('');
  }
  function iniFila(x) {
    const m = x.motivo, abre = x.f ? abreCli(x.f) : `data-ir="esp/${esc(x.id)}"`;
    const voz = [x.nombre, x.tag, m ? m.txt + (m.cola ? ', ' + m.cola : '') : '', x.dcha, x.otrosTxt].filter(Boolean).join('. ');   // said whole: Safari joins the pieces of a flex row («Café NubeFoto»), with a space between them too
    return `<button type="button" class="fila mv-inf" data-c="${esc(x.id)}" aria-label="${esc(voz)}" ${abre}>${av(x.id)}<span class="mv-int"><span class="mv-inh"><b class="mv-inn">${esc(x.nombre)}</b>${x.tag ? ` <span class="mv-intg">${esc(x.tag)}</span>` : ''}</span>`
      + (m ? ` <span class="mv-inm ${x.tono}">${ic(INI_ICO[m.k] || 'reloj')}<span class="${m.cola ? 'mv-inx' : m.k === 'tarea' ? 'mv-inl' : ''}">${m.cola ? `<span class="mv-inz">${esc(m.txt)}</span><span class="mv-inc"> · ${esc(m.cola)}</span>` : esc(m.txt)}</span></span>` : '') + '</span>'
      + (x.otros.length ? ` <span class="mv-ino" role="img" aria-label="${esc(x.otrosTxt)}">${x.otros.map(o => `<span data-k="${o.k}"${o.tarde ? ' class="tarde"' : ''}>${ic(INI_ICO[o.k] || 'reloj')}</span>`).join('')}</span>` : '')
      + (x.dcha ? ` <span class="mv-ind">${esc(x.dcha)}</span>` : '') + `<span class="chev">${abre === 'disabled' ? '' : ic('der')}</span></button>`;   // with nowhere to go, its place empty: the days stay in their column
  }

  // under a client in «Clientes» (D-424): its campaign in progress and its payment line, the Mac's (the core's); each its own button,
  // never one inside the other: the campaign opens it, the payment its unpaid invoices; its payment first, as in the Mac (D-768)
  const cmpLineas = l => l.map(x => `<button type="button" class="mv-clc" data-ir="cmp/${esc(x.id)}">${ic('bandera')}<span>${esc(x.nombre)}${x.faltaTxt ? ` <span class="m">· ${esc(x.faltaTxt)}</span>` : ''}</span></button>`).join('');
  // all paid, or unread: nothing to open, so it isn't a button
  function cliFila(f, u, P) {
    const id = f.c.id, abre = abreCli(f), off = abre === 'disabled', l = lineasDe(id, true);
    const b = P.filaHTML(f, u, { av: x => av(x, true), bt: off ? 'disabled' : '', cob: (c, x, nombre) => (c.mal || c.k === 'ok' ? ['div', ''] : ['button', `type="button" data-a="cobros" data-c="${esc(x)}" aria-label="${esc(`Cobros de ${nombre}: ${c.todo}`)}"`]), crea: (x, t) => `data-a="crearmes" data-t="${esc(t)}"` });
    return `<div class="mv-clw"><div class="cli clf" data-c="${esc(id)}"${off ? '' : ' ' + abre}>${b}</div>${l.length ? `<div class="mv-clx tj-x2">${cmpLineas(l)}</div>` : ''}</div>`;
  }
  // a sporadic client's card in «Clientes» (D-386, D-786): the core's, as the Mac's — its group, its words and its two boxes —, with its
  // campaign in progress under it (D-424). What is being saved counts already (espOv), with its ring
  const espOv = () => { const ent = new Map(), cob = new Map(); for (const o of opsLeer()) if (o.estado === 'nueva') { const v = o.valor || {}; if (o.campo === 'trabEntregado') ent.set(o.slot, v.entregada || ''); else if (campoBase(o.campo) === 'cobCobrada') cob.set(o.slot, { cobrada: v.cobrada || '', efectivo: v.efectivo === true }); } return { ent, cob, ests: estsYa() }; };
  function espFila(f, P, ov) {
    const enV = k => (k === 'ent' ? !!f.ent && ov.ent.has(f.ent.id) : !!f.cob && f.cob.de.some(x => ov.cob.has(x))), dis = k => (sinRed() || enV(k) ? ' disabled' : '') + (enV(k) ? ' aria-busy="true"' : '');
    const o = { av: id => av(id, true), der: ic('der'), sesion: ic('claqueta'), reunion: ic('gente'), check: ic('check', 3), gira: k => (enV(k) ? ' ' + GIRA : ''),
      at: k => k === 'ent' ? `data-a="esent" data-id="${esc(f.ent.id)}" data-c="${esc(f.id)}" data-e="${esc(f.ent.v)}"${dis('ent')}` : k === 'cob' ? `data-a="escob" data-id="${esc(f.cob.id)}" data-c="${esc(f.id)}"${dis('cob')}` : `data-a="cobros" data-c="${esc(f.id)}"` };
    const caj = P.espCajasHTML(f, o), cmp = cmpLineas(lineasDe(f.id, true)), b = `<button type="button" class="cli tj-b" data-ir="esp/${esc(f.id)}" aria-label="${esc(P.espVoz(f))}">${P.espCabHTML(f, o)}</button>`;
    return dzCli(f.id, f.nombre, caj || cmp ? `<div class="mv-clw tje">${b}${caj}${cmp ? `<div class="mv-clx tj-x2">${cmp}</div>` : ''}</div>` : b);
  }
  // ---------- un esporádico (D-386): su página en una columna, como la del Mac (D-377) y de lo mismo (el núcleo) ----------
  // Agenda (Próximas · Sin fecha · Pasadas) · Tareas · Notas, con «Hechas» plegado · Cobros, solo para leer. «+ Nuevo» crea una
  // tarea o una nota suya; cada cita se abre en su hoja de siempre (D-275). Arriba, el sitio de la línea de su campaña (lote 4)
  // «Hechas hoy · N» (D-411): what was done today, from the core, folded at the end of a list; open, its rows (unchecked, back)
  const hhoyHTML = (l, ab, a, fila) => l.length ? `<button type="button" class="mv-hechas" data-a="${a}" aria-expanded="${ab}">${ic(ab ? 'abajo' : 'der')}Hechas hoy <span class="num">${l.length}</span></button>${ab ? `<div class="lista">${l.map(fila).join('')}</div>` : ''}` : '';
  let ESP_H = false, ESP_HH = false;   // «Hechas · N» de sus notas y «Hechas hoy · N» de sus tareas (D-411): plegados al entrar
  function pantEsp() {
    const v = L.esp, vol = { atras: 'Clientes', destino: 'clientes' };
    if (!v || v.id !== RUTA.a) return top(vol) + `<main class="main" id="contenido">${L.error.esp ? mal(L.error.esp) : '<div class="lugar">Abriendo el cliente…</div>'}</main>` + tabs('clientes');
    if (v.falta) return top(vol) + `<main class="main" id="contenido">${vacio('Este cliente ya no está', 'Se borró o pasó a mensual en el escritorio.')}</main>` + tabs('clientes');
    const sec = (t, n, cuerpo, extra) => `<section class="sec"><div class="sec-h"><h2>${esc(t)}${n ? ` <span class="n num">${n}</span>` : ''}</h2>${extra || ''}</div>${cuerpo}</section>`;
    // each appointment slides (D-501): «Fecha» and «Eliminar»; while its new date is being saved, the row already says it (the core's span)
    const cita = k => { const i = sesIni(k), tr = i.op ? (i.fecha ? M.personal._p.tramo({ fecha: i.fecha, hora: i.hora }) : '') : k.tramo;
      const f = fila({ a: `data-ir="ses/${esc(k.id)}"`, izq: icoFila(k.reunion ? 'gente' : 'claqueta'), t1: esc(k.txt), t2: tr ? esc((k.reunion ? 'Reunión' : 'Sesión') + ' · ' + tr) : (k.reunion ? 'Reunión' : 'Sesión') + ' · sin fecha', gira: i.op });
      return i.op ? f : dzSes(k.id, k.txt, f); };
    const grupo = (t, l0) => { const l = l0.filter(k => !citaFuera(k.id)); return l.length ? `<p class="mv-esg">${esc(t)} <span class="num">${l.length}</span></p><div class="lista">${l.map(cita).join('')}</div>` : ''; };
    const ag = v.agenda, nCitas = [...ag.proximas, ...ag.sinFecha, ...ag.pasadas].filter(k => !citaFuera(k.id)).length;   // one being eliminated, already gone (D-460)
    const desde = v.desdeTxt ? `Esporádico desde ${v.desdeTxt}` : 'Esporádico';
    let html = top(vol) + `<main class="main" id="contenido"><div class="titulo mv-et"><div><h1>${esc(v.nombre)}</h1><p>${esc(desde)}</p></div><button type="button" class="lnk mv-nuevo" data-a="espnuevo"${sinRed() ? ' disabled' : ''}>${ic('mas', 2)}Nuevo</button></div>${lineasHTML(lineasDe(v.id))}` + estFila(v.id, v.estado || 'activo');   // its state (D-642)
    html += sec('Agenda', 0, nCitas ? grupo('Próximas', ag.proximas) + grupo('Sin fecha', ag.sinFecha) + grupo('Pasadas', ag.pasadas) : vacio('Sin sesiones ni reuniones', ''));
    const [vn, vh] = notasConOps(v.notas, v.hechas), vt = v.tareas.filter(dzFuera), nT = vt.filter(x => !x.hecha).length;   // lo que se está guardando, ya donde va (D-388)
    const fila2 = x => tareaHTML(x, { sin: v.id, fecha: true });
    html += sec('Tareas', nT, (vt.length ? `<div class="lista">${vt.map(fila2).join('')}</div>` : vacio('Sin tareas', '')) + hhoyHTML((v.hechasHoy || []).filter(dzFuera), ESP_HH, 'esphhoy', fila2));
    const hechas = vh.length ? `<button type="button" class="mv-hechas" data-a="esphechas" aria-expanded="${ESP_H}">${ic(ESP_H ? 'abajo' : 'der')}Hechas <span class="num">${vh.length}</span></button>${ESP_H ? `<div class="lista">${vh.map(fila2).join('')}</div>` : ''}` : '';
    html += sec('Notas', vn.length, (vn.length ? `<div class="lista">${vn.map(fila2).join('')}</div>` : vacio('Sin notas', '')) + hechas);
    const cb = v.cobros, facIn = f => `<span class="tx"><span class="t1">${esc(f.nombre)}${f.factura ? ` · <span class="num">${esc(f.factura)}</span>` : ''}</span><span class="t2"><span class="num">${esc(f.importe)}</span> · <span class="${f.estado === 'retrasada' ? 'roja' : f.estado === 'cobrada' ? '' : 'acc'}">${esc(f.estadoTxt)}</span></span></span>`;
    const fac = f => f.estado === 'cobrada' ? `<div class="fila inf mv-fac">${facIn(f)}</div>` : `<button type="button" class="fila mv-fac" data-a="cobros" data-c="${esc(v.id)}">${facIn(f)}<span class="chev">${ic('der')}</span></button>`;   // unpaid: «Marcar cobrada» (D-424)
    const tot = `<div class="mv-tot"><div><span>Cobrado</span><b class="num">${esc(cb.cobrado)}</b></div><div${cb.hayPendiente ? ' class="pend"' : ''}><span>Pendiente</span><b class="num">${esc(cb.pendiente)}</b></div></div>`;
    html += sec('Cobros', cb.n, cb.mal ? mal('No se pudieron leer los cobros.') : cb.n ? tot + `<div class="lista">${cb.facturas.map(fac).join('')}</div>` : vacio('Sin cobros', 'Se apuntan en el escritorio.'));
    return html + '</main>' + tabs('clientes');
  }

  // ---------- un cliente de solo contenido (D-312): su página, sin meses ----------
  // Lo da el núcleo (MV().cliente): sus entregas sin entregar por fecha (la pasada, en rojo), sus sesiones que vienen y, aparte,
  // las entregadas por meses. Para mirar: las entregas se apuntan en el escritorio, el enlace se abre fuera y una sesión se abre
  function pantCli() {
    const v = L.cli;
    if (!v || v.client !== RUTA.a) return top(volverMes()) + `<main class="main" id="contenido">${L.error.cli ? mal(L.error.cli) : '<div class="lugar">Abriendo el cliente…</div>'}</main>` + tabs('clientes');
    // each delivery with its box, as a task (D-426): marked, it stays a moment and goes to its month's «Entregadas», with «Deshacer»;
    // its link still opens outside (its icon, not «›»)
    // it slides too (D-509): «Fecha» (its deadline) · «Eliminar»; tapping its text opens its sheet with the same, and its link opens from
    // its icon. Its new deadline being saved: already the new one, with its ring and without sliding (D-503); one being eliminated, out
    const ent = r0 => { const fo = enCurso(null, r0.id, 'entFecha'), r = fo ? { ...r0, fecha: (fo.valor || {}).fecha || r0.fecha, estado: X().ent.estado({ ...r0, fecha: (fo.valor || {}).fecha || r0.fecha }, v.hoy) } : r0;
      const pe = enCurso(null, r.id, 'entHecha'), on = pe ? !!pe.valor.entregada : r.estado === 'entregada', que = r.que || 'Entrega sin título';
      const t2 = [r.cuanto ? esc(r.cuanto) : '', on ? `entregada el ${esc(corto((pe && pe.valor.entregada) || r.entregada))}` : r.estado === 'pasada' ? `<span class="roja">sin entregar · ${esc(corto(r.fecha))}</span>` : `antes del ${esc(corto(r.fecha))}`].filter(Boolean).join(' · ');
      const f = `<div class="tarea mv-enr${on ? ' hecha' : ''}${!on && r.estado === 'pasada' ? ' mk-pasado' : ''}"><button type="button" class="casilla" data-a="enthecha" data-id="${esc(r.id)}" role="checkbox" aria-checked="${on}" aria-label="${esc((on ? 'Entregada: ' : 'Marcar como entregada: ') + que)}"${sinRed() || pe ? ' disabled' : ''}${pe ? ' aria-busy="true"' : ''}>${ic('check', 2.5)}</button><span class="tx" data-a="enthoja" data-id="${esc(r.id)}" role="button" tabindex="0"><span class="tt">${esc(que)}${pe || fo ? ' ' + GIRA : ''}</span><span class="tm">${t2}</span></span>${r.enlace ? `<button type="button" class="ib mv-enf" data-a="enlace" data-u="${esc(r.enlace)}" aria-label="${esc('Abrir el enlace: ' + que)}">${ic('fuera')}</button>` : ''}</div>`; return pe || fo ? f : dzEnv('ent:' + r.id, f, dzB('dzentfecha', 'gris', 'cal', 'Fecha', que, `data-id="${esc(r.id)}"`) + dzB('dzentelim', 'elim', 'basura', 'Eliminar', que, `data-id="${esc(r.id)}"`)); };
    const ses = t => { const i = sesIni(t), f = fila({ a: `data-ir="ses/${esc(t.id)}"`, t1: esc(t.nombre), t2: esc([t.tipo, i.hora].filter(Boolean).join(' · ')), hr: i.fecha ? corto(i.fecha) : 'Sin fecha', gira: i.op }); return i.op ? f : dzSes(t.id, t.nombre, f); };   // slides too (D-501), but not while its date is being saved (D-503)
    const sec = (t, n, cuerpo) => `<section class="sec"><div class="sec-h"><h2>${esc(t)}${n ? ` <span class="n num">${n}</span>` : ''}</h2></div>${cuerpo}</section>`;
    const anio = m => m.slice(0, 4) === v.hoy.slice(0, 4) ? '' : ' ' + m.slice(0, 4);
    let html = top(volverMes()) + `<main class="main" id="contenido"><div class="titulo"><h1>${esc(v.nombre)}</h1><p>${esc(v.linea)}</p></div>${lineasHTML(lineasDe(v.client))}`;
    { const c = (X().CL || []).find(x => x.id === v.client); if (c && X().estado) html += estFila(v.client, X().estado.de(c)); }   // its state (D-642)
    const entFuera = r => !!enCurso(null, r.id, 'entEliminar'), pend = v.pendientes.filter(r => !entFuera(r));   // being eliminated: out (D-509)
    html += sec('Entregas', pend.length, pend.length ? `<div class="lista">${pend.map(ent).join('')}</div>` : vacio('Nada pendiente', 'Las entregas se apuntan en el escritorio.'));
    const sesP = v.sesiones.proximas.filter(t => !citaFuera(t.id));
    if (sesP.length) html += sec('Sesiones', sesP.length, `<div class="lista">${sesP.map(ses).join('')}</div>`);
    for (const g of v.entregadas) { const l = g.l.filter(r => !entFuera(r)); if (l.length) html += sec(mesNombre(g.m) + anio(g.m), 0, `<div class="lista">${l.map(ent).join('')}</div>`); }
    return html + '</main>' + tabs('clientes');
  }


  // ---------- una campaña (D-394): su página en una columna, la del Mac ya limpia (el dibujo aprobado del punto de control) ----------
  // Todo sale de campanas.js (M.campanasUI.movil.vista): fechas, cuentas, D±n, estados, totales. Aquí solo se dibuja: sus fechas como una
  // lista (lo próximo y «N más» con lo pasado), sus entregables por grupos (lo pendiente; «N más» abre todos), «En el feed» abre su mes,
  // su brief (las preguntas sin responder de su reunión: se contestan aquí, con la operación de la reunión, sesPregunta), sus acciones
  // y sus creadores, uno debajo del otro, y sus números para leer. Se marca un entregable (campEnt); lo que el cliente no ve, con su ojo
  const N_CMP = { fechas: 5, entregables: 4, brief: 3, acciones: 4, ideas: 3, creadores: 3 };
  function lineasHTML(l) {   // a client's campaigns, one line each, at the top of its page or its month (D-394)
    if (!l || !l.length) return '';
    return `<div class="lista mv-cl">${l.map(x => fila({ a: `data-ir="cmp/${esc(x.id)}"`, izq: icoFila('bandera'), t1: esc(x.nombre), t2: [x.faltaTxt ? `<span class="${x.acc ? 'acc' : ''}">${esc(x.faltaTxt)}</span>` : '', esc(x.corta)].filter(Boolean).join(' · ') })).join('')}</div>`;
  }
  function volverCmp(v) {
    const pv = prevDe(), cli = v && v.cliente;
    if (pv && /^(esp|cli|mes)\//.test(pv)) return { atras: cli ? cli.nombre : nombreCli(pv.slice(4)), destino: pv };
    if (!cli) return { atras: 'Clientes', destino: 'clientes' };
    if (cli.tipo === 'esp') return { atras: cli.nombre, destino: 'esp/' + cli.id };
    if (cli.tipo === 'cont') return { atras: cli.nombre, destino: 'cli/' + cli.id };
    if (v.feed && v.feed.key) return { atras: cli.nombre, destino: `mes/${v.feed.key}/lista` };
    return { atras: 'Clientes', destino: 'clientes' };
  }
  const cmpCurso = (slot, campo, f) => opsLeer().filter(o => o.estado === 'nueva' && o.slot === slot && o.campo === campo && (!f || f(o.valor || {}))).pop();
  const ojoCmp = oc => oc ? `<span class="oj" role="img" aria-label="El cliente no lo ve">${ic('ojoNo')}</span>` : '';
  // o.ojo / o.mas: its eye (a button: the client sees it or not) and its «+», on the right of its header (D-423)
  const secCmp = (t, n, oc, cuerpo, o = {}) => `<section class="sec"><div class="sec-h mv-csh"><h2>${esc(t)}${n ? ` <span class="n num">${esc(n)}</span>` : ''}${o.ojo ? '' : ojoCmp(oc)}</h2>${o.ojo || o.mas ? `<div class="mv-csb">${o.ojo || ''}${o.mas || ''}</div>` : ''}</div>${cuerpo}</section>`;
  const masCmp = (k, txt) => txt ? `<button type="button" class="mv-cmas" data-a="cmpmas" data-k="${k}">${esc(txt)}</button>` : '';
  // its dates: a day, its icon, its name (a hito in bold, with its D) and its hour; a session or a meeting opens its sheet
  function fechaCmp(x, hoja) {
    const ico = x.k === 'hito' ? 'bandera' : x.k === 'reunion' ? 'gente' : 'claqueta', sub = x.k === 'hito' ? x.rel : x.hora;
    const dentro = `<span class="mv-cf-d num">${esc(x.diaTxt)}</span><span class="mv-cf-i">${ic(ico)}</span><span class="mv-cf-t"><span class="mv-cf-n">${x.k === 'hito' ? `<b>${esc(x.nombre)}</b>` : esc(x.nombre)}</span>${sub ? `<span class="mv-cf-s num">· ${esc(sub)}</span>` : ''}</span>`;
    if (x.k === 'hito') { const b = `<button type="button" class="mv-cf-r h" data-a="cmped" data-k="hito" data-id="${esc(x.id)}"${cmpGira(x.id) ? ' aria-busy="true"' : ''}>${dentro}${cmpGira(x.id) ? GIRA : `<span class="chev">${ic('der')}</span>`}</button>`; return hoja || x.ancla ? b : dzCmp('hito', x.id, x.nombre, b, true); }   // a date opens its sheet (D-423)
    return `<button type="button" class="mv-cf-r" ${hoja ? `data-a="cmpir" data-r="ses/${esc(x.id)}"` : `data-ir="ses/${esc(x.id)}"`}>${dentro}<span class="chev">${ic('der')}</span></button>`;
  }
  // a deliverable: its circle marks it done (a post of its board opens it, it isn't marked here)
  function entCmp(v, x, hoja) {
    if (x.k === 'p') {
      const a = hoja ? `data-a="cmpir" data-r="pub/${esc(x.key)}/${esc(x.id)}"` : `data-ir="pub/${esc(x.key)}/${esc(x.id)}"`;
      return `<button type="button" class="tarea mv-ce${x.hecho ? ' hecha' : ''}" ${a}><span class="mv-ctb">${ic('tablero')}</span><span class="tx"><span class="tt">${esc(x.nombre)}</span><span class="tm"><span>${esc([x.tipo, x.diaTxt, x.estadoTxt].filter(Boolean).join(' · '))}</span></span></span>${x.aprobar ? '<span class="mv-cp">Por aprobar</span>' : ''}</button>`;
    }
    const pe = cmpCurso(v.id, 'campEnt', o => o.ent === x.id), on = pe ? !!pe.valor.hecho : x.hecho, dis = sinRed() || pe ? ' disabled' : '';
    const gi = pe || cmpGira(x.id), fila = `<div class="tarea mv-ce${on ? ' hecha' : ''}"><button type="button" class="casilla mv-cc${on ? ' on' : ''}" data-a="cmpent" data-id="${esc(x.id)}" aria-pressed="${on}" aria-label="${esc(x.nombre)}: hecho"${dis}${pe ? ' aria-busy="true"' : ''}>${ic('check', 3)}</button><span class="tx" data-a="cmped" data-k="ent" data-id="${esc(x.id)}" role="button" tabindex="0"><span class="tt">${esc(x.nombre)}${gi ? ' ' + GIRA : ''}</span><span class="tm"><span>${esc([x.tipo, x.diaTxt].filter(Boolean).join(' · '))}</span></span></span>${x.aprobar && !on ? '<span class="mv-cp">Por aprobar</span>' : x.estadoTxt && !on && x.estado === 'no' ? `<span class="mv-cp no">${esc(x.estadoTxt)}</span>` : ''}</div>`;
    return hoja ? fila : dzCmp('ent', x.id, x.nombre, fila);   // its name opens its sheet; on the page it slides to «Eliminar» (D-423)
  }
  const gCmp = g => g.nombre ? `<p class="mv-cg"><b>${esc(g.nombre)}</b> · <span class="num">${g.k} de ${g.n}</span></p>` : '';
  // a question in its sheet «Brief» (D-462): its answer below it (or «Toca para responder»), its circle; as a session's page draws it
  const BRF = new Map();   // a group of its sheet opened or folded by hand (else: open if something is left to answer)
  function pqBrief(v, i) {
    const r = v.brief.reunion, po = cmpCurso(r.id, 'sesPregunta', o => o.q === i.q && o.hecha != null), pr = cmpCurso(r.id, 'sesPregunta', o => o.q === i.q && o.r != null), on = po ? !!po.valor.hecha : i.hecha, rr = String(pr ? pr.valor.r : i.r || ''), dis = sinRed() ? ' disabled' : '';
    return `<div class="tarea mv-pq mv-bq"><button type="button" class="casilla mv-cc${on ? ' on' : ''}" data-a="cmppqk" data-q="${esc(i.q)}" aria-pressed="${on}" aria-label="Respondida"${dis || (po ? ' disabled aria-busy="true"' : '')}>${ic('check', 3)}</button>`
      + `<button type="button" class="tx mv-pqb" data-a="cmppq" data-q="${esc(i.q)}"${dis || (pr ? ' disabled aria-busy="true"' : '')}><span class="tt">${esc(i.p || 'Pregunta')}${pr ? ' ' + GIRA : ''}</span><span class="tm${rr.trim() ? '' : ' vac'}">${rr.trim() ? esc(rr) : 'Toca para responder'}</span></button></div>`;
  }
  // an open question of its brief: its circle marks it; a tap writes its answer (the meeting's operation, sesPregunta, D-383)
  function pqCmp(v, i) {
    const r = v.brief.reunion, po = cmpCurso(r.id, 'sesPregunta', o => o.q === i.q && o.hecha != null), pr = cmpCurso(r.id, 'sesPregunta', o => o.q === i.q && o.r != null), on = po ? !!po.valor.hecha : i.hecha, dis = sinRed() ? ' disabled' : '';
    return `<div class="tarea mv-pq mv-cq"><button type="button" class="casilla mv-cc${on ? ' on' : ''}" data-a="cmppqk" data-q="${esc(i.q)}" aria-pressed="${on}" aria-label="Respondida"${dis || (po ? ' disabled aria-busy="true"' : '')}>${ic('check', 3)}</button>`
      + `<button type="button" class="tx mv-pqb" data-a="cmppq" data-q="${esc(i.q)}"${dis || (pr ? ' disabled aria-busy="true"' : '')}><span class="tt">${esc(i.p || 'Pregunta')}${pr ? ' ' + GIRA : ''}</span><span class="tm">${esc(i.gn)}</span></button></div>`;
  }
  // ---------- lo que se cambia de una campaña desde el iPhone (D-423): un «+» en cada apartado, tocar una fila abre su hoja, deslizarla la quita;
  // el título, su nombre y objetivo; los leads, su cifra; el ojo de cada apartado, en su cabecera. Todo sale del núcleo (sus reglas,
  // cmpRevisar) y de campanas.js (M.campanasUI.movil.editar: lo guardado y sus palabras); aquí solo se dibuja y se apunta la operación
  let CMP_ED = null;   // lo último que dio campanas.js para sus hojas: sus estados en palabras, para «sin subir» y el choque
  const CMP_K = { ent: 'Entregable', acc: 'Acción', cre: 'Creador', hito: 'Fecha' }, CMP_D = { nombre: 'Nombre', objetivo: 'Objetivo', leads: 'Leads', oculto: 'Lo que ve el cliente' };
  const cmpOps = f => { const id = (L.cmp || {}).id; return opsLeer().filter(o => o.estado === 'nueva' && o.campo === 'cmpItem' && o.slot === id && f(o.valor || {})); };
  const cmpFuera = (k, id) => cmpOps(o => o.k === k && o.id === id && o.accion === 'borrar').length > 0;   // being deleted: already gone from its list
  const cmpGira = id => cmpOps(o => o.id === id && o.accion === 'cambiar').length > 0;   // being changed: its ring
  const cmpDiaTxt = x => (x && x.fecha ? corto(x.fecha) : x && Number.isInteger(x.d) ? 'D' + (x.d < 0 ? '−' + -x.d : '+' + x.d) : 'Sin fecha');
  function cmpTxt(k, v, nuevo) {   // what an item's change says, for «sin subir» and a clash
    v = v || {}; if (nuevo) return String(v.nombre || v.txt || v.quien || '').slice(0, 80);
    const est = x => (((CMP_ED && CMP_ED.estados && CMP_ED.estados[k]) || {})[x] || x);
    return Object.keys(v).map(f => f === 'cuando' && k !== 'acc' ? cmpDiaTxt(v[f]) : f === 'estado' ? est(v[f]) : f === 'derechos' ? (v[f] ? 'Con derechos' : 'Sin derechos') : f === 'dias' ? plural(+v[f] || 1, 'día', 'días') : String(v[f] ?? '') || 'Vacío').join(' · ').slice(0, 140);
  }
  // what is being made, already in its list with its ring (as a new task in Tareas)
  const cmpNuevas = (v, k) => cmpOps(o => o.k === k && o.accion === 'nueva').map(o => `<div class="tarea mv-nueva">${GIRA}<span class="tx"><span class="tt">${esc(cmpTxt(k, o.valor.v, true) || CMP_K[k])}</span><span class="tm">${CMP_K[k]} · guardando</span></span></div>`).join('');
  const cmpOjo = (v, ap, oc, nombre) => { const pe = cmpCurso(v.id, 'cmpDato', o => o.k === 'oculto' && o.ap === ap), on = pe ? !!pe.valor.v : !!oc; return `<button type="button" class="ib mv-cojo${on ? ' on' : ''}" data-a="cmpojo" data-ap="${ap}" data-oc="${!!oc}" aria-pressed="${on}" aria-label="${esc(nombre + (on ? ': el cliente no lo ve' : ': el cliente lo ve'))}"${sinRed() || pe ? ' disabled' : ''}${pe ? ' aria-busy="true"' : ''}>${ic(on ? 'ojoNo' : 'ojo')}</button>`; };
  const cmpMasB = (k, nombre) => `<button type="button" class="ib mv-cadd" data-a="cmpnuevo" data-k="${k}" aria-label="${esc('Añadir a ' + nombre)}"${sinRed() ? ' disabled' : ''}>${ic('mas')}</button>`;   // the eye's stroke
  // its row slides to «Eliminar» (D-388, D-427), as a task; the key day and its sessions don't, nor in a sheet
  const dzCmp = (k, id, titulo, fila, k14) => sinRed() ? fila : `<div class="mv-dzw${k14 ? ' k14' : ''}" data-dz="${k}:${esc(id)}">${fila}<div class="mv-dza" aria-hidden="true"><button type="button" class="mv-dzb elim" data-a="cmpelim" data-k="${k}" data-id="${esc(id)}" aria-label="${esc('Eliminar: ' + titulo)}">${ic('basura', 2)}<span>Eliminar</span></button></div></div>`;
  const filaA = (a, h, hoja, idea) => { const f = `<div class="tarea mv-ca${h ? ' hecha' : ''}${idea ? ' idea' : ''}"><span class="mv-ck">${ic(idea ? 'chispa' : 'check', 2.25)}</span><span class="tx" data-a="cmped" data-k="acc" data-id="${esc(a.id)}" role="button" tabindex="0"><span class="tt">${esc(a.txt)}</span>${a.cuando ? `<span class="tm"><span>${esc(a.cuando)}</span></span>` : ''}</span>${cmpGira(a.id) ? GIRA : ''}</div>`; return hoja ? f : dzCmp('acc', a.id, a.txt, f); };
  // an idea (D-463): its circle passes it to «Sí» (cmpItem, its state), its text opens its sheet; at most two lines on the page
  const ACC_HE = new Set();   // the campaigns whose «Hechas» are unfolded on their page
  const aSi = id => cmpOps(o => o.k === 'acc' && o.id === id && o.accion === 'cambiar' && o.v && o.v.estado === 'si').length > 0;
  const filaI = (a, hoja) => { const pe = aSi(a.id), f = `<div class="tarea mv-ca idea"><button type="button" class="casilla mv-cc${pe ? ' on' : ''}" data-a="cmpasi" data-id="${esc(a.id)}" aria-pressed="${pe}" aria-label="${esc(a.txt + ': pasarla a «Sí»')}"${sinRed() || pe ? ' disabled' : ''}${pe ? ' aria-busy="true"' : ''}>${ic('check', 3)}</button><span class="tx" data-a="cmped" data-k="acc" data-id="${esc(a.id)}" role="button" tabindex="0"><span class="tt">${esc(a.txt)}</span>${a.cuando ? `<span class="tm"><span>${esc(a.cuando)}</span></span>` : ''}</span>${cmpGira(a.id) ? GIRA : ''}</div>`; return hoja ? f : dzCmp('acc', a.id, a.txt, f); };
  const filaK = (k, hoja) => { const f = `<div class="tarea mv-ck2"><span class="tx" data-a="cmped" data-k="cre" data-id="${esc(k.id)}" role="button" tabindex="0"><span class="tt">${esc(k.quien)}${cmpGira(k.id) ? ' ' + GIRA : ''}</span><span class="tm"><span>${esc([k.entrega, k.estadoTxt].filter(Boolean).join(' · '))}</span></span></span></div>`; return hoja ? f : dzCmp('cre', k.id, k.quien, f, true); };
  function pantCmp() {
    const v = L.cmp, vol0 = { atras: 'Clientes', destino: prevDe() || 'clientes' };
    if (!v || v.id !== RUTA.a) return top(vol0) + `<main class="main" id="contenido">${L.error.cmp ? mal(L.error.cmp) : '<div class="lugar">Abriendo la campaña…</div>'}</main>` + tabs('clientes');
    if (v.fuera) return top({ atras: 'Clientes', destino: 'clientes' }) + `<main class="main" id="contenido">${vacio('Esta campaña ya no está', 'Se eliminó en el escritorio.')}</main>` + tabs('clientes');
    const pn = cmpCurso(v.id, 'cmpDato', o => o.k === 'nombre');   // its name, as it is being saved (D-423)
    let html = top(volverCmp(v)) + `<main class="main" id="contenido"><div class="titulo"><h1><span class="mv-ctit" data-a="cmpnom" role="button" tabindex="0" aria-label="${esc((pn ? pn.valor.v : v.nombre) + ': nombre y objetivo')}">${esc(pn ? pn.valor.v : v.nombre)}${pn ? ' ' + GIRA : ''}</span></h1><p>${esc(v.tramo)}${v.faltaTxt ? ` · <span class="${v.acc ? 'acc' : ''}">${esc(v.faltaTxt)}</span>` : ''}</p></div>`;
    // Fechas
    const nPas = v.fechas.pasadas.filter(x => !(x.k === 'hito' && cmpFuera('hito', x.id)) && !(x.k !== 'hito' && citaFuera(x.id))).length;   // what is being deleted, not counted (D-460)
    const fp = v.fechas.proximas.filter(x => !(x.k === 'hito' && cmpFuera('hito', x.id)) && !(x.k !== 'hito' && citaFuera(x.id))), fv = fp.slice(0, N_CMP.fechas), masF = [fp.length > fv.length ? `${fp.length - fv.length} más` : '', nPas ? plural(nPas, 'pasada', 'pasadas') : ''].filter(Boolean).join(' · ');
    const nH = cmpNuevas(v, 'hito');
    html += secCmp('Fechas', '', false, fp.length || v.fechas.pasadas.length || nH ? `<div class="lista mv-cf"><div class="mv-cf-hoy"><b>Hoy</b>${v.hoyRel ? `<span class="num">${esc(v.hoyRel)}</span>` : ''}<i aria-hidden="true"></i></div>${fv.map(x => fechaCmp(x)).join('')}${nH}${fv.length || nH ? '' : '<p class="mv-ci">Nada por delante.</p>'}${masCmp('fechas', masF)}</div>` : vacio('Sin fechas', ''), { mas: cmpMasB('hito', 'Fechas') });
    // Entregables
    const E = v.entregables;
    let vis = 0, cuerpo = '';
    for (const g of E.grupos) {
      const pend = g.l.filter(x => !x.hecho && !(x.k === 'e' && cmpFuera('ent', x.id))), mostrar = pend.slice(0, Math.max(0, N_CMP.entregables - vis)); vis += mostrar.length;
      if (mostrar.length) cuerpo += gCmp(g) + mostrar.map(x => entCmp(v, x)).join('');
    }
    const nE = cmpNuevas(v, 'ent'), pendT = E.grupos.reduce((s, g) => s + g.l.filter(x => !x.hecho && !(x.k === 'e' && cmpFuera('ent', x.id))).length, 0), masE = [pendT > vis ? `${pendT - vis} más` : '', E.hechos ? plural(E.hechos, 'hecho', 'hechos') : ''].filter(Boolean).join(' · ');
    html += secCmp(E.nombre, E.n ? `${E.hechos} de ${E.n}` : '', E.oculto, E.n || nE ? `<div class="lista">${cuerpo || (nE ? '' : '<p class="mv-ci">Todo hecho.</p>')}${nE}${masCmp('entregables', masE)}</div>` : vacio('Sin entregables', v.feed ? 'Las publicaciones de su tablero entre sus fechas saldrán aquí solas.' : ''), { ojo: cmpOjo(v, 'entregables', E.oculto, E.nombre), mas: cmpMasB('ent', E.nombre) });
    if (v.feed) html += `<div class="lista mv-cfeed">${v.feed.key ? fila({ a: `data-ir="mes/${esc(v.feed.key)}/lista/${esc(v.feed.mes)}"`, izq: icoFila('tablero'), t1: 'En el feed', t2: v.feed.n ? `<span class="num">${v.feed.n}</span> · ${esc(plural(v.feed.publicadas, 'publicada', 'publicadas'))} · abre su mes` : 'Nada entre sus fechas · abre su mes' }) : sinFlecha(fila({ a: 'disabled', izq: icoFila('tablero'), t1: 'En el feed', t2: 'Aún sin tablero' }))}</div>`;
    // Brief
    const B = v.brief, r = B.reunion;
    const masB = r ? [B.abiertas.length > N_CMP.brief ? `${B.abiertas.length - N_CMP.brief} más` : '', B.k ? plural(B.k, 'respondida', 'respondidas') : ''].filter(Boolean).join(' · ') : '';   // it opens its sheet «Brief» (D-462)
    html += secCmp(B.nombre, B.n ? `${B.k} de ${B.n}` : '', B.oculto, !r ? vacio('Sin reunión', 'Se crea en el escritorio.') : !B.n ? `<div class="lista"><p class="mv-ci">Su reunión aún no tiene preguntas.</p><button type="button" class="mv-cmas" data-ir="ses/${esc(r.id)}">Abre la reunión</button></div>`
      : `<div class="lista">${B.abiertas.slice(0, N_CMP.brief).map(i => pqCmp(v, i)).join('')}${B.abiertas.length ? '' : `<p class="mv-ci">${esc(B.hechosTxt || 'Todo respondido.')}</p>`}${masCmp('brief', masB || 'Ver todas')}</div>`);
    // Acciones y Creadores, uno debajo del otro
    // «Sí», «Ideas» and «Hechas» apart, as the Mac (D-463): one row each, the first ones in sight and «N más» opens all of them in its
    // sheet; «Hechas», folded with their count; the discarded ones don't show
    const A = v.acciones, siA = A.si.filter(a => !cmpFuera('acc', a.id)), ideasA = (A.ideasL || []).filter(a => !cmpFuera('acc', a.id)), heA = A.hechas.filter(a => !cmpFuera('acc', a.id)), nA = cmpNuevas(v, 'acc'), heAb = ACC_HE.has(v.id);
    const ideasH = ideasA.length ? `<p class="mv-cg"><b>Ideas</b> · <span class="num">${ideasA.length}</span></p>${ideasA.slice(0, N_CMP.ideas).map(a => filaI(a)).join('')}${masCmp('acciones', ideasA.length > N_CMP.ideas ? `${ideasA.length - N_CMP.ideas} ${ideasA.length - N_CMP.ideas === 1 ? 'idea' : 'ideas'} más` : '')}` : '';
    const heH = heA.length ? `<button type="button" class="mv-cmas mv-che" data-a="cmphechas" aria-expanded="${heAb}"><span class="chev">${ic(heAb ? 'abajo' : 'der')}</span>${esc(plural(heA.length, 'hecha', 'hechas'))}</button>${heAb ? heA.map(a => filaA(a, true)).join('') : ''}` : '';
    html += secCmp(A.nombre, siA.length ? `${siA.length} sí` : '', A.oculto, siA.length || heA.length || ideasA.length || nA ? `<div class="lista mv-cacc">${siA.slice(0, N_CMP.acciones).map(a => filaA(a)).join('')}${nA}${masCmp('acciones', siA.length > N_CMP.acciones ? `${siA.length - N_CMP.acciones} más` : '')}${ideasH}${heH}</div>` : vacio('Sin acciones', ''), { ojo: cmpOjo(v, 'acciones', A.oculto, A.nombre), mas: cmpMasB('acc', A.nombre) });
    const K0 = v.creadores, lK = K0.l.filter(k => !cmpFuera('cre', k.id)), nK = cmpNuevas(v, 'cre');
    html += secCmp(K0.nombre, K0.n ? `${K0.ok} de ${K0.n}` : '', K0.oculto, lK.length || nK ? `<div class="lista">${lK.slice(0, N_CMP.creadores).map(k => filaK(k)).join('')}${nK}${masCmp('creadores', lK.length > N_CMP.creadores ? `${lK.length - N_CMP.creadores} más` : '')}</div>` : vacio(K0.n ? 'Ninguno a la vista' : 'Sin creadores', K0.n ? 'Los descartados, en el escritorio.' : ''), { ojo: cmpOjo(v, 'creadores', K0.oculto, K0.nombre), mas: cmpMasB('cre', K0.nombre) });
    // Números, para leer
    const Nn = v.numeros, le = Nn.leads, an = Nn.anuncio, co = Nn.cobro;
    let num = '';
    if (le) num += `<div class="mv-cn mv-cld" data-a="cmpleads" role="button" tabindex="0" aria-label="Leads conseguidos"><p class="mv-cnv"><b class="num acc">${esc(miles(le.real))}</b><span>${le.meta != null ? `de <span class="num">${esc(miles(le.meta))}</span> ` : ''}leads</span>${ojoCmp(le.oculto)}</p>${le.meta ? `<div class="mv-barra" aria-hidden="true"><i style="width:${le.pct.toFixed(1)}%"></i></div>` : ''}</div>`;
    if (an) num += `<p class="mv-cna">${esc(an.txt)}${ojoCmp(an.oculto)}</p>`;
    if (co && co.incluida) num += `<p class="mv-cna">Incluida en su plan.${ojoCmp(co.oculto)}</p>`;
    else if (co) num += `<div class="mv-cn"><p class="mv-cnv"><b class="num">${esc(co.cobrado)}</b><span>de <span class="num">${esc(co.total)}</span> cobrados</span>${ojoCmp(co.oculto)}</p><div class="mv-barra ink" aria-hidden="true"><i style="width:${co.pct.toFixed(1)}%"></i></div><p class="mv-cnp">${co.pagos.map(x => `${esc(x.concepto)}\u00a0· <span class="${x.estado === 'retrasada' ? 'roja' : x.estado === 'cobrada' ? '' : 'pend'}">${esc(x.estadoTxt)}</span>`).join('\u00a0· ')}</p></div>`;
    html += secCmp(Nn.nombre, '', Nn.oculto, num ? `<div class="lista">${num}</div>` : vacio('Sin números', 'Los leads, el anuncio y el cobro se apuntan en el escritorio.'), { ojo: cmpOjo(v, 'numeros', Nn.oculto, Nn.nombre) });
    return html + '</main>' + tabs('clientes');
  }
  // «N más»: all of it in a sheet (what is pending and what is done; a session, a meeting or a post open from it, the sheet closed)
  function hojaCmpHTML(k) {
    const v = L.cmp; if (!v || v.fuera) return '<h2>Esta campaña ya no está</h2>';
    const fueraF = x => !(x.k === 'hito' && cmpFuera('hito', x.id)) && !(x.k !== 'hito' && citaFuera(x.id)), fueraE = x => !(x.k === 'e' && cmpFuera('ent', x.id));   // what is being deleted, gone here too
    if (k === 'fechas') { const P = v.fechas.proximas.filter(fueraF), Q = v.fechas.pasadas.filter(fueraF); return `<h2>Fechas</h2><p class="ex">${esc(v.nombre)}</p>${P.length ? `<p class="mv-esg">Próximas <span class="num">${P.length}</span></p><div class="lista mv-cf">${P.map(x => fechaCmp(x, true)).join('')}</div>` : ''}${Q.length ? `<p class="mv-esg">Pasadas <span class="num">${Q.length}</span></p><div class="lista mv-cf">${Q.map(x => fechaCmp(x, true)).join('')}</div>` : ''}`; }
    if (k === 'entregables') { const E = v.entregables; return `<h2>${esc(E.nombre)}</h2><p class="ex">${esc(v.nombre)} · <span class="num">${E.hechos} de ${E.n}</span></p><div class="lista">${E.grupos.map(g => gCmp(g) + [...g.l.filter(x => !x.hecho), ...g.l.filter(x => x.hecho)].filter(fueraE).map(x => entCmp(v, x, true)).join('')).join('')}</div>`; }
    if (k === 'acciones') { const A = v.acciones, l = x => x.filter(a => !cmpFuera('acc', a.id)), si = l(A.si), he = l(A.hechas), id = l(A.ideasL || []); return `<h2>${esc(A.nombre)}</h2><p class="ex">${esc(v.nombre)}</p>${si.length ? `<div class="lista">${si.map(a => filaA(a, false, true)).join('')}</div>` : ''}${id.length ? `<p class="mv-esg">Ideas <span class="num">${id.length}</span></p><div class="lista">${id.map(a => filaI(a, true)).join('')}</div>` : ''}${he.length ? `<p class="mv-esg">Hechas <span class="num">${he.length}</span></p><div class="lista">${he.map(a => filaA(a, true, true)).join('')}</div>` : ''}`; }
    if (k === 'brief' && v.brief && v.brief.reunion) {   // D-462: all its questions by groups; the complete ones folded, with their count
      const B = v.brief, r = B.reunion;
      const gr = g => { const ab = BRF.has(g.id) ? BRF.get(g.id) : g.k < g.n; return `<button type="button" class="mv-bfg" data-a="cmpbg" data-g="${esc(g.id)}" aria-expanded="${ab}"><span class="chev">${ic(ab ? 'abajo' : 'der')}</span><b>${esc(g.nombre || 'Sin grupo')}</b><span class="num">${g.k} de ${g.n}</span></button>${ab ? `<div class="lista">${g.items.map(i => pqBrief(v, i)).join('')}</div>` : ''}`; };
      return `<h2>${esc(B.nombre)}</h2><p class="ex">${esc(v.nombre)} · <span class="num">${B.k} de ${B.n}</span></p>${(B.grupos || []).map(gr).join('')}<div class="lista mv-bfp"><button type="button" class="mv-cmas" data-a="cmpir" data-r="ses/${esc(r.id)}">Abrir la reunión</button></div>`;
    }
    if (k === 'creadores' && v.creadores) { const K0 = v.creadores; return `<h2>${esc(K0.nombre)}</h2><p class="ex">${esc(v.nombre)}</p><div class="lista">${K0.l.filter(x => !cmpFuera('cre', x.id)).map(x => filaK(x, true)).join('')}</div>`; }
    return '';
  }
  function cmpHojaAlDia() { const h = capas.querySelector('.hoja.on[data-cmp-mas]'); if (h && L.cmp && !L.cmp.fuera) { const y = h.scrollTop; rehacerHoja(h, `<div class="asa" aria-hidden="true"></div>${hojaCmpHTML(h.dataset.cmpMas)}`); h.scrollTop = y; } }   // where it was (D-462)

  // ---------- el mes de un cliente: lista, calendario e historias ----------
  const VISTAS = [['lista', 'Lista'], ['cal', 'Calendario'], ['hist', 'Historias']];
  function mesDeRuta(v) { const m = RUTA.c && v.meses.some(x => x.m === RUTA.c) ? RUTA.c : (v.meses.find(x => X().cycleStart(x.m, 1) <= v.hoy && v.hoy.slice(0, 7) === x.m) || v.meses[0]).m; return m; }
  function cabMes(v, m, vista, ops) {
    const i = v.meses.findIndex(x => x.m === m), mx = v.meses[i], posts = v.posts.filter(p => p.mes === m && p.estado.k !== 'cancelado' && !cancelandose(ops, p));
    const sin = posts.filter(p => !['programado', 'publicado'].includes(p.estado.k)).length, hs = v.historias.filter(h => !h.cancelada && h.fecha.dia && h.fecha.dia.slice(0, 7) === m).length;
    const otro = (d) => { const j = i + d; return j >= 0 && j < v.meses.length ? `data-ir="mes/${esc(v.key)}/${vista}/${esc(v.meses[j].m)}"` : ''; };
    const ant = otro(-1), sig = otro(1), V = v.vecinos || {}, sigB = !sig && V.sig ? `data-ir="mes/${esc(V.sig)}/${vista}"` : '', antB = !ant && V.ant ? `data-ir="mes/${esc(V.ant)}/${vista}"` : '';   // los tableros vecinos vienen con la vista, del núcleo (D-365)
    return top({ ...volverMes(), t: nombreCli(v.client) }) + `<main class="main" id="contenido">`
      + `<div class="mesnav"><h1>${esc(mesNombre(m))}</h1><div class="flechas"><button type="button" class="ib" ${ant || antB} ${ant || antB ? '' : 'disabled'} aria-label="Mes anterior">${ic('izq')}</button><button type="button" class="ib" ${sig || sigB} ${sig || sigB ? '' : 'disabled'} aria-label="Mes siguiente">${ic('der')}</button></div></div>`
      + (v.contenido ? '' : `<div class="pasos">${tramos(mx.paso.k)}<p><span class="acc">${esc(mx.paso.txt)}</span> · ${esc(plural(sin, 'sin programar', 'sin programar'))} · ${esc(plural(hs, 'historia', 'historias'))}</p></div>`)
      + lineasHTML(lineasDe(v.client, true))   // its campaign in progress (D-394)
      + (v.contenido ? '' : `<div class="seg" role="tablist" aria-label="Vista del mes">${VISTAS.map(([k, t]) => `<button type="button" role="tab" class="${k === vista ? 'on' : ''}" aria-selected="${k === vista}" data-ir="mes/${esc(v.key)}/${k}/${esc(m)}">${t}</button>`).join('')}</div>`);
  }
  function comentariosDe(id) { const C0 = conv(), c = C0 && C0.porSlot && C0.porSlot[id]; return c ? c : null; }
  // lo que se guarda de fondo de las publicaciones de un tablero (su fecha y su estado), leído una vez por pintado: por publicación,
  // la última operación de cada campo. Lo que se ve ya es lo nuevo (D-271, punto 9), en su página y en su fila (D-502)
  const pubOps = key => { const m = new Map(); for (const o of opsLeer()) if (o.estado === 'nueva' && o.key === key && (o.campo === 'fecha' || o.campo === 'estado')) { const x = m.get(o.slot) || {}; x[o.campo] = o; m.set(o.slot, x); } return m; };
  const pubVer = (p, e, o) => { const fop = (o && o.fecha) || null, eop = (o && o.estado) || null;
    return { fop, eop, fVer: fop ? { dia: fop.valor.dia, hora: fop.valor.hora || '' } : p.fecha, eVer: eop ? (eop.valor.v ? { k: eop.valor.v, txt: (X().ESTADOS.find(x => x[0] === eop.valor.v) || [eop.valor.v, eop.valor.v])[1] } : { k: e.k, txt: 'Según sus datos' }) : e }; };
  const pubQuieta = p => p.publicada || p.tocaria || p.estado.k === 'cancelado';
  const cancelandose = (ops, p) => { const o = ops && ops.get(p.id); return !!(o && o.estado && (o.estado.valor || {}).v === 'cancelado'); };
  // una publicación deslizada (D-502): «Fecha» y «Cancelar», los de su página. Su clave lleva su tablero: en una colab las de los dos
  // clientes tienen el mismo id
  const dzPub = (v, p, fila) => { const d = `data-k="${esc(v.key)}" data-id="${esc(p.id)}"`; return dzEnv(v.key + '|' + p.id, fila, dzB('dzpubfecha', 'gris', 'cal', 'Fecha', p.nombre, d) + dzB('dzpubcanc', 'elim', 'xcirc', 'Cancelar', p.nombre, d), true); };
  function filaPost(v, p, ops) {
    const c = comentariosDe(p.id), n = c ? c.sinLeer : 0;
    const e = p.tocaria ? { k: 'publicado', txt: 'Publicado' } : p.estado;
    const { fop, eop, fVer, eVer } = pubVer(p, e, ops && ops.get(p.id)), venc = p.vencida && !fop && !eop;   // what is being saved, already seen (its new hour, its new state)
    const extra = n ? ` · <span class="acc">${esc(plural(n, 'comentario', 'comentarios'))}</span>` : '';
    const tp = X().tipoPost({ type: p.tipo.k, photos: p.fotos }), ico = p.tipo.txt === 'Foto' ? '' : tp.ico;
    const f = fila({ a: `data-ir="pub/${esc(v.key)}/${esc(p.id)}"`, izq: `<span class="ft">${foto(p.portada, 60, p.recortes[0])}${ico ? `<span class="tyi">${ico}</span>` : ''}</span>`, t1: `<span class="mv-pt"><span class="mv-pn"><span class="mv-pnom">${esc(p.nombreMes ? p.nombreBase : p.nombre)}</span>${p.nombreMes ? `<span class="mv-pmes"> ${esc(p.nombreMes)}</span>` : ''}</span> ${ty(p.tipo)}</span>`, t2: `${venc && !n ? '<span class="roja">vencida</span> · ' : ''}${est(eVer)}${mkWeb(p)}${extra}`, hr: fop ? fVer.hora || 'Sin hora' : p.fecha.hora || (p.fecha.sinHora ? 'Sin hora' : ''), hrRoja: venc, gira: !!(fop || eop) });
    // one already published or already cancelled doesn't slide: what its page lets do with it stays there. Nor one being saved (its
    // page turns the field off meanwhile): its buttons would open the sheet with the value from before (D-503)
    return pubQuieta(p) || fop || eop ? f : dzPub(v, p, f);
  }
  function diaFila(v, d, n) {
    const r = relativo(d), hs = v.historias.filter(h => !h.cancelada && h.fecha.dia === d).length;
    return `<div class="dia${d === v.hoy ? ' hoy' : ''}"><b>${esc(diaCab(d))}</b>${r && r !== 'Ayer' ? `<span>${r}</span>` : ''}${hs ? `<span class="hs"><i></i>${esc(plural(hs, 'historia', 'historias'))}</span>` : ''}</div>`;
  }
  function pantMes() {
    const v = L.vista, vista = RUTA.b || 'lista';
    if (!v || v.key !== RUTA.a) return top(volverMes()) + `<main class="main" id="contenido">${L.error.mes ? mal(L.error.mes) : `<div class="lugar">Abriendo el mes…</div>`}</main>` + tabs('clientes');
    const m = mesDeRuta(v);
    const ops = pubOps(v.key);
    let html = cabMes(v, m, vista, ops);   // la barra va fuera de <main>, como en las demás
    if (v.contenido) return html + entregasMes(v, m) + '</main>' + tabs('clientes');   // D-290
    const posts = v.posts.filter(p => p.mes === m).sort((a, b) => String(a.fecha.dia || '9').localeCompare(String(b.fecha.dia || '9')) || String(a.fecha.hora).localeCompare(String(b.fecha.hora)));
    if (vista === 'lista') {
      if (!posts.length) html += vacio('Este mes no tiene publicaciones', 'Se preparan en el escritorio.');
      // lo ya publicado antes de hoy, plegado en «Publicadas · N» (D-271, punto 12): así hoy queda arriba; lo vencido o sin publicar
      // del pasado sigue a la vista. Se pliega otra vez al entrar en otro mes
      const pas = posts.filter(p => p.fecha.dia && p.fecha.dia < v.hoy && (p.publicada || p.tocaria || p.estado.k === 'publicado')), resto = posts.filter(p => !pas.includes(p));
      if (PUBS.de !== v.key + '|' + m) PUBS.de = v.key + '|' + m, PUBS.abierta = false;   // (y al entrar desde fuera del mes: pintar)
      if (pas.length) {
        const a = pas[0].fecha.dia, z = pas[pas.length - 1].fecha.dia, rango = a === z ? corto(a) : a.slice(0, 7) === z.slice(0, 7) ? `${+a.slice(8, 10)}–${corto(z)}` : `${corto(a)}–${corto(z)}`;
        html += `<button type="button" class="mv-pubs" data-a="pubs" aria-expanded="${PUBS.abierta}"><b>Publicadas</b><span class="n num">· ${pas.length}</span><span class="r num">${esc(rango)}</span><span class="chev">${ic('abajo')}</span></button>`;
        if (PUBS.abierta) html += listaDias(v, pas, ops);
      }
      html += listaDias(v, resto, ops);
    } else if (vista === 'cal') html += calMes(v, m, posts, ops);
    else html += histMes(v, m);
    return html + '</main>' + tabs('clientes');
  }
  const PUBS = { de: '', abierta: false };
  // las entregas del mes de un cliente de solo contenido (D-290), para mirarlas: el enlace se abre fuera (se cambian en el Mac). Como en
  // el Mac, las del mes y las del siguiente (el contenido de un mes sale a principios del otro), con las pasadas de antes arriba
  const sinFlecha = h => h.replace(/<span class="chev">[\s\S]*?<\/span><\/button>$/, '</button>');   // una fila que no se abre
  function entregasMes(v, m) {
    const sig = X().addMonths(m, 1), delMes = (v.entregas || []).filter(r => r.mes === m), antes = (v.entregas || []).filter(r => r.estado === 'pasada' && r.mes < m && m === v.hoy.slice(0, 7)), luego = (v.entregas || []).filter(r => r.mes === sig);
    if (!delMes.length && !antes.length && !luego.length) return vacio('Sin entregas este mes', 'Se apuntan en el escritorio.');
    const h = delMes.filter(r => r.estado === 'entregada').length;
    const filas = l => `<div class="lista">${l.map(r => (r.enlace ? x => x : sinFlecha)(fila({
      a: r.enlace ? `data-a="enlace" data-u="${esc(r.enlace)}"` : 'disabled', izq: icoFila(r.estado === 'entregada' ? 'check' : 'paquete', r.estado === 'pasada'),
      t1: esc(r.que || 'Entrega sin título'), t2: [r.cuanto ? esc(r.cuanto) : '', r.estado === 'entregada' ? 'entregada' : r.estado === 'pasada' ? '<span class="roja">sin entregar</span>' : `antes del ${esc(corto(r.fecha))}`, r.enlace ? '' : 'sin enlace'].filter(Boolean).join(' · '),
      hr: corto(r.fecha), hrRoja: r.estado === 'pasada' }))).join('')}</div>`;
    return `<div class="sec-h" style="margin-top:14px"><h2>Entregas <span class="n num">${delMes.length ? `${h} de ${delMes.length}` : ''}</span></h2></div>${antes.length || delMes.length ? filas([...antes, ...delMes]) : `<p class="solo-mac" style="margin-top:0">Ninguna este mes.</p>`}`
      + (luego.length ? `<div class="sub-h">${esc(mesNombre(sig))} <span class="num">${luego.length}</span></div>${filas(luego)}` : '');
  }
  function listaDias(v, posts, ops) {   // las publicaciones por día, cada día con su cabecera
    let h = '', dia = null;
    for (const p of posts) {
      if (p.fecha.dia !== dia) { if (dia !== null) h += '</div>'; dia = p.fecha.dia; h += (dia ? diaFila(v, dia) : `<div class="dia"><b>Sin fecha</b></div>`) + '<div class="lista">'; }
      h += filaPost(v, p, ops);
    }
    return dia !== null ? h + '</div>' : h;
  }
  let DIA_CAL = null;
  function calMes(v, m, posts, ops) {
    const d1 = m + '-01', pre = (dow(d1) + 6) % 7, ini = addD(d1, -pre), dias = Array.from({ length: 42 }, (_, i) => addD(ini, i));
    const enMes = d => d.slice(0, 7) === m, deDia = d => posts.filter(p => p.fecha.dia === d && p.estado.k !== 'cancelado' && !cancelandose(ops, p));   // one being cancelled, already out of its day (D-502)
    const sel = DIA_CAL && enMes(DIA_CAL) ? DIA_CAL : enMes(v.hoy) ? v.hoy : (posts[0] && posts[0].fecha.dia) || d1;
    const punto = p => /collab/i.test(p.tipo.k) ? 'co' : p.tipo.reel ? 'r' : p.tipo.txt === 'Carrusel' ? 'c' : 'f';
    let h = `<div class="cal"><div class="cal-s" aria-hidden="true">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}</div><div class="cal-g" role="grid" aria-label="${esc(mesNombre(m))}">`;
    for (const d of dias) {
      const n = enMes(d) ? deDia(d) : [], hs = enMes(d) && v.historias.some(x => !x.cancelada && x.fecha.dia === d);
      const lbl = `${diaCab(d)}${n.length ? ', ' + plural(n.length, 'publicación', 'publicaciones') : ''}${hs ? ', con historias' : ''}`;
      h += `<button type="button" class="cd${enMes(d) ? '' : ' otro'}${d === v.hoy ? ' hoy' : ''}${d === sel ? ' sel' : ''}" data-a="dia" data-d="${d}" aria-label="${esc(lbl)}"${d === sel ? ' aria-pressed="true"' : ''}${enMes(d) ? '' : ' tabindex="-1" aria-hidden="true"'}><span class="n num">${+d.slice(8, 10)}</span><span class="p">${n.slice(0, 3).map(p => `<i class="${punto(p)}"></i>`).join('')}${hs ? '<i class="h"></i>' : ''}</span></button>`;
    }
    h += `</div></div><div class="leyenda"><span><i class="f"></i>Foto</span><span><i class="c"></i>Carrusel</span><span><i class="r"></i>Reel</span><span><i class="co"></i>Collab</span><span><i class="h"></i>Historias</span></div>`;
    const l = deDia(sel);
    h += diaFila(v, sel) + (l.length ? `<div class="lista">${l.map(p => filaPost(v, p, ops)).join('')}</div>` : `<p class="solo-mac" style="margin-top:0">Nada ese día.</p>`);
    if (NUEVA_D.de !== v.client) { nbVaciar('d'); NUEVA_D.de = v.client; }   // la barra de otro cliente no sigue escrita aquí (otro mes del mismo, sí)
    return h + nuevaHTML({ k: 'd', dia: sel, cliente: v.client });   // crear ese día, de ese cliente (D-582)
  }
  function histMes(v, m) {
    const l = v.historias.filter(h => h.fecha.dia && h.fecha.dia.slice(0, 7) === m).sort((a, b) => String(a.fecha.dia + a.fecha.hora).localeCompare(String(b.fecha.dia + b.fecha.hora)));
    if (!l.length) return vacio('Sin historias este mes', 'Se preparan en el escritorio.');
    let h = '', dia = null;
    for (const x of l) {
      if (x.fecha.dia !== dia) {
        if (dia !== null) h += '</div>';
        dia = x.fecha.dia; const n = l.filter(y => y.fecha.dia === dia).length, r = relativo(dia);
        h += `<div class="dia${dia === v.hoy ? ' hoy' : ''}"><b>${esc(diaCab(dia))}</b><span>${r && r !== 'Ayer' ? r + ' · ' : ''}${n}</span></div><div class="hgrid">`;
      }
      const pas = x.fecha.dia < v.hoy || (x.fecha.dia === v.hoy && x.fecha.hora && x.fecha.hora <= horaDe(Date.now()));
      const k = x.cancelada ? 'cancelado' : x.programada ? (pas ? 'publicado' : 'programado') : 'empezar';
      h += `<button type="button" class="hc${x.cancelada ? ' cancelada' : ''}" data-ir="his/${esc(v.key)}/${esc(x.id)}" aria-label="Historia de las ${esc(x.fecha.hora || '')}${x.programada ? ', programada' : ', sin programar'}">${foto(x.img, 130)}<span class="hh"><span class="num">${esc(x.fecha.hora || '')}</span>${marcaEst(k)}</span></button>`;
    }
    return h + '</div>';
  }

  // ---------- la publicación ----------
  let ABIERTO = {};   // contexto y nota desplegados
  function pantPub() {
    const v = L.vista, p = v && v.key === RUTA.a && v.posts.find(x => x.id === RUTA.b);
    if (!p) return top({ atras: 'Volver' }) + `<main class="main sin-tabs" id="contenido">${L.error.mes ? mal(L.error.mes) : v && v.key === RUTA.a ? vacio('Esta publicación ya no está', 'Se quitó en el escritorio.') : `<div class="lugar">Abriendo…</div>`}</main>`;
    const r0 = p.recortes[0], ratio = p.tipo.reel ? 9 / 16 : r0 && r0.ratio ? Math.max(0.6, Math.min(1.91, r0.ratio)) : 4 / 5;
    const n = p.fotos.length, e = p.tocaria ? { k: 'publicado', txt: 'Publicado' } : p.estado;
    let html = top({ ...volverPub(v, p), t: nombreCli(v.client) }) + `<main class="main sin-tabs" id="contenido">`;
    html += `<div class="car" style="--r:${ratio}" aria-roledescription="carrusel" aria-label="Fotos de ${esc(p.nombre)}">` + (n ? `<div class="tira" data-car>${p.fotos.map((f, i) => `<div class="lam" style="--r:${ratio}" role="group" aria-label="Foto ${i + 1} de ${n}">${foto(f, Math.min(600, W.innerWidth || 440), p.recortes[i])}</div>`).join('')}</div>${n > 1 ? `<span class="cnt num" data-cnt>1 / ${n}</span>` : ''}` : `<div class="lam" style="--r:${ratio};position:relative"><span class="hueco">${ic('nube')}<span>Sin foto todavía</span></span></div>`) + (p.video && M.video && M.video.boton ? M.video.boton(p.id, p.video, p.nombre) : '') + `</div>`;   // a reel's video, in its cover's place (D-601)
    if (n > 1) html += `<div class="puntos" aria-hidden="true">${p.fotos.map((_, i) => `<i${i === 0 ? ' class="on"' : ''}></i>`).join('')}</div>`;
    const web = p.web && p.web.cambios.length ? `<p class="pub-web">${MK_WEB.replace('<svg', '<svg class="mkweb"')} Cambió desde el envío del ${esc(diaCorto(X().localDay(p.web.enviada)).toLowerCase())}: <b>${esc(X().listaY(p.web.cambios))}</b></p>` : '';
    html += `<div class="pub-h"><h1>${esc(p.nombre)}</h1><div class="sub">${ty(p.tipo)}${est(e)}${p.tocaria ? '<span class="es toca">· se marca en el escritorio</span>' : ''}</div>${web}</div>`;
    if (p.estado.k === 'cancelado') html += `<div class="aviso gris">${ic('x')}<span>${p.motivo ? 'Cancelada: ' + esc(p.motivo) : 'Cancelada, sin motivo.'}</span></div>`;
    else if (p.vencida) html += `<div class="aviso rojo">${ic('reloj')}<span>Su hora ya pasó sin publicarse.${p.zernio ? `<span class="mv-av-zr">${esc(p.zernio)}</span>` : ''}</span></div>`;   // y lo que dijo Zernio (D-472)
    const offline = sinRed() ? ' disabled' : '';
    const { fop, eop, fVer, eVer } = pubVer(p, e, pubOps(v.key).get(p.id));   // lo que se guarda de fondo, ya a la vista (D-271, punto 9)
    html += `<div class="grupo">
      <button type="button" class="campo" data-a="fecha"${p.publicada || offline || fop ? ' disabled' : ''}${fop ? ' aria-busy="true"' : ''}><span class="k">Fecha y hora</span><span class="v num${p.publicada ? ' dos' : ''}">${esc(campoFecha(fVer))}${p.publicada ? '<span class="por">Ya está publicada: no se mueve.</span>' : ''}</span>${fop ? GIRA : `<span class="chev">${ic('der')}</span>`}</button>
      ${pubQuieta(p) ? '' : filaAviso({ ref: `pub|${v.key}|${p.id}`, tipo: 'pub', nombre: p.nombre, fecha: fop ? (fop.valor.hora ? X().madridISO(fop.valor.dia, fop.valor.hora) : fop.valor.dia) : p.fecha.iso, fechaTxt: minus1(campoFecha(fVer)) })}
      <button type="button" class="campo" data-a="estado"${offline || eop ? ' disabled' : ''}${eop ? ' aria-busy="true"' : ''}><span class="k">Estado</span><span class="v">${est(eVer)}</span>${eop ? GIRA : `<span class="chev">${ic('der')}</span>`}</button>
      ${vdFila(v, p, !!offline)}
    </div>`;
    if (offline) html += `<p class="solo-mac">${noRed()} Lo que ves es de las ${esc(ST.vistoA ? horaDe(ST.vistoA) : '')}.</p>`;
    const c = p.captions, cop = c && enCurso(v.key, p.id, 'capElegir'), kPick = cop ? cop.valor : c && c.pick, k0 = c && kPick != null ? c.opciones.find(o => o.k === kPick) : null, top0 = k0 && enCurso(v.key, p.id, 'capTexto', k0.k), k = top0 ? { ...k0, texto: top0.valor.texto, editada: true } : k0;
    html += `<div class="cap"><div class="cap-h"><h2>Caption${cop || top0 ? ' ' + GIRA : ''}</h2>${k && k.texto.trim() ? `<button type="button" class="mv-copia" data-a="copiar" aria-label="Copiar el caption">${ic('copiar')}</button>` : ''}${c ? `<button type="button" class="lnk" data-ir="cap/${esc(v.key)}/${esc(p.id)}">${c.opciones.length} opciones</button>` : ''}</div>`
      + (k ? `<div class="cap-b"><div class="cap-t">${esc(k.texto)}</div><span class="tono">Tono <b>${esc(k.tono)}</b>${k.editada ? ' · retocado' : ''}</span></div>`   // entero, sin plegar (D-271, punto 4)
        : c ? `<button type="button" class="cap-b vacia" style="display:block;width:100%;text-align:left" data-ir="cap/${esc(v.key)}/${esc(p.id)}">Sin elegir todavía: ${c.opciones.length} opciones para elegir.</button>`
          : `<div class="cap-b vacia">Sin opciones: pídeselas a Claude.</div>`) + `</div>`;
    const pl = (key, t, txt) => `<button type="button" class="campo pl${ABIERTO[key] ? ' abierto' : ''}" data-a="plegar" data-k="${key}" aria-expanded="${!!ABIERTO[key]}"${txt ? '' : ' disabled'}><span class="k">${t}</span><span class="v vista">${txt ? esc(txt) : 'Sin ' + t.toLowerCase()}</span><span class="chev">${ic('abajo')}</span></button>`;
    html += `<div class="grupo">${pl('ctx', 'Contexto', p.contexto)}${pl('nota', 'Nota', p.nota)}</div>`;
    html += delCliente(v, p);
    return html + '</main>';
  }
  const ESCRIBIR = new Set();   // posts whose box Kevin opened to write first (D-574), in this visit
  function delCliente(v, p) {
    const C0 = conv(); if (!C0 || C0.key !== v.key) return '';
    if (C0.error) return `<section class="sec"><div class="sec-h"><h2>Del cliente</h2></div>${mal(C0.error, 'reconv')}</section>`;
    const c = comentariosDe(p.id); if (!c) return '';
    if (c.ultima && M.web && M.web.leido) setTimeout(() => M.web.leido(c.pid, c.ultima), 1500);   // leído en este aparato (su marca, nunca la del Mac)
    const d = c.decision, quien = d && d.autor ? esc(d.autor) : 'El cliente';
    const dec = d && d.tipo !== 'cambios' ? `<p class="decision"><b>${quien}</b> ${d.tipo === 'aprobada' ? 'la aprobó' : 'retiró su decisión'} · ${esc(diaCorto(X().localDay(d.hora)))} ${esc(X().localTime(d.hora))}${d.vieja ? ' · era de una versión anterior' : ''}</p>` : '';
    const items = c.items.map(m => `<div class="msg ${m.de === 'tu' ? 'yo' : 'cli'}"><span class="q">${esc(m.autor || 'Cliente')} · ${esc(diaCorto(X().localDay(m.hora)).toLowerCase())} ${esc(X().localTime(m.hora))}${m.diapositiva ? ' · foto ' + esc(m.diapositiva) : ''}${m.pidioCambios ? ' · pidió cambios' : ''}${m.vieja ? ' · de una versión anterior' : ''}${m.resuelto ? ' · resuelto' : ''}</span>${esc(m.texto)}</div>`).join('');
    const autor = (c.items.filter(m => m.de === 'cliente').pop() || {}).autor || '';
    const borr = lsG('mesa-movil-resp:' + c.pid) || '';
    // nothing to read (D-574, `caja` from web.js): only the line «Escribir al cliente», which opens the box (also with a draft)
    if (c.caja === false && !C0.deAntes && !borr && !ESCRIBIR.has(c.pid)) return c.puedeEscribir ? `<section class="sec mv-escli"><button type="button" class="lnk" data-a="escribircli" data-k="${esc(c.pid)}">Escribir al cliente</button></section>` : '';
    const resp = c.puedeEscribir ? `<div class="resp"><textarea rows="1" data-resp="${esc(p.id)}" aria-label="${autor ? 'Contestar a ' + esc(autor) : 'Escribir al cliente'}" placeholder="${autor ? 'Contestar a ' + esc(autor) : 'Escribir al cliente'}" maxlength="2000"${sinRed() ? ' disabled' : ''}>${esc(borr)}</textarea><button type="button" class="enviar" data-a="contestar" aria-label="Enviar"${sinRed() || !borr.trim() ? ' disabled' : ''}>${ic('subir', 2.25)}</button></div>` : `<p class="solo-mac">Envía esta publicación a la web desde el escritorio para poder escribir aquí.</p>`;
    if (!items && !dec && !c.puedeEscribir) return '';
    return `<section class="sec"><div class="sec-h"><h2>Del cliente${c.sinLeer ? ` <span class="n acc">${c.sinLeer} sin leer</span>` : ''}</h2>${C0.deAntes ? '<button type="button" class="lnk" data-a="reconv">Reintentar</button>' : ''}</div>${C0.deAntes ? '<p class="resp-err antes">No se pudo releer: esto es de antes.</p>' : ''}${dec}${items ? `<div class="hilo">${items}</div>` : ''}${resp}<p class="resp-err" data-resp-err role="alert" hidden></p></section>`;
  }

  // ---------- el vídeo de un reel (D-605): su fila, junto a la fecha y el estado, abre su hoja ----------
  // Subir, cambiar y quitar: la subida es la del Mac (video.js) y la referencia la pone su operación (videoPoner, cola mesa-movil-ops9),
  // con lo visto, como cualquier cambio (D-270); sus reglas, del núcleo. Lo que dice cada momento de una subida, de video.js (estado)
  function vdDe(key, slot, p) {   // la subida en marcha, lo que se está guardando y lo guardado
    const u = M.video && M.video.estado(slot), op = enCurso(key, slot, 'videoPoner');
    return { u: u && u.estado !== 'cancelada' ? u : null, op, ver: op ? op.valor : p ? p.video : null };
  }
  const vdPc = u => (u && u.peso ? Math.floor(u.enviado / u.peso * 100) : 0);
  const vdSube = u => `${X().pesoTxt(u.enviado, { solo: true })} de ${X().pesoTxt(u.peso)}`;   // el peso de la Mesa (D-617)
  // la cara de una subida: su estado, o «guarda» (subida, su operación guardándose), «video» o «nada»
  const vdCara = (d, quieta) => (d.u && d.u.estado !== 'pone' ? d.u.estado : d.op || d.u ? 'guarda' : d.ver ? 'video' : 'nada') + (quieta ? '-q' : '');
  // lo que dice la fila mientras sube sale en el html tal como estaba al cambiar de cara: así una relectura no rehace la página entera
  // por un porcentaje (se perdía el foco de VoiceOver); lo de ahora lo pone vdEnSitio, al oírlo y tras cada dibujo
  const VD_FOTO = new Map();
  function vdEnSitio(b, u, ya) {
    const e = u && u.estado; if (!b || (e !== 'sube' && e !== 'espera') || b.dataset.vdCara.replace(/-q$/, '') !== e) return false;
    const pc = vdPc(u), t = b.querySelector('.v'), i = b.querySelector('.mv-vd-barra i');
    if (t && t.firstChild && t.firstChild.nodeType === 3) t.firstChild.nodeValue = e === 'sube' && u.parada ? 'Esperando a la red' : (e === 'sube' ? 'Subiendo' : 'Sin conexión') + ` · ${pc} %`;   // parada: el % pasa abajo (D-619)
    const por = t && t.querySelector('.por'); if (por && e === 'sube') por.textContent = u.parada ? `${pc} % · ${vdSube(u)}` : vdSube(u);
    if (i && ya) { i.style.transition = 'none'; i.style.width = pc + '%'; void i.offsetWidth; i.style.transition = ''; }   // a row just drawn: no growing from the % of its html (D-605)
    else if (i) i.style.width = pc + '%';
    return true;
  }
  function vdAlDia() { const b = raiz.querySelector('.campo.mv-vd[data-a="video"]'), p = pAhora(); if (b && p && M.video) vdEnSitio(b, M.video.estado(p.id), true); }
  function vdFila(v, p, off) {
    if (!M.video || !M.video.subir || !p.tipo.reel) return '';
    const d = vdDe(v.key, p.id, p), quieta = !!(p.publicada || p.tocaria);
    if (!d.u && !d.op && !d.ver && (!p.videoVale || quieta)) return '';   // ni un mes que ya no guarda vídeos ni una Publicada sin él (D-600)
    const cara = vdCara(d, quieta), e = cara.replace(/-q$/, ''), u = d.u, dos = (a, b) => `<span class="v dos">${esc(a)}<span class="por">${esc(b)}</span></span>`;
    let f = VD_FOTO.get(p.id);
    if (e !== 'sube' && e !== 'espera') VD_FOTO.delete(p.id); else if (!f || f.e !== e) VD_FOTO.set(p.id, f = { e, pc: vdPc(u), sube: vdSube(u) });
    const pc = f && (e === 'sube' || e === 'espera') ? f.pc : 0;
    let val, gira = false, dis = false;
    if (e === 'sube') val = u.parada ? dos('Esperando a la red', `${pc} % · ${f.sube}`) : dos(`Subiendo · ${pc} %`, f.sube);   // parada (D-619): el % abajo, para que no se parta a 375
    else if (e === 'espera') val = dos(`Sin conexión · ${pc} %`, 'Sigue al volver');
    else if (e === 'hevc') val = dos('En HEVC', 'Falta tu respuesta');
    else if (e === 'fallo') val = `<span class="v dos"><span class="mv-vd-mal">No se pudo subir</span><span class="por">${esc(u.error || '')}</span></span>`;
    else if (e === 'prepara' || e === 'apunta') { val = `<span class="v">${e === 'prepara' ? 'Preparando…' : 'Terminando…'}</span>`; gira = true; }   // corto: la fila ya dice «Vídeo», y el aro y la flecha caben a 375 sin cortarlo
    else if (e === 'guarda') { const r = d.op ? d.op.valor : u.ref; val = `<span class="v num">${esc(r ? M.video.datos(r) || 'Vídeo' : 'Sin vídeo')}</span>`; gira = true; }
    else if (e === 'video') { val = quieta ? `<span class="v num dos">${esc(M.video.datos(d.ver) || 'Vídeo')}<span class="por">Ya está publicada: no se cambia su vídeo.</span></span>` : `<span class="v num">${esc(M.video.datos(d.ver) || 'Vídeo')}</span>`; dis = quieta || off; }
    else { val = '<span class="v mv-vd-sin">Sin vídeo</span>'; dis = off; }
    const bar = e === 'sube' || e === 'espera' ? `<span class="mv-vd-barra" aria-hidden="true"><i style="width:${pc}%"></i></span>` : '';
    const aro = e === 'guarda' ? GIRA : GIRA.replace('aria-label="Guardando"', `aria-label="${e === 'prepara' ? 'Preparando' : 'Terminando'}"`);
    // preparando y terminando abre igual su hoja («Cancelar la subida»); guardando, o sin vídeo y sin red, nada que hacer allí:
    // aria-disabled, nunca disabled (la fila conserva el foco de VoiceOver cuando cambia de cara, D-619)
    const nada = dis || e === 'guarda';
    const chev = `<span class="chev">${ic('der')}</span>`;   // preparando y terminando, el aro y la flecha: se toca (D-619); guardando, el aro solo
    return `<button type="button" class="campo mv-vd${bar ? ' con-barra' : ''}" data-a="video" data-vd-cara="${cara}"${nada ? ' aria-disabled="true"' : ''}${gira ? ' aria-busy="true"' : ''}><span class="k">Vídeo</span>${val}${gira ? aro + (nada ? '' : chev) : chev}${bar}</button>`;
  }
  // su hoja: lo que se puede hacer en cada momento (sin vídeo, con él, subiendo, en HEVC, si falló); la misma hoja sigue a la subida
  function vdHojaHTML(key, slot) {
    const v = L.vista, p = v && v.key === key ? v.posts.find(x => x.id === slot) : null, d = vdDe(key, slot, p), u = d.u, off = sinRed();
    const nombre = (p && p.nombre) || (u && u.nombre) || '', e0 = vdCara(d, false), pc = vdPc(u), e = e0 === 'sube' && u.parada === 'trozo' ? 'sube-trozo' : e0;   // un trozo parado: «Reintentar» (D-619)
    if (p && (p.publicada || p.tocaria) && (e === 'video' || e === 'nada')) return null;   // ya publicada (o le toca): su vídeo no cambia
    const b = (k, t, cl = 'sua', x = '') => `<button type="button" class="btn ${cl}" data-vh="${k}"${x}>${t}</button>`, apag = off ? ' disabled' : '';
    const cuerpo = (t, ex, bots) => ({ e, html: `<div class="asa" aria-hidden="true"></div><h2>${t}</h2><p class="ex" data-vh-ex>${esc(ex)}</p><div class="pie"><div class="botones">${bots}</div></div>` });
    if (e === 'sube-trozo') return cuerpo('Subiendo el vídeo', vdExSube('sube', nombre, u, pc), b('cancelar', 'Cancelar la subida') + b('reintentar', 'Reintentar', 'pri'));
    if (VD_SUBE.test(e)) return cuerpo('Subiendo el vídeo', vdExSube(e, nombre, u, pc), b('cancelar', 'Cancelar la subida', 'sua', e === 'apunta' ? ' disabled' : '') + b('cerrar', 'Cerrar'));   // «Terminando»: subido, ya no se cancela
    if (e === 'hevc') return cuerpo('En HEVC', `${nombre ? nombre + ' · p' : 'P'}uede no verse en Chrome o Firefox de Windows y Android.`, b('cancelar', 'Cancelar') + b('igual', 'Subir igualmente', 'pri'));
    if (e === 'fallo') return cuerpo('No se pudo subir el vídeo', `${nombre} · ${u.error || 'error'}`, b('cancelar', 'Descartar') + b('reintentar', 'Reintentar', 'pri'));
    if (e === 'video') return cuerpo('Vídeo', `${nombre} · ${M.video.datos(d.ver) || 'vídeo'}`, b('quitar', 'Quitar vídeo', 'sua', apag) + b('subir', 'Cambiar vídeo', 'pri', apag));
    if (e === 'nada') return cuerpo('Vídeo', `${nombre} · MP4 o MOV, hasta 500 MB`, b('subir', 'Subir vídeo', 'pri ancho', apag));
    return null;   // guardándose: nada que hacer aquí
  }
  const VD_SUBE = /^(sube|espera|prepara|apunta)$/;   // las caras de «Subiendo el vídeo»: la misma hoja, solo cambia su texto
  const vdExSube = (e, nombre, u, pc) => (e === 'sube' ? (u.parada ? `${nombre} · esperando a la red · ${pc} %` : `${nombre} · ${pc} % · ${vdSube(u)}`) : e === 'espera' ? `${nombre} · sin conexión: sigue al volver · ${pc} %` : e === 'prepara' ? `${nombre} · preparando el vídeo…` : `${nombre} · terminando la subida…`);
  function vdHoja(key, slot, o = {}) {
    const c = vdHojaHTML(key, slot); if (!c) return null;
    const h = hoja(c.html.replace('<div class="asa" aria-hidden="true"></div>', ''), { etiqueta: c.e === 'hevc' ? 'En HEVC' : 'Vídeo', ...(c.e === 'hevc' ? { pregunta: true } : {}), ...o });
    h.dataset.vh = slot; h.dataset.vhKey = key; h.dataset.vhCara = c.e;
    h.addEventListener('click', ev => {
      if (!h.isConnected || !h.classList.contains('on')) return;
      const t = ev.target.closest('[data-vh]'); if (!t || t.disabled || t === h) return;
      const k = t.dataset.vh, p0 = L.vista && L.vista.key === key ? L.vista.posts.find(x => x.id === slot) : null;
      if ((k === 'subir' || k === 'quitar') && p0 && (p0.publicada || p0.tocaria)) { cerrarHojas(); return aviso('Ya está publicada: no se cambia su vídeo.', { error: true, ms: 6000 }); }
      if (k === 'subir') { vdElegir(key, slot); return cerrarHojas(); }   // el selector, en el mismo toque (iOS)
      h._cerrando = true;   // lo que hace se oye ya (video.js): esta hoja no se rehace, se va; la fila se repinta al irse (cerrarHojas)
      if (k === 'cancelar') M.video.cancelar(slot);
      else if (k === 'reintentar') M.video.reintentar(slot);
      else if (k === 'igual') M.video.igual(slot);
      cerrarHojas();
      if (k === 'quitar') vdQuitar(key, slot);
    });
    return h;
  }
  // el selector de archivos: uno para toda la cara, fuera de lo que se redibuja; recuerda para qué reel se abrió
  let VD_IN = null, VD_PARA = null;
  function vdElegir(key, slot) {
    if (!VD_IN) {
      VD_IN = D.createElement('input'); VD_IN.type = 'file'; VD_IN.accept = M.video.ACEPTA; VD_IN.className = 'mv-vd-in'; VD_IN.tabIndex = -1; VD_IN.setAttribute('aria-hidden', 'true');
      VD_IN.addEventListener('change', () => { const f = VD_IN.files && VD_IN.files[0], para = VD_PARA; VD_IN.value = ''; VD_PARA = null; if (f && para) vdSubir(para.key, para.slot, f); });
      D.body.appendChild(VD_IN);
    }
    VD_PARA = { key, slot }; VD_IN.value = ''; VD_IN.click();
  }
  // subir (o cambiar): lo visto, del núcleo; al acabar, su operación (con «sin subir» si no llega, como los demás cambios)
  async function vdSubir(key, slot, f) {
    const a = await MV().valor({ key, slot, campo: 'videoPoner' }).catch(() => null);
    if (!a || a.error) return aviso(errorTexto(a && a.error), { error: true, ms: 7000 });
    const p = L.vista && L.vista.key === key ? L.vista.posts.find(x => x.id === slot) : null, nombre = (p && p.nombre) || '';
    await M.video.subir(slot, f, { key, visto: a.v, poner: ref => guardar({ key, slot, campo: 'videoPoner', valor: ref, visto: a.v, nombre, okTexto: `Vídeo de «${nombre}» guardado.` }) });
  }
  // quitar, con «Deshacer» (la otra operación: el de antes); lo borra el servidor a los dos días (D-597)
  async function vdQuitar(key, slot) {
    const a = await MV().valor({ key, slot, campo: 'videoPoner' }).catch(() => null);
    if (!a || a.error) return aviso(errorTexto(a && a.error), { error: true, ms: 7000 });
    if (!a.v) return pintarSiQuieto();
    const antes = a.v, p = L.vista && L.vista.key === key ? L.vista.posts.find(x => x.id === slot) : null, nombre = (p && p.nombre) || '';
    if (await guardar({ key, slot, campo: 'videoPoner', valor: null, visto: antes, nombre }, { estricto: true }))
      aviso('Vídeo quitado.', { ok: true, ms: 6000, accion: 'Deshacer', alAccion: () => guardar({ key, slot, campo: 'videoPoner', valor: antes, visto: null, nombre }) });
  }
  // lo que oye de video.js: su fila y su hoja al día (el porcentaje en su sitio; otra cara, la página o la hoja de nuevo); «En HEVC»
  // pregunta al momento, aunque se esté en otra pantalla (cuando no hay otra hoja abierta); un fallo se dice
  const VD_VISTO = new Map();
  if (M.video && M.video.oir) M.video.oir(slot => {
    const u = M.video.estado(slot), e = u && u.estado !== 'cancelada' ? u.estado : '', antes = VD_VISTO.get(slot) || '';
    if (e) VD_VISTO.set(slot, e); else VD_VISTO.delete(slot);
    const p = pAhora(), b = p && p.id === slot ? raiz.querySelector('.campo.mv-vd[data-a="video"]') : null;
    if (b && !vdEnSitio(b, u) && (e !== antes || b.dataset.vdCara.replace(/-q$/, '') !== (e === 'pone' ? 'guarda' : e || b.dataset.vdCara.replace(/-q$/, '')))) pintarSiQuieto();   // otra cara (también una que se quedó atrás con una hoja yéndose)
    const h = capas.querySelector(`.hoja.on[data-vh="${CSS.escape(slot)}"]`);
    if (h && !h._cerrando) {
      const c = vdHojaHTML(h.dataset.vhKey, slot);
      if (!c) cerrarHojas();
      else if (c.e !== h.dataset.vhCara && !(VD_SUBE.test(c.e) && VD_SUBE.test(h.dataset.vhCara))) {   // otra hoja: su título recibe el foco (como Estado)
        rehacerHoja(h, c.html); h.dataset.vhCara = c.e;
        const t = h.querySelector('h2'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
      } else {   // la misma: solo su texto (y «Cancelar la subida», que en «Terminando» ya no se puede)
        h.dataset.vhCara = c.e;
        const ex = h.querySelector('[data-vh-ex]'), d0 = new DOMParser().parseFromString(c.html, 'text/html'), t0 = d0.querySelector('[data-vh-ex]'), k0 = d0.querySelector('[data-vh="cancelar"]'), k = h.querySelector('[data-vh="cancelar"]');
        if (ex && t0 && ex.textContent !== t0.textContent) ex.textContent = t0.textContent;
        if (k && k0 && k.disabled !== k0.disabled) k.disabled = k0.disabled;
      }
    }
    // «En HEVC» pregunta sola, pero nunca encima de otra hoja ni con un campo en uso (no se roba el foco ni se baja el teclado)
    const libre = async () => { for (let i = 0; i < 2400; i++) { await sinHoja(); const a = D.activeElement; if (!(a && raiz.contains(a) && esCampo(a))) return; await new Promise(r => setTimeout(r, 250)); } };
    if (e === 'hevc' && antes !== 'hevc' && !h) libre().then(() => { const u2 = M.video.estado(slot); if (u2 && u2.estado === 'hevc' && !capas.querySelector(`.hoja.on[data-vh="${CSS.escape(slot)}"]`)) vdHoja(u2.key, slot); });
    if (e === 'fallo' && antes !== 'fallo') { const m = String(u.error || 'error').replace(/\.$/, ''); aviso(`No se pudo subir el vídeo de «${u.nombre}»: ${m.charAt(0).toLowerCase() + m.slice(1)}.`, { error: true, ms: 9000 }); }
  });

  // ---------- captions (para leer; elegir y retocar, lote 4) ----------
  function pantCaptions() {
    const v = L.vista, p = v && v.key === RUTA.a && v.posts.find(x => x.id === RUTA.b);
    if (!p) return top({ atras: 'Volver' }) + `<main class="main sin-tabs">${L.error.mes ? mal(L.error.mes) : `<div class="lugar">Abriendo…</div>`}</main>`;
    const c = p.captions, off = sinRed();
    let html = top({ atras: p.nombre, destino: `pub/${v.key}/${p.id}` }) + `<main class="main sin-tabs" id="contenido"><div class="titulo"><h1>Captions</h1><p>${esc(p.nombre)} · ${esc(p.tipo.txt)}${p.fecha.dia ? ' · ' + esc(DS[dow(p.fecha.dia)] + ' ' + corto(p.fecha.dia)) : ''}</p></div>`;
    if (!c) html += vacio('Sin opciones todavía', 'Pídeselas a Claude.');   // (abajo, la elegida mientras se guarda, D-271 punto 9)
    const cop = c && enCurso(v.key, p.id, 'capElegir'), pick = cop ? cop.valor : c && c.pick;
    if (c) html += c.opciones.map(o => { const on = o.k === pick; return `<div class="op${on ? ' on' : ''}"><div class="op-h"><b>${esc(o.tono)}</b>${on ? `<span class="elegido">${cop ? GIRA : ic('check', 2.25)}Elegido</span>` : ''}</div><p>${o.texto ? esc(o.texto) : '<span class="vacia">Vacío</span>'}</p>${o.editada ? '<p class="solo-mac" style="margin:8px 0 0">Retocado</p>' : ''}
      <div class="op-a">${on ? `<button type="button" class="btn sua" data-ir="ret/${esc(v.key)}/${esc(p.id)}/${o.k}"${off ? ' disabled' : ''}>Retocar</button>` : `<button type="button" class="btn sua" data-a="elegir" data-k="${o.k}"${off ? ' disabled' : ''}>Elegir esta</button>`}</div></div>`; }).join('');
    if (off) html += `<p class="solo-mac">${noRed()}</p>`;
    html += `<div class="llave" style="margin:16px var(--pad) 0">${ic('chispa')}<span>¿Otras? Pídeselas a Claude: «genera los captions de ${esc(nombreCli(v.client))}».</span></div>`;
    return html + '</main>';
  }

  // ---------- Tareas ----------
  let FILTRO_T = '';   // el cliente elegido en Tareas, o PERS; se conserva mientras la página está abierta, también de una parte a otra
  // «Personal» donde se elige de quién es una tarea: en el filtro, al crear y en su ficha. Con «#», que no lleva la clave de ningún cliente (uno puede llamarse
  // «Personal»). De quién es, en una sola cadena: PERS, '' (trabajo sin cliente) o las claves de sus clientes unidas con «|», en el orden elegido
  const PERS = '#personal', deLista = q => (q && q !== PERS ? q.split('|') : []);
  const esDe = (q, f) => (f === PERS ? q === PERS : deLista(q).includes(f)), quienX = x => (x.personal ? PERS : x.clientes.join('|'));   // si lo de q sale con el filtro f; de quién es una fila
  // Hoy · Esta semana · Sin fecha (D-762): tres partes de la misma pestaña, sin apilar: #tareas es Hoy; #tareas/semana y #tareas/sinfecha, las
  // otras. Qué va en cada una, en qué grupo y orden, su número y lo de la derecha de cada fila lo da el núcleo (M.personal.partes); aquí, los
  // clientes elegidos y lo que se está guardando, ya en su sitio. Las notas no salen (D-766), salvo una sin sitio, al final de «Sin fecha»
  const TK_PARTES = () => (M.personal && M.personal.partes ? M.personal.partes.l : []), parteTk = () => (TK_PARTES().some(p => p.k === RUTA.a) ? RUTA.a : 'hoy'), rutaTk = k => (k === 'hoy' ? 'tareas' : 'tareas/' + k);
  const tkDia = d => (/^\d{4}-\d\d-\d\d$/.test(d) && TK_PARTES().length ? M.personal.partes.de(d) : '');   // en qué parte cae hoy un día
  // una fila con lo que se está guardando de ella que la cambia de sitio (otra fecha, otro día de fin, hecha): lo demás lo pone tareaHTML
  function tkEnCola(x) {
    const hop = enCurso(null, x.id, 'tarea'); if (hop) x = { ...x, hecha: hop.valor.hecha ? x.hecha || new Date().toISOString() : null };
    if (x.tipo === 'sesion') { const i = sesIni(x); return i.op ? { ...x, fecha: i.fecha || null, fin: finTras({ fecha: x.fecha, fin: x.fin }, i.fecha) || i.fecha || null, hora: i.fecha ? i.hora : '' } : x; }
    const f = enCurso(null, x.id, 'tareaFecha'), h = enCurso(null, x.id, 'tareaFin'); if (!f && !h) return x;
    const fecha = f ? f.valor || null : x.fecha, fin = h ? h.valor || '' : finTras({ fecha: x.fecha, fin: x.fin }, fecha);
    return { ...x, fecha, fin: fecha ? fin || fecha : null, hora: fecha ? x.hora : '' };
  }
  // De quién se ven las tareas (D-830): una pastilla junto al título, que abre la rueda (C.tfil). Los que tienen algo en Tareas y el elegido, aunque ya no tenga nada: si no, no habría cómo quitarlo
  const tkClis = () => [...new Set([...(L.tareas || []).filter(x => x.tipo !== 'nota'), ...(L.hechasHoy || []), ...(L.sueltas || [])].flatMap(x => (x.personal ? PERS : x.clientes)).concat(FILTRO_T || []))];   // «Personal» (D-861), como un cliente: si hay alguna o está elegido
  const tkDe = () => (!FILTRO_T ? 'Todos' : FILTRO_T === PERS ? 'Personal' : conocido(FILTRO_T) ? nombreCli(FILTRO_T) : CLI_FUERA);   // nunca su clave
  // El aviso de una tarea trae a «tareas» o a «tareas/semana/<día>», sin decir cuál es: si el filtro esconde alguna de las que hay ahí por hacer (L.tareas), vuelve a
  // «Todos» (D-886). Se mira al llegar y con lo que baje enseguida (una hecha en el Mac hace un momento), hasta que se toque el filtro o se vaya a otro sitio
  let LLEGA = null;   // { d: su día, p: su parte si no lo dice, t }
  const tkLlega = () => {
    if (!LLEGA) return; if (!FILTRO_T || RUTA.p !== 'tareas' || performance.now() - LLEGA.t > 20000) { LLEGA = null; return; }
    const { d, p } = LLEGA, k = (d && tkDia(d)) || p, l = (L.tareas || []).filter(x => x.tipo === 'tarea' && !esDe(quienX(x), FILTRO_T)).map(tkEnCola);
    if (parteTk() !== k) { LLEGA = null; return; }
    if (d ? l.some(x => x.fecha === d) : M.personal.partes.repartir(l, [])[k].n) { FILTRO_T = ''; LLEGA = null; }
  };
  const tkTit = (t, fil) => { const q = tkDe(); return `<div class="titulo mv-tkt"><h1>${esc(t)}</h1>${fil ? `<button type="button" class="mv-tfil" data-a="tfil" aria-haspopup="dialog" aria-label="${esc('Ver las tareas de: ' + q)}">${ic('abajo')}<span>${esc(q)}</span></button>` : ''}</div>`; };
  function pantTareas() {
    let html = top() + `<main class="main" id="contenido">`;
    const l0 = L.tareas, k = parteTk(), P = TK_PARTES().find(p => p.k === k);
    if (!l0 || !P) return html + tkTit(P ? P.titulo : 'Tareas') + (L.error.tareas ? mal(L.error.tareas) : `<div class="lugar">Leyendo…</div>`) + '</main>' + tabs('tareas');
    const tk = l0.filter(x => x.tipo !== 'nota'), HH = L.hechasHoy || [], NS = L.sueltas || [], conF = x => (!FILTRO_T || esDe(quienX(x), FILTRO_T)) && dzFuera(x);
    // las que se están creando, ya a la vista, en la parte y el día en que nacen
    const nuevas = opsLeer().filter(o => o.estado === 'nueva' && /^tarea(Nueva|Crear)$/.test(o.campo) && o.valor.tipo !== 'nota' && !tk.some(x => x.id === o.valor.id)).map(o => ({ id: o.valor.id, tipo: 'tarea', txt: String(o.valor.txt || ''), fecha: o.valor.fecha || null, fin: o.valor.fecha || null, hora: o.campo === 'tareaCrear' && o.valor.fecha ? o.valor.hora || '' : '', clientes: o.campo === 'tareaCrear' ? (o.valor.personal ? [] : X().deQuien.lista(o.valor.clientes)) : o.valor.cliente ? [o.valor.cliente] : [], personal: o.campo === 'tareaCrear' && !!o.valor.personal, hecha: null, creada: '9', nueva: true }));
    const R = M.personal.partes.repartir([...tk, ...nuevas].filter(conF).map(tkEnCola), HH.filter(conF).map(tkEnCola)), G = R[k].grupos;
    html += tkTit(P.titulo, tkClis().length > 0);
    html += `<div class="seg mv-tkp" role="tablist" aria-label="Tareas">${TK_PARTES().map(p => `<button type="button" role="tab" class="${p.k === k ? 'on' : ''}" aria-selected="${p.k === k}" data-a="tvista" data-v="${p.k}" data-t="${esc(p.t)} ${R[p.k].n}">${esc(p.t)} <span class="num">${R[p.k].n}</span></button>`).join('')}</div>`;   // su nombre, suelto, y su número en un span: así los lee la app (contrato entre lotes)
    html += nuevaHTML({ k: 't', parte: k });
    const sec = (g, cuerpo) => `<section class="sec mv-tks" data-sec="${esc(g.k)}"${g.t ? '' : ` aria-label="${esc(P.t)}"`}>${g.t ? `<div class="sec-h${g.roja ? ' roja' : ''}"><h2>${esc(g.t)}${g.n ? `<span class="n num">${g.n}</span>` : ''}</h2></div>` : ''}<div class="lista">${cuerpo}</div></section>`;
    html += G.map(g => sec(g, g.filas.map(x => tareaHTML(x, { parte: true })).join(''))).join('');
    const ns = k === 'sinfecha' ? NS.filter(conF) : [];
    if (ns.length) html += sec({ k: 'notas', t: 'Notas', n: ns.length }, ns.map(x => tareaHTML(x, { parte: true })).join(''));
    return html + '</main>' + tabs('tareas');
  }
  // o: en la página de un esporádico (D-386), sin su propio nombre (sin) y con la fecha de cada tarea (no hay grupos que la digan); en la
  // pestaña Tareas (parte), su hora, su día o «hace N días» a la derecha (dcha, del núcleo) y debajo, lo demás (D-767)
  function tareaHTML(x, o) {
    o = o && typeof o === 'object' ? o : {};
    const dcha = o.parte && x.dcha ? `<span class="mv-td num${x.roja ? ' roja' : ''}">${esc(x.dcha)}</span>` : '';
    if (x.nueva) return `<div class="tarea mv-nueva">${GIRA}<span class="tx mv-tx"><span class="tt">${esc(x.txt.split('\n')[0])}</span>${dcha}<span class="tm">Tarea · guardando</span></span></div>`;   // la que se está creando
    const hop = enCurso(null, x.id, 'tarea'); if (hop) x = { ...x, hecha: hop.valor.hecha ? x.hecha || new Date().toISOString() : null };   // marcada, mientras se guarda (D-271, punto 9)
    const tex = enCurso(null, x.id, 'tareaTexto'), fop = enCurso(null, x.id, 'tareaFecha'), edita = !!(tex || fop || opsLeer().some(o => o.estado === 'nueva' && o.slot === x.id && (NUEVOS.test(o.campo) || NUEVOS8.test(o.campo) || NUEVOS14.test(o.campo))));
    const f0 = x.fecha, fin0 = x.fin;   // lo leído (fin: su último día, en texto)
    if (tex) x = { ...x, txt: tex.valor }; if (fop) x = { ...x, fecha: fop.valor || null };   // lo editado, ya a la vista (D-272)
    // su último día mientras se guarda (D-592): el nuevo, o el que deja una fecha nueva al moverse (la regla del núcleo); sus días y su marca del núcleo
    const fnp = x.tipo === 'tarea' ? enCurso(null, x.id, 'tareaFin') : null, P6 = M.personal._p, finV = x.tipo !== 'tarea' ? null : fnp ? fnp.valor || '' : fop ? finTras({ fecha: f0, fin: fin0 }, x.fecha) : null;
    if (finV !== null && P6 && P6.rangoT && P6.marcaT) { const kk = { tipo: 'tarea', fecha: x.fecha, hora: x.hora, fin: finV ? { fecha: finV } : null, hecha: x.hecha }; x = { ...x, rango: P6.rangoT(kk), marca: P6.marcaT(kk, hoy()), fin: finV || x.fecha }; }
    const nota = x.tipo === 'nota', ses = x.tipo === 'sesion', i0 = ses ? sesIni(x) : null, iop = i0 && i0.op ? i0 : null;
    if (iop) x = { ...x, fecha: iop.fecha || null, hora: iop.fecha ? iop.hora : '' };   // una sesión que cambia de fecha desde su fila: la nueva, ya a la vista (D-501)
    if ((((fop || hop) && x.tipo === 'tarea') || iop) && M.personal._p && M.personal._p.marcaT) x = { ...x, marca: M.personal._p.marcaT(x.tipo === 'tarea' ? { ...x, fin: x.fin && x.fin > (x.fecha || '') ? { fecha: x.fin } : null } : x, hoy()) };   // una tarea, con su fin como lo lee el núcleo   // mientras se guarda (otra fecha, hecha o desmarcada), su marca del núcleo (D-300)
    const meta = [];
    if (nota) meta.push(`Nota · ${esc(plural(String(x.txt).split('\n').length, 'línea', 'líneas'))}`);
    if (x.hecha && !nota) meta.push(`Hecha a las ${esc(o.parte ? X().localTime(x.hecha).replace(/^0(?=\d)/, '') : X().localTime(x.hecha))}`);
    else if (o.parte) { if (x.dias) meta.push(esc(x.dias)); if (ses) meta.push(`<span class="mv-tkt">${ic(x.reunion ? 'gente' : 'claqueta')}<span>${x.reunion ? 'Reunión' : 'Sesión'}</span></span>`); }
    else if (x.rango && !iop) meta.push((finV !== null ? x.marca === 'pasado' : x.grupo === 'pasado') ? `<span class="roja">${esc(x.rango)}</span>` : esc(x.rango));   // a task of several days, its days, in every group (D-592); with a new date being saved, the new ones
    else if (x.grupo === 'pasado' && x.fecha && !iop) meta.push(`<span class="roja">${esc(corto(x.fecha))}</span>`);
    else if ((x.grupo === 'despues' || o.fecha || iop) && x.fecha) meta.push(esc(cap1(DS[dow(x.fecha)]) + ' ' + corto(x.fecha)));
    if (o.parte) { /* lo suyo, a la derecha */ }
    else if (ses) meta.push(`<span style="display:inline-flex">${ic(x.reunion ? 'gente' : 'claqueta')}</span>${x.hora ? `<span class="num">${esc(x.hora)}</span>` : ''}`);
    else if (!nota && x.hora && !x.hecha && x.fecha) meta.push(`<span class="num">${esc(x.hora)}</span>`);   // a task's hour, from the core (D-384)
    const cs = x.hecha && !nota ? [] : x.clientes.filter(c => c !== o.sin);
    // en la pestaña Tareas (D-860): una personal, sin nada que lo diga; una de trabajo, el maletín y sus clientes («Trabajo» si no tiene)
    if (o.parte && x.tipo === 'tarea') { if (!x.hecha && !x.personal) meta.push(`<span class="cn mv-trab">${ic('maletin', 2)}<span>${cs.map(c => esc(nombreCli(c))).join(' · ') || 'Trabajo'}</span></span>`); }
    else if (x.tipo === 'tarea' && cs.length > 1) meta.push(`<span class="cn">${av(cs[0])}<span>${cs.map(c => esc(nombreCli(c))).join(' · ')}</span></span>`);   // de varios clientes: sus nombres seguidos, donde va uno (D-834)
    else cs.slice(0, 2).forEach(c => meta.push(`<span class="cn">${av(c)}<span>${esc(nombreCli(c))}</span></span>`));
    if (x.subtareas) meta.push(`${x.subtareas.hechas}/${x.subtareas.n}`);
    const titulo = nota ? String(x.txt).split('\n')[0] : x.txt;
    const casilla = nota ? `<span class="nota-ic">${ic('nota')}</span>` : `<button type="button" class="casilla" data-a="hecha" data-id="${esc(x.id)}" role="checkbox" aria-checked="${!!x.hecha}" aria-label="${esc(x.hecha ? 'Hecha: ' + titulo : 'Marcar como hecha: ' + titulo)}"${sinRed() || hop ? ' disabled' : ''}${hop ? ' aria-busy="true"' : ''}>${ic('check', 2.5)}</button>`;
    const una = o.parte && !meta.length;   // sin nada debajo, la fila es de una línea
    const fila = `<div class="tarea${x.hecha && !nota ? ' hecha' : ''}${nota ? ' nota' : ''}${una ? ' mv-1' : ''}${!x.hecha && x.marca ? ' mk-' + x.marca : ''}">${casilla}<span class="tx${o.parte ? ' mv-tx' : ''}" data-a="tver" data-id="${esc(x.id)}" role="button" tabindex="0"><span class="tt">${esc(titulo)}${edita ? ' ' + GIRA : ''}</span>${x.hecha ? '' : dcha}${una ? '' : `<span class="tm">${meta.join('')}</span>`}</span></div>`;
    return iop ? fila : dzFila(x, nota, titulo, fila, o.parte);   // una tarea o una nota se desliza (D-388); una sesión o una reunión, también (D-501), salvo mientras se guarda su fecha (D-503)
  }
  // ---------- crear (D-580 a D-582): una barra para todo ----------
  // La de Tareas ('t') crea una tarea, una sesión o una reunión (D-765: sin nota); la del día del calendario de un cliente ('d'), una tarea, una
  // sesión o una reunión de ese día y ese cliente. En la de Tareas, al tocarla salen sus tipos (sin redibujar el campo) y, vacía, tocar
  // fuera los quita; la del día los lleva siempre encima del campo.
  // Lo que se crea en Tareas nace con el día de su parte (hoy, mañana o ninguno, del núcleo), calculado al guardar y no al dibujar: a las
  // 23:59 y a las 00:01 no es el mismo. fecha: '' es ese día; 'no', sin fecha elegida a propósito; si no, la elegida
  // Una tarea se crea en línea (tareaNueva); una sesión o una reunión abren su hoja de siempre con lo de la barra ya puesto
  // (hojaCita, citaNueva). Con fecha, una tarea lleva su campana: lo elegido (aviso: undefined o null, como las tareas; una lista, el suyo)
  // se guarda al crearla, con su operación (avisoCosa) detrás de la suya. tipo '': Tarea
  // cliente: de quién será, como PERS (arriba); null, sin decir: al crear una tarea vale el filtro puesto y, si no hay, se pregunta (D-862). trabajo: la app ya
  // preguntó «Personal o Trabajo» y fue «Trabajo» (lo dice con data-nueva="trabajo" en el campo, justo antes de darle el foco): solo falta para quién
  const NUEVA = { txt: '', fecha: '', cliente: null, tipo: '', aviso: undefined, abierta: false, trabajo: false };
  const NUEVA_D = { txt: '', tipo: '', aviso: undefined, abierta: false, de: '' };   // de: el cliente de su día (otro cliente, otra barra)
  const NB_T = { tarea: 'Tarea', sesion: 'Sesión', reunion: 'Reunión' }, NB_TT = Object.keys(NB_T), NB_PH = { tarea: 'Nueva tarea', sesion: 'Nueva sesión', reunion: 'Nueva reunión' };
  const NB_PHP = { hoy: ' para hoy', semana: ' para mañana', sinfecha: ' sin fecha' };   // el día con que nace, en el texto del campo
  const NB_DE = { tarea: 'la tarea', sesion: 'la sesión', reunion: 'la reunión' };
  const NB_PHD = { tarea: 'Tarea para el', sesion: 'Sesión el', reunion: 'Reunión el' }, diaMin = d => `${DS[dow(d)]} ${+d.slice(8, 10)}`;   // la del día: «Tarea para el mié 9»
  const nbDe = k => (k === 'd' ? NUEVA_D : NUEVA);
  const nbSinNada = st => !String(st.txt).trim() && !st.fecha && st.cliente == null && st.aviso == null, nbVacia = st => nbSinNada(st) && !st.tipo;
  const nbEnUso = () => { const a = D.activeElement; return !!(a && raiz.contains(a) && a.matches('.mv-nb[data-nb="t"] [data-nueva]')); };   // se está escribiendo en la de Tareas
  const nbVaciar = k => { const st = nbDe(k); st.txt = ''; st.tipo = ''; st.aviso = undefined; st.abierta = false; if (k !== 'd') { st.fecha = ''; st.cliente = null; st.trabajo = false; } lsS(K_NB[k], null); const i = raiz.querySelector(`.mv-nb[data-nb="${k}"] [data-nueva]`); if (i) i.value = ''; };   // también su campo: si se pintó vacía, el dibujo es el mismo y dibujar() no lo rehace
  // lo escrito sin crear (D-896): con texto, él y lo elegido se quedan en este iPhone, y vuelven aunque la app se recargue con el teclado cerrado, se pulse
  // «Recargar» en «Hay una versión nueva» o iOS la cierre. Sin texto, nada. Se va al vaciar el campo y al crearla, en el mismo paso en que su operación queda
  // apuntada (nbVaciar): no sale dos veces. En la del día, también el día elegido en su calendario
  const K_NB = { t: 'mesa-movil-nueva', d: 'mesa-movil-nueva-dia' };
  function nbGuardar(k) {
    const st = nbDe(k), i = raiz.querySelector(`.mv-nb[data-nb="${k}"] [data-nueva]`), app = !!i && i.dataset.nueva === 'trabajo';   // app: «Trabajo», dicho y aún sin leer, manda sobre lo elegido antes (D-887)
    lsS(K_NB[k], !String(st.txt).trim() ? null : JSON.stringify({ txt: st.txt, tipo: st.tipo, aviso: st.aviso, ...(k === 'd' ? { de: st.de, dia: DIA_CAL || '' } : { fecha: st.fecha, cliente: app ? null : st.cliente, trabajo: st.trabajo || app }) }));
  }
  const nbElegido = k => { nbGuardar(k); return pintar(); };
  const nbLeer = k => { try { const o = JSON.parse(lsG(K_NB[k]) || 'null'); return o && typeof o.txt === 'string' && o.txt.trim() ? o : null; } catch (e) { return null; } };
  const nbAlIrse = () => { for (const k of ['t', 'd']) { const o = nbLeer(k); if (o && o.txt === nbDe(k).txt) nbGuardar(k); } };   // solo pone al día el suyo: ni quita, ni guarda otra vez el que en otra ventana ya se creó, se borró o es más nuevo
  W.addEventListener('pagehide', nbAlIrse); D.addEventListener('visibilitychange', () => { if (D.visibilityState === 'hidden') nbAlIrse(); });
  // al arrancar, antes de pintar nada; true si algo volvió. Una fecha que ya pasó no vuelve, ni el aviso que se eligió para ella; el día del calendario, tampoco
  function nbVolver() {
    const dia = v => (/^\d{4}-\d\d-\d\d$/.test(v || '') && v >= hoy() ? v : ''), t = nbLeer('t'), d = nbLeer('d');
    const comun = (st, o) => { st.txt = o.txt; st.tipo = o.tipo === 'sesion' || o.tipo === 'reunion' ? o.tipo : ''; st.aviso = o.aviso === null || X().xfer.avCuandoOk(o.aviso) ? o.aviso : undefined; };   // un aviso que no se entiende rompería el dibujo, y con él abrir la Mesa
    if (t) { comun(NUEVA, t); NUEVA.fecha = t.fecha === 'no' ? 'no' : dia(t.fecha); if (t.fecha && !NUEVA.fecha) NUEVA.aviso = undefined; NUEVA.cliente = typeof t.cliente === 'string' ? t.cliente : null; NUEVA.trabajo = t.trabajo === true; }
    if (d && typeof d.de === 'string') { comun(NUEVA_D, d); NUEVA_D.de = d.de; DIA_CAL = dia(d.dia) || null; if (d.dia && !DIA_CAL) NUEVA_D.aviso = undefined; }
    return !!(t || d);
  }
  // y con las tareas leídas (de ellas salen los esporádicos): un cliente que ya no está no vuelve. La barra del día de uno que no está no se ve en ningún sitio, y se vacía al abrir el calendario de otro (D-582)
  async function nbClientes() {
    const falta = async c => { if (conocido(c)) return false; try { const t = await X().idbGet('tareas', c); return !(await X().idbGet('clients', c)) && !(t && t.tipo === 'esporadico' && !t.pasado); } catch (e) { return false; } };   // sin poder leerlo no se sabe si falta: se queda (una lista de tareas que no se lee llega vacía)
    const l = deLista(NUEVA.cliente), hay = []; for (const c of l) if (!(await falta(c))) hay.push(c);
    if (hay.length < l.length) { NUEVA.cliente = hay.join('|') || null; nbGuardar('t'); }
  }
  // lo que crea cada barra, leído de la que se ve (su día y su cliente, los que se pintaron)
  function nbCtx(k) {
    const b = raiz.querySelector(`.mv-nb[data-nb="${k}"]`), d = b ? b.dataset : {};
    return k === 'd' ? { k, fijo: true, dia: d.dia || '', cliente: d.cli || '' } : { k, fijo: false, parte: d.parte || 'hoy' };
  }
  const nbFecha = (st, x) => (x.fijo ? x.dia : st.fecha === 'no' ? '' : st.fecha || M.personal.partes.fecha(x.parte));   // el día con que nacería ahora mismo
  // de quién nacería ahora mismo (null: hay que preguntarlo): lo elegido con el icono, que manda; si no, el filtro puesto (un cliente que ya no está no vale)
  const filtroQ = () => (FILTRO_T === PERS || (FILTRO_T && conocido(FILTRO_T)) ? FILTRO_T : null);
  const nbQuien = (st, x) => (x.fijo ? x.cliente : st.cliente != null ? st.cliente : st.trabajo && FILTRO_T === PERS ? null : filtroQ());
  // vale para esa tarea: leído, se borra, o la siguiente también se saltaría la pregunta. «Trabajo» es lo último que ha dicho: lo que quedó elegido con el icono, sin crear nada, se va (D-887)
  const nbDeLaApp = (st, i) => { if (!i || i.dataset.nueva !== 'trabajo') return; st.trabajo = true; i.dataset.nueva = ''; if (st.cliente != null) { st.cliente = null; nbRetocar(i.closest('.mv-nb')); } };
  const nbCita = st => deLista(st.cliente).filter(conocido)[0] || '';   // una sesión o una reunión lleva un cliente: el primero que siga en la Mesa
  // el aviso con que nace una personal si no se elige otro (D-865): a su hora, el suyo y no el de las tareas; con las tareas apagadas en «Avisos», ninguno
  const AV_PERS = () => (avTipoVer('tar').on ? ['0'] : []);
  const nbAviso = (st, x) => (st.aviso === undefined && nbQuien(st, x) === PERS ? AV_PERS() : st.aviso);
  // o: { k, parte } en Tareas; { k, dia, cliente } en la del día (fijos)
  function nuevaHTML(o) {
    const st = nbDe(o.k), fijo = o.k === 'd';
    if (o.parte === 'sinfecha' && st.fecha === 'no') st.fecha = '';   // «Sin fecha» elegida en otra parte: aquí ya es la de serie
    const fecha = nbFecha(st, { fijo, ...o });
    // la de Tareas en otra parte: lo escrito se queda; vacía, vuelve a Tarea y se pliega aunque no la haya cambiado un dedo (la app pulsa con
    // click(), sin el pointerdown que la pliega; con su campo en uso, sus tipos siguen, D-795); sin fecha no hay cuándo avisar, y lo elegido se va (D-581)
    if (!fijo && st.en !== o.parte) { if (!fecha) st.aviso = undefined; if (nbSinNada(st)) { st.tipo = ''; if (!nbEnUso()) { st.abierta = false; st.trabajo = false; st.aviso = undefined; } } st.en = o.parte; }
    const off = sinRed(), tipo = st.tipo || 'tarea', tipos = NB_TT, cita = tipo !== 'tarea' ? nbCita(st) : '', q = tipo === 'tarea' && !fijo ? st.cliente : null, x = { fijo, cliente: o.cliente };
    const ib = (a, i, que, puesta) => `<button type="button" class="ib${puesta ? ' puesta' : ''}" data-a="${a}" aria-label="${esc(que)}"${off ? ' disabled' : ''}>${ic(i)}</button>`;
    const seg = pl => `<div class="seg mv-nb-tipos" role="radiogroup" aria-label="Qué crear"${pl === null ? '' : ' data-nb-pl' + pl}>${tipos.map(t => `<button type="button" role="radio" class="${t === tipo ? 'on' : ''}" aria-checked="${t === tipo}" data-a="ntipo" data-ntipo="${t}"${off ? ' disabled' : ''}>${NB_T[t]}</button>`).join('')}</div>`;
    // la del día, al final de su página: sus tipos, siempre a la vista encima del campo, y su campana, un botón en él: con el teclado abierto
    // (iOS deja a la vista el campo) o bajo las pestañas, nada suyo queda debajo del campo
    const phd = fijo && /^\d{4}-\d\d-\d\d$/.test(o.dia) ? NB_PHD[tipo] + ' ' + diaMin(o.dia) : NB_PH[tipo];
    if (fijo) return `<div class="mv-nb" data-nb="d" data-dia="${esc(o.dia)}" data-cli="${esc(o.cliente)}">${seg(null)}<div class="nueva"><input type="text" data-nueva placeholder="${off ? noCrear() : esc(phd)}" aria-label="${esc(phd)}" enterkeyhint="done" autocomplete="off" value="${esc(st.txt)}"${off ? ' disabled' : ''}>${tipo === 'tarea' && hayAv() && !M.avisos.paso(o.dia) ? nbCampana(st, o.dia, x) : ''}</div></div>`;
    const ph = NB_PH[tipo] + (st.fecha ? '' : NB_PHP[o.parte]);   // «Nueva tarea para hoy»; con otra fecha elegida, la dice su botón de debajo
    let h = `<div class="mv-nb" data-nb="${o.k}" data-parte="${esc(o.parte)}"><div class="nueva"><input type="text" data-nueva placeholder="${off ? noCrear() : ph}" aria-label="${ph}" enterkeyhint="done" autocomplete="off" value="${esc(st.txt)}"${off ? ' disabled' : ''}>`
      + ib('nfecha', 'cal', 'Fecha de ' + NB_DE[tipo], st.fecha) + ib('ncliente', 'cliente', 'Cliente de ' + NB_DE[tipo], cita || q != null) + '</div>';
    const abre = st.abierta || !nbVacia(st) ? '' : ' hidden';
    h += seg(abre);   // sus tipos salen al tocarla (data-nb-pl)
    const chips = [];
    if (st.fecha) chips.push(`<button type="button" class="chip" data-a="nfecha">${ic('cal')}${fecha ? esc(cap1(DS[dow(fecha)]) + ' ' + corto(fecha)) : 'Sin fecha'}</button>`);
    if (tipo === 'tarea' && fecha && hayAv() && !M.avisos.paso(fecha)) chips.push(nbCampana(st, fecha, x));
    const de = cita || q;   // lo elegido con el icono: su cliente, sus clientes, «Personal» o «Trabajo» (sin cliente)
    if (de || q != null) chips.push(`<button type="button" class="chip" data-a="ncliente">${de === PERS ? ic('cliente') : de ? av(deLista(de)[0]) : ic('maletin')}<span>${de === PERS ? 'Personal' : de ? deLista(de).map(c => esc(nombreCli(c))).join(' · ') : 'Trabajo'}</span></button>`);
    return h + (chips.length ? `<div class="nueva-meta"${st.fecha || de || q != null ? '' : ' data-nb-pl' + abre}>${chips.join('')}</div>` : '') + '</div>';   // solo la campana (el día de su parte): con sus tipos
  }
  // la campana (D-581): lo que llegará, corto; sin elegir, lo de las tareas («Sin aviso» si está apagado), en --mute. En la barra del día, un
  // botón en el campo (D-582), en acento si lleva su propio aviso, con lo entero en su nombre
  function nbCampana(st, fecha, x) {   // fecha: su día; aún sin hora, «Ese día» (D-856); x: su barra
    const propio = Array.isArray(st.aviso), a = nbAviso(st, x), t = avTipoVer('tar'), corto = propio ? M.avisos.corto(a, fecha) : Array.isArray(a) ? (a.length ? M.avisos.corto(a, fecha) : 'Sin aviso') : t.on ? M.avisos.corto(t.cuando, fecha) : 'Sin aviso';
    if (x.fijo) return `<button type="button" class="ib${propio ? ' puesta' : ''}" data-a="naviso" aria-label="${esc('Aviso: ' + (propio ? M.avisos.texto(st.aviso, fecha) : avComoTxt('tar', '', '', fecha)))}"${sinRed() ? ' disabled' : ''}>${icAviso(corto)}</button>`;
    return `<button type="button" class="chip${propio ? '' : ' mv-nb-avno'}" data-a="naviso" aria-label="${esc('Aviso: ' + (Array.isArray(a) ? M.avisos.texto(a, fecha) : avComoTxt('tar', '', '', fecha)))}"${sinRed() ? ' disabled' : ''}>${icAviso(corto)}${esc(corto)}</button>`;
  }

  // ---------- deslizar una fila (D-388; apple-design): una tarea o una nota, hacia la izquierda ----------
  // En una nota, «Hecha» y «Eliminar»; en una nota hecha, «Volver a notas» y «Eliminar»; en una tarea, «Eliminar» (para darla por
  // hecha ya tiene su casilla). La fila sigue al dedo; el gesto se decide en su primer movimiento (de lado, la fila; hacia arriba o
  // abajo, la página, que no se toca); al soltar, se queda abierta si pasó de la mitad o se lanzó, y si no, vuelve; llegar al final
  // no elimina: siempre hay que pulsar. Se cierra al tocar fuera (ese toque no hace nada más), al abrir otra o al desplazar la página.
  // Con una fila abierta o un gesto en curso, lo que llega de la nube espera (como con una hoja) y un repintado la deja abierta
  const DZ = { abierta: null, gesto: false, tragar: 0, sale: 0, cierres: 0, lee: 0 }, DZ_B = 88, DZ_B3 = 72;   // el ancho de cada botón; sale: filas saliendo; cierres: cuántas veces se cerró una fila; lee: desde cuándo lee un botón, 0 si ninguno (D-503)
  // un botón de una fila deslizada y su envoltorio (D-500): el mismo para una tarea, una nota y una fila hecha con fila(), que lleva
  // «mv-dzf» (su línea de separación va donde la de una .fila). La clave (data-dz) es única en cada pantalla
  const dzB = (a, cls, i, t, titulo, datos) => `<button type="button" class="mv-dzb ${cls}" data-a="${a}" ${datos} aria-label="${esc(t + ': ' + titulo)}">${ic(i, 2)}<span>${t}</span></button>`;
  const dzEnv = (clave, fila, bs, deFila) => `<div class="mv-dzw${deFila ? ' mv-dzf' : ''}" data-dz="${esc(clave)}">${fila}<div class="mv-dza" aria-hidden="true">${bs}</div></div>`;
  function dzFila(x, nota, titulo, fila, suelta) {   // suelta: una nota sin sitio, en «Sin fecha» (D-766): sin «Hecha», que la dejaría sin ninguna pantalla
    const b = (a, cls, i, t) => dzB(a, cls, i, t, titulo, `data-id="${esc(x.id)}"`);
    const bs = x.tipo === 'sesion' ? dzSesB(x.id, titulo) : nota && !suelta ? (x.hecha ? b('dzvolver', 'gris', 'volver', 'Volver a notas') : b('dzhecha', 'gris', 'check', 'Hecha')) + b('dzelim', 'elim', 'basura', 'Eliminar') : b('dzelim', 'elim', 'basura', 'Eliminar');
    return dzEnv(x.id, fila, bs);
  }
  // una sesión o una reunión deslizada (D-501): «Fecha» y «Eliminar», los de su página. En Tareas su fila es una .tarea (dzFila); en
  // la página de un esporádico y en la de un cliente de solo contenido, una fila() (dzSes)
  const dzSesB = (id, titulo) => dzB('dzsesfecha', 'gris', 'cal', 'Fecha', titulo, `data-id="${esc(id)}"`) + dzB('dzseselim', 'elim', 'basura', 'Eliminar', titulo, `data-id="${esc(id)}"`);
  const dzSes = (id, titulo, fila) => dzEnv(id, fila, dzSesB(id, titulo), true);
  // the card of a client in «Clientes», monthly or sporadic, slides too (D-643, Kevin's A for 6.0): «Estado», the sheet of the row of its
  // page (cliest). While its state is being saved, it doesn't slide (its page turns the row off); its key, «cli|» and its id
  const dzCli = (id, nombre, card) => !X().estado || enCurso(null, id, 'cliEstado') ? card : `<div class="mv-dzw mv-dzc" data-dz="${esc('cli|' + id)}">${card}<div class="mv-dza" aria-hidden="true">${dzB('dzcliest', 'gris', 'estado', 'Estado', nombre, `data-c="${esc(id)}"`)}</div></div>`;
  // su inicio mientras se guarda otro (sesInicio): el nuevo, ya a la vista en su fila (con «Sin fecha», su hora se queda en su
  // registro: cada lista enseña lo que su núcleo dará al releer, Tareas sin hora y la página de su cliente con ella). Mientras se guarda, su fila
  // no se desliza (como su página, que apaga el campo): sus botones abrirían la hoja con el dato de antes (D-503)
  const sesIni = k => { const o = enCurso(null, k.id, 'sesInicio'), v = (o && o.valor) || {}; return o ? { op: true, fecha: v.fecha || '', hora: 'hora' in v ? v.hora || '' : k.hora || '' } : { op: false, fecha: k.fecha || '', hora: k.hora || '' }; };
  const dzAncho = w => { const n = w.querySelectorAll(':scope > .mv-dza > .mv-dzb').length; return n * (n > 2 ? DZ_B3 : DZ_B); };   // three, 72 each (D-509)
  const dzPoner = (w, x, sinMov) => { w.classList.toggle('dz-mueve', !!sinMov); w.style.setProperty('--dx', x + 'px'); w.classList.toggle('dz-on', x !== 0); const a = w.querySelector(':scope > .mv-dza'); if (a) a.setAttribute('aria-hidden', x === 0 ? 'true' : 'false'); };
  function dzCerrar(ya) {
    const w = DZ.abierta; DZ.abierta = null; if (!w) return;
    DZ.cierres++; DZ.lee = 0;   // closing the row is «no» for what its button was reading (dzAbre), and another button can read at once (D-503)
    if (w.isConnected) { dzPoner(w, 0, ya || POCO.matches); w.querySelectorAll('.mv-dzb').forEach(b => { b.tabIndex = -1; b.removeAttribute('aria-busy'); }); }
    if (PEND_PINTAR) setTimeout(pintarSiQuieto, ya ? 0 : 340);
  }
  function dzAbrir(w, ya) {
    if (!w || !w.isConnected) return;
    if (DZ.abierta && DZ.abierta !== w) dzCerrar(true);
    DZ.abierta = w; dzPoner(w, -dzAncho(w), ya || POCO.matches); w.querySelectorAll('.mv-dzb').forEach(b => { b.tabIndex = 0; });
  }
  // cada fila escucha sus toques (un oyente no pasivo solo donde hace falta, lecciones 113 y 224)
  function armarDz(el) {
    el.querySelectorAll('.mv-dzw:not([data-armado])').forEach(w => {
      w.dataset.armado = ''; w.querySelectorAll('.mv-dzb').forEach(b => { b.tabIndex = -1; });
      let g = null;
      w.addEventListener('touchstart', e => {
        g = null; if (e.touches.length !== 1 || e.target.closest('.mv-dza')) return;
        const t = e.touches[0]; if (t.clientX > W.innerWidth - 16 || t.clientX < 16) return;   // los bordes son del sistema (volver, adelante)
        g = { x0: t.clientX, y0: t.clientY, d: null, base: DZ.abierta === w ? -dzAncho(w) : 0, m: [[e.timeStamp, t.clientX]] };
      }, { passive: true });
      w.addEventListener('touchmove', e => {
        if (!g || e.touches.length !== 1) return;
        if (!w.isConnected) { g = null; DZ.gesto = false; return; }   // drawn again under the finger: this row is gone
        const t = e.touches[0], dx = t.clientX - g.x0, dy = t.clientY - g.y0;
        if (g.d === null) {
          if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
          g.d = Math.abs(dx) > Math.abs(dy) * 1.2 && (dx < 0 || g.base < 0) && !sinRed();
          if (!g.d) { g = null; return; }
          if (DZ.abierta && DZ.abierta !== w) dzCerrar(true);
          DZ.gesto = true;
        }
        if (e.cancelable) e.preventDefault();
        const A = dzAncho(w); let x = g.base + dx;
        if (x > 0) x = x / 5; else if (x < -A) x = -A + (x + A) / 3;   // pasado el borde, con resistencia
        dzPoner(w, Math.round(x), true); g.m.push([e.timeStamp, t.clientX]); while (g.m.length > 2 && e.timeStamp - g.m[0][0] > 100) g.m.shift();
      }, { passive: false });
      const fin = (e, cancela) => {
        const g0 = g; g = null; if (!g0 || !g0.d) return;
        DZ.gesto = false; DZ.tragar = performance.now();   // el clic de este gesto no abre la fila
        if (!w.isConnected) { if (DZ.abierta === w) DZ.abierta = null; if (PEND_PINTAR) pintarSiQuieto(); return; }
        const a = g0.m[0], b = g0.m[g0.m.length - 1], v = cancela || (e && e.timeStamp - b[0] > 150) ? 0 : (b[1] - a[1]) / Math.max(1, b[0] - a[0]);
        const x = parseFloat(w.style.getPropertyValue('--dx')) || 0, A = dzAncho(w);
        // lanzada (y no un amago) o pasada la mitad: abierta; si no, vuelve
        if (!cancela && !capas.querySelector('.hoja') && ((v < -0.4 && x < -24) || (v <= 0.4 && x < -A / 2))) dzAbrir(w); else { DZ.abierta = w; dzCerrar(); }   // with a sheet that came meanwhile, never open under it (D-503)
      };
      w.addEventListener('touchend', e => fin(e, false));
      w.addEventListener('touchcancel', () => fin(null, true));
    });
  }
  // tocar fuera de la fila abierta la cierra y ese toque no hace nada más; sus botones, sí
  D.addEventListener('pointerdown', e => { if (!DZ.abierta || DZ.gesto) return; const w = DZ.abierta; if (w.isConnected && w.contains(e.target)) return; dzCerrar(); DZ.tragar = performance.now(); }, true);   // on the open row itself: its gesture or its tap decides
  D.addEventListener('click', e => {
    const enBoton = !!(e.target.closest && e.target.closest('.mv-dzb'));
    if (DZ.abierta && DZ.abierta.isConnected && DZ.abierta.contains(e.target) && !enBoton) { e.preventDefault(); e.stopPropagation(); dzCerrar(); DZ.tragar = 0; return; }   // a tap on the open row closes it, nothing else
    if (DZ.tragar && performance.now() - DZ.tragar < 600 && !enBoton) { e.preventDefault(); e.stopPropagation(); } DZ.tragar = 0;
  }, true);
  W.addEventListener('scroll', () => { if (DZ.abierta && !DZ.gesto) dzCerrar(); }, { passive: true });
  // tras repintar, la fila abierta sigue abierta (si sigue ahí); un gesto a medias se suelta
  function dzTrasDibujar() {
    armarDz(raiz);
    const w0 = DZ.abierta; DZ.gesto = false; if (!w0 || w0.isConnected) return;
    const w = raiz.querySelector(`.mv-dzw[data-dz="${CSS.escape(w0.dataset.dz)}"]`); DZ.abierta = null;
    if (w) dzAbrir(w, true);
  }
  // lo que se está guardando ya se ve donde va: eliminada, fuera; hecha o devuelta, en su lista (D-388)
  const citaFuera = id => !!enCurso(null, id, 'citaEliminar');   // a session or a meeting being eliminated: already gone from its lists (D-460)
  const dzFuera = x => !enCurso(null, x.id, 'tareaEliminar') && !citaFuera(x.id);
  function notasConOps(ns, nh) {
    const pasa = (x, v) => { const o = enCurso(null, x.id, 'notaHecha'); return !!o && !!(o.valor && o.valor.hecha) === v; };
    return [[...ns.filter(x => !pasa(x, true)), ...nh.filter(x => pasa(x, false))].filter(dzFuera), [...nh.filter(x => !pasa(x, false)), ...ns.filter(x => pasa(x, true))].filter(dzFuera)];
  }

  // ---------- las historias a pantalla completa (se pasan con el dedo o tocando a los lados) ----------
  // su pie: de qué publicación es y su aviso (D-475), que se abre encima
  function hisPie(v, h) {
    const de = h.post ? `De la publicación ${esc((v.posts.find(p => p.id === h.post) || {}).nombre || '')}` : '';
    const ref = `his|${v.key}|${h.id}`, ok = hayAv() && h.id && !String(h.id).includes('|') && h.fecha && h.fecha.dia && !M.avisos.paso(h.fecha.iso);
    if (ok) AV_CTX.set(ref, { ref, tipo: 'his', nombre: h.nombre ? 'Historia: ' + h.nombre : 'Historia', fecha: h.fecha.iso, fechaTxt: minus1(campoFecha(h.fecha)) });
    const b = ok ? `<button type="button" class="mv-av-hb" data-a="avcosa" data-ref="${esc(ref)}"${sinRed() || avPropioVer(ref).pend ? ' disabled' : ''}>${icAviso(avCorto(ref, 'his'))}<span>Aviso · ${esc(avCorto(ref, 'his'))}</span></button>` : '';
    return de || b ? `<div class="vpie">${de}${b}</div>` : '';
  }
  function pantHistoria() {
    const v = L.vista; if (!v || v.key !== RUTA.a) return `<div class="ver"><div class="lugar" style="color:#fff">Abriendo…</div></div>`;
    const l = v.historias.filter(h => !h.cancelada).sort((a, b) => String(a.fecha.dia + a.fecha.hora).localeCompare(String(b.fecha.dia + b.fecha.hora)));
    const i = Math.max(0, l.findIndex(h => h.id === RUTA.b)), h = l[i];
    const dH = prevDe() || `mes/${v.key}/hist${h ? '/' + h.fecha.dia.slice(0, 7) : ''}`;
    if (!h) return `<div class="ver"><div class="vtop"><span class="t">Sin historias</span><button type="button" class="ib" data-a="atras" data-destino="${esc(dH)}" aria-label="Cerrar">${ic('x', 2)}</button></div></div>`;
    const deDia = l.filter(x => x.fecha.dia === h.fecha.dia), j = deDia.indexOf(h);
    return `<div class="ver" role="dialog" aria-label="Historia ${i + 1} de ${l.length}" data-hist="${i}" data-total="${l.length}"><div class="barras" aria-hidden="true">${deDia.map((_, k) => `<i${k <= j ? ' class="on"' : ''}></i>`).join('')}</div>
      <div class="vtop"><span class="t">${esc(diaCab(h.fecha.dia))} · ${esc(h.fecha.hora || '')}<span>${esc(nombreCli(v.client))} · ${h.programada ? 'programada' : 'sin programar'}</span></span><button type="button" class="ib" data-a="atras" data-destino="${esc(dH)}" aria-label="Cerrar">${ic('x', 2)}</button></div>
      <div class="lam">${h.img ? `<span style="position:relative;display:block;height:100%;aspect-ratio:9/16;max-width:100%">${foto(h.img, Math.min(500, W.innerWidth || 440))}</span>` : `<span class="hueco" style="position:static;background:none;color:#fff">Sin imagen todavía</span>`}</div>
      <button type="button" class="lado i" data-a="hmov" data-d="-1" aria-label="Historia anterior"${i ? '' : ' disabled'}></button><button type="button" class="lado d" data-a="hmov" data-d="1" aria-label="Historia siguiente"${i < l.length - 1 ? '' : ' disabled'}></button>
      ${hisPie(v, h)}</div>`;
  }

  // ---------- pintar ----------
  const PANT = { hoy: pantHoy, clientes: pantClientes, tareas: pantTareas, cli: pantCli, esp: pantEsp, cmp: pantCmp, mes: pantMes, pub: pantPub, cap: pantCaptions, his: pantHistoria, ses: r => C.pantSes(r), avisos: () => C.pantAvisos(), ajustes: () => C.pantAjustes() };
  let pintando = 0, PEND_PINTAR = false;
  const esCampo = a => !!a && (/^(TEXTAREA|INPUT)$/.test(a.tagName) || a.isContentEditable);   // también el campo del ordenador (D-286)
  const enUso = () => { const a = D.activeElement; return !!(a && raiz.contains(a) && esCampo(a)) || !!raiz.querySelector('.hoja') || !!DZ.abierta || DZ.gesto || DZ.sale > 0; };   // también una fila abierta, deslizándose (D-388) o saliendo (D-503: repintada a mitad, perdía su salida y volvía entera un momento)
  function pintarSiQuieto() { if (enUso()) { PEND_PINTAR = true; return; } pintar(); }   // un campo en uso no se rehace desde fuera (D-112)
  let ULT_P = '', ULT_A = '', ULT_B = '';
  async function pintar() {
    if (raiz.hidden) return;   // la Mesa aún se está abriendo: sin los clientes leídos, las tareas salían sin el suyo y no se corregían. arrancar() pinta al acabar (D-794)
    if (RUTA.p === 'tareas' && RUTA.a && (RUTA.b || parteTk() === 'hoy')) return ir(rutaTk(tkDia(RUTA.b) || parteTk()), 'sustituir');   // #tareas/semana/<día>, la de un aviso: la parte donde está hoy ese día (D-796); #tareas/notas (de antes) y cualquier otra: a Hoy, sin dejar entrada (D-762)
    tkLlega();
    const n = ++pintando, r = RUTA;
    if (r.p === 'mes' && !['mes', 'pub', 'cap', 'ret', 'his'].includes(ULT_P)) PUBS.abierta = false;   // «Publicadas» se pliega al entrar en el mes; volver de una publicación la deja como estaba
    const entra = r.p === 'ses' && (ULT_P !== 'ses' || ULT_A !== r.a);   // una sesión, al entrar en ella: plegada y leída otra vez (D-275)
    const entraCli = r.p === 'cli' && (ULT_P !== 'cli' || ULT_A !== r.a);
    if (r.p === 'tareas' && ULT_P !== 'tareas') { NUEVA.abierta = false; if (nbSinNada(NUEVA)) { NUEVA.trabajo = false; NUEVA.aviso = undefined; } }   // los tipos de la barra, plegados si está vacía (D-580)
    const entraCmp = r.p === 'cmp' && (ULT_P !== 'cmp' || ULT_A !== r.a);   // a campaign, read again on entering (D-394): back from its meeting, with what was answered
    const entraEsp = r.p === 'esp' && (ULT_P !== 'esp' || ULT_A !== r.a), deCita = ULT_P === 'ses';   // read again on entering; back from one of its appointments, «Hechas» as it was   // la página de un cliente de solo contenido, leída otra vez al entrar (D-312)
    if (entra) SES.abiertos = new Set();
    const entraCl = r.p === 'clientes' && ULT_P !== 'clientes';   // drawn as it was read, and read again if it got old
    const entraAv = r.p === 'avisos' && ULT_P !== 'avisos';   // «Avisos» (D-474): lo encendido y este iPhone, leídos al entrar
    const entraAj = r.p === 'ajustes' && ULT_P !== 'ajustes';   // «Ajustes» (D-520): lo encendido, leído al entrar; el foco, en su título
    if ((r.p === 'pub' && (ULT_P !== 'pub' || ULT_A !== r.a || ULT_B !== r.b)) || (r.p === 'hoy' && ULT_P !== 'hoy')) leerFallos();   // lo que dijo Zernio, al entrar en una publicación o en Hoy (D-472)
    // al abrir una publicación, o al volver al mes, lo que dijo el cliente se lee otra vez (D-365); al cambiar de tablero, lo lee leerMes
    const entraConv = (r.p === 'mes' && (ULT_P !== 'mes' || ULT_A !== r.a)) || (r.p === 'pub' && (ULT_P !== 'pub' || ULT_A !== r.a || ULT_B !== r.b));
    ULT_P = r.p; ULT_A = r.a; ULT_B = r.b;
    if (r.p === 'mes' || r.p === 'pub' || r.p === 'cap' || r.p === 'ret' || r.p === 'his') {
      if (!L.vista || L.vista.key !== r.a) { dibujar((PANT[r.p] || pantMes)()); await leerMes(r.a); if (n !== pintando) return; }
      else if (entraConv) { relerConv(); if (r.p === 'mes' && L.vista.client) { const k = r.a; leerLineas(L.vista.client, true).then(() => { if (RUTA.p === 'mes' && RUTA.a === k) pintarSiQuieto(); }); } }   // back on its month (from its campaign): drawn at once, its line read and drawn again   // back on its month (from its campaign): its line, as it is now
    } else if (r.p === 'hoy' && !L.hoy && !L.error.hoy) { dibujar(pantHoy()); await leerHoy(); if (n !== pintando) return; }
    else if (r.p === 'clientes' && !L.clientes && !L.error.clientes) { dibujar(pantClientes()); await leerClientes(); if (n !== pintando) return; }
    else if (r.p === 'clientes' && entraCl) clientesAlDia();
    else if (r.p === 'tareas' && !L.tareas && !L.error.tareas) { dibujar(pantTareas()); await leerTareas(); if (n !== pintando) return; }
    else if (r.p === 'ses' && (entra || !L.ses || L.ses.id !== r.a)) { dibujar(C.pantSes()); await leerSes(r.a, true); if (n !== pintando) return; }
    else if (r.p === 'cli' && (entraCli || !L.cli || L.cli.client !== r.a)) { dibujar(pantCli()); await leerCli(r.a); if (n !== pintando) return; }
    else if (r.p === 'cmp' && (entraCmp || !L.cmp || L.cmp.id !== r.a)) { dibujar(pantCmp()); await leerCmp(r.a); if (n !== pintando) return; }
    else if (r.p === 'avisos' && (entraAv || !L.av)) { dibujar(C.pantAvisos()); await leerAvisos(); if (n !== pintando) return; }
    else if (entraAj) { ajEntrar(); dibujar(C.pantAjustes()); const t = raiz.querySelector('#contenido h1'); if (t) t.focus({ preventScroll: true }); await leerAjustes(); if (n !== pintando) return; }
    else if (r.p === 'esp' && (entraEsp || !L.esp || L.esp.id !== r.a)) { if (entraEsp && !deCita) { ESP_H = false; ESP_HH = false; } dibujar(pantEsp()); await leerEsp(r.a); if (n !== pintando) return; }   // a sporadic client's page, read again on entering (D-386)
    if (r.p === 'ret') { if (C.pantRetocar) return dibujar(C.pantRetocar()); }
    dibujar((PANT[r.p] || pantHoy)());
    if (Y_VA) { const a = Y_VA; Y_VA = null; if (r.p === 'clientes' && CVISTA === a.v) W.scrollTo(0, a.y); }
  }
  // lo mismo que ya se ve no se toca (las fotos, el carrusel y su inercia siguen); otro dibujo de la misma pantalla conserva la foto
  // del carrusel en la que estaba (D-271, punto 5)
  let ULT = '', ULT_H = '';
  // cambiar lo que hay alrededor de un nodo sin sacarlo del documento (Safari baja el teclado y VoiceOver pierde su cursor si lo que tiene
  // el foco sale, aunque sea un momento, M7-17). quedan: nodo nuevo → nodo viejo que se queda; fin: el viejo ante el que van los nuevos (nunca se mueve)
  const rodear = (viejo, nuevo, quedan, fin = null) => {
    const sigue = new Set(quedan.values()); [...viejo.childNodes].forEach(n => { if (!sigue.has(n) && n !== fin) n.remove(); });
    const orden = [...nuevo.childNodes].filter(n => quedan.has(n)).map(n => quedan.get(n)); let j = 0;
    for (const n of [...nuevo.childNodes]) { if (quedan.has(n)) { j++; continue; } viejo.insertBefore(n, orden[j] || fin); }
  };
  const igualar = (v, n) => {   // el nodo viejo con los atributos del nuevo (su valor, nunca: es lo que se escribía)
    for (const a of [...v.attributes]) if (a.name !== 'value' && !n.hasAttribute(a.name)) v.removeAttribute(a.name);
    for (const a of [...n.attributes]) if (a.name !== 'value' && v.getAttribute(a.name) !== a.value) v.setAttribute(a.name, a.value);
  };
  // el campo de una barra «nueva» en el que se escribe conserva su nodo y los de encima: lo nuevo se dibuja alrededor (resto 16, D-618: Intro
  // crea y el teclado se queda, tres tareas seguidas). false si lo nuevo no tiene esa barra o no está en el mismo sitio
  function alrededor(i, frag) {
    const nb = i.closest('.mv-nb[data-nb]'), nv = nb && frag.querySelector(`.mv-nb[data-nb="${nb.dataset.nb}"]`), ni = nv && nv.querySelector('[data-nueva]');
    if (!ni) return false;
    const vs = [], ns = []; for (let a = i; a && a !== raiz; a = a.parentNode) vs.push(a); for (let a = ni; a && a !== frag; a = a.parentNode) ns.push(a);
    if (vs.length !== ns.length || vs.some((a, j) => a.tagName !== ns[j].tagName || a.parentNode === capas)) return false;
    vs.forEach((a, j) => igualar(a, ns[j]));
    for (let j = 1; j < vs.length; j++) rodear(vs[j], ns[j], new Map([[ns[j - 1], vs[j - 1]]]));
    rodear(raiz, frag, new Map([[ns[ns.length - 1], vs[vs.length - 1]]]), capas.parentNode === raiz ? capas : null);
    if (capas.parentNode !== raiz) raiz.appendChild(capas);
    return true;
  }
  // la fila «Vídeo» de un reel que cambia de cara (preparando, subiendo, terminando, guardado) y nada más: la fila en su sitio, el mismo nodo
  // (VoiceOver no pierde su sitio; antes se dibujaba la página entera en cada paso, resto 26, D-619)
  const VD_RE = /<button type="button" class="campo mv-vd[^"]*"[\s\S]*?<\/button>/;
  function vdSolo(html) {
    const a = html.match(VD_RE), b = ULT && ULT.match(VD_RE), el = raiz.querySelector('.campo.mv-vd[data-a="video"]');
    if (!a || !b || !el || a[0] === b[0] || html.replace(VD_RE, '') !== ULT.replace(VD_RE, '')) return false;
    const t = D.createElement('template'); t.innerHTML = a[0]; const nv = t.content.firstElementChild; if (!nv) return false;
    igualar(el, nv); el.replaceChildren(...nv.childNodes); ULT = html; vdAlDia();
    return true;
  }
  // ---------- lo que se mueve (D-1106, D-1108, D-1113 y D-1114), con los tiempos del núcleo (X().mueve) ----------
  // Una pantalla que se abre entra entera desde la derecha y «‹ X» la quita deprisa; al cambiar de mes, lo suyo entra un poco desde el lado
  // al que se va. Nunca con las pestañas de abajo, con el gesto de volver de Safari (ya se mueve él), con un enlace ni con el teclado. La página
  // se dibuja entera, y a veces dos veces seguidas («Leyendo…» y lo leído): PASO dice qué se mueve y desde cuándo, y cada dibujo lo sigue por
  // donde iba. La pantalla que se va queda en una capa que no se pulsa (.mv-sal), con sus mismos nodos, hasta que acaba.
  const mvt = () => X().mueve;
  let PASO = null, VUELTA = null;   // VUELTA: pulsado «‹ X», hasta que el navegador dice que ya está atrás
  function pasoFin() { const p = PASO; PASO = null; if (!p) return; clearTimeout(p.reloj); if (p.capa) p.capa.remove(); raiz.classList.remove('mv-va', 'mv-entra'); }
  function paso(k, o) { pasoFin(); const m = mvt(); if (!m || !m.si() || m.tecla()) return; PASO = { k, y: W.scrollY, ms: k === 'entra' ? 380 : 200, ...o }; PASO.reloj = setTimeout(pasoFin, 1500); }
  function pasoGuarda(viejos, nuevo) {   // antes de quitar lo que se veía
    const p = PASO; if (!p || p.visto) return; p.visto = true; if (p.k === 'mes' || mvt().poco()) return;
    const dy = W.scrollY - p.y, capa = D.createElement('div'); capa.className = 'mv-sal'; capa.inert = true; capa.setAttribute('aria-hidden', 'true');
    const l = viejos.filter(n => n.nodeType === 1 && !(n.matches('.tabs') && nuevo.querySelector('.tabs'))), sitio = l.map(n => { const r = n.getBoundingClientRect(), q = /^(sticky|fixed)$/.test(getComputedStyle(n).position); return [r.left, r.top + (q ? 0 : dy), r.width, r.height]; });
    const baja = l.flatMap(n => [...n.querySelectorAll('*')].filter(x => x.scrollLeft || x.scrollTop).map(x => [x, x.scrollLeft, x.scrollTop]));
    l.forEach((n, i) => { const [x, y, w, h] = sitio[i]; n.style.cssText += `;position:absolute;left:${x}px;top:${y}px;right:auto;bottom:auto;width:${w}px;height:${h}px;margin:0`; capa.append(n); });
    capa.querySelectorAll('[id]').forEach(n => n.removeAttribute('id')); l.forEach(n => n.removeAttribute('id')); raiz.insertBefore(capa, capas.parentNode === raiz ? capas : null); baja.forEach(([x, a, b]) => { x.scrollLeft = a; x.scrollTop = b; }); p.capa = capa;
  }
  function pasoPon() {   // en lo que se acaba de dibujar
    const p = PASO, m = mvt(); if (!p || !p.visto) return;
    if (!p.t0) { p.t0 = performance.now(); clearTimeout(p.reloj); p.reloj = setTimeout(pasoFin, p.ms + 40); }
    const va = performance.now() - p.t0, pon = (el, de, a, ms, curva, mas) => { const an = m.anima(el, de, a, ms, curva, mas); if (an && va > 1) an.currentTime = Math.min(va, ms); };
    raiz.classList.add('mv-va');
    if (p.k === 'mes') {
      const q = raiz.querySelector(':scope > .main'); if (!q) return;
      [q.querySelector(':scope > .mesnav h1'), ...[...q.children].filter(n => !n.matches('.mesnav, .seg'))].forEach(n => pon(n, { opacity: 0, transform: `translateX(${18 * p.d}px)` }, { opacity: 1, transform: 'none' }, 200)); return;
    }
    const poco = m.poco(), l = [...raiz.children].filter(n => n !== capas && n !== p.capa && !(n.matches('.tabs') && (p.k === 'sale' || p.capa && !p.capa.querySelector('.tabs'))));
    if (poco) { l.forEach(n => pon(n, { opacity: 0 }, { opacity: 1 }, 200)); return; }
    if (p.k === 'entra') {
      raiz.classList.add('mv-entra'); l.forEach(n => pon(n, { transform: 'translateX(100%)' }, { transform: 'none' }, 380, m.EM)); if (!p.capa._va) pon(p.capa, { transform: 'none' }, { transform: 'translateX(-30%)' }, 380, m.EM, { fill: 'forwards' });
    } else {
      l.forEach(n => pon(n, { opacity: 0, transform: 'translateX(-14px)' }, { opacity: 1, transform: 'none' }, 200, m.EM));
      if (!p.capa._va) { pon(p.capa, { transform: 'none' }, { transform: 'translateX(30px)' }, 200, m.EM, { fill: 'forwards' }); pon(p.capa, { opacity: 1 }, { opacity: 0 }, 120, 'ease-out', { fill: 'forwards' }); }
    }
    p.capa._va = true;
  }
  // Lo que se acaba de tocar y cambia en su sitio: la pastilla de un selector se desliza a la elegida y el calendario de una hoja entra
  // desde su lado (los botones pequeños, en el núcleo: D-1192). Se mira antes de que el toque haga nada y se mueve en cuanto está dibujado
  let TOCA = null;
  raiz.addEventListener('click', e => {
    TOCA = null; const m = mvt(), t = performance.now(); if (!m || !m.si() || m.tecla()) return;
    const s = e.target.closest('.seg button'), k = e.target.closest('.hoja [data-cal]');
    if (s) { const g = s.closest('.seg'), on = g.querySelector('button.on'); if (on && on !== s) { const a = g.getBoundingClientRect(), b = on.getBoundingClientRect(); TOCA = { t, g: g.getAttribute('aria-label'), x: b.left - a.left, w: b.width }; } }
    else if (k) TOCA = { t, d: /anterior/i.test(k.getAttribute('aria-label') || '') ? -1 : 1 };
    if (TOCA) requestAnimationFrame(tocado);
  }, true);
  function tocado() {
    const q = TOCA, m = mvt(); if (!q) return; if (performance.now() - q.t > 800) { TOCA = null; return; }
    const ve = n => !n.closest('.mv-sal');
    if (q.g) {
      const g = [...raiz.querySelectorAll('.seg')].find(n => n.getAttribute('aria-label') === q.g && ve(n)), on = g && g.querySelector('button.on'); if (!on) return;
      const a = g.getBoundingClientRect(), b = on.getBoundingClientRect(), x = b.left - a.left; if (Math.abs(x - q.x) < 1) return;
      TOCA = null; if (!m.poco()) on.animate([{ left: `${q.x - x}px`, right: `${x + b.width - q.x - q.w}px` }, { left: '0px', right: '0px' }], { duration: 220, easing: m.EM, pseudoElement: '::before' });
    } else { TOCA = null; capas.querySelectorAll('.hoja.on .selcal-g, .hoja.on .selcal-h b').forEach(n => m.anima(n, { opacity: 0, transform: `translateX(${18 * q.d}px)` }, { opacity: 1, transform: 'none' }, 200)); }
  }
  function dibujar(html) {
    PEND_PINTAR = false;
    // a row that went (dzSalir) and whose save didn't take it away (no cloud, a failure, «se queda lo de la Mesa») is drawn again, even
    // with the same html: skipped, it stayed folded and invisible (D-507); while a row is still leaving, nothing changes
    if (html === ULT && location.hash === ULT_H && raiz.firstChild && !(DZ.sale === 0 && raiz.querySelector('.mv-dzw.dz-sale'))) return;
    if (location.hash === ULT_H && vdSolo(html)) return;   // solo cambió la fila «Vídeo» de un reel: en su sitio (D-619)
    const y = W.scrollY, t0 = location.hash === ULT_H && raiz.querySelector('[data-car]'), x0 = t0 ? t0.scrollLeft : 0;
    const fa = D.activeElement, fk = fa && raiz.contains(fa) && fa.dataset && fa.dataset.aj;   // a row of «Ajustes» with the focus keeps it (D-520)
    const fv = !!(fa && raiz.contains(fa) && fa.classList && fa.classList.contains('mv-vd'));   // and a reel's «Vídeo» row (D-605: VoiceOver)
    const fc = !!(fa && raiz.contains(fa) && fa.dataset && fa.dataset.a === 'tfil');   // and the filter of Tareas (D-830)
    // the sheets never leave the document (D-462): taken out and put back, a sheet went to its top and its field lost the focus
    const t = D.createElement('template'); t.innerHTML = html;
    if (!(fa && raiz.contains(fa) && fa.matches && fa.matches('[data-nueva]') && alrededor(fa, t.content))) {
      const viejos = [...raiz.childNodes].filter(n => n !== capas && !(PASO && n === PASO.capa)); pasoGuarda(viejos, t.content); viejos.forEach(n => { if (n.parentNode === raiz) n.remove(); });
      const van = PASO && PASO.capa && PASO.capa.parentNode === raiz ? PASO.capa : null;   // la que se va, siempre detrás: lo que se busque en la página da con la nueva
      if (capas.parentNode === raiz) raiz.insertBefore(t.content, van || capas); else { raiz.insertBefore(t.content, van); raiz.appendChild(capas); }
    }
    ULT = html; ULT_H = location.hash;
    ajSync(); if (fc) { const f = raiz.querySelector('[data-a="tfil"]'); if (f) f.focus({ preventScroll: true }); }
    if (fk) { const f = raiz.querySelector(`[data-aj="${fk}"]`) || (RUTA.p === 'ajustes' ? raiz.querySelector('#contenido h1') : null); if (f) f.focus({ preventScroll: true }); }
    vigilarFotos(raiz); carrusel(); dzTrasDibujar(); pintarMono(); ajustarTitulo(); W.scrollTo(0, y);
    if (M.video && M.video.pintar) M.video.pintar(raiz);   // the video being watched stays where it was, playing (D-601)
    vdAlDia();   // a reel's upload: its row with what it is now (its html keeps what it was when its face changed, D-605)
    if (fv) { const n = raiz.querySelector('.campo.mv-vd'); if (n && !n.disabled) n.focus({ preventScroll: true }); }
    const t1 = x0 && raiz.querySelector('[data-car]'); if (t1) t1.scrollLeft = x0;
    pasoPon(); tocado();
  }
  // el carrusel: deslizar con el dedo (desplazamiento nativo con imán, la inercia del iPhone), el contador y los puntos al día
  function carrusel() {
    const t = raiz.querySelector('[data-car]'); if (!t) return;
    const cnt = raiz.querySelector('[data-cnt]'), pts = raiz.querySelectorAll('.puntos i'), n = t.children.length;
    let raf = 0;
    t.addEventListener('scroll', () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; const i = Math.round(t.scrollLeft / Math.max(1, t.clientWidth)); if (cnt) cnt.textContent = `${i + 1} / ${n}`; pts.forEach((p, k) => p.classList.toggle('on', k === i)); }); }, { passive: true });
  }
  // releer lo bajado (la nube avisa: «releido»): lo de la pantalla se vuelve a leer, sin parpadear ni pisar un campo en uso
  // (D-271, punto 5: con mirar cada 10 s pasa a menudo) lo de la pantalla se lee antes de cambiarlo (nunca «Leyendo…» entre medias);
  // lo que no se ve se lee al volver
  async function releer() {
    const r = RUTA;
    try { DIA_LEIDO = hoy(); } catch (e) { /* cualquier relectura lee el día: alDia no la repite (D-678) */ }
    if (hayAv()) await M.avisos.leer().catch(() => null);   // lo encendido y el aviso de cada cosa, como bajaron (D-474)
    try {
      if (r.p === 'hoy') await leerHoy(); else if (r.p === 'clientes') await leerClientes();
      await leerTareas();
    } catch (e) { /* cada lectura dice lo suyo */ }
    if (r.p === 'ses' && L.ses && L.ses.id) await leerSes(L.ses.id);   // la sesión abierta, también al día (solo si se está en ella)
    if (r.p === 'cli' && r.a) await leerCli(r.a);   // la página de un cliente de solo contenido (D-312)
    if (r.p === 'esp' && r.a) await leerEsp(r.a);   // la de un esporádico (D-386)
    if (r.p === 'cmp' && r.a) await leerCmp(r.a);   // la de una campaña (D-394)
    let vv = MV().vista();
    if (L.vista && (!vv || vv.key !== L.vista.key)) { const v = await MV().mirar(L.vista.key).catch(() => null); vv = v && !v.error ? v : null; if (!vv) L.vista = null; }   // gone: read again on entering it   // the core opened another board (one read from Hoy, D-504): the month seen, read again (D-507)
    if (L.vista && vv && vv.key === L.vista.key) { L.vista = vv; if (['mes', 'pub', 'cap', 'his'].includes(r.p) && r.a === vv.key) leerConv(vv.key); }   // el tablero abierto, aunque no se vea
    if (r.p !== 'hoy') { L.hoy = null; L.error.hoy = ''; }
    if (r.p !== 'clientes') { if (RUTA.p === 'clientes') await leerClientes(); else { L.clientes = null; L.error.clientes = ''; } }   // back in Clientes meanwhile: read again without emptying it, which went to the top (D-779)
    pintarSiQuieto();
  }

  // ---------- hojas (abajo), avisos y lo que se abre en el Mac ----------
  // una hoja se cierra con «Cancelar», tocando el velo o arrastrando el asa hacia abajo; «Guardar» queda fijo abajo en un iPhone pequeño
  // (los oyentes de cada hoja no hacen nada si ya se cerró: el segundo toque de un doble toque no cierra la hoja siguiente)
  let Y_HOJA = null;   // dónde estaba la página al abrirse la hoja: detrás de una hoja, la página no se mueve (D-286)
  // ---- movimientos-tarjeta-filtros · lote 4 (D-1203) ---- con(b, f): él confirma con el botón `b`, y `f` es lo que ese botón hace siempre: cerrar su hoja y
  // guardar. La hoja se recoge en el botón, que se hace un círculo con su visto (`visto.js`), en cuanto lo suyo está apuntado en el teléfono: a la
  // nube no la espera. Si `f` no cierra la hoja (falta algo), nada. Con lo que se sabe que no va a subir no hay visto: sale su aviso, como siempre
  // o.corta: las ventanitas de «Listo» · o.solo: no guarda nada, también sin red · o.espera: lo dice `f` más tarde, con c.ya('larga') o c.quitar()
  // Mientras, la app tiene que seguir con su barra escondida: lo mira en `.ver` (su pantalla de las historias); aquí va una vacía, hasta que el visto se va
  let CONF = null;
  function con(b, f, o = {}) {
    const h = b.closest('.hoja'), c = h && (o.solo || puedeGuardar()) ? X().confirma(b, { hoja: h, velo: h._velo, en: capas, alPoner: (n, c) => {
      const v = n.querySelector('.hoja'), m = D.createElement('div'); if (v) { v.classList.replace('hoja', 'hoja-v'); v.style.zIndex = '0'; }   // (la altura, la de su capa: con la suya taparía el botón que se dibuja)
      m.className = 'ver'; m.style.cssText = 'visibility:hidden;pointer-events:none'; m.inert = true; m.setAttribute('aria-hidden', 'true'); capas.append(m); c.sale.then(() => m.remove());
    } }) : null;
    if (!c) return f(null);
    let bien = false; CONF = c; try { const r = f(c); bien = true; return r; } finally { CONF = null; if (!bien || !c.capa) c.quitar(); else if (!o.espera) c.ya(o.corta ? 'corta' : 'larga'); }
  }
  // ---- /movimientos-tarjeta-filtros · lote 4 ----
  function hoja(html, o = {}) {
    if (!o.permanente && capas.querySelector('.hoja[data-permanente]')) {   // la pestaña está parada: nada encima de su aviso, y su pregunta se contesta ya («Ahora no»)
      if (o.alCerrar) queueMicrotask(() => { try { o.alCerrar(); } catch (e) { /* */ } });
      return D.createElement('div');
    }
    if (o.permanente) capas.querySelectorAll('[data-permanente]').forEach(x => x.remove());   // un aviso permanente a la vez: el último
    const y0 = Y_HOJA != null ? Y_HOJA : W.scrollY;   // dónde estaba la página al abrir la primera hoja (otra hoja encima no lo cambia)
    const veloYa = !!capas.querySelector('.velo.on:not([data-permanente])');   // one sheet over another: its veil stays (it doesn't blink, D-462)
    if (DZ.abierta) dzCerrar(true);   // a sheet over an open row: the row closes first, or the first tap in the sheet would only close it and be lost (D-500)
    cerrarHojas(true);
    if (!o.permanente) Y_HOJA = y0;
    const velo = D.createElement('div'); velo.className = 'velo'; velo.dataset.a = o.fija || o.pregunta ? '' : 'cerrarhoja';   // una pregunta no la contesta un toque perdido
    velo.addEventListener('pointerdown', e => { velo._teclado = conTeclado() ? e.timeStamp || performance.now() : 0; });   // con un toque de verdad el campo pierde el foco antes del click (revisión del lote B)
    const h = D.createElement('div'); h.className = 'hoja' + (o.grande ? ' mv-grande' : ''); h.setAttribute('role', 'dialog'); h.setAttribute('aria-modal', 'true'); if (o.etiqueta) h.setAttribute('aria-label', o.etiqueta);   // grande: donde se escribe, de arriba abajo (D-286)
    h.innerHTML = `<div class="asa" aria-hidden="true"></div>${html}`;
    if (o.alCerrar) h._alCerrar = o.alCerrar;
    if (o.cambios) {   // una hoja donde se escribe: cerrarla a mano con cambios sin guardar pregunta antes (D-271, decisión de Kevin)
      h._cambios = o.cambios;
      h.addEventListener('click', e => { const b = e.target.closest('[data-desc]'); if (!b) return; e.stopPropagation(); e.preventDefault();
        if (b.dataset.desc === 'si') { h._cambios = null; return cerrarHojas(); }
        const pie = h.querySelector('.pie'); if (pie && pie._antes != null) { pie.innerHTML = pie._antes; pie._antes = null; delete pie.dataset.desc; } }, true);
    }
    if (o.permanente) { h.dataset.permanente = ''; velo.dataset.permanente = ''; }
    const a00 = D.activeElement, a0 = a00 && a00.classList && a00.classList.contains('mv-dzb') ? a00.closest('.mv-dzw').querySelector('.fila, .tx[tabindex]') : a00;   // a swiped row's button hides with the sheet: the focus goes back to its row (D-503)
    h._antes = a0 && a0 !== D.body && raiz.contains(a0) && !capas.contains(a0) ? a0 : null;   // el foco vuelve aquí al cerrarla
    h._velo = velo;   // una pregunta abierta se contesta también si la hoja se cierra de otro modo (atrás, Esc)
    capas.append(velo, h); X().pisaVisto();   // lo que se acaba de confirmar, si aún se ve, se va
    const quieto = (el, si) => { if (!si) return; el.style.transition = 'none'; el.classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = ''; })); };
    quieto(velo, veloYa || o.quieta); quieto(h, o.quieta);   // o.quieta: a sheet that comes back, already in its place
    requestAnimationFrame(() => { velo.classList.add('on'); h.classList.add('on'); const f = h.querySelector('[data-foco]') || h.querySelector('h2'); if (f) { f.setAttribute('tabindex', f.tabIndex >= 0 ? f.tabIndex : '-1'); f.focus({ preventScroll: true }); } });
    if (!o.fija) arrastrable(h);   // las de pregunta también: cerrarla arrastrando es «Ahora no» (D-271, punto 7)
    return h;
  }
  // cerrar a mano (tocar fuera, arrastrar, Esc, «Cancelar»): con cambios sin guardar, la hoja se queda y abajo pregunta
  // «¿Descartar los cambios?» con «Seguir editando» y «Descartar», como en iOS. Cerrar por otra cosa (otra hoja, atrás) no pregunta.
  const conCambios = h => !!(h && h._cambios && (() => { try { return h._cambios(); } catch (e) { return false; } })());
  function confirmarDescartar(h) {
    const pie = h.querySelector('.pie'); if (!pie) return;
    if (!pie.dataset.desc) { pie.dataset.desc = '1'; pie._antes = pie.innerHTML; pie.innerHTML = `<p class="mv-desc-t" role="alert">¿Descartar los cambios?</p><div class="botones"><button type="button" class="btn sua" data-desc="seguir">Seguir editando</button><button type="button" class="btn mv-desc" data-desc="si">Descartar</button></div>`; }
    const s = pie.querySelector('[data-desc="seguir"]'); if (s) s.focus({ preventScroll: true });
  }
  function pedirCerrar(h) {
    h = h || capas.querySelector('.hoja.on:not([data-permanente])');
    if (conCambios(h)) { confirmarDescartar(h); return false; }
    cerrarHojas(); return true;
  }
  const devolverFoco = h => { const a = h && h._antes; if (a && a.isConnected && !capas.querySelector('.hoja.on:not([data-permanente])')) { try { a.focus({ preventScroll: true }); } catch (e) { /* */ } } };
  // al cerrarse una hoja, sus campos del ordenador se apagan (escritura.js: su menú «/» y sus marcas) y, sin otra abierta, la página
  // vuelve a donde estaba al abrir la primera (iOS la desliza para enseñar un campo; D-286)
  const apagarCampos = h => { if (!h) return; h.querySelectorAll('[contenteditable]').forEach(c => { if (c._esc && c._esc.apagar) c._esc.apagar(); }); };
  function pagina() {
    if (Y_HOJA == null || capas.querySelector('.hoja.on:not([data-permanente])')) return;
    const y = Y_HOJA; Y_HOJA = null; if (Math.abs(W.scrollY - y) > 1) W.scrollTo(0, y);
  }
  function cerrarEsta(h) {   // solo esa hoja (y su velo), si sigue abierta: nunca otra que se abrió entretanto
    if (!h || !h.isConnected) return;
    apagarCampos(h);
    setTimeout(() => devolverFoco(h), 0);
    for (const x of [h, h._velo]) { if (!x) continue; if (POCO.matches) x.remove(); else { x.classList.remove('on'); setTimeout(() => { x.remove(); if (PEND_PINTAR && !capas.querySelector('.hoja')) pintarSiQuieto(); }, 340); } }
    pagina();
    if (PEND_PINTAR) setTimeout(pintarSiQuieto, POCO.matches ? 0 : 360);   // lo que pidió pintar mientras estaba abierta o se iba (D-605: «Ahora no» de «no contesta»)
  }
  function cerrarHojas(ya) {
    const antes = [...capas.querySelectorAll('.hoja:not([data-permanente])')], va = !!CONF && CONF.tapa();   // va: su copia ya está encima (con): la de verdad se quita en el acto
    antes.forEach(apagarCampos);
    if (!ya) setTimeout(() => antes.forEach(devolverFoco), 0);
    capas.querySelectorAll('.hoja:not([data-permanente]),.velo:not([data-permanente])').forEach(x => { if (x._alCerrar) { const f = x._alCerrar; x._alCerrar = null; try { f(); } catch (e) { /* */ } } if (ya || va || POCO.matches) x.remove(); else { x.classList.remove('on'); setTimeout(() => { x.remove(); if (PEND_PINTAR && !capas.querySelector('.hoja')) pintarSiQuieto(); }, 340); } });   // a repaint asked for while it was leaving (D-605: a quick upload) is not lost
    pagina();
    if (PEND_PINTAR) setTimeout(pintarSiQuieto, ya || va ? 0 : 360);
  }
  // tocar fuera con el teclado a la vista solo lo baja (como en iOS): «¿Descartar los cambios?» sale al cerrar de verdad (D-286)
  const conTeclado = () => { const a = D.activeElement; return raiz.classList.contains('teclado') && esCampo(a) && capas.contains(a); };
  function bajarTeclado(velo) {
    const ya = !!(velo && velo._teclado && performance.now() - velo._teclado < 1000); if (velo) velo._teclado = 0;   // solo el clic de ese toque
    if (!ya && !conTeclado()) return false;
    const a = D.activeElement; if (esCampo(a) && capas.contains(a)) a.blur();
    return true;
  }
  // arrastrar una hoja hacia abajo la cierra (D-271, punto 7; apple-design): desde su cabecera (el asa, su título y su texto) o desde
  // cualquier punto con la hoja arriba del todo, nunca desde las ruedas ni un campo; se decide en el primer movimiento (después el
  // navegador ya desplaza y no deja cancelarlo); la hoja sigue al dedo y, al soltar, se cierra si lo arrastrado más lo que proyecta su
  // velocidad pasa de la mitad, o si se lanza deprisa; si no, vuelve. Con el ratón, solo el asa. Cerrar así es cerrar (su pregunta,
  // «Ahora no»; el foco vuelve). Se puede llamar otra vez tras redibujar la hoja: sus oyentes van en la hoja, una vez.
  const decidirArrastre = o => o.dy > 0 && o.dy >= Math.abs(o.dx) && !o.enControl && !!(o.enCabecera || o.arriba);
  const cierraArrastre = o => o.dy + Math.max(0, o.v) * 160 > o.alto / 2 || (o.v > 0.5 && o.dy > 24);
  function arrastrable(h) {
    if (h._arrastre) return; h._arrastre = true;
    let g = null;   // el gesto: {y0, x0, cab, ctl, arriba, tira: null|true|false, dy, m: [[t, y]]}
    const viva = () => h.isConnected && h.classList.contains('on');
    const empezar = (x, y, t, el) => { const c = el.closest && el.closest('h2,.ex'); g = { x0: x, y0: y, cab: !!(el.closest && el.closest('.asa')) || !!(c && c.parentNode === h), ctl: !!(el.closest && el.closest('.ruedas,.mv-rcli,textarea,input,select,[contenteditable],.pp-ecapa')), arriba: h.scrollTop <= 0, tira: null, dy: 0, m: [[t, y]] }; };
    const seguir = (x, y, t) => {
      if (!g || g.tira === false) return false;
      const dx = x - g.x0, dy = y - g.y0;
      if (g.tira === null) { if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return false; g.tira = decidirArrastre({ dx, dy, enControl: g.ctl, enCabecera: g.cab, arriba: g.arriba }); if (!g.tira) return false; h.style.transition = 'none'; if (h._velo) h._velo.style.transition = 'none'; }
      g.dy = dy; g.m.push([t, y]); while (g.m.length > 2 && t - g.m[0][0] > 100) g.m.shift();
      h.style.transform = `translateY(${dy > 0 ? dy : dy / 6}px)`;   // hacia arriba, con resistencia
      if (h._velo) h._velo.style.opacity = String(1 - Math.min(1, Math.max(0, dy) / Math.max(1, h.offsetHeight)) * 0.7);
      return true;
    };
    const soltar = t => {
      if (!g || !g.tira) { g = null; return; }
      const a = g.m[0], b = g.m[g.m.length - 1], alto = h.offsetHeight, dy = Math.max(0, g.dy); let v = (b[1] - a[1]) / Math.max(1, b[0] - a[0]); g = null;
      if (t - b[0] > 150) v = 0;   // el dedo se paró antes de soltar: sin lanzamiento (150 ms: con menos, el retraso normal entre toques ya lo quitaba)
      const pide = cierraArrastre({ dy, v, alto }) && conCambios(h);   // con cambios sin guardar: vuelve arriba y pregunta
      if (pide) confirmarDescartar(h);
      if (!pide && cierraArrastre({ dy, v, alto })) {
        const resto = Math.max(1, alto * 1.05 - dy), ms = POCO.matches ? 0 : Math.round(Math.max(140, Math.min(340, resto / Math.max(0.9, v)))), p1 = Math.min(1, 0.25 * Math.max(0, v) * ms / resto).toFixed(3);
        h.style.transition = ms ? `transform ${ms}ms cubic-bezier(.25,${p1},.5,1)` : 'none'; h.style.transform = 'translateY(105%)';   // sigue desde donde lo dejó el dedo, a su velocidad (sin tirón)
        if (h._velo) { h._velo.style.transition = ''; h._velo.style.opacity = ''; }
        cerrarHojas();
      } else {
        h.style.transition = POCO.matches ? 'none' : 'transform .34s var(--ease-m)'; h.style.transform = '';
        if (h._velo) { h._velo.style.transition = ''; h._velo.style.opacity = ''; }
        setTimeout(() => { if (h.isConnected) h.style.transition = ''; }, 360);
      }
    };
    h.addEventListener('touchstart', e => { if (!viva() || e.touches.length !== 1) { g = null; return; } const p = e.touches[0]; empezar(p.clientX, p.clientY, e.timeStamp, e.target); }, { passive: true });
    h.addEventListener('touchmove', e => { if (!viva() || e.touches.length !== 1) return; const p = e.touches[0]; if (seguir(p.clientX, p.clientY, e.timeStamp) && e.cancelable) e.preventDefault(); }, { passive: false });
    h.addEventListener('touchend', e => { if (viva()) soltar(e.timeStamp); else g = null; });
    h.addEventListener('touchcancel', () => { if (g && g.tira) { g.dy = 0; g.m = [[0, 0]]; soltar(0); } g = null; });
    // con el ratón, solo el asa (en el iPhone, el dedo va por los toques: nunca dos veces)
    h.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || !viva() || !e.target.closest('.asa')) return; empezar(e.clientX, e.clientY, e.timeStamp, e.target); g.cab = true; try { h.setPointerCapture(e.pointerId); } catch (x) { /* */ } });
    h.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && g) seguir(e.clientX, e.clientY, e.timeStamp); }, { passive: true });
    h.addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && g) soltar(e.timeStamp); });
  }
  let toastT = 0;
  function aviso(msg, o = {}) {
    let t = capas.querySelector('.toast'); if (!t) { t = D.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); capas.appendChild(t); }
    t.className = 'toast' + (o.error ? ' error' : '') + (raiz.querySelector('.tabs') ? '' : ' sin-tabs');
    t.innerHTML = `${ic(o.error ? 'alerta' : o.icono || (o.ok ? 'nubeok' : 'chispa'), 2)}<span>${esc(msg)}</span>${o.accion ? `<button type="button" class="mv-tacc">${esc(o.accion)}</button>` : ''}`;
    if (o.accion) { const b = t.querySelector('.mv-tacc'); b.addEventListener('click', e => { e.stopPropagation(); if (!b.isConnected || b.dataset.hecho || !t.classList.contains('on')) return; b.dataset.hecho = '1'; t.classList.remove('on'); clearTimeout(toastT); if (o.alAccion) o.alAccion(); }); }   // «Deshacer» (D-388)
    X().pisaVisto(t);   // un aviso que llega donde está el visto: uno solo en cada sitio
    requestAnimationFrame(() => t.classList.add('on'));
    clearTimeout(toastT); toastT = setTimeout(() => { t.classList.remove('on'); const b = t.querySelector('.mv-tacc'); if (b) setTimeout(() => { if (!t.classList.contains('on')) b.remove(); }, 320); }, o.ms || 4200);   // its «Deshacer» goes with it: nothing invisible to tap (review of lot 3)
  }
  MV().alAviso = (m, o) => aviso(m, o || {});
  MV().alVersion = () => { ST.fase = 'vieja'; pintarChip(); hojaVersion(); };
  MV().alPestana = () => hoja(`<h2>La Mesa está abierta en otra pestaña</h2><p class="ex">Esta se ha parado para no pisar cambios.</p><div class="botones"><button type="button" class="btn pri ancho" data-a="recargar">Usar aquí</button></div>`, { fija: true, permanente: true, etiqueta: 'La Mesa está abierta en otra pestaña' });
  const hojaVersion = () => hoja(`<h2>Hay una versión nueva de la Mesa</h2><p class="ex">Esta se ha pausado para no pisar los datos. Lo guardado no se pierde.</p><div class="botones"><button type="button" class="btn pri ancho" data-a="recargar" data-foco>Recargar</button></div>`, { fija: true, permanente: true, etiqueta: 'Hay una versión nueva de la Mesa' });
  // una tarea o una nota de lo que se ve: la lista de Tareas, sus notas sin sitio o la página de un esporádico (D-386)
  const itemDe = id => [L.tareas, L.sueltas, L.hechasHoy, L.esp && L.esp.tareas, L.esp && L.esp.notas, L.esp && L.esp.hechas, L.esp && L.esp.hechasHoy].reduce((x, l) => x || (l || []).find(t => t.id === id), null);
  async function verTarea(id) {
    const x = itemDe(id); if (!x) return;
    const r0 = RUTA, rec = x.fotos ? await M.personal.valor(id).catch(() => null) : null, fotos = (rec && rec.fotos) || [];   // sus fotos se ven (D-271, punto 1)
    if (RUTA !== r0) return;   // se fue a otra pantalla mientras se leía
    if (x.tipo === 'tarea' || x.tipo === 'nota') { const r = rec || (await M.personal.valor(id).catch(() => null)); if (r && RUTA === r0) return hojaTarea(x, r, fotos); return; }   // editable (D-272)
    const tira = fotos.length ? `<span class="lbl">Fotos</span><div class="mv-tira" role="list">${fotos.map((f, i) => { const r = f.w > 0 && f.h > 0 ? f.w / f.h : 4 / 5; return `<span class="mv-tf" role="listitem" aria-label="Foto ${i + 1} de ${fotos.length}" style="--r:${r.toFixed(4)}">${fotoArch('tareas', id, `el valor.fotos[${i}].blob`, 140 * r)}</span>`; }).join('')}</div>` : '';
    const E = M.escritura && M.escritura.html ? M.escritura : null, txt = E ? E.html(x.txt, { leer: true }) : esc(x.txt);
    const t = x.tipo === 'nota' ? 'Nota' : x.tipo === 'sesion' ? 'Sesión' : 'Tarea';
    const meta = [x.fecha ? cap1(DS[dow(x.fecha)]) + ' ' + corto(x.fecha) + (x.hora ? ' · ' + x.hora : '') : '', x.clientes.map(nombreCli).join(' · ')].filter(Boolean).join(' · ');
    hoja(`<h2>${esc(t)}</h2>${meta ? `<p class="ex">${esc(meta)}</p>` : ''}<div class="txt">${txt}</div>${x.detalles && !(E && E.vacio && E.vacio(x.detalles)) ? `<span class="lbl">Detalles</span><div class="txt">${E ? E.html(x.detalles, { leer: true }) : esc(x.detalles)}</div>` : ''}${x.subtareas ? `<p class="ex" style="margin-top:12px">${x.subtareas.hechas} de ${x.subtareas.n} subtareas hechas</p>` : ''}${tira}<p class="ex" style="margin-top:14px">Se edita en el escritorio.</p><div class="botones"><button type="button" class="btn sua ancho" data-a="cerrarhoja">Cerrar</button></div>`, { etiqueta: t });
    vigilarFotos(capas);
  }

  // ---------- el campo del ordenador para escribir (escritura.js, D-286): el texto de una nota, «Detalles» y los textos de una sesión (nunca
  // el título de una tarea), con sus marcas dibujadas (en gris sin el resaltado de iOS 17.2) y el menú «/» con lo que vale en el iPhone; lo que
  // se guarda es el mismo texto plano con sus marcas. Sin red, solo se lee.
  const CMD_MOVIL = () => ['lista', 'numerada', 'casilla', 'separador'];
  const valorDe = i => (i.isContentEditable || i.classList.contains('mv-ced') ? i.textContent : i.value);
  const campoEd = (k, v, etq, ph, off, attr = 'data-ed') => `<div class="mv-cedw" data-k="${esc(k)}"><div class="mv-ced${off ? ' txt' : ''}" ${attr}="${esc(k)}" contenteditable="${off ? 'false' : 'plaintext-only'}" role="textbox" aria-multiline="true" aria-label="${esc(etq)}" spellcheck="true"${ph ? ` data-ph="${esc(ph)}" aria-placeholder="${esc(ph)}"` : ''}${off ? ' aria-disabled="true"' : ''}>${off ? E_HTML(v) : esc(v)}</div></div>`;   // sin red, se lee con sus marcas
  function encenderEd(el, o) {
    const E = M.escritura; if (!el || !E || !E.activar || el._esc || el.getAttribute('contenteditable') !== 'plaintext-only') return;
    E.activar(el, { comandos: CMD_MOVIL, ...o });
  }
  // la hoja otra vez sin mover sus campos del ordenador (.mv-cedw[data-k], hijos de la hoja): moverlos los desenfocaría y bajaría el
  // teclado, y perderían su cursor y su ⌘Z; lo demás se dibuja de nuevo alrededor
  function rehacerHoja(h, html) {
    const t = D.createElement('template'); t.innerHTML = html;
    const vivos = new Map([...h.children].filter(x => x.matches('.mv-cedw[data-k]')).map(x => [x.dataset.k, x]));
    [...h.childNodes].forEach(x => { if (!(x.nodeType === 1 && vivos.get(x.dataset.k) === x)) x.remove(); });
    let ref = h.firstChild;
    for (const n of [...t.content.childNodes]) {
      const v = n.nodeType === 1 && n.matches('.mv-cedw[data-k]') ? vivos.get(n.dataset.k) : null;
      if (v && v === ref) { vivos.delete(n.dataset.k); ref = v.nextSibling; continue; }
      h.insertBefore(n, ref);
    }
    vivos.forEach(v => { apagarCampos(v); v.remove(); });   // un campo que ya no está (o cambió de sitio: se dibuja el nuevo)
  }

  // ---------- el cliente, en una rueda (D-800): la misma en la hoja de una tarea, en una sesión o una reunión nueva y en la barra de crear ----------
  // La pieza (rueda.js) gira y dice lo que se ve; aquí, sus clientes. Lo que se ve es lo que se guarda: quien la usa la lee (leer) al empezar cada toque y
  // antes de redibujar o cerrar, aunque siga en marcha. Una rueda quitada no se lee nunca: fuera de la página daría la primera opción. Y el valor puesto
  // entra siempre en ella, aunque su cliente ya no esté en la lista: si no, abrirla lo cambiaría por la primera opción sin que nadie eligiera nada
  // solo: la del filtro de Tareas (D-830), con los que le dicen y no con todos, en el orden de siempre (los de la Mesa y, detrás, los esporádicos); voz: cómo se llama la lista
  const CLI_FUERA = 'Cliente que ya no está';
  function ruedaCli({ primera, esp = [], solo = null, voz = 'Cliente', marcas = null, alTocar = () => {}, alMover = () => {} }) {   // marcas: () => los elegidos (D-863): tocar un nombre lo pone o lo quita, y girar es mirar
    const vistos = new Map(), puestos = new Set(); let c = null, mira = null;   // puestos: los que han estado elegidos, que siguen saliendo aunque se quiten o ya no estén en la Mesa
    const uno = id => { if (id === PERS) return 'Personal'; if (conocido(id)) vistos.set(id, nombreCli(id)); return vistos.get(id) || CLI_FUERA; };
    const nombre = id => (id ? id.split('|').map(uno).join(' · ') : primera), cara = id => (id === PERS ? `<span class="mv-cper">${ic('cliente')}</span>` : av(id.split('|')[0]));   // de varios (D-834), sus nombres seguidos y la inicial del primero
    const opciones = v => {
      const CL = X().CL || [], P = M.personal && M.personal._p, todos = solo ? [...CL, ...(P && P.esps ? P.esps() : [])] : [], pos = id => { const i = todos.findIndex(x => x.id === id); return id === PERS ? -1 : i < 0 ? todos.length : i; };
      const l = solo ? [...solo].sort((a, b) => pos(a) - pos(b)).map(id => [id, nombre(id)]) : [...CL.map(x => [x.id, x.name]), ...esp.map(x => [x.id, x.txt])]; if (marcas) marcas().forEach(q => puestos.add(q)); for (const q of [...puestos, v]) if (q && !l.some(o => o[0] === q)) l.push([q, nombre(q)]);
      return [{ v: '', txt: primera }, ...l.map(([id, txt]) => ({ v: id, txt, antes: cara(id) }))];
    };
    const soltar = () => { if (mira) mira.disconnect(); mira = null; c = null; };
    return {
      nombre, fila: id => (id ? `${cara(id)}<span>${esc(nombre(id))}</span>` : esc(primera)),
      html: '<div class="mv-rcli"><span class="mv-rcli-b" aria-hidden="true"></span></div>',
      leer: () => (c && c.el.isConnected ? c.valor() : null),
      armar(h, v) {
        soltar(); const caja = h.querySelector('.mv-rcli'); if (!caja) return;
        if (!W.RuedaComun) { caja.innerHTML = '<p class="ex" style="margin:0;padding:16px">No se ha cargado la lista. Recarga la Mesa.</p>'; return; }   // rueda.js no llegó: lo demás de la hoja sigue
        let pon = null; const r = W.RuedaComun.columna({ nombre: voz, opciones: opciones(v), valor: v, alMover: () => { if (pon) pon(); alMover(r.visto()); }, quieto: () => POCO.matches, suelo: () => parseFloat(getComputedStyle(caja).getPropertyValue('--suelo')) || 0 });
        // un nombre en dos líneas llenaría la fila y quedaría corrido a la izquierda: su caja, a la medida de su línea más larga (en la negrita de la elegida)
        const ajustar = () => r.el.querySelectorAll('[role="option"]>span').forEach(s => {
          s.style.width = ''; if (!s.parentNode.classList.contains('r-dos')) return;
          s.style.fontWeight = 600; const g = D.createRange(); g.selectNodeContents(s); const k = s.getBoundingClientRect().width / s.offsetWidth || 1; s.style.width = Math.ceil(Math.max(...[...g.getClientRects()].map(q => q.width)) / k) + 9 + 'px'; s.style.fontWeight = '';
        });
        const medir = () => { r.medir(); ajustar(); };
        if (marcas) {
          // la marca, una clase: un nodo dentro de la opción descuadra lo que mide rueda.js. Sin nadie, a «Sin cliente», que es lo que vale (D-884)
          // «seleccionado», para VoiceOver, es lo que vale: los marcados; sin ninguno, «Sin cliente», al crear y en la ficha (D-884). rueda.js se lo pone siempre al del centro, y aquí se corrige cada vez que cambia (alMover)
          pon = () => { const m = marcas(), o = r.opciones(); [...r.el.children].forEach((f, i) => { const si = m.includes(o[i].v); f.classList.toggle('mv-on', si); f.setAttribute('aria-checked', String(si)); f.setAttribute('aria-selected', String(si || (!m.length && !i))); }); };
          const toca = i => { if (i < 0) return; alTocar(r.opciones()[i].v); pon(); if (!marcas().length) r.ir(0); };
          caja.classList.add('mv-vs'); r.el.setAttribute('aria-multiselectable', 'true'); pon();
          // detrás del de rueda.js, que la lleva hasta el tocado. Dos toques seguidos en nombres vecinos: Safari los junta en un doble toque y manda el segundo
          // clic al primer nombre (lo quitaría): vale el que había debajo del dedo. Los nombres encogen lejos del centro y dejan huecos entre ellos: ahí, el más cercano
          const de = (t, y) => t.closest('[data-i]') || [...r.el.children].map(f => { const b = f.getBoundingClientRect(); return [Math.abs((b.top + b.bottom) / 2 - y), f]; }).filter(([d]) => d <= r.el.children[0].offsetHeight * .6).sort((a, b) => a[0] - b[0]).map(x => x[1])[0] || null;
          // dos en el mismo sitio son uno, como en rueda.js: ya se ha movido, y el segundo marcaría al de al lado (D-891; igual en Finanzas)
          let dedo = null, doble = false; r.el.addEventListener('touchstart', e => { const q = e.touches && e.touches[0], t = performance.now(); doble = !!(q && dedo && t - dedo.t < 350 && Math.hypot(q.clientX - dedo.x, q.clientY - dedo.y) < 14); if (!doble) dedo = { f: de(e.target, q ? q.clientY : -1e4), t, x: q ? q.clientX : -1e4, y: q ? q.clientY : -1e4 }; }, { passive: true });
          caja.addEventListener('click', e => { if (doble) { doble = false; e.stopPropagation(); } }, true);
          r.el.addEventListener('click', e => {
            const f = e.detail > 1 && dedo && dedo.f && performance.now() - dedo.t < 1000 ? dedo.f : de(e.target, e.clientY); if (!f) return;
            if (f !== e.target.closest('[data-i]')) r.ir(+f.dataset.i); toca(+f.dataset.i);
          });
          r.el.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); toca(r.opciones().findIndex(x => x.v === r.valor())); });
        }
        c = r; caja.appendChild(r.el); r.colocar(v); ajustar();
        mira = new ResizeObserver(() => { if (c !== r) return; if (r.el.isConnected) medir(); else soltar(); }); mira.observe(caja);   // al girar el iPhone cambian el alto de la fila y el ancho
        if (D.fonts && D.fonts.status === 'loading') D.fonts.ready.then(() => { if (r.el.isConnected) medir(); });   // los nombres se miden con su letra, no con la de mientras
        caja.addEventListener('keydown', e => { const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (!d) return; e.preventDefault(); r.mover(d); });
      },
      // recién abierta, entera por encima de «Cancelar · Guardar» (el pie va pegado abajo): lo justo, y nunca más arriba que su borde
      traer(h) {
        const caja = h.querySelector('.mv-rcli'), pie = h.querySelector('.pie'); if (!caja || !pie) return;
        const a = caja.getBoundingClientRect(), arriba = h.getBoundingClientRect().top, abajo = pie.getBoundingClientRect().top, dq = (caja.closest('.mv-dq') || caja).getBoundingClientRect().top;
        const falta = Math.min(a.bottom + 10 - abajo, (a.bottom + 18 - dq <= abajo - arriba ? dq : a.top) - 8 - arriba);   // con «Personal | Trabajo» encima si caben los dos (tumbado, no: la rueda)
        if (falta > 1) h.scrollTo({ top: h.scrollTop + falta, behavior: POCO.matches ? 'auto' : 'smooth' });
      },
    };
  }

  // ---------- de quién es una tarea (D-862 a D-864): al crearla y en su ficha ----------
  // «Personal» | «Trabajo» (seg) y, en «Trabajo», los elegidos en burbujas y la rueda con sus marcas. Lo elegido en «Trabajo» no se pierde al pasar a «Personal» y volver
  const espsYa = () => (M.personal._p && M.personal._p.esps ? M.personal._p.esps() : []);   // los esporádicos, ya leídos con las tareas (sin leer todos los tableros)
  function deQuienes({ q, seg = true, fija = false, alCambiar = () => {} }) {   // fija: con «Personal», el sitio de la rueda se queda vacío: una hoja que crece o encoge se lleva los dos botones de debajo del dedo
    let per = q === PERS, trab = per ? '' : q || '', caja = null;
    const burb = () => deLista(trab).map(c => `<span class="mv-bu">${av(c)}<span>${esc(RC.nombre(c))}</span></span>`).join('') || '<span class="mv-bu0">Toca un nombre para añadirlo</span>';
    const RC = ruedaCli({ primera: 'Sin cliente', esp: espsYa(), marcas: () => deLista(trab), alTocar: id => {
      const l = deLista(trab); trab = !id ? '' : (l.includes(id) ? l.filter(c => c !== id) : [...l, id]).join('|');
      const b = caja && caja.querySelector('.mv-burb'); if (b) { b.innerHTML = burb(); b.scrollLeft = b.scrollWidth; }   // la última, a la vista
      alCambiar();
    } });
    const valor = () => (per ? PERS : trab);
    return {
      valor, fila: () => RC.fila(valor()), traer: h => { if (!per) RC.traer(h); }, leer: RC.leer,
      alListo: () => (per ? PERS : trab || (RC.leer() == null ? null : '')),   // al crear, girar es solo mirar: sin marcar a nadie, de trabajo y sin cliente (D-884); null, si la rueda no llegó
      html: off => `<div class="mv-dq">${seg ? `<div class="seg" role="radiogroup" aria-label="De quién es">${[['personal', 'cliente', 'Personal'], ['trabajo', 'maletin', 'Trabajo']].map(([v, i, t]) => { const si = (v === 'personal') === per; return `<button type="button" role="radio" class="${si ? 'on' : ''}" aria-checked="${si}" data-dq="${v}"${off ? ' disabled' : ''}>${ic(i, 2)}${t}</button>`; }).join('')}</div>` : ''}${per ? (fija ? `<div class="mv-hueco" aria-hidden="true"><div class="mv-burb"></div>${RC.html}</div>` : '') : `<div class="mv-burb" role="status">${burb()}</div>${RC.html}`}</div>`,
      armar(h, medio) { caja = h.querySelector('.mv-dq'); if (caja && !per) RC.armar(h, medio != null ? medio : deLista(trab)[0] || ''); },   // medio: donde estaba la rueda antes de redibujar la hoja
      clic(t) { const b = t.closest('[data-dq]'); if (!b || b.disabled) return ''; per = b.dataset.dq === 'personal'; alCambiar(); return `[data-dq="${b.dataset.dq}"]`; },   // a quién devolver el foco tras redibujar; '' si el toque no era suyo
    };
  }

  // ---------- editar una tarea o una nota ya creada (D-272): como Recordatorios, con «Guardar» abajo ----------
  // Cada campo cambiado es su operación (cada subtarea, la suya); una nota, solo su texto. La fecha y el cliente se despliegan dentro de
  // la misma hoja (nunca una hoja encima de otra). Sus fotos se ven (D-271, punto 1), no se añaden ni se quitan aquí.
  async function hojaTarea(x, r, fotos) {
    const DQ = X().deQuien, nota = r.tipo === 'nota', q0 = DQ.clientes(r);
    const o0 = { txt: String(r.txt || ''), fecha: r.fecha || '', fin: !nota && r.fecha && r.fin && r.fin.fecha > r.fecha ? r.fin.fecha : '', cliente: DQ.personal(r) ? PERS : q0.join('|'), detalles: String(r.detalles || ''), subs: (r.subtareas || []).map(y => ({ sid: y.id, txt: String(y.txt || ''), hecha: !!y.hecha })) };
    // o1: lo que se ve, lo guardado con lo que se está guardando encima (guardar de fondo: reabrirla mientras sube es normal; revisión del lote B)
    const o1 = JSON.parse(JSON.stringify(o0));
    for (const p of opsLeer().filter(q => q.estado === 'nueva' && q.slot === x.id)) {
      const v = p.valor;
      if (p.campo === 'tareaTexto') o1.txt = String(v ?? ''); else if (p.campo === 'tareaFecha') { o1.fin = finTras(o1, v || ''); o1.fecha = v || ''; } else if (p.campo === 'tareaFin') o1.fin = o1.fecha && v > o1.fecha ? v : ''; else if (p.campo === 'tareaCliente') o1.cliente = v || (o1.cliente === PERS ? PERS : ''); else if (p.campo === 'tareaClientes') o1.cliente = DQ.lista(v).join('|'); else if (p.campo === 'tareaPersonal') o1.cliente = v ? PERS : o1.cliente === PERS ? '' : o1.cliente; else if (p.campo === 'tareaDetalles') o1.detalles = String(v ?? '');
      else if (p.campo === 'subtarea' && v) { const y = o1.subs.find(z => z.sid === v.sid); if (v.accion === 'nueva' && !y) o1.subs.push({ sid: v.sid, txt: String(v.txt || ''), hecha: !!v.hecha, pend: p.id }); else if (y && v.accion === 'quitar') y.quitada = true; else if (y && v.accion === 'texto') y.txt = String(v.txt || ''); else if (y && v.accion === 'hecha') y.hecha = !!v.hecha; }
    }
    const ed = JSON.parse(JSON.stringify(o1)), off = sinRed();
    let abre = '', mes = (ed.fecha || hoy()).slice(0, 7), mesH = '', err = '';
    // su aviso (D-475), dentro de la misma hoja: «Como las tareas» o el suyo; se guarda con «Guardar», como su propia operación
    const avT = !nota && hayAv() ? avDentro({ ref: 'tar|' + x.id, tipo: 'tar' }) : null, avFecha = () => (ed.fecha ? (r.hora && /^\d{2}:\d{2}$/.test(r.hora) ? X().madridISO(ed.fecha, r.hora) : ed.fecha) : '');
    const DE = deQuienes({ q: ed.cliente, alCambiar: () => { ed.cliente = DE.valor(); const q = h.querySelector('[data-ed-abre="cliente"] .v'); if (q) q.innerHTML = DE.fila(); } });   // solo cuenta tocar: girar la rueda es mirar (D-864)
    const tira = fotos.length ? `<span class="lbl">Fotos</span><div class="mv-tira" role="list">${fotos.map((f, i) => { const q = f.w > 0 && f.h > 0 ? f.w / f.h : 4 / 5; return `<span class="mv-tf" role="listitem" aria-label="Foto ${i + 1} de ${fotos.length}" style="--r:${q.toFixed(4)}">${fotoArch('tareas', x.id, `el valor.fotos[${i}].blob`, 140 * q)}</span>`; }).join('')}</div>` : '';
    // «Hasta» (D-592): apagada de serie; al encenderla, el día siguiente y su calendario abierto (desde el día siguiente al de inicio);
    // su fecha abre el calendario; apagarla quita el fin. Mover la fecha mueve el fin con ella (la regla del núcleo, moverInicio)
    const hastaHTML = () => `<div class="campo mv-hasta${ed.fin ? ' on' : ''}"><span class="k" id="mv-hasta-k">Hasta</span><button type="button" class="mv-sw" role="switch" aria-checked="${!!ed.fin}" aria-labelledby="mv-hasta-k" data-ed-hasta${off ? ' disabled' : ''}><i aria-hidden="true"></i></button>${ed.fin ? `<button type="button" class="v mv-hasta-f" data-ed-abre="hasta" aria-expanded="${abre === 'hasta'}" aria-label="${esc('Último día: ' + cap1(DL[dow(ed.fin)]) + ' ' + corto(ed.fin))}"${off ? ' disabled' : ''}>${esc(cap1(DS[dow(ed.fin)]) + ' ' + corto(ed.fin))}<span class="chev">${ic(abre === 'hasta' ? 'arriba' : 'abajo')}</span></button>` : '<span class="v"></span>'}</div>`
      + (abre === 'hasta' && ed.fin ? `<div class="mv-desp">${calendarioHTML(ed.fin, mesH || ed.fin.slice(0, 7), { desde: addD(ed.fecha, 1), hasta: '9999-12-31' }, { pie: `<button type="button" class="lnk" data-ed-sinfin>Sin fin</button>` })}</div>` : '');
    const pinta = () => {
      const vivas = ed.subs.filter(y => !y.quitada), h = vivas.filter(y => y.hecha).length;
      const fila = (k, t, v) => `<button type="button" class="campo" data-ed-abre="${k}" aria-expanded="${abre === k}"${off ? ' disabled' : ''}><span class="k">${t}</span><span class="v">${v}</span><span class="chev">${ic(abre === k ? 'arriba' : 'abajo')}</span></button>`;
      return `<h2>${nota ? 'Nota' : 'Tarea'}</h2>
        ${nota ? campoEd('txt', ed.txt, 'Texto de la nota', '', off) : `<textarea class="mv-ttxt" data-ed="txt" rows="2" aria-label="Texto de la tarea"${off ? ' disabled' : ''}>${esc(ed.txt)}</textarea>`}
        ${nota ? '' : `<div class="grupo" style="margin-top:12px">${fila('fecha', 'Fecha', esc(ed.fecha ? cap1(DS[dow(ed.fecha)]) + ' ' + corto(ed.fecha) : 'Sin fecha'))}${abre === 'fecha' ? `<div class="mv-desp">${calendarioHTML(ed.fecha, mes, null, { pie: `<button type="button" class="lnk" data-ed-dia=""${ed.fecha ? '' : ' disabled'}>Sin fecha</button><button type="button" class="lnk" data-ed-dia="${hoy()}">Hoy</button>` })}</div>` : ''}${ed.fecha ? hastaHTML() : ''}${avT ? `<button type="button" class="campo" data-ed-abre="aviso" aria-expanded="${abre === 'aviso'}"${off ? ' disabled' : ''}><span class="k">Aviso</span><span class="v dos">${avT.dos(avFecha())}</span><span class="chev">${ic(abre === 'aviso' ? 'arriba' : 'abajo')}</span></button>${abre === 'aviso' ? avT.html(avFecha(), off) : ''}` : ''}${fila('cliente', 'Cliente', DE.fila())}${abre === 'cliente' ? `<div class="mv-desp mv-rcd">${DE.html(off)}</div>` : ''}</div>
        <span class="lbl">Detalles</span>${campoEd('detalles', ed.detalles, 'Detalles', 'Detalles', off)}
        <span class="lbl mv-subh"><span>Subtareas</span>${vivas.length ? `<span class="num">${h}/${vivas.length}</span>` : ''}</span>${vivas.length ? `<div class="mv-barra" aria-hidden="true"><i style="width:${(h / vivas.length * 100).toFixed(1)}%"></i></div>` : ''}
        <div class="mv-subs">${vivas.map(y => `<div class="mv-sub${y.hecha ? ' hecha' : ''}"><button type="button" class="casilla" data-ed-ck="${esc(y.sid)}" role="checkbox" aria-checked="${y.hecha}" aria-label="${esc((y.hecha ? 'Hecha: ' : 'Marcar como hecha: ') + y.txt)}"${off ? ' disabled' : ''}>${ic('check', 2.5)}</button><textarea rows="1" data-ed-st="${esc(y.sid)}" aria-label="Subtarea" enterkeyhint="next"${off ? ' disabled' : ''}>${esc(y.txt)}</textarea><button type="button" class="ib mv-subx" data-ed-x="${esc(y.sid)}" aria-label="${esc('Quitar: ' + y.txt)}"${off ? ' disabled' : ''}>${ic('x')}</button></div>`).join('')}</div>
        <button type="button" class="lnk" data-ed-mas${off ? ' disabled' : ''}>${ic('mas')}Subtarea</button>`}
        ${tira}${err ? `<p class="resp-err" style="margin:10px 0 0">${esc(err)}</p>` : ''}${off ? `<p class="ex" style="margin-top:12px">${noRed()}</p>` : ''}
        <div class="pie"><div class="botones"><button type="button" class="btn sua" data-ed-a="cancelar">Cancelar</button><button type="button" class="btn pri" data-ed-a="guardar"${off ? ' disabled' : ''}>Guardar</button></div></div>`;
    };
    const mismos = q => deLista(q).sort().join('|') || q, raro = q => q === PERS || q.includes('|');   // los mismos en otro orden no son un cambio (D-837); raro: personal o de varios, lo que tareaCliente no sabe decir ni quitar
    const firmaEd = e => JSON.stringify([e.txt.trim(), e.fecha, e.fin, mismos(e.cliente), e.detalles.trim(), e.subs.filter(y => !(y.nueva && !y.txt.trim())).map(y => [y.sid, y.txt.trim(), !!y.hecha, !!y.quitada])]), f1 = firmaEd(o1);
    const h = hoja(pinta(), { etiqueta: nota ? 'Nota' : 'Tarea', cambios: () => firmaEd(ed) !== f1 || !!(avT && avT.cambia()), grande: true });
    vigilarFotos(capas);
    const crece = el => { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; };   // las subtareas ocupan las líneas que necesiten
    const CRECE = nota ? 'textarea[data-ed-st]' : 'textarea[data-ed-st],textarea[data-ed="txt"]';   // el título de una tarea también (el texto de una nota y «Detalles» crecen solos)
    const crecer = () => h.querySelectorAll(CRECE).forEach(crece);
    // el texto de una nota y «Detalles», con las marcas y el menú «/» del ordenador (D-286); en «Detalles», una casilla es una subtarea (D-183),
    // cada una su operación al guardar (D-272); el campo nunca se rehace al redibujar la hoja (lo escrito, su cursor y su ⌘Z siguen)
    const nuevaSub = (txt, hecha) => { const sid = M.personal.nuevoId('sub'); ed.subs.push({ sid, txt: String(txt || '').replace(/\n/g, ' '), hecha: !!hecha, nueva: true }); return sid; };
    const encender = () => {
      encenderEd(h.querySelector('.mv-ced[data-ed="txt"]'), {});
      encenderEd(h.querySelector('.mv-ced[data-ed="detalles"]'), { subtareas: true, desc: { casilla: 'Una subtarea' },
        alCasilla: o => { if (!h.isConnected) return; const sid = nuevaSub(o.txt, o.hecha); repinta(`[data-ed-st="${sid}"]`); },
        alPegarCasillas: l => { if (!h.isConnected) return; for (const y of l) if (String(y.txt).trim()) nuevaSub(y.txt, y.hecha); repinta(); } });
    };
    const repinta = foco => { const medio = DE.leer(), y = h.scrollTop; rehacerHoja(h, '<div class="asa" aria-hidden="true"></div>' + pinta()); encender(); crecer(); if (avT) avEdArmar(avT.st, h); DE.armar(h, medio); h.scrollTop = y; vigilarFotos(capas); if (foco) { const f = h.querySelector(foco); if (f) { f.focus({ preventScroll: true }); if (f.setSelectionRange) f.setSelectionRange(f.value.length, f.value.length); } } };
    encender();
    requestAnimationFrame(crecer);
    h.addEventListener('input', e => { if (avT) avEdInput(e, avT.st, h, avFecha()); const t = e.target; if (t.matches(CRECE)) crece(t); if (t.dataset.ed) ed[t.dataset.ed] = t.isContentEditable ? t.textContent : t.value; else if (t.dataset.edSt) { const y = ed.subs.find(z => z.sid === t.dataset.edSt); if (y) y.txt = t.value.replace(/\n/g, ' '); } });
    h.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.dataset.edSt) { e.preventDefault(); masSub(); } });
    const masSub = () => { const sid = nuevaSub('', false); repinta(`[data-ed-st="${sid}"]`); };
    const ponFecha = f => { ed.fin = finTras(ed, f); ed.fecha = f; };   // el fin se mueve con la fecha; sin fecha, sin fin
    h.addEventListener('click', e => {
      if (!h.isConnected || !h.classList.contains('on')) return;
      const t = e.target; if (t.closest('.mv-rcli')) return;   // un nombre tocado: lo pone o lo quita la rueda, que va sola hasta él
      const dq = DE.clic(t);
      if (dq) {   // sin la rueda, la ficha puede quedarse sin donde deslizarse y los dos botones saltarían de debajo del dedo: lo que falte, en blanco al final
        const y = h.scrollTop; repinta(dq); const pie = h.querySelector('.pie'), falta = y - h.scrollTop;
        if (falta > 1 && pie) { const n = D.createElement('div'); n.setAttribute('aria-hidden', 'true'); n.style.flex = 'none'; n.style.height = falta + (parseFloat(getComputedStyle(pie).marginTop) || 0) + 'px'; pie.before(n); h.scrollTop = y; }
        return DE.traer(h);
      }
      if (avT && abre === 'aviso' && avT.clic(t, h)) return repinta();   // su aviso, desplegado (D-475)
      const ab = t.closest('[data-ed-abre]'); if (ab && !ab.disabled) { abre = abre === ab.dataset.edAbre ? '' : ab.dataset.edAbre; if (abre === 'hasta') mesH = ed.fin.slice(0, 7); repinta(); if (abre === 'cliente') DE.traer(h); return; }
      const sw = t.closest('[data-ed-hasta]'); if (sw && !sw.disabled) { if (ed.fin) { ed.fin = ''; if (abre === 'hasta') abre = ''; } else if (ed.fecha) { ed.fin = addD(ed.fecha, 1); abre = 'hasta'; mesH = ed.fin.slice(0, 7); } return repinta('[data-ed-hasta]'); }
      if (t.closest('[data-ed-sinfin]')) { ed.fin = ''; abre = ''; return repinta('[data-ed-hasta]'); }
      const d = t.closest('[data-dia]'); if (d && !d.disabled) { if (abre === 'hasta') ed.fin = d.dataset.dia; else ponFecha(d.dataset.dia); abre = ''; return repinta(); }
      const dd = t.closest('[data-ed-dia]'); if (dd && !dd.disabled) { ponFecha(dd.dataset.edDia); abre = ''; return repinta(); }
      const c = t.closest('[data-cal]'); if (c && !c.disabled) { if (abre === 'hasta') mesH = c.dataset.cal; else mes = c.dataset.cal; return repinta(); }
      const ck = t.closest('[data-ed-ck]'); if (ck && !ck.disabled) { const y = ed.subs.find(z => z.sid === ck.dataset.edCk); if (y) { y.hecha = !y.hecha; repinta(); } return; }
      const qx = t.closest('[data-ed-x]'); if (qx && !qx.disabled) { const y = ed.subs.find(z => z.sid === qx.dataset.edX); if (y) { if (y.nueva) ed.subs = ed.subs.filter(z => z !== y); else y.quitada = true; repinta(); } return; }
      if (t.closest('[data-ed-mas]')) return masSub();
      const a = t.closest('[data-ed-a]'); if (!a) return;
      if (a.dataset.edA === 'cancelar') return pedirCerrar(h);
      // «Guardar»: cada campo cambiado, su operación (D-272)
      const txtN = nota ? ed.txt.replace(/\s+$/, '') : ed.txt.replace(/\s*\n\s*/g, ' ').trim();
      if (!txtN.trim()) { err = nota ? 'Una nota necesita un texto.' : 'Una tarea necesita un texto.'; return repinta('[data-ed="txt"]'); }
      if (avT) { avEdRuedas(avT.st, h); const m = avT.mal(); if (m) { abre = 'aviso'; avT.st.err = m; return repinta(); } }
      const base = { slot: x.id, nombre: String(o1.txt).split('\n')[0] }, ops = [];   // cambiado frente a lo que se veía (o1); lo visto, lo guardado (o0)
      if (txtN !== o1.txt) ops.push({ ...base, campo: 'tareaTexto', valor: txtN, visto: o0.txt });
      if (!nota) {
        const opF = ed.fecha !== o1.fecha ? nuevoOp() : '';
        if (opF) ops.push({ ...base, id: opF, campo: 'tareaFecha', valor: ed.fecha, visto: o0.fecha });
        // el fin, su propia operación (D-592, mesa-movil-ops8), detrás de la fecha: lo visto es lo que dejará la fecha al moverse; con
        // la fecha, atado a ella (tras): si la fecha no entra (o gana la de la Mesa), el fin tampoco
        const finEsp = ed.fecha !== o0.fecha ? finTras(o0, ed.fecha) : o0.fin;   // lo guardado tras moverse su fecha, como el visto de los demás campos
        if (ed.fecha && ed.fin !== finEsp) ops.push({ ...base, campo: 'tareaFin', valor: ed.fin, visto: finEsp, ...(opF ? { tras: opF } : {}) });
        if (mismos(ed.cliente) !== mismos(o1.cliente)) ops.push(ed.cliente === PERS ? { ...base, campo: 'tareaPersonal', valor: true, visto: DQ.quien(r) } : [o0, o1, ed].some(e => raro(e.cliente)) ? { ...base, campo: 'tareaClientes', valor: deLista(ed.cliente), visto: DQ.quien(r) } : { ...base, campo: 'tareaCliente', valor: ed.cliente, visto: o0.cliente });
        const det = ed.detalles.replace(/^\s*\n|\s+$/g, ''); if (det !== o1.detalles.replace(/^\s*\n|\s+$/g, '')) ops.push({ ...base, campo: 'tareaDetalles', valor: det, visto: o0.detalles });
        for (const y of ed.subs) {
          const o = o1.subs.find(z => z.sid === y.sid), g = o0.subs.find(z => z.sid === y.sid), t2 = y.txt.trim(), etq = (t2 || (o && o.txt) || '').slice(0, 60);
          // nueva aquí, o nueva que sigue en la cola sin salir: otra vez «nueva» con su id (sustituye a la pendiente) o se quita de la cola.
          // Si mientras la hoja estaba abierta ya se aplicó o está saliendo, se trata como una que existe (lo visto: lo que se veía)
          const enCola = o && o.pend && o.pend !== ENVUELO && opsLeer().some(q => q.id === o.pend);
          if (!o || enCola) {
            if (!y.quitada && t2) { if (!o || t2 !== o.txt || y.hecha !== o.hecha) ops.push({ ...base, campo: 'subtarea', valor: { sid: y.sid, accion: 'nueva', txt: t2, hecha: y.hecha }, visto: null, etq }); }
            else if (o) opsQuitar(o.pend);
            continue;
          }
          if (y.quitada || !t2) { if (!o.quitada) ops.push({ ...base, campo: 'subtarea', valor: { sid: y.sid, accion: 'quitar' }, visto: { existe: true }, etq }); continue; }   // vacía al guardar: se quita, como en el Mac
          if (t2 !== o.txt) ops.push({ ...base, campo: 'subtarea', valor: { sid: y.sid, accion: 'texto', txt: t2 }, visto: { txt: g ? g.txt : o.txt }, etq });
          if (y.hecha !== o.hecha) ops.push({ ...base, campo: 'subtarea', valor: { sid: y.sid, accion: 'hecha', hecha: y.hecha }, visto: { hecha: g ? g.hecha : o.hecha }, etq });
        }
      }
      const avOp = avT && avT.op(base.nombre); if (avOp) ops.push(avOp);   // su aviso, su operación (avisoCosa, mesa-movil-ops6)
      con(a, () => { cerrarHojas(true); if (ops.length) guardar(ops); });
    });
  }

  // ---------- el toque: un solo oyente para toda la cara ----------
  raiz.addEventListener('click', e => {
    const b = e.target.closest('[data-ir],[data-a]'); if (!b || b.disabled || !raiz.contains(b)) return;
    if (b.dataset.ir != null && !b.dataset.a) { const r = b.dataset.ir; if (['hoy', 'clientes', 'tareas'].includes(r)) { FILTRO = null; if (prevDe() === r) history.back(); else ir(r, 'raiz'); } else if (RUTA.p === 'mes' && /^mes\//.test(r)) { const d = b.closest('.flechas') ? (b.previousElementSibling ? 1 : -1) : 0; if (d) paso('mes', { d }); ir(r, 'sustituir'); } else avanzar(r); return; }
    accion(b.dataset.a, b, e);
  });
  raiz.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button][data-a]')) { e.preventDefault(); e.target.click(); } if (e.key === 'Escape' && capas.querySelector('.hoja')) pedirCerrar(); });
  const C = {};   // cambiar (lote 4): se llena más abajo
  // «Activos 4 ⌄» (D-640): the states with someone in the list shown, their count and ✓; choosing one shows only those. «Activos» and
  // «En pausa» always there, off with 0 (D-759)
  C.cest = () => {
    const Q = cestLista(), E = X().estado; if (!Q || !E) return;
    const h = hoja(`<h2>${Q.kind === 'esporadicos' ? 'Esporádicos' : 'Mensuales'}</h2><div class="estados">${Q.ce.menu.map(x => { const on = x.k === Q.ce.k; return `<button type="button" class="estado-op${on ? ' on' : ''}" data-cest="${x.k}"${on ? ' aria-current="true"' : ''}${x.n ? '' : ' disabled'}><span class="mv-tt">${esc(x.t)}</span><span class="num mv-cest-n">${x.n}</span><span class="ck"${on ? '' : ' aria-hidden="true"'}>${on ? ic('check', 2.25) : ''}</span></button>`; }).join('')}</div>`, { etiqueta: 'Estado de los clientes que se ven' });   // the ✓'s place in every row: the counts line up
    h.addEventListener('click', e => { if (!h.isConnected) return; const b = e.target.closest('[data-cest]'); if (!b || b.disabled) return; cestPoner(Q.kind, b.dataset.cest); cerrarHojas(true); pintar(); const t = raiz.querySelector('[data-a="cest"]'); if (t) t.focus({ preventScroll: true }); });
  };
  C.cliest = async (b, sigue) => {
    const id = b.dataset.c, E = X().estado; if (!id || !E) return;
    const a = await MV().valor({ slot: id, campo: 'cliEstado' }).catch(() => null);
    if (typeof sigue === 'function' && !sigue()) return;   // from a slid card: the screen changed or its card was closed meanwhile (dzAbre); from its row, the click's event
    if (!a || a.error || !a.v) { aviso('No se pudo leer su estado.', { error: true }); return releer(); }
    const v = a.v, nombre = nombreCli(id), op = (k, mot) => ({ slot: id, campo: 'cliEstado', valor: { estado: k, ...(k === 'cancelado' ? { motivo: mot || '' } : {}) }, visto: v, nombre });
    const h = hoja(`<h2>Estado</h2><p class="ex">${esc(nombre)} · ahora ${esc(E.nombre(v.estado))}</p><div class="estados">${E.ciclo.map(k => { const on = k === v.estado; return `<button type="button" class="estado-op${on ? ' on' : ''}" data-est="${k}"${on ? ' aria-current="true"' : ''}><span class="mv-tt">${esc(E.nombre(k))}<span class="sub">${esc(EST_SUB[k])}</span></span>${on ? `<span class="ck">${ic('check', 2.25)}</span>` : ''}</button>`; }).join('')}</div>`, { etiqueta: 'Estado del cliente' });
    let pide = false;
    h.addEventListener('click', async e => {
      if (!h.isConnected || pide) return;
      const c = e.target.closest('[data-a2]');
      if (c && c.dataset.a2 === 'no') return cerrarHojas();
      if (c && c.dataset.a2 === 'si') { const k = c.dataset.k, mot = (h.querySelector('[data-mot]') || {}).value || ''; return con(c, () => { cerrarHojas(true); return guardar(op(k, mot)); }); }
      const bb = e.target.closest('[data-est]'); if (!bb) return;
      const k = bb.dataset.est; if (k === v.estado) return cerrarHojas();
      pide = true;
      const n = (k === 'terminado' || k === 'cancelado') && (X().CL || []).some(x => x.id === id) ? await E.programadas(id).catch(() => 0) : 0;
      pide = false; if (!h.isConnected) return;
      if (k !== 'cancelado' && !n) { cerrarHojas(true); return guardar(op(k)); }
      const zr = n === 1 ? 'Tiene 1 publicación «Programado» de hoy en adelante: sigue en Zernio y la Mesa no la toca.' : `Tiene ${n} publicaciones «Programado» de hoy en adelante: siguen en Zernio y la Mesa no las toca.`;
      rehacerHoja(h, `<div class="asa" aria-hidden="true"></div><h2 class="mv-conf-t">¿Pasar «${esc(nombre)}» a «${esc(E.nombre(k))}»?</h2>`
        + (k === 'cancelado' ? `<div data-motivo><textarea class="mv-conf-mt" rows="2" maxlength="${E.MOTIVO_MAX}" placeholder="Motivo (opcional)" aria-label="Motivo (opcional)" data-mot></textarea></div>` : '')
        + (n ? `<p class="mv-conf-z">${esc(zr)}</p>` : '')
        + `<div class="pie"><div class="botones mv-conf"><button type="button" class="btn pri" data-a2="si" data-k="${k}">Pasar a ${esc(E.nombre(k))}</button><button type="button" class="btn sua" data-a2="no">No, dejarlo</button></div></div>`);
      h.setAttribute('aria-label', `Pasar a ${E.nombre(k)}`); const t = h.querySelector('h2'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
    });
  };
  C.video = b => { if (b && b.getAttribute && b.getAttribute('aria-disabled') === 'true') return; const p = pAhora(), v = L.vista; if (p && v && M.video) vdHoja(v.key, p.id); };   // la fila «Vídeo» de un reel: su hoja (D-605)
  // ---------- una sesión entera (D-275): en una columna, como en el Mac; cada apartado plegable (todos plegados al entrar, varios abiertos
  // a la vez, como pidió Kevin); se cambian la fecha y la hora de inicio, los clientes, el material, el nombre y el texto de cada apartado
  const SES = { abiertos: new Set() };
  const E_HTML = t => (M.escritura && M.escritura.html ? M.escritura.html(t, { leer: true }) : esc(t));
  const volverSes = () => { const pv = prevDe(); return pv === 'hoy' ? { atras: 'Hoy', destino: 'hoy' } : pv && /^(cli|esp)\//.test(pv) ? { atras: nombreCli(pv.slice(4)), destino: pv } : pv && /^cmp\//.test(pv) ? { atras: cmpNombre(pv), destino: pv } : { atras: 'Tareas', destino: /^tareas\//.test(pv || '') ? pv : 'tareas' }; };   // a la parte de Tareas de la que se salió (D-762)   // de una campaña, a ella (D-394)   // de la página de un esporádico, a ella (D-386)   // de la página de un cliente, a ella (D-312)
  const sesCurso = (campo, f) => opsLeer().filter(o => o.estado === 'nueva' && o.slot === (L.ses || {}).id && o.campo === campo && (!f || f(o.valor || {}))).pop();
  const conocido = c => !!((X().CL || []).find(x => x.id === c) || (M.personal && M.personal._p && M.personal._p.cliDe(c)));
  const fotoSes = (fid, px, q) => `<span class="mv-sf" style="--r:${(q || 1).toFixed(4)}">${fotoArch('tfotos', fid, 'el valor.blob', px)}</span>`;
  C.pantSes = () => {
    const v = L.ses, r0 = RUTA;
    if (!v || v.id !== r0.a) return top(volverSes()) + `<main class="main sin-tabs" id="contenido">${L.error.ses ? mal(L.error.ses) : '<div class="lugar">Abriendo la sesión…</div>'}</main>`;
    if (v.falta) return top(volverSes()) + `<main class="main sin-tabs" id="contenido">${vacio(SES_FALTA[0], SES_FALTA[1])}</main>`;
    const off = sinRed(), dis = off ? ' disabled' : '', iop = sesCurso('sesInicio'), cop = sesCurso('sesClientes'), nop = sesCurso('sesNombre');
    const ini = iop ? { fecha: iop.valor.fecha, hora: iop.valor.hora } : { fecha: v.fecha, hora: v.hora }, clis = cop ? cop.valor : v.clientes, nombre = nop ? nop.valor : v.nombre;
    const cuando = ini.fecha ? `${campoFecha({ dia: ini.fecha, hora: ini.hora })}${!iop && v.fin && v.fin.hora && v.fin.fecha === v.fecha ? '\u00a0–\u00a0' + v.fin.hora : ''}` : 'Sin fecha';
    const fin = !iop && v.fin && v.fin.fecha && v.fin.fecha !== v.fecha ? `<span class="por">Hasta el ${esc(corto(v.fin.fecha))}${v.fin.hora ? ' a las ' + esc(v.fin.hora) : ''}</span>` : '';
    const fotoMap = new Map(v.fotos.map(f => [f.id, f]));
    const q = id => { const f = fotoMap.get(id); return f && f.w && f.h ? f.w / f.h : 1; };
    const apHTML = a => {
      const ab = SES.abiertos.has(a.id), n = a.cuenta ? (a.cuenta.hechas == null ? a.cuenta.n : a.tipo === 'preguntas' ? `${a.cuenta.hechas} de ${a.cuenta.n}` : `${a.cuenta.hechas}/${a.cuenta.n}`) : '';
      const tx = a.tipo === 'texto', top = sesCurso('sesTexto', o => o.ap === a.id);
      let cuerpo = '';
      if (ab && tx) { const t = top ? top.valor.texto : a.texto; cuerpo = (M.escritura && M.escritura.vacio ? !M.escritura.vacio(t) : t.trim()) ? `<div class="txt mv-stx">${E_HTML(t)}</div>` : `<p class="solo-mac" style="margin:0 var(--pad)">Vacío.</p>`; }
      if (ab && a.tipo === 'planos') cuerpo = a.pestanas.map(p => `<div class="mv-spl"><h3>${esc(p.nombre)} <span class="num">${p.items.length}</span></h3>${p.items.length ? `<div class="lista">${p.items.map(i => `<div class="tarea${i.hecho ? ' hecha' : ''}"><span class="mv-mk${i.hecho ? ' on' : ''}" role="img" aria-label="${i.hecho ? 'Hecho' : 'Sin hacer'}">${i.hecho ? ic('check', 3) : ''}</span><span class="tx"><span class="tt">${esc(i.titulo)}</span>${i.texto ? `<span class="tm">${esc(i.texto)}</span>` : ''}${i.fotos.length ? `<span class="mv-sref">${i.fotos.map(fid => fotoSes(fid, 56 * q(fid), q(fid))).join('')}</span>` : ''}</span></div>`).join('')}</div>` : '<p class="solo-mac" style="margin:0">Sin planos.</p>'}</div>`).join('');
      if (ab && a.tipo === 'mood') cuerpo = a.grupos.map(g => `<div class="mv-spl"><h3>${esc(g.nombre || 'Sin nombre')} <span class="num">${g.fotos.length}</span></h3><div class="mv-mood">${g.fotos.map(fid => fotoSes(fid, 180, q(fid))).join('')}</div></div>`).join('') || '<p class="solo-mac" style="margin:0 var(--pad)">Sin fotos.</p>';
      if (ab && a.tipo === 'preguntas') {   // D-383: each question with its answer below; its circle marks it, the answer is written in a sheet
        const vt = top ? top.valor.texto : a.texto, viejo = vt && (M.escritura && M.escritura.vacio ? !M.escritura.vacio(vt) : vt.trim()) ? `<div class="txt mv-stx">${E_HTML(vt)}</div>` : '';
        const preg = (g, i) => { const po = sesCurso('sesPregunta', o => o.ap === a.id && o.q === i.id && o.hecha != null), pr = sesCurso('sesPregunta', o => o.ap === a.id && o.q === i.id && o.r != null), on = po ? po.valor.hecha : i.hecha, r = pr ? pr.valor.r : i.r;   // what the core gives; marked by itself once applied
          return `<div class="tarea mv-pq"><button type="button" class="casilla${on ? ' on' : ''}" data-a="sespqk" data-ap="${esc(a.id)}" data-g="${esc(g.id)}" data-q="${esc(i.id)}" aria-pressed="${on}" aria-label="Respondida"${dis || (po ? ' disabled aria-busy="true"' : '')}>${ic('check', 3)}</button>`
            + `<button type="button" class="tx mv-pqb" data-a="sespq" data-ap="${esc(a.id)}" data-g="${esc(g.id)}" data-q="${esc(i.id)}"${dis || (pr ? ' disabled aria-busy="true"' : '')}><span class="tt">${esc(i.p || 'Pregunta')}</span><span class="tm${String(r || '').trim() ? '' : ' vac'}">${String(r || '').trim() ? esc(r) : 'Respuesta…'}</span></button></div>`; };
        cuerpo = viejo + a.grupos.filter(g => g.items.length).map(g => `<div class="mv-spl mv-pqg"><h3>${esc(g.nombre)} <span class="num">${g.hechas} de ${g.items.length}</span></h3><div class="lista">${g.items.map(i => preg(g, i)).join('')}</div></div>`).join('');
        if (!cuerpo) cuerpo = `<p class="solo-mac" style="margin:0 var(--pad)">Sin preguntas.</p>`;
      }
      if (ab && a.tipo === 'material') { const m = a.material; cuerpo = `<div class="mv-mat"><div class="mv-matb"><div class="mv-barra" aria-hidden="true"><i style="width:${m.n ? (m.hechas / m.n * 100).toFixed(1) : 0}%"></i></div></div>${m.familias.map(f => `<h3>${esc(f.nombre)} <span class="num">${f.hechas}/${f.cosas.length}</span></h3><div class="mv-fichas">${f.cosas.map(c => { const pend = sesCurso('sesMaterial', o => o.ap === a.id && o.m === c.id), on = pend ? pend.valor.hecho : c.hecha; return `<button type="button" class="mv-ficha${on ? ' on' : ''}${c.de ? ' hijo' : ''}" data-a="sesmat" data-ap="${esc(a.id)}" data-m="${esc(c.id)}" aria-pressed="${on}"${dis}${pend ? ' aria-busy="true"' : ''}>${c.de ? `<span class="hj">${ic('hijo')}</span>` : ''}${on ? ic('check', 2.25) : ''}${esc(c.nombre)}</button>`; }).join('')}</div>`).join('')}</div>`; }
      // «Editar», abierto, en la fila del título y a la izquierda de la flecha (D-451)
      const ed = ab && (tx || (a.tipo === 'preguntas' && a.texto && a.texto.trim())) ? `<button type="button" class="lnk mv-sap-e" data-a="sested" data-ap="${esc(a.id)}"${dis || (top ? ' disabled' : '')}>Editar</button>` : '';
      return `<section class="mv-sap${ab ? ' abierto' : ''}"><div class="mv-sap-h${ed ? ' con-ed' : ''}"><button type="button" class="mv-sap-b" data-a="sesap" data-ap="${esc(a.id)}" aria-expanded="${ab}"><h2>${esc(a.nombre)}</h2>${n ? `<span class="n num">${n}</span>` : ''}${a.visible ? '' : `<span class="oj" role="img" aria-label="No lo ve el cliente">${ic('ojoNo')}</span>`}${top ? GIRA : ''}<span class="chev">${ic('abajo')}</span></button>${ed}</div>${cuerpo}</section>`;
    };
    return top(volverSes()) + `<main class="main sin-tabs mv-ses" id="contenido">
      <div class="mv-ses-h"><h1>${esc(nombre)}${nop ? ' ' + GIRA : ''}</h1><button type="button" class="lnk" data-a="sesnom"${dis || (nop ? ' disabled' : '')}>Editar</button></div>
      <div class="mv-ses-sub"><span class="ty ses">${v.clase === 'Reunión' ? ic('gente') + 'Reunión' : ic('claqueta') + 'Sesión'}</span>${v.clase === 'Reunión' ? '' : `<span>${esc(v.clase)}</span>`}</div>
      <div class="grupo">
        <button type="button" class="campo" data-a="sesfecha"${dis || (iop ? ' disabled' : '')}${iop ? ' aria-busy="true"' : ''}><span class="k">Fecha y hora</span><span class="v num dos">${esc(cuando)}${fin}</span>${iop ? GIRA : `<span class="chev">${ic('der')}</span>`}</button>
        ${filaAviso({ ref: 'tar|' + v.id, tipo: 'ses', como: v.clase === 'Reunión' ? 'Como las reuniones' : 'Como las sesiones', nombre, fecha: ini.fecha ? (ini.hora ? X().madridISO(ini.fecha, ini.hora) : ini.fecha) : '', fechaTxt: ini.fecha ? minus1(campoFecha({ dia: ini.fecha, hora: ini.hora || '' })) : '' })}
        <button type="button" class="campo" data-a="sesclis"${dis || (cop ? ' disabled' : '')}${cop ? ' aria-busy="true"' : ''}><span class="k">${clis.filter(conocido).length > 1 ? 'Clientes' : 'Cliente'}</span><span class="v mv-scl">${clis.filter(conocido).length ? `<span class="mv-avs">${clis.filter(conocido).slice(0, 3).map(c => av(c)).join('')}</span><span class="nm">${clis.filter(conocido).map(c => esc(nombreCli(c))).join('\u00a0· ')}</span>` : 'Sin cliente'}</span>${cop ? GIRA : `<span class="chev">${ic('der')}</span>`}</button>${entregaCampos(v, dis)}
      </div>${off ? `<p class="solo-mac">${noRed()}</p>` : ''}
      ${v.apartados.map(apHTML).join('')}
      ${v.fotos.length ? `<section class="mv-sap${SES.abiertos.has('__fotos') ? ' abierto' : ''}"><div class="mv-sap-h"><button type="button" class="mv-sap-b" data-a="sesap" data-ap="__fotos" aria-expanded="${SES.abiertos.has('__fotos')}"><h2>Fotos de la sesión</h2><span class="n num">${v.fotos.length}</span><span class="chev">${ic('abajo')}</span></button></div>${SES.abiertos.has('__fotos') ? `<div class="mv-srej">${v.fotos.map(f => fotoSes(f.id, 130, 1)).join('')}</div>` : ''}</section>` : ''}
      <div class="grupo mv-selim-g"><button type="button" class="campo mv-selim" data-a="seselim"${dis}>${v.clase === 'Reunión' ? 'Eliminar reunión' : 'Eliminar sesión'}</button></div>
    </main>`;
  };
  // eliminate it (D-460): its question is the brake (no «Deshacer» after it); what «Eliminar sesión» does on the Mac, and its web loses
  // it at once, both in the core (citaEliminar). The line about its web, only if its web has it (read when its page opened)
  // hojaSesElim(v, alSi): with the session read (its page's, or read by its swiped row before opening, D-501); alSi(op) does what
  // comes after «Eliminar»: from its page, save and go back; from a list, the row goes and it is saved, without leaving the list
  function hojaSesElim(v, alSi) {
    if (!v || v.falta || sinRed()) return;
    const reu = v.clase === 'Reunión', nop = enCurso(null, v.id, 'sesNombre'), nombre = nop ? nop.valor : v.nombre, iop = enCurso(null, v.id, 'sesInicio'), ini = iop ? iop.valor : { fecha: v.fecha, hora: v.hora };
    const que = (reu ? 'Reunión' : 'Sesión') + (ini.fecha ? (relativo(ini.fecha) ? ' de ' : ' del ') + minus1(campoFecha({ dia: ini.fecha, hora: ini.hora || '' })) : ' sin fecha');   // «de mañana», «del jue 12 nov» (D-503)
    const webTxt = l => (l && l.length ? `Se quita también de la web de ${X().listaY(l.map(nombreCli))}.` : '');
    const h = hoja(`<h2 class="mv-conf-t">¿Eliminar «${esc(nombre)}»?</h2><p class="ex mv-conf-x">${esc(que)}. <span data-ses-web>${esc(webTxt(SES_WEB.get(v.id)))}</span>${SES_WEB.get(v.id) && SES_WEB.get(v.id).length ? ' ' : ''}No se puede deshacer.</p><div class="botones mv-conf"><button type="button" class="btn pri" data-a2="si">Eliminar</button><button type="button" class="btn sua" data-a2="no">No, dejarla</button></div>`, { etiqueta: reu ? 'Eliminar reunión' : 'Eliminar sesión' });
    h.addEventListener('click', e => {
      const b = e.target.closest('[data-a2]'); if (!b || !h.isConnected || !h.classList.contains('on')) return;
      if (b.dataset.a2 === 'no') return cerrarHojas();
      cerrarHojas(true);
      alSi({ slot: v.id, campo: 'citaEliminar', valor: {}, visto: { existe: true }, nombre });
    });
    if (!SES_WEB.has(v.id) && M.web && M.web.enSuWeb) M.web.enSuWeb(v.id).then(l => { if (!l) return; SES_WEB.set(v.id, l); const w = h.isConnected && h.querySelector('[data-ses-web]'); if (w && l.length) w.textContent = webTxt(l) + ' '; }).catch(() => null);   // not read yet
  };
  C.seselim = () => hojaSesElim(L.ses, op => { guardar(op); atras(volverSes().destino); });   // the page it came from, without it already (it is being eliminated)
  // a question (D-383): its circle marks or unmarks it; a tap on it writes its answer, in a sheet as a text section's
  const pqDe = b => { const v = L.ses, a = v && v.apartados.find(x => x.id === b.dataset.ap), g = a && (a.grupos || []).find(x => x.id === b.dataset.g), i = g && g.items.find(x => x.id === b.dataset.q); return i ? { v, a, g, i } : null; };
  C.sespqk = b => { const o = pqDe(b); if (!o) return; const on = b.getAttribute('aria-pressed') === 'true'; guardar({ slot: o.v.id, campo: 'sesPregunta', valor: { ap: o.a.id, g: o.g.id, q: o.i.id, hecha: !on }, visto: { r: o.i.r, hecha: o.i.hecha }, nombre: o.v.nombre, etq: o.i.p }); };
  C.sespq = b => { const o = pqDe(b); if (!o) return; hojaCampo(o.i.p || 'Pregunta', o.i.r, true, t => { cerrarHojas(true); if (t !== o.i.r) guardar({ slot: o.v.id, campo: 'sesPregunta', valor: { ap: o.a.id, g: o.g.id, q: o.i.id, r: t }, visto: { r: o.i.r, hecha: o.i.hecha }, nombre: o.v.nombre, etq: o.i.p }); return ''; }, undefined, !String(o.i.r || '').trim()); };   // empty: ready to write (D-464)
  C.sesap = b => { const k = b.dataset.ap; if (SES.abiertos.has(k)) SES.abiertos.delete(k); else SES.abiertos.add(k); pintar(); };
  C.sesmat = b => { const v = L.ses; if (!v) return; const a = v.apartados.find(x => x.id === b.dataset.ap), c = a && a.material.familias.flatMap(f => f.cosas).find(x => x.id === b.dataset.m); if (!c) return; const pend = sesCurso('sesMaterial', o => o.ap === a.id && o.m === c.id), ahora = pend ? pend.valor.hecho : c.hecha; guardar({ slot: v.id, campo: 'sesMaterial', valor: { ap: a.id, m: c.id, hecho: !ahora }, visto: { hecho: c.hecha }, nombre: v.nombre, etq: c.nombre }); };
  // una hoja con un campo y «Guardar» (el nombre o el texto de un apartado)
  function hojaCampo(t, valor, multi, alGuardar, ex, escribir) {   // ex: what goes under the title (the session's name, else)
    const h = hoja(`<h2>${esc(t)}</h2><p class="ex">${esc(ex != null ? ex : (L.ses || {}).nombre || '')}</p>${multi ? `${campoEd('sc', valor, t, '', false, 'data-sc')}<p class="ex" style="margin-top:8px">Escribe «/» para una lista, una casilla o un separador.</p>` : `<input type="text" data-sc aria-label="${esc(t)}" value="${esc(valor)}">`}<p class="resp-err" data-sc-err hidden></p><div class="pie"><div class="botones"><button type="button" class="btn sua" data-sc-a="no">Cancelar</button><button type="button" class="btn pri" data-sc-a="si">Guardar</button></div></div>`, { etiqueta: t, grande: multi, cambios: () => { const i = h.querySelector('[data-sc]'); return !!i && valorDe(i) !== valor; } });
    if (multi) encenderEd(h.querySelector('.mv-ced[data-sc]'), {});   // con las marcas y el menú «/» del ordenador (D-286)
    // escribir (D-464): ready to write, the cursor in it and the keyboard up. iOS raises the keyboard only for a focus given in the
    // same tap: here, at once (never in a later frame); the sheet's own frame keeps it there (data-foco), not on its title
    const fc = escribir && h.querySelector('[data-sc]');
    if (fc) { fc.setAttribute('data-foco', ''); try { fc.focus({ preventScroll: true }); if (fc.isContentEditable) { const r = D.createRange(), sl = W.getSelection(); r.selectNodeContents(fc); r.collapse(false); sl.removeAllRanges(); sl.addRange(r); } } catch (e) { /* */ } }
    h.addEventListener('click', e => { if (!h.isConnected || !h.classList.contains('on')) return; const b = e.target.closest('[data-sc-a]'); if (!b) return; if (b.dataset.scA === 'no') return pedirCerrar(h); const err = con(b, () => alGuardar(valorDe(h.querySelector('[data-sc]')))); if (err) { const p = h.querySelector('[data-sc-err]'); p.hidden = false; p.textContent = err; } });
    return h;
  }

  // ---------- una campaña (D-394): marcar un entregable, contestar una pregunta de su brief, «N más» ----------
  const entDeCmp = id => { const v = L.cmp; return v && !v.fuera ? v.entregables.grupos.flatMap(g => g.l).find(x => x.k === 'e' && x.id === id) || null : null; };
  C.cmpent = b => {
    const v = L.cmp, x = entDeCmp(b.dataset.id); if (!x) return;
    const pe = cmpCurso(v.id, 'campEnt', o => o.ent === x.id), ahora = pe ? !!pe.valor.hecho : x.hecho;
    guardar({ slot: v.id, campo: 'campEnt', valor: { ent: x.id, hecho: !ahora }, visto: { hecho: x.hecho }, nombre: v.nombre, etq: x.nombre });
    cmpHojaAlDia();   // in its sheet too, at once, with its ring
  };
  const pqDeCmp = b => { const v = L.cmp, B = v && !v.fuera && v.brief; return B && B.reunion ? { v, r: B.reunion, i: (B.grupos || []).flatMap(g => g.items).find(x => x.q === b.dataset.q) || B.abiertas.find(x => x.q === b.dataset.q) } : null; };
  C.cmppqk = b => { const o = pqDeCmp(b); if (!o || !o.i) return; const on = b.getAttribute('aria-pressed') === 'true'; guardar({ slot: o.r.id, campo: 'sesPregunta', valor: { ap: o.i.ap, g: o.i.g, q: o.i.q, hecha: !on }, visto: { r: o.i.r, hecha: o.i.hecha }, nombre: o.r.txt, etq: o.i.p }); cmpHojaAlDia(); };
  // from its sheet «Brief», the answer's sheet goes over it and, once closed (saved or not), the brief comes back where it was (D-462)
  C.cmppq = b => {
    const o = pqDeCmp(b); if (!o || !o.i) return; const i = o.i, br = b.closest('.hoja[data-cmp-mas="brief"]'), y = br ? br.scrollTop : 0;
    const h = hojaCampo(i.p || 'Pregunta', i.r, true, t => { cerrarHojas(true); if (t !== i.r) guardar({ slot: o.r.id, campo: 'sesPregunta', valor: { ap: i.ap, g: i.g, q: i.q, r: t }, visto: { r: i.r, hecha: i.hecha }, nombre: o.r.txt, etq: i.p }); return ''; }, i.gn, !String(i.r || '').trim());   // empty: ready to write (D-464)
    if (br && h) h._alCerrar = () => setTimeout(() => volverBrief(y), 0);
  };
  function volverBrief(y) {
    if (RUTA.p !== 'cmp' || !L.cmp || L.cmp.fuera || capas.querySelector('.hoja.on:not([data-permanente])')) return;   // gone elsewhere, or another sheet
    const html = hojaCmpHTML('brief'); if (!html) return;
    const h = hoja(html, { etiqueta: L.cmp.brief.nombre, quieta: true }); h.dataset.cmpMas = 'brief'; h.scrollTop = y; requestAnimationFrame(() => { h.scrollTop = y; });
  }
  C.cmpasi = b => { const v = L.cmp, a = v && !v.fuera && (v.acciones.ideasL || []).find(x => x.id === b.dataset.id); if (!a || aSi(a.id)) return; guardar({ slot: v.id, campo: 'cmpItem', valor: { k: 'acc', id: a.id, accion: 'cambiar', v: { estado: 'si' } }, visto: { estado: 'idea' }, nombre: v.nombre, etq: String(a.txt).slice(0, 60) }); cmpHojaAlDia(); };   // D-463
  C.cmphechas = () => { const v = L.cmp; if (!v) return; if (ACC_HE.has(v.id)) ACC_HE.delete(v.id); else ACC_HE.add(v.id); pintar(); };
  C.cmpbg = b => { const g = b.dataset.g, v = L.cmp, G = v && v.brief && (v.brief.grupos || []).find(x => x.id === g); if (!G) return; BRF.set(g, !(BRF.has(g) ? BRF.get(g) : G.k < G.n)); cmpHojaAlDia(); };
  C.cmpmas = b => { const k = b.dataset.k, html = hojaCmpHTML(k); if (!html) return; const h = hoja(html, { etiqueta: k === 'fechas' ? 'Fechas' : (L.cmp && L.cmp[k] && L.cmp[k].nombre) || '' }); h.dataset.cmpMas = k; };
  C.cmpir = b => { const r = b.dataset.r; if (!r) return; cerrarHojas(true); avanzar(r); };   // from its sheet: the sheet goes first
  // ---------- sus hojas (D-423): como la de una tarea (D-272), «Cancelar · Guardar»; lo cambiado, su operación (cmpItem, cmpDato) ----------
  async function cmpEditar() { const v = L.cmp; if (!v || v.fuera || !CMPV() || !CMPV().editar) return null; try { const d = await CMPV().editar(v.id); if (d) CMP_ED = d; return d; } catch (e) { return null; } }
  const CX_CAMPOS = { ent: ['nombre', 'tipo', 'cuando', 'estado', 'texto', 'enlace'], acc: ['txt', 'estado', 'cuando'], cre: ['quien', 'entrega', 'recibe', 'estado', 'derechos'], hito: ['nombre', 'cuando', 'dias'] };
  // a text as it is kept: one line, without its spaces at the ends (what the client will read keeps its lines)
  const cxLimpio = (f, x) => (typeof x !== 'string' ? x : f === 'texto' ? x.replace(/\s+$/, '') : x.replace(/\s*\n\s*/g, ' ').trim());
  async function hojaCmpItem(k, id) {
    const v = L.cmp, r0 = RUTA, F = CX_CAMPOS[k]; if (!v || v.fuera || !F) return;
    const d = await cmpEditar(); if (RUTA !== r0 || !L.cmp || L.cmp.id !== v.id) return;
    if (!d) return aviso('No se pudo leer la campaña.', { error: true });
    const it = id ? (d[k] || []).find(x => x.id === id) : null; if (id && !it) return aviso('Ya no está: se quitó en otro aparato.', { error: true });
    const off = sinRed(), anc = d.anclaFecha, hoy0 = hoy(), C0 = X().cob, ancla = k === 'hito' && !!(it && it.ancla);
    const def = anc ? { d: C0.difDias(anc, hoy0) } : { fecha: hoy0 };   // a new one, today: by its key day if it has one, as the Mac's
    const o0 = it ? Object.fromEntries(F.map(f => [f, f === 'cuando' && k !== 'acc' ? { ...(it.cuando || {}) } : f === 'derechos' ? !!it.derechos : f === 'dias' ? (it.dias || 1) : String(it[f] ?? '')]))
      : { ent: { nombre: '', tipo: 'Otro', cuando: def, estado: 'pendiente', texto: '', enlace: '' }, acc: { txt: '', estado: 'idea', cuando: '' }, cre: { quien: '', entrega: '', recibe: '', estado: 'propuesto', derechos: false }, hito: { nombre: '', cuando: def, dias: 1 } }[k];
    // what is seen: what is kept with what is being saved on top (a sheet opened again while it saves, as a task's)
    const o1 = JSON.parse(JSON.stringify(o0)); if (it) for (const op of cmpOps(o => o.k === k && o.id === id && o.accion === 'cambiar')) Object.assign(o1, JSON.parse(JSON.stringify(op.valor.v || {})));
    const ed = JSON.parse(JSON.stringify(o1));
    let abre = '', mes = ((ed.cuando && ed.cuando.fecha) || hoy0).slice(0, 7), modo = ed.cuando && Number.isInteger(ed.cuando.d) ? 'd' : 'f', err = '';
    const T = { ent: ['Nuevo entregable', 'Entregable'], acc: ['Nueva acción', 'Acción'], cre: ['Nuevo creador', 'Creador'], hito: ['Nueva fecha', ancla ? 'Día clave' : 'Fecha'] }[k][it ? 1 : 0];
    // su aviso (D-475), bajo su fecha y en la misma hoja: solo de una fecha o un entregable que ya existe; se guarda con «Guardar»
    const avC = it && (k === 'hito' || k === 'ent') && hayAv() ? avDentro({ ref: `cmp|${v.id}|${id}`, tipo: 'cmp' }) : null;
    const avFecha = () => { const c = ed.cuando || {}; return c.fecha || (anc && Number.isInteger(c.d) ? C0.masDias(anc, c.d) : ''); };
    const avFila = () => (avC ? `<button type="button" class="campo" data-cx-av aria-expanded="${abre === 'aviso'}"${off ? ' disabled' : ''}><span class="k">Aviso</span><span class="v dos">${avC.dos(avFecha())}</span><span class="chev">${ic(abre === 'aviso' ? 'arriba' : 'abajo')}</span></button>${abre === 'aviso' ? avC.html(avFecha(), off) : ''}` : '');
    const dis = off ? ' disabled' : '';
    const chips = (f, l) => `<div class="mv-cxch" role="group" aria-label="${f === 'tipo' ? 'Tipo' : 'Estado'}">${l.map(([x, t]) => `<button type="button" class="chip solo${ed[f] === x ? ' on' : ''}" data-cx-chip="${f}" data-v="${esc(x)}" aria-pressed="${ed[f] === x}"${dis}>${esc(t)}</button>`).join('')}</div>`;
    const est = () => { const l = Object.entries((d.estados || {})[k] || {}); return k === 'acc' ? l.filter(([x]) => x !== 'descartada' || ed.estado === 'descartada') : l; };   // an action, as the Mac's: idea, sí, hecha
    const inp = (f, ph, lbl, o = {}) => `${lbl ? `<span class="lbl">${esc(lbl)}</span>` : ''}<input type="text" data-cx="${f}" value="${esc(ed[f])}" placeholder="${esc(ph)}" aria-label="${esc(lbl || ph)}"${o.url ? ' inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false"' : ''} maxlength="${o.max || 200}" enterkeyhint="done" autocomplete="off"${dis}>`;   // no contact autofill from Safari
    const area = (f, ph, lbl, max) => `${lbl ? `<span class="lbl">${esc(lbl)}</span>` : ''}<textarea data-cx="${f}" rows="2" placeholder="${esc(ph)}" aria-label="${esc(lbl || ph)}" maxlength="${max}"${dis}>${esc(ed[f])}</textarea>`;
    const cuandoTxt = () => (CMPV().cuandoTxt ? CMPV().cuandoTxt(v.id, ed.cuando) : '') || 'Sin fecha';
    const dura = () => `<div class="campo"><span class="k">Dura</span><span class="v num">${esc(plural(ed.dias || 1, 'día', 'días'))}</span><span class="mv-cxn2"><button type="button" class="ib" data-cx-dias="-1" aria-label="Un día menos"${off || ed.dias <= 1 ? ' disabled' : ''}>${ic('menos', 2)}</button><button type="button" class="ib" data-cx-dias="1" aria-label="Un día más"${off || ed.dias >= 14 ? ' disabled' : ''}>${ic('mas', 2)}</button></span></div>`;
    // its date, as the Mac's: «D−7» by its key day, or a fixed day; the key day itself, only on the Mac (it moves every date)
    const fecha = () => {
      if (ancla) return `<div class="grupo mv-cxg"><div class="campo"><span class="k">Fecha</span><span class="v num">${esc(cuandoTxt())}</span></div>${dura()}${avFila()}</div><p class="ex" style="margin-top:10px">El día clave solo se mueve en el escritorio: mueve todas las fechas.</p>`;
      const desp = abre !== 'fecha' ? '' : `<div class="mv-desp">${anc ? `<div class="seg mv-cxseg" role="group" aria-label="Cómo va su fecha"><button type="button" class="${modo === 'd' ? 'on' : ''}" data-cx-modo="d" aria-pressed="${modo === 'd'}">Desde ${esc(d.anclaNombre)}</button><button type="button" class="${modo === 'f' ? 'on' : ''}" data-cx-modo="f" aria-pressed="${modo === 'f'}">Día fijo</button></div>` : ''}${modo === 'd' && anc ? `<div class="mv-cxn"><button type="button" class="ib" data-cx-d="-1" aria-label="Un día antes">${ic('menos', 2)}</button><b class="num">${esc(cmpDiaTxt(ed.cuando))}</b><button type="button" class="ib" data-cx-d="1" aria-label="Un día después">${ic('mas', 2)}</button></div>` : calendarioHTML((ed.cuando && ed.cuando.fecha) || '', mes, null, {})}</div>`;
      return `<div class="grupo mv-cxg"><button type="button" class="campo" data-cx-abre="fecha" aria-expanded="${abre === 'fecha'}"${dis}><span class="k">Fecha</span><span class="v num">${esc(cuandoTxt())}</span><span class="chev">${ic(abre === 'fecha' ? 'arriba' : 'abajo')}</span></button>${desp}${k === 'hito' ? dura() : ''}${avFila()}</div>`;
    };
    const cuerpo = () => k === 'ent' ? `${inp('nombre', 'Nombre · ej.: Reel del torneo', '', { max: 120 })}<span class="lbl">Tipo</span>${chips('tipo', (d.tipos || []).map(t => [t, t]))}${fecha()}${it ? `<span class="lbl">Estado</span>${chips('estado', est())}` : ''}${inp('enlace', 'https://… (opcional)', 'Enlace', { url: true, max: 1000 })}${area('texto', 'Texto para aprobarlo (opcional)', 'Lo que verá el cliente', 2200)}`
      : k === 'acc' ? `${area('txt', 'Ej.: Bono de 10 por 8', '', 200)}<span class="lbl">Estado</span>${chips('estado', est())}${inp('cuando', 'Ej.: en la preventa', 'Cuándo', { max: 40 })}`
      : k === 'cre' ? `${inp('quien', '@ o nombre público', '', { max: 60 })}<p class="ex" style="margin:6px 0 0">Solo su @ o su nombre público: ni correo ni teléfono.</p>${inp('entrega', 'Ej.: 6 historias', 'Entrega', { max: 120 })}${inp('recibe', 'Ej.: un mes gratis', 'Recibe', { max: 120 })}<div class="grupo mv-cxg"><button type="button" class="campo" data-cx-sw role="switch" aria-checked="${!!ed.derechos}"${dis}><span class="k mv-cxk">Firmó los derechos de uso</span><span class="mv-sw" aria-hidden="true" aria-checked="${!!ed.derechos}"><i></i></span></button></div><span class="lbl">Estado</span>${chips('estado', est())}`
      : `${inp('nombre', 'Nombre · ej.: Torneo', '', { max: 60 })}${fecha()}`;
    const pinta = () => `<h2>${esc(T)}</h2><p class="ex">${esc(v.nombre)}</p>${cuerpo()}${err ? `<p class="resp-err" role="alert" style="margin:10px 0 0">${esc(err)}</p>` : ''}${off ? `<p class="ex" style="margin-top:12px">${noRed()}</p>` : ''}${it && !ancla ? `<button type="button" class="lnk mv-cxdel" data-cx-a="del"${dis}>Eliminar</button>` : ''}<div class="pie"><div class="botones"><button type="button" class="btn sua" data-cx-a="no">Cancelar</button><button type="button" class="btn pri" data-cx-a="si"${dis}>${it ? 'Guardar' : 'Añadir'}</button></div></div>`;   // «Eliminar» by a button too: for what doesn't slide (D-423, revisión en frío)
    const h = hoja(pinta(), { etiqueta: T, grande: k === 'ent' || k === 'cre', cambios: () => JSON.stringify(ed) !== JSON.stringify(o1) || !!(avC && avC.cambia()) });
    const repinta = foco => { const y = h.scrollTop; h.innerHTML = '<div class="asa" aria-hidden="true"></div>' + pinta(); if (avC) avEdArmar(avC.st, h); h.scrollTop = y; const f = foco && h.querySelector(foco); if (f) f.focus({ preventScroll: true }); };
    h.addEventListener('input', e => { const t = e.target; if (avC) avEdInput(e, avC.st, h, avFecha()); if (t.dataset && t.dataset.cx) ed[t.dataset.cx] = t.value; });
    h.addEventListener('click', e => {
      if (!h.isConnected || !h.classList.contains('on')) return;
      const t = e.target, q = sel => { const b = t.closest(sel); return b && !b.disabled ? b : null; };
      if (avC && abre === 'aviso' && avC.clic(t, h)) return repinta();   // su aviso, desplegado (D-475)
      if (q('[data-cx-av]')) { abre = abre === 'aviso' ? '' : 'aviso'; return repinta(); }
      if (q('[data-cx-abre]')) { abre = abre === 'fecha' ? '' : 'fecha'; return repinta(); }
      const md = q('[data-cx-modo]'); if (md) { modo = md.dataset.cxModo; const c = ed.cuando || {};
        if (modo === 'd' && !Number.isInteger(c.d)) ed.cuando = { d: C0.difDias(anc, c.fecha || hoy0) };
        if (modo === 'f' && !c.fecha) { ed.cuando = { fecha: Number.isInteger(c.d) ? C0.masDias(anc, c.d) : hoy0 }; mes = ed.cuando.fecha.slice(0, 7); }
        return repinta(); }
      const dd = q('[data-cx-d]'); if (dd) { ed.cuando = { d: (((ed.cuando || {}).d) || 0) + (+dd.dataset.cxD) }; return repinta(); }
      const dia = q('[data-dia]'); if (dia) { ed.cuando = { fecha: dia.dataset.dia }; abre = ''; return repinta(); }
      const cal = q('[data-cal]'); if (cal) { mes = cal.dataset.cal; return repinta(); }
      const du = q('[data-cx-dias]'); if (du) { ed.dias = Math.max(1, Math.min(14, (ed.dias || 1) + (+du.dataset.cxDias))); return repinta(); }
      const ch = q('[data-cx-chip]'); if (ch) { ed[ch.dataset.cxChip] = ch.dataset.v; return repinta(); }
      if (q('[data-cx-sw]')) { ed.derechos = !ed.derechos; return repinta(); }
      const a = q('[data-cx-a]'); if (!a) return;
      if (a.dataset.cxA === 'no') return pedirCerrar(h);
      if (a.dataset.cxA === 'del') { cerrarHojas(true); return cmpQuitar(k, id, null); }
      // «Guardar»: what changed against what was seen; what was seen, as kept (the core compares it: changed on the Mac, a clash)
      const fin = Object.fromEntries(F.map(f => [f, cxLimpio(f, ed[f])])), cambia = F.filter(f => JSON.stringify(fin[f]) !== JSON.stringify(cxLimpio(f, o1[f])));
      if (avC) { avEdRuedas(avC.st, h); const m = avC.mal(); if (m) { abre = 'aviso'; avC.st.err = m; return repinta(); } }
      const avOp = avC && avC.op(String(v.nombre || '') + ' · ' + String(it.nombre || ''));
      if (it && !cambia.length && !avOp) return con(a, () => cerrarHojas());
      if (it && !cambia.length) return con(a, () => { cerrarHojas(true); return guardar(avOp); });   // solo su aviso (avisoCosa, mesa-movil-ops6)
      const valor = it ? { k, id, accion: 'cambiar', v: Object.fromEntries(cambia.map(f => [f, fin[f]])) } : { k, id: MV().cmpId(k), accion: 'nueva', v: fin };
      const m = MV().cmpRevisar ? MV().cmpRevisar(v.id, valor) : ''; if (m) { err = errorTexto(m); return repinta(); }   // the rules on all of it together
      const etq = String((it ? it.nombre || it.txt || it.quien : fin.nombre || fin.txt || fin.quien) || CMP_K[k]).slice(0, 60);
      // each changed field, its operation (as a task's, D-272): what this iPhone wrote never clashes with itself
      con(a, () => { cerrarHojas(true); guardar(it ? [...cambia.map(f => ({ slot: v.id, campo: 'cmpItem', valor: { k, id, accion: 'cambiar', v: { [f]: fin[f] } }, visto: MV().cmpPick(k, it.raw, [f]), nombre: v.nombre, etq })), ...(avOp ? [avOp] : [])] : { slot: v.id, campo: 'cmpItem', valor, nombre: v.nombre, etq }); });
    });
  }
  C.cmpnuevo = b => hojaCmpItem(b.dataset.k, null);
  C.cmped = b => { if (b.closest('.hoja')) cerrarHojas(true); return hojaCmpItem(b.dataset.k, b.dataset.id); };   // from its «N más» sheet too
  // deleting slides it out and leaves «Deshacer», which gives it back in its place (cmpItem devolver, as a task's, D-388)
  async function cmpQuitar(k, id, w) {
    const v = L.cmp; if (!v || v.fuera || (w && w.classList.contains('dz-sale'))) return;
    if (w) w.classList.add('dz-sale');   // already leaving: a second tap does nothing
    const d = await cmpEditar(), it = d && (d[k] || []).find(x => x.id === id);
    if (!d) { if (w) w.classList.remove('dz-sale'); dzCerrar(true); return aviso('No se pudo leer la campaña.', { error: true }); }   // a failed read is not «gone»
    if (!it) { if (w) w.classList.remove('dz-sale'); dzCerrar(true); return pintar(); }
    if (w) await dzSalir(w);
    const etq = String(it.nombre || it.txt || it.quien || CMP_K[k]).slice(0, 60), que = `${CMP_K[k]} ${k === 'acc' || k === 'hito' ? 'eliminada' : 'eliminado'}.`;
    const grupos = k === 'hito' ? (d.grupos || []).filter(g => g.hasta === id).map(g => g.id) : undefined;
    if (await guardar({ slot: v.id, campo: 'cmpItem', valor: { k, id, accion: 'borrar' }, visto: { existe: true }, nombre: v.nombre, etq }, { estricto: true }))
      aviso(que, { ok: true, ms: 6000, accion: 'Deshacer', alAccion: () => guardar({ slot: v.id, campo: 'cmpItem', valor: { k, id, accion: 'devolver', v: it.raw, pos: it.pos, ...(grupos ? { grupos } : {}) }, visto: null, nombre: v.nombre, etq }) });
  }
  C.cmpelim = b => cmpQuitar(b.dataset.k, b.dataset.id, b.closest('.mv-dzw'));
  // its eye: the client sees that part of it or not (cmpDato oculto); nothing else moves
  // a tap by mistake next to its «+» would show the client a part (its creators are hidden from the start): «Deshacer», as the Mac's eye (D-420)
  C.cmpojo = async b => {
    const v = L.cmp; if (!v || v.fuera) return; const ap = b.dataset.ap, oc = b.dataset.oc === 'true', etq = (b.getAttribute('aria-label') || '').split(':')[0], quien = (v.cliente && v.cliente.nombre) || 'el cliente';
    if (await guardar({ slot: v.id, campo: 'cmpDato', valor: { k: 'oculto', ap, v: !oc }, visto: oc, nombre: v.nombre, etq }, { estricto: true }))
      aviso(oc ? `${etq}: lo verá ${quien}.` : `${etq}: ${quien} ya no lo verá.`, { ok: true, ms: 6000, accion: 'Deshacer', alAccion: () => guardar({ slot: v.id, campo: 'cmpDato', valor: { k: 'oculto', ap, v: oc }, visto: !oc, nombre: v.nombre, etq }) });
  };
  // its name and its objective, in one sheet; each changed, its operation
  C.cmpnom = () => {
    const v = L.cmp; if (!v || v.fuera) return;
    const off = sinRed(), o0 = { nombre: v.nombre, objetivo: v.objetivo || '' }, o1 = { ...o0 }, ed = {};   // o1: what is seen, with what is being saved on top
    for (const f of ['nombre', 'objetivo']) { const p = cmpCurso(v.id, 'cmpDato', o => o.k === f); if (p) o1[f] = String(p.valor.v ?? ''); }
    Object.assign(ed, o1);
    const h = hoja(`<h2>Campaña</h2><p class="ex">${esc((v.cliente && v.cliente.nombre) || '')}</p><span class="lbl">Nombre</span><input type="text" data-cn="nombre" value="${esc(ed.nombre)}" aria-label="Nombre" maxlength="80" enterkeyhint="done" autocomplete="off"${off ? ' disabled' : ''}><span class="lbl">Objetivo</span><textarea data-cn="objetivo" rows="2" aria-label="Objetivo" maxlength="200"${off ? ' disabled' : ''}>${esc(ed.objetivo)}</textarea><p class="resp-err" data-cn-err role="alert" hidden></p><div class="pie"><div class="botones"><button type="button" class="btn sua" data-cn-a="no">Cancelar</button><button type="button" class="btn pri" data-cn-a="si"${off ? ' disabled' : ''}>Guardar</button></div></div>`, { etiqueta: 'Campaña', cambios: () => JSON.stringify(ed) !== JSON.stringify(o1) });
    h.addEventListener('input', e => { const t = e.target; if (t.dataset && t.dataset.cn) ed[t.dataset.cn] = t.value; });
    h.addEventListener('click', e => { if (!h.isConnected || !h.classList.contains('on')) return; const a = e.target.closest('[data-cn-a]'); if (!a || a.disabled) return; if (a.dataset.cnA === 'no') return pedirCerrar(h);
      const ops = [];
      for (const f of ['nombre', 'objetivo']) { const x = f === 'nombre' ? ed[f].replace(/\s*\n\s*/g, ' ').trim() : ed[f].trim(); if (x === o1[f]) continue; const m = MV().cmpDatoRevisar ? MV().cmpDatoRevisar(v.id, { k: f, v: x }) : ''; if (m) { const p = h.querySelector('[data-cn-err]'); p.hidden = false; p.textContent = errorTexto(m); return; } ops.push({ slot: v.id, campo: 'cmpDato', valor: { k: f, v: x }, visto: o0[f], nombre: v.nombre }); }
      con(a, () => { cerrarHojas(true); if (ops.length) guardar(ops); }); });
  };
  // its leads got: the figure, typed or with − and +; its goal, on the Mac
  C.cmpleads = async () => {
    const v = L.cmp, r0 = RUTA; if (!v || v.fuera) return;
    const d = await cmpEditar(); if (RUTA !== r0) return; if (!d) return aviso('No se pudo leer la campaña.', { error: true });
    const off = sinRed(), real0 = Number.isInteger(d.leads.real) ? d.leads.real : null; let n = real0 ?? 0;
    const pe = cmpCurso(v.id, 'cmpDato', o => o.k === 'leads'); if (pe && Number.isInteger(pe.valor.v)) n = pe.valor.v;
    const n1 = n, de = d.leads.meta != null ? `de <span class="num">${esc(miles(d.leads.meta))}</span> · la meta se cambia en el escritorio` : 'La meta se pone en el escritorio.';
    const h = hoja(`<h2>Leads conseguidos</h2><p class="ex">${esc(v.nombre)}</p><div class="mv-cxl"><button type="button" class="ib" data-cl="-1" aria-label="Uno menos"${off ? ' disabled' : ''}>${ic('menos', 2)}</button><input type="text" inputmode="numeric" pattern="[0-9]*" class="num" data-cl-n value="${n}" aria-label="Leads conseguidos" maxlength="8" autocomplete="off"${off ? ' disabled' : ''}><button type="button" class="ib" data-cl="1" aria-label="Uno más"${off ? ' disabled' : ''}>${ic('mas', 2)}</button></div><p class="ex mv-cxld">${de}</p><p class="resp-err" data-cl-err role="alert" hidden></p><div class="pie"><div class="botones"><button type="button" class="btn sua" data-cl-a="no">Cancelar</button><button type="button" class="btn pri" data-cl-a="si"${off ? ' disabled' : ''}>Guardar</button></div></div>`, { etiqueta: 'Leads conseguidos', cambios: () => leer() !== n1 });
    const inN = h.querySelector('[data-cl-n]'), leer = () => { const t = String(inN.value || '').trim(); return /^\d+$/.test(t) ? +t : t === '' ? null : NaN; };
    h.addEventListener('click', e => { if (!h.isConnected || !h.classList.contains('on')) return;
      const b = e.target.closest('[data-cl]'); if (b && !b.disabled) { const x = leer(); inN.value = String(Math.max(0, (Number.isInteger(x) ? x : 0) + (+b.dataset.cl))); return; }
      const a = e.target.closest('[data-cl-a]'); if (!a || a.disabled) return; if (a.dataset.clA === 'no') return pedirCerrar(h);
      const x = leer(), m = MV().cmpDatoRevisar ? MV().cmpDatoRevisar(v.id, { k: 'leads', v: Number.isNaN(x) ? 'x' : x }) : ''; if (m) { const p = h.querySelector('[data-cl-err]'); p.hidden = false; p.textContent = errorTexto(m); return; }
      con(a, () => { cerrarHojas(true); if (x !== n1) guardar({ slot: v.id, campo: 'cmpDato', valor: { k: 'leads', v: x }, visto: real0, nombre: v.nombre }); }); });   // untouched, nothing (an empty figure never becomes 0)
  };
  // «+ Nuevo» de un esporádico (D-386): una tarea o una nota suya, como «Nueva tarea» de Tareas (la misma operación, con su cliente)
  C.espnuevo = () => {
    const v = L.esp; if (!v || v.falta || sinRed()) return;
    const op = (k, i, t) => `<button type="button" class="estado-op" data-en="${k}"><span class="mv-ico">${ic(i)}</span><span style="flex:1">${t}</span></button>`;   // its icon in its box (D-428: without it, the SVG filled the row)
    const h = hoja(`<h2>Nuevo</h2><p class="ex">${esc(v.nombre)}</p><div class="estados">${op('tarea', 'tareas', 'Tarea')}${op('nota', 'nota', 'Nota')}${op('sesion', 'claqueta', 'Sesión')}${op('reunion', 'gente', 'Reunión')}</div><div class="pie"><div class="botones"><button type="button" class="btn sua ancho" data-en="no">Cancelar</button></div></div>`, { etiqueta: 'Nuevo' });
    h.addEventListener('click', e => { if (!h.isConnected || !h.classList.contains('on')) return; const b = e.target.closest('[data-en]'); if (!b) return; if (b.dataset.en === 'no') return cerrarHojas();
      if (b.dataset.en === 'sesion' || b.dataset.en === 'reunion') return hojaCita(b.dataset.en === 'reunion', v.id, true);   // D-425
      const tipo = b.dataset.en === 'nota' ? 'nota' : 'tarea', cli = v.id;
      hojaCampo(tipo === 'nota' ? 'Nueva nota' : 'Nueva tarea', '', tipo === 'nota', t => { const txt = String(t || '').trim(); if (!txt) return tipo === 'nota' ? 'Escribe la nota.' : 'Una tarea necesita un texto.'; cerrarHojas(true);
        guardar({ campo: 'tareaNueva', valor: { id: M.personal.nuevoId(tipo), txt, tipo, cliente: cli }, nombre: txt.split('\n')[0] }); return ''; }, v.nombre); });
  };
  // ---------- una sesión o una reunión nueva (D-425): su nombre, su tipo, su día y su hora, de su cliente; la crea el núcleo (sesiones.js), con
  // su plantilla y oculta al cliente, como la nueva del Mac; su id va en la operación (un doble toque, una). pre: lo de la barra (su nombre y
  // su fecha) y alCrear, que la vacía (D-580). Con fecha, su fila «Aviso» (D-581), como la de su página: se guarda al crearla, detrás ----------
  function hojaCita(reu, cli0, fijo, pre) {
    pre = pre || {};
    const clases = (M.sesiones && M.sesiones.movil && M.sesiones.movil.clases ? M.sesiones.movil.clases() : []).filter(c => c.k !== 'reunion');
    const ed = { txt: (pre.txt || '').slice(0, 120), clase: reu ? 'reunion' : ((clases.find(c => c.k === 'fotovideo') || clases[0] || { k: 'fotovideo' }).k), fecha: pre.fecha || '', hora: '', cliente: cli0 || '' }, e0 = JSON.stringify(ed);
    const id = M.sesiones.movil.nuevoId(), avNueva = () => (hayAv() ? avDentro({ ref: 'tar|' + id, tipo: 'ses', como: reu ? 'Como las reuniones' : 'Como las sesiones' }) : null);
    let avC = avNueva();
    const avFecha = () => (ed.fecha ? (ed.hora ? X().madridISO(ed.fecha, ed.hora) : ed.fecha) : '');
    const T = reu ? 'Nueva reunión' : 'Nueva sesión', esp = M.personal._p && M.personal._p.esps ? M.personal._p.esps() : [];
    let abre = '', mes = (ed.fecha || hoy()).slice(0, 7), hh = '10', mm = '00', err = '';
    const fila = (k, t, val) => `<button type="button" class="campo" data-ct-abre="${k}" aria-expanded="${abre === k}"><span class="k">${t}</span><span class="v">${val}</span><span class="chev">${ic(abre === k ? 'arriba' : 'abajo')}</span></button>`;
    const RC = ruedaCli({ primera: 'Elige', esp, alMover: v => { if (v === ed.cliente) return; ed.cliente = v; const q = h.querySelector('[data-ct-abre="cliente"] .v'), x = h.querySelector('.ex'); if (q) q.innerHTML = RC.fila(v); if (x) x.textContent = bajoT(); } });
    const bajoT = () => (ed.cliente ? RC.nombre(ed.cliente) : 'Elige su cliente'), leerCli = () => { const v = RC.leer(); if (v != null) ed.cliente = v; };   // lo que se ve, aunque siga en marcha (D-800)
    const pinta = () => `<h2>${T}</h2><p class="ex">${esc(bajoT())}</p>`
      + `<input type="text" data-ct="txt" value="${esc(ed.txt)}" placeholder="${reu ? 'Nombre · ej.: Reunión de arranque' : 'Nombre · ej.: Sesión de pistas'}" aria-label="Nombre" maxlength="120" enterkeyhint="done" autocomplete="off">`
      + (reu ? '' : `<span class="lbl">Tipo</span><div class="mv-cxch" role="group" aria-label="Tipo">${clases.map(c => `<button type="button" class="chip solo${ed.clase === c.k ? ' on' : ''}" data-ct-clase="${c.k}" aria-pressed="${ed.clase === c.k}">${esc(c.t)}</button>`).join('')}</div>`)
      + `<div class="grupo mv-cxg">${fila('fecha', 'Fecha', ed.fecha ? esc(cap1(DS[dow(ed.fecha)]) + ' ' + corto(ed.fecha)) : 'Sin fecha')}${abre === 'fecha' ? `<div class="mv-desp">${calendarioHTML(ed.fecha, mes, null, { pie: `<button type="button" class="lnk" data-ct-dia=""${ed.fecha ? '' : ' disabled'}>Sin fecha</button><button type="button" class="lnk" data-ct-dia="${hoy()}">Hoy</button>` })}</div>` : ''}`
      + (ed.fecha ? fila('hora', 'Hora', ed.hora ? `<span class="num">${esc(ed.hora)}</span>` : 'Sin hora') + (abre === 'hora' ? `<div class="mv-desp"><div class="ruedas"><span class="banda"></span>${ruedaHTML('h', HORAS, hh)}<b class="dos">:</b>${ruedaHTML('m', MINS, mm)}</div><button type="button" class="lnk" data-ct-sinhora style="margin:4px auto 0;display:flex">Sin hora</button></div>` : '') : '')
      + (ed.fecha && avC && !M.avisos.paso(avFecha()) ? `<button type="button" class="campo" data-ct-abre="aviso" aria-expanded="${abre === 'aviso'}"><span class="k">Aviso</span><span class="v dos">${avC.dos(avFecha())}</span><span class="chev">${ic(abre === 'aviso' ? 'arriba' : 'abajo')}</span></button>${abre === 'aviso' ? avC.html(avFecha(), sinRed()) : ''}` : '')
      + (fijo ? '' : fila('cliente', 'Cliente', RC.fila(ed.cliente)) + (abre === 'cliente' ? `<div class="mv-desp mv-rcd">${RC.html}</div>` : ''))
      + `</div>${err ? `<p class="resp-err" role="alert" style="margin:10px 0 0">${esc(err)}</p>` : ''}<div class="pie"><div class="botones"><button type="button" class="btn sua" data-ct-a="no">Cancelar</button><button type="button" class="btn pri" data-ct-a="si">Crear</button></div></div>`;
    const h = hoja(pinta(), { etiqueta: T, cambios: () => { leerCli(); return JSON.stringify(ed) !== e0 || !!(avC && avC.cambia()); } });
    const armar = () => { h.querySelectorAll('.mv-desp .ruedas [data-rueda]').forEach(rr => { if (rr.closest('.mv-av-in')) return; armarRueda(rr, x => { if (rr.dataset.rueda === 'h') hh = x; else mm = x; ed.hora = `${hh}:${mm}`; const q = h.querySelector('[data-ct-abre="hora"] .v'); if (q) q.innerHTML = `<span class="num">${esc(ed.hora)}</span>`; }); }); if (avC) avEdArmar(avC.st, h); RC.armar(h, ed.cliente); };
    // la hora que se ve, aunque la rueda siga en marcha: al empezar cada toque y nunca al redibujar («Sin hora» la vacía con las ruedas aún puestas, D-799)
    const leerHora = () => { if (abre !== 'hora') return; const [rh, rm] = ['h', 'm'].map(k => h.querySelector(`.mv-desp .ruedas [data-rueda="${k}"]`)); if (rh && rm) { hh = rh.getAttribute('aria-valuetext'); mm = rm.getAttribute('aria-valuetext'); ed.hora = `${hh}:${mm}`; } };
    const repinta = () => { leerCli(); const y = h.scrollTop; h.innerHTML = '<div class="asa" aria-hidden="true"></div>' + pinta(); armar(); h.scrollTop = y; };
    h.addEventListener('input', e => { if (avC) avEdInput(e, avC.st, h, avFecha()); if (e.target.dataset && e.target.dataset.ct) ed.txt = e.target.value; });
    h.addEventListener('click', e => {
      if (!h.isConnected || !h.classList.contains('on')) return;
      const t = e.target, q = sel => { const b = t.closest(sel); return b && !b.disabled ? b : null; };
      if (t.closest('.mv-rcli')) return;   // un nombre tocado: la rueda va sola hasta él
      leerHora(); leerCli();
      if (avC && abre === 'aviso' && avC.clic(t, h)) return repinta();   // su aviso, desplegado (D-581)
      const ab = q('[data-ct-abre]'); if (ab) { const k = ab.dataset.ctAbre; abre = abre === k ? '' : k; if (k === 'hora' && abre && !ed.hora) ed.hora = `${hh}:${mm}`; repinta(); if (abre === 'cliente') RC.traer(h); return; }
      const d = q('[data-dia]'); if (d) { ed.fecha = d.dataset.dia; abre = ''; return repinta(); }
      const dd = t.closest('[data-ct-dia]'); if (dd && !dd.disabled) { ed.fecha = dd.dataset.ctDia; if (!ed.fecha) { ed.hora = ''; avC = avNueva(); } abre = ''; return repinta(); }   // sin fecha no hay cuándo avisar: lo elegido se va
      const c = q('[data-cal]'); if (c) { mes = c.dataset.cal; return repinta(); }
      if (q('[data-ct-sinhora]')) { ed.hora = ''; abre = ''; return repinta(); }
      const cl = q('[data-ct-clase]'); if (cl) { ed.clase = cl.dataset.ctClase; return repinta(); }
      const a = q('[data-ct-a]'); if (!a) return;
      if (a.dataset.ctA === 'no') return pedirCerrar(h);
      if (!ed.cliente) { err = 'Elige su cliente.'; abre = 'cliente'; repinta(); return RC.traer(h); }
      const avVivo = avC && ed.fecha && !M.avisos.paso(avFecha());   // en lo que ya pasó no hay fila «Aviso», ni lo que tuviera mal
      if (avVivo) { avEdRuedas(avC.st, h); const m = avC.mal(); if (m) { abre = 'aviso'; avC.st.err = m; return repinta(); } }
      const txt = ed.txt.replace(/\s*\n\s*/g, ' ').trim(), nombre = txt || (reu ? 'Reunión' : 'Sesión'), opC = nuevoOp();
      const donde = pre.donde ? pre.donde(ed.fecha, ed.cliente) : '';   // desde la barra: dónde queda, si no se verá donde estás (D-580)
      const ops = [{ id: opC, campo: 'citaNueva', valor: { id, txt, clase: ed.clase, ...(ed.fecha ? { fecha: ed.fecha } : {}), ...(ed.fecha && ed.hora ? { hora: ed.hora } : {}), cliente: ed.cliente }, nombre, ...(donde ? { okTexto: donde } : {}) }];
      const avOp = avVivo ? avC.op(nombre) : null; if (avOp) ops.push({ ...avOp, tras: opC });   // su aviso, detrás y atado a ella
      con(a, () => { cerrarHojas(true); if (pre.alCrear) pre.alCrear(); guardar(ops); });
    });
  }
  // ---------- los cobros de un cliente (D-424): sus facturas sin cobrar con «Marcar cobrada» y «Deshacer»; lo demás, en el escritorio ----------
  C.cobros = b => {
    const cid = b.dataset.c; if (!cid) return aviso('Las facturas y los acuerdos se abren en el escritorio.');
    const C0 = X().cob, l = C0 && C0.porCobrar ? C0.porCobrar(cid) : [], off = sinRed(), uno = l.length === 1, nombre = nombreCli(cid);
    const pe = f => !!enCurso(null, f.id, 'cobCobrada') || !!enCurso(null, f.id, 'cobVence');
    // its due day being saved (D-509): already the new one, with its state of then from the core
    const fv = f => { const o = enCurso(null, f.id, 'cobVence'), r = o && C0.get(f.id); if (!r) return f; const ve = (o.valor || {}).vence || f.vence, e = C0.estado({ ...r, vence: ve }, hoy()); return { ...f, vence: ve, estado: e.k, estadoTxt: e.k === 'retrasada' ? `retrasada ${e.dias} ${e.dias === 1 ? 'día' : 'días'}` : e.k === 'pendiente' ? 'pendiente' : f.estadoTxt }; };
    // su aviso (D-475): de una factura que vence; se abre su hoja y, al cerrarla, vuelven sus cobros
    const avCb = f => { if (!hayAv() || !f.vence || f.estado === 'sinemitir' || M.avisos.paso(f.vence)) return ''; const ref = 'cob|' + f.id, ape = avPropioVer(ref).pend; AV_CTX.set(ref, { ref, tipo: 'cob', nombre: f.nombre + (f.factura ? ' · ' + f.factura : ''), fecha: f.vence, fechaTxt: 'vence el ' + corto(f.vence) }); return `<button type="button" class="mv-av-cb" data-cb-av="${esc(ref)}"${off || ape ? ' disabled' : ''}${ape ? ' aria-busy="true"' : ''}>${icAviso(avCorto(ref, 'cob'))}<span><span class="k">Aviso · </span>${esc(avCorto(ref, 'cob'))}</span>${ape ? GIRA : ''}</button>`; };
    const fac = f0 => { const f = fv(f0); return `<div class="mv-cbf"><span class="t1">${esc(f.nombre)}${f.factura ? ` · <span class="num">${esc(f.factura)}</span>` : ''}${pe(f) ? ' ' + GIRA : ''}</span><span class="t2"><span class="num">${esc(f.importe)}</span> · <span class="${f.estado === 'retrasada' ? 'roja' : f.estado === 'pendiente' ? 'acc' : ''}">${esc(f.estadoTxt)}</span>${f.vence && f.estado !== 'sinemitir' ? ` · ${f.estado === 'retrasada' ? 'vencía' : 'vence'} el ${esc(corto(f.vence))}` : ''}</span>${avCb(f)}${f.estado === 'sinemitir' && uno ? '' : `<span class="mv-cbl${uno || f.estado === 'sinemitir' ? '' : ' tres'}">${f.estado === 'sinemitir' ? '' : `<button type="button" class="lnk mv-cbm" data-cb-f="${esc(f.id)}"${off || pe(f) ? ' disabled' : ''}>Cambiar fecha</button>`}${uno ? '' : `<button type="button" class="lnk mv-cbm" data-cb="${esc(f.id)}"${off || pe(f) ? ' disabled' : ''}>Marcar cobrada</button><button type="button" class="lnk mv-cbm" data-cb-e="${esc(f.id)}" aria-label="Cobrada en efectivo"${off || pe(f) ? ' disabled' : ''}>Efectivo</button>`}</span>`}</div>` };
    const h = hoja(`<h2>${esc(nombre)}</h2><p class="ex">Cobros</p>${l.length ? l.map(fac).join('') : '<p class="ex">Nada por cobrar.</p>'}<p class="ex" style="margin:12px 0 0">Lo demás de los cobros (emitir, IVA, acuerdos), en el escritorio.</p>`
      + `<div class="pie"><div class="botones${uno ? ' cobro' : ''}"${uno ? '' : ' style="grid-template-columns:1fr"'}><button type="button" class="btn sua" data-cb-a="no">Cerrar</button>${uno ? `<button type="button" class="btn sua" data-cb-e="${esc(l[0].id)}" aria-label="Cobrada en efectivo"${off || pe(l[0]) ? ' disabled' : ''}>Efectivo</button><button type="button" class="btn pri" data-cb="${esc(l[0].id)}"${off || pe(l[0]) ? ' disabled' : ''}>Marcar cobrada</button>` : ''}</div></div>`, { etiqueta: 'Cobros de ' + nombre });
    h.addEventListener('click', async e => {
      if (!h.isConnected || !h.classList.contains('on')) return; if (e.target.closest('[data-cb-a]')) return cerrarHojas();
      const av = e.target.closest('[data-cb-av]'); if (av && !av.disabled) { const c = AV_CTX.get(av.dataset.cbAv); if (c) hojaAviso(c, { de: av, alCerrar: () => setTimeout(() => { if (!capas.querySelector('.hoja.on:not([data-permanente])')) C.cobros({ dataset: { c: cid } }); }, 0) }); return; }   // D-475
      const cf = e.target.closest('[data-cb-f]'); if (cf) { if (cf.disabled) return; const r = C0.get(cf.dataset.cbF); cerrarHojas(true); if (!r) return aviso(ERR['no existe']); return cobVenceHoja(r, sigueAqui()); }   // its due day (D-509)
      const m = e.target.closest('[data-cb],[data-cb-e]'); if (!m || m.disabled) return; const f = l.find(x => x.id === (m.dataset.cb || m.dataset.cbE)); if (!f) return;
      con(m, c => { cerrarHojas(true); cobMarcar(f, nombre, !!m.dataset.cbE, c); });
    });
  };
  // an invoice paid today (D-424), with «Deshacer»: the same for its sheet «Cobros» and for its row slid in Hoy (D-505), there by
  // transfer. In cash (D-735), both fields at once; «Deshacer» leaves them as they were, also after «Usar lo mío» over what another
  // device had (its day and how it was paid)
  async function cobMarcar(f, nombre, efectivo, c) {   // c: el visto de su hoja (con): su aviso sale cuando se va
    // it was drawn unpaid: what this iPhone wrote there before no longer excuses a conflict (the Mac undid it, and what the Mac puts after
    // is the Mac's, read here already or not, D-757). One still being written notes itself again when it ends
    ESCRITOS.delete(campoDe({ slot: f.id, campo: 'cobCobrada' }));
    const id = nuevoOp(), valor = { cobrada: hoy(), ...(efectivo ? { efectivo: true } : {}) }, de = { slot: f.id, nombre, etq: f.nombre };
    if (await guardar({ ...de, id, campo: efectivo ? 'cobEfectivo' : 'cobCobrada', valor, visto: { cobrada: '' } }, { estricto: true })) {
      const antes = ANTES.get(id) || { cobrada: '' };
      X().trasVisto(c, () => aviso(`Factura de ${nombre} cobrada${efectivo ? ' en efectivo' : ''}.`, { ok: true, ms: 6000, accion: 'Deshacer', alAccion: () => guardar({ ...de, campo: efectivo || antes.efectivo ? 'cobEfectivo' : 'cobCobrada', valor: antes, visto: valor }) }));
    }
  }
  // a delivery of «Solo contenido» delivered, or back (D-426): its box; marked, «Deshacer»
  C.enthecha = async b => {
    const v = L.cli; if (!v) return; const r = [...v.pendientes, ...v.entregadas.flatMap(g => g.l)].find(x => x.id === b.dataset.id); if (!r) return;
    return entMarcar(r, v.nombre);
  };
  // the same for its box and for its row slid in Hoy (D-505): delivered today, or back, with «Deshacer»
  async function entMarcar(r, nombre) {
    const on = r.estado === 'entregada', d = hoy(), etq = r.que || 'Entrega';
    const antes = r.entregada || '', ahora = on ? '' : d;   // unmarked by mistake, «Deshacer» gives back its real day (D-426)
    if (await guardar({ slot: r.id, campo: 'entHecha', valor: { entregada: ahora }, visto: { entregada: antes }, nombre, etq }, { estricto: true }))
      aviso((on ? 'Sin entregar · ' : 'Entregada · ') + etq, { ok: true, ms: 6000, accion: 'Deshacer', alAccion: () => guardar({ slot: r.id, campo: 'entHecha', valor: { entregada: antes }, visto: { entregada: ahora }, nombre, etq }) });
  }
  // a delivery or an invoice slid in Hoy (D-505): its row goes and folds, and then its function; in Hoy there are only those gone past
  // without delivering or paying, and the core compares with what was seen (if it changed on another device, it asks)
  const hoyR = (tipo, id) => { const x = L.hoy && (L.hoy.items || []).find(y => y.tipo === tipo && y.r && y.r.id === id); return x ? x.r : null; };
  async function dzHoyR(b, tipo, fn) { const r = hoyR(tipo, b.dataset.id), w = b.closest('.mv-dzw'); if (w && w.classList.contains('dz-sale')) return; if (!r) { dzCerrar(true); return; } await dzSalir(w); return fn(r); }
  C.dzenthecha = b => dzHoyR(b, 'entrega', r => entMarcar({ ...r, estado: 'pasada' }, nombreCli(r.cliente)));
  C.dzcobrado = b => dzHoyR(b, 'cobro', r => cobMarcar({ id: r.id, nombre: X().cob.nombre(r, hoy()) }, nombreCli(r.cliente)));
  // ---------- lot 3b (D-509): a delivery's deadline and eliminating it, an invoice's due day and an agreement's date to renegotiate ----------
  // Each «Fecha» reads first what the core has now (the «visto» of its operation, D-503: never a sheet over an old value) and opens one
  // sheet without hours, the calendar of «Fecha y hora» with the name of the Mac's field; what is chosen goes as its operation. «Eliminar»
  // of a delivery and «Hecho» of an agreement or a campaign's deliverable leave with «Deshacer», as a task's (D-388)
  function hojaDia(o) {   // o: {titulo, voz (its name for VoiceOver), ex, dia, sinFecha (its «Sin fecha»), mal(d) (the core's rule, said before closing), alGuardar(d)}
    let dia = o.dia || '', mes = (o.dia || hoy()).slice(0, 7);
    const pinta = () => `<h2>${esc(o.titulo)}</h2><p class="ex">${esc(o.ex)}</p>${calendarioHTML(dia, mes, null, o.sinFecha ? { pie: `<button type="button" class="lnk" data-a2="sinfecha"${o.dia ? '' : ' disabled'}>Sin fecha</button>` } : {})}<div class="pie"><div class="botones"><button type="button" class="btn sua" data-a2="cancelar">Cancelar</button><button type="button" class="btn pri" data-a2="guardar">Guardar</button></div></div>`;
    const h = hoja(pinta(), { etiqueta: o.voz || o.titulo });
    const repinta = () => { const y = h.scrollTop; h.innerHTML = '<div class="asa" aria-hidden="true"></div>' + pinta(); h.scrollTop = y; };
    h.addEventListener('click', e => { if (!h.isConnected || !h.classList.contains('on')) return;
      const d = e.target.closest('[data-dia]'); if (d && !d.disabled) { dia = d.dataset.dia; return repinta(); }
      const c = e.target.closest('[data-cal]'); if (c && !c.disabled) { mes = c.dataset.cal; return repinta(); }
      const b = e.target.closest('[data-a2]'); if (!b || b.disabled) return;
      if (b.dataset.a2 === 'cancelar') return cerrarHojas();
      const v = b.dataset.a2 === 'sinfecha' ? '' : dia;
      const ya = f => (b.dataset.a2 === 'guardar' ? con(b, f) : f());   // «Sin fecha» no lleva visto
      if (b.dataset.a2 === 'guardar' && !v) return cerrarHojas();   // nothing chosen (it had no date): nothing to save
      if (v === (o.dia || '')) return ya(() => cerrarHojas());
      const mal = o.mal ? o.mal(v) : ''; if (mal) return aviso(errorTexto(mal), { error: true });
      ya(() => { cerrarHojas(true); if (sinRed()) return aviso(noRed(), { error: true }); o.alGuardar(v); });
    });
    return h;
  }
  // from another sheet (D-509, review): while reading, the screen must stay the one it was opened on, with no other sheet open
  const sigueAqui = () => { const h0 = location.hash; return () => location.hash === h0 && !capas.querySelector('.hoja.on:not([data-permanente])'); };
  // what the core has of it now, read before opening (its operation's «visto»); gone or unread, said and nothing opens
  async function dzLee(slot, campo, sigue) {
    const r = await MV().valor({ slot, campo }).catch(() => ({ error: 'no se pudo leer' }));
    if (sigue && !sigue()) return null;
    if (!r || r.error) { aviso(errorTexto(r && r.error), { error: true }); if (r && r.error === 'no existe') releer(); return null; }
    if (sinRed()) { aviso(noRed(), { error: true }); return null; }
    return r.v;
  }
  // a delivery: «Fecha» (its deadline, «Fecha límite» on the Mac) and «Eliminar» (its tombstone, as «Borrar entrega»), with «Deshacer»
  // from Hoy, or from its client's page (whose rows don't carry their client: the page's)
  const deQuien = (que, nombre) => `${que}\u00a0· ${String(nombre).replace(/ /g, '\u00a0')}`;   // «<what> · <client>», the client in one piece
  const entDe = id => { const h = hoyR('entrega', id); if (h) return h; const v = L.cli, x = v && !v.falta ? [...v.pendientes, ...v.entregadas.flatMap(g => g.l)].find(y => y.id === id) : null; return x ? { ...x, cliente: v.client } : null; };
  async function entFechaHoja(r, sigue) {
    const v = await dzLee(r.id, 'entFecha', sigue); if (!v) return;
    const nombre = nombreCli(r.cliente), que = r.que || 'Entrega';
    hojaDia({ titulo: 'Fecha límite', voz: 'Fecha límite de la entrega', ex: deQuien(que, nombre), dia: v.fecha, alGuardar: d => guardar({ slot: r.id, campo: 'entFecha', valor: { fecha: d }, visto: { fecha: v.fecha }, nombre, etq: que }) });
  }
  async function entEliminar(r0, w) {
    // its record as the core has it now (review: what was drawn may be older), for its «Deshacer»; gone already, said and read again
    if (w) { if (w.classList.contains('dz-sale')) return; w.classList.add('dz-sale'); }   // already leaving: a second tap does nothing
    let r = null, mal = false; try { await X().ent.leer(true); const x = X().ent.get(r0.id); r = x && !x.borrado ? x : null; } catch (e) { mal = true; }
    if (!r) { if (w) w.classList.remove('dz-sale'); dzCerrar(true); if (mal) return aviso(errorTexto('no se pudo leer'), { error: true }); aviso(ERR['no existe']); return releer(); }
    if (w && !w.isConnected) { w = dzDe('ent:' + r.id); if (w) w.classList.add('dz-sale'); }   // drawn again while reading: its row of now (second round)
    const nombre = nombreCli(r.cliente), que = r.que || 'Entrega', rec = { id: r.id, cliente: r.cliente, fecha: r.fecha, que: r.que || '', cuanto: r.cuanto || '', enlace: r.enlace || '', entregada: r.entregada || '' };
    if (w) await dzSalir(w);
    if (await guardar({ slot: r.id, campo: 'entEliminar', valor: {}, visto: { existe: true }, nombre, etq: que }, { estricto: true }))
      aviso('Eliminada · ' + que, { ok: true, ms: 6000, accion: 'Deshacer', alAccion: () => guardar({ slot: r.id, campo: 'entDevolver', valor: { rec }, visto: { existe: false }, nombre, etq: que }) });
  }
  C.dzentfecha = b => dzAbre(b, async sigue => { const r = entDe(b.dataset.id); if (!r) { if (sigue()) aviso(ERR['no existe']); return releer(); } return entFechaHoja(r, sigue); });
  C.dzentelim = b => { const r = entDe(b.dataset.id), w = b.closest('.mv-dzw'); if (w && w.classList.contains('dz-sale')) return; if (!r) { dzCerrar(true); return; } if (sinRed()) { dzCerrar(true); return aviso(noRed(), { error: true }); } return entEliminar(r, w); };
  // tapped without sliding, on its client's page: its sheet with the same buttons (D-509); the rest of it, on the desktop
  C.enthoja = b => {
    const r = entDe(b.dataset.id); if (!r) return;
    const que = r.que || 'Entrega sin título', e = X().ent.estado(r, hoy()), off = sinRed() || !!enCurso(null, r.id, 'entFecha') || !!enCurso(null, r.id, 'entHecha');
    const est = e === 'entregada' ? 'entregada el ' + corto(r.entregada) : e === 'pasada' ? 'sin entregar · ' + corto(r.fecha) : 'antes del ' + corto(r.fecha);
    const h = hoja(`<h2>${esc(que)}</h2><p class="ex">${esc([nombreCli(r.cliente), r.cuanto, est].filter(Boolean).join(' · '))}</p><p class="ex" style="margin:12px 0 0">Lo demás de la entrega (qué, cuánto, su enlace), en el escritorio.</p><div class="pie"><div class="botones"><button type="button" class="btn sua" data-en="elim"${off ? ' disabled' : ''}>Eliminar</button><button type="button" class="btn pri" data-en="fecha"${off ? ' disabled' : ''}>Cambiar fecha</button></div></div>`, { etiqueta: 'Entrega' });
    h.addEventListener('click', ev => { if (!h.isConnected || !h.classList.contains('on')) return; const t = ev.target.closest('[data-en]'); if (!t || t.disabled) return;
      cerrarHojas(true); if (t.dataset.en === 'fecha') return entFechaHoja(r, sigueAqui()); return entEliminar(r, dzDe('ent:' + r.id)); });
  };
  // an invoice: «Fecha», its due day («Vence»): never before it was issued, the core's rule (the Mac's too)
  async function cobVenceHoja(r, sigue) {
    const v = await dzLee(r.id, 'cobVence', sigue); if (!v) return;
    const C0 = X().cob, nombre = nombreCli(r.cliente), nf = r.factura ? 'Factura ' + r.factura : C0.nombre(r, hoy());
    hojaDia({ titulo: 'Vence', voz: 'Fecha en que vence la factura', ex: deQuien(nf, nombre), dia: v.vence, mal: d => C0.venceMal(C0.get(r.id) || r, d), alGuardar: d => guardar({ slot: r.id, campo: 'cobVence', valor: { vence: d }, visto: { vence: v.vence }, nombre, etq: nf }) });
  }
  C.dzcobvence = b => dzAbre(b, async sigue => { const r = hoyR('cobro', b.dataset.id) || X().cob.get(b.dataset.id); if (!r) { if (sigue()) aviso(ERR['no existe']); return releer(); } return cobVenceHoja(r, sigue); });
  // an agreement: «Fecha» («Renegociar el», with «Sin fecha») and «Hecho» (renegotiated: its date goes), with «Deshacer»
  async function acuFechaHoja(id, cli, sigue) {
    const v = await dzLee(id, 'acuRenegociar', sigue); if (!v) return;
    const nombre = nombreCli(cli);
    hojaDia({ titulo: 'Renegociar el', voz: 'Fecha para renegociar el acuerdo', ex: 'Acuerdo de ' + nombre, dia: v.renegociar, sinFecha: true, alGuardar: d => guardar({ slot: id, campo: 'acuRenegociar', valor: { renegociar: d }, visto: { renegociar: v.renegociar }, nombre, etq: 'Acuerdo' }) });
  }
  async function acuHecho(id, cli, w, sigue, c) {   // c: el visto de su hoja (con), que espera a que se lea su fecha
    const v = await dzLee(id, 'acuRenegociar', sigue); if (c && (!v || !v.renegociar)) c.quitar(); if (!v) return;   // its date as the core has it now (review: never the one drawn)
    if (!v.renegociar) { dzCerrar(true); aviso('Ya estaba hecho.'); return releer(); }   // done already (another device): nothing to undo
    DZ.lee = 0;   // read: the other rows' buttons are free while it saves (second round)
    // its next date, from the core (D-537): the end of its next paid period; none, '' (as before)
    const C0 = X().cob, a = (C0.acuerdos(cli) || []).find(x => x.id === id), sig = a ? C0.renegSig({ ...a, renegociar: v.renegociar }, hoy()) : '';
    const nombre = nombreCli(cli), antes = v.renegociar;
    if (w) { if ((!c || !c.viva()) && saleDeHoy({ campo: 'acuRenegociar', valor: { renegociar: sig } })) await dzSalir(w); else dzCerrar(true); }   // a next date still in its notice: the row stays (revisión); with its tick being drawn, one thing moves
    const va = guardar({ slot: id, campo: 'acuRenegociar', valor: { renegociar: sig }, visto: { renegociar: antes }, nombre, etq: 'Acuerdo' }, { estricto: true }); if (c) c.ya('larga');
    if (await va)
      X().trasVisto(c, () => aviso(`Renegociado · Acuerdo de ${nombre}${sig ? ' · ahora el ' + corto(sig) : ''}`, { ok: true, ms: 6000, accion: 'Deshacer', alAccion: () => guardar({ slot: id, campo: 'acuRenegociar', valor: { renegociar: antes }, visto: { renegociar: sig }, nombre, etq: 'Acuerdo' }) }));
  }
  const acuDeHoy = id => { const x = L.hoy && (L.hoy.items || []).find(y => y.tipo === 'acuerdo' && y.a && y.a.id === id); return x ? x.a : null; };
  C.dzacufecha = b => dzAbre(b, sigue => acuFechaHoja(b.dataset.id, b.dataset.c, sigue));
  C.dzacuhecho = b => { const w = b.closest('.mv-dzw'); if (w && w.classList.contains('dz-sale')) return; return dzAbre(b, sigue => acuHecho(b.dataset.id, b.dataset.c, w, sigue)); };
  // tapped without sliding: its sheet with the same buttons (D-509); the rest of the agreement, on the desktop
  C.acuerdo = b => {
    const a = acuDeHoy(b.dataset.id); if (!a) return aviso('Los acuerdos se cambian en el escritorio.');
    // its date of now: the one saved and not yet read again, if any, as its row (second round)
    const x = L.hoy.items.find(y => y.tipo === 'acuerdo' && y.a === a), ro = hoyCtx().op(null, b.dataset.id, 'acuRenegociar'), nd = ro ? (ro.valor || {}).renegociar || '' : a.renegociar;
    if (!nd) return;   // done meanwhile: Hoy is read again
    const rel = M.personal._p && M.personal._p.acuerdoCuando ? M.personal._p.acuerdoCuando({ ...x, a: { ...a, renegociar: nd }, dia: nd, n: X().cob.difDias(hoy(), nd) }).split(' · ')[0] : '', cu = [rel, corto(nd)].filter(Boolean).join(' · '), nombre = nombreCli(b.dataset.c), off = sinRed() || !!enCurso(null, b.dataset.id, 'acuRenegociar');   // its date being saved: off, as its row (review)
    const h = hoja(`<h2>Renegociar el acuerdo</h2><p class="ex">${esc(nombre)} · ${esc(cu)}</p><p class="ex" style="margin:12px 0 0">Lo demás del acuerdo (importe, duración, «Termina en»), en el escritorio.</p><div class="pie"><div class="botones"><button type="button" class="btn sua" data-ac="fecha"${off ? ' disabled' : ''}>Cambiar fecha</button><button type="button" class="btn pri" data-ac="hecho"${off ? ' disabled' : ''}>Ya está hecho</button></div></div>`, { etiqueta: 'Renegociar el acuerdo' });
    h.addEventListener('click', e => { if (!h.isConnected || !h.classList.contains('on')) return; const t = e.target.closest('[data-ac]'); if (!t || t.disabled) return;
      if (t.dataset.ac === 'fecha') { cerrarHojas(true); return acuFechaHoja(b.dataset.id, b.dataset.c, sigueAqui()); }
      con(t, c => { cerrarHojas(true); return acuHecho(b.dataset.id, b.dataset.c, dzDe('acu:' + b.dataset.id), sigueAqui(), c); }, { espera: true }); });
  };
  // a campaign's deliverable gone past without being done (D-509): «Hecho», its page's operation (campEnt, D-394), with «Deshacer»
  C.dzcenthecho = async b => {
    const w = b.closest('.mv-dzw'); if (w && w.classList.contains('dz-sale')) return;
    const x = L.hoy && (L.hoy.items || []).find(y => y.tipo === 'centrega' && y.c.id === b.dataset.c && y.e.id === b.dataset.id); if (!x) { dzCerrar(true); return; }
    if (sinRed()) { dzCerrar(true); return aviso(noRed(), { error: true }); }
    await dzSalir(w);
    const nombre = x.c.nombre || 'Campaña', etq = x.e.nombre || 'Entregable', op = v => ({ slot: x.c.id, campo: 'campEnt', valor: { ent: x.e.id, hecho: v }, visto: { hecho: !v }, nombre, etq });
    if (await guardar(op(true), { estricto: true })) aviso('Hecho · ' + etq, { ok: true, ms: 6000, accion: 'Deshacer', alAccion: () => guardar(op(false)) });
  };
  C.sesnom = () => { const v = L.ses; if (!v) return; hojaCampo('Nombre de la sesión', v.nombre, false, t => { const n = t.replace(/\s*\n\s*/g, ' ').trim(); if (!n) return 'Una sesión necesita un nombre.'; cerrarHojas(true); if (n !== v.nombre) guardar({ slot: v.id, campo: 'sesNombre', valor: n, visto: v.nombre, nombre: v.nombre }); return ''; }); };
  C.sested = b => { const v = L.ses, a = v && v.apartados.find(x => x.id === b.dataset.ap); if (!a) return; hojaCampo(a.nombre, a.texto, true, t => { cerrarHojas(true); if (t !== a.texto) guardar({ slot: v.id, campo: 'sesTexto', valor: { ap: a.id, texto: t }, visto: a.texto, nombre: v.nombre, etq: a.nombre }); return ''; }); };
  C.sesclis = () => {
    const v = L.ses; if (!v) return; const sel = new Set(v.clientes);
    const pinta = esp => { const fila = (id, n) => `<button type="button" class="estado-op${sel.has(id) ? ' on' : ''}" data-scl="${esc(id)}" aria-pressed="${sel.has(id)}">${av(id)}<span style="flex:1;min-width:0">${esc(n)}</span>${sel.has(id) ? `<span class="ck">${ic('check', 2.25)}</span>` : ''}</button>`;
      return `<h2>Clientes de la sesión</h2><p class="ex">Uno o varios. Los nuevos se crean en el escritorio.</p><span class="lbl">Mensuales</span><div class="estados">${(X().CL || []).map(c => fila(c.id, c.name)).join('')}</div>${esp.length ? `<span class="lbl">Esporádicos</span><div class="estados">${esp.map(e => fila(e.id, e.txt)).join('')}</div>` : ''}<div class="pie"><div class="botones"><button type="button" class="btn sua" data-scl-a="no">Cancelar</button><button type="button" class="btn pri" data-scl-a="si">Guardar</button></div></div>`; };
    {   // los esporádicos ya leídos con la sesión (sin leer todos los tableros; la hoja sale en el acto, sobre esta pantalla)
      const esp = M.personal._p && M.personal._p.esps ? M.personal._p.esps() : [], h = hoja(pinta(esp), { etiqueta: 'Clientes de la sesión' });
      h.addEventListener('click', e => { if (!h.isConnected || !h.classList.contains('on')) return; const f = e.target.closest('[data-scl]'); if (f) { const id = f.dataset.scl; if (sel.has(id)) sel.delete(id); else sel.add(id); const y = h.scrollTop; h.innerHTML = '<div class="asa" aria-hidden="true"></div>' + pinta(esp); h.scrollTop = y; return; }
        const b = e.target.closest('[data-scl-a]'); if (!b) return; if (b.dataset.sclA !== 'si') return cerrarHojas();
        con(b, () => { cerrarHojas(true); const nuevo = [...sel], ant = [...v.clientes].sort(); if (JSON.stringify([...nuevo].sort()) !== JSON.stringify(ant)) guardar({ slot: v.id, campo: 'sesClientes', valor: nuevo, visto: ant, nombre: v.nombre }); }); });
    }
  };
  // hojaSesFecha(v): its sheet «Fecha y hora», with the session read (its page's, or read by its swiped row before opening, D-501)
  C.sesfecha = () => { if (L.ses) hojaSesFecha(L.ses); };
  // ---------- the delivery of a session of a sporadic client (D-784 to D-786): its box in the card, its two rows here and its row in Hoy ----------
  // while it isn't delivered, until when; from its first day on, its box. What it says and what it allows, the core's (personal.js)
  function entregaCampos(v, dis) {
    const e = v.entrega; if (!e) return '';
    const eo = sesCurso('trabEntregado'), lo = sesCurso('trabLimite'), on = eo ? (eo.valor || {}).entregada || '' : e.v, li = lo ? (lo.valor || {}).fecha || '' : e.fecha, tarde = !on && li && li < hoy() ? X().cob.difDias(li, hoy()) : 0;
    return (on ? '' : `<button type="button" class="campo" data-a="senlimite"${dis || (lo ? ' disabled' : '')}${lo ? ' aria-busy="true"' : ''}><span class="k">Entregar</span><span class="v num dos">${li ? esc(relativo(li) || 'Antes del ' + minus1(campoFecha({ dia: li }))) : 'Sin fecha'}${tarde ? `<span class="por roja">${esc(plural(tarde, 'día', 'días'))} tarde</span>` : ''}</span>${lo ? GIRA : `<span class="chev">${ic('der')}</span>`}</button>`)
      + (on || e.puede ? `<button type="button" class="campo mv-sen" data-a="senhecha" role="checkbox" aria-checked="${!!on}"${dis || (eo ? ' disabled' : '')}${eo ? ' aria-busy="true"' : ''}><span class="k">Entregado</span><span class="v num">${on && on !== 'antes' ? esc(corto(on)) : ''}</span>${eo ? GIRA : ''}<span class="casilla${on ? ' on' : ''}" aria-hidden="true">${ic('check', 2.5)}</span></button>` : '');
  }
  const espsDeSes = k => { const P = M.personal._p; return P.clis(k).filter(c => P.espDe(c)).map(nombreCli).join(' · '); };
  // delivered today, or back, with «Deshacer»: marked, the session is done too (the core's rule), and undoing it leaves both as they were
  // antes0, the delivery its box was showing (none, in Hoy): what this iPhone has may be newer than what it draws (a row slid isn't drawn again)
  async function senMarcar(id, antes0) {
    const P = M.personal._p, k = P.TK.get(id); if (!k) { aviso(ERR['no existe']); return releer(); }
    if (antes0 && !P.senDe(k, hoy()).v) return releer();   // taken back on the Mac: nothing to do
    const ahora = antes0 ? '' : hoy(), nueva = !k.hecha, de = { slot: id, campo: 'trabEntregado', nombre: espsDeSes(k), etq: k.txt || 'Sesión' }, op = nuevoOp();
    if (await guardar({ ...de, id: op, valor: { entregada: ahora }, visto: { entregada: antes0 } }, { estricto: true })) {
      const antes = (ANTES.get(op) || { entregada: antes0 }).entregada;
      aviso((ahora ? 'Entregada · ' : 'Sin entregar · ') + de.etq, { ok: true, ms: 6000, accion: 'Deshacer', alAccion: () => guardar({ ...de, valor: { entregada: antes, ...(ahora && nueva ? { deshecha: true } : {}) }, visto: { entregada: ahora } }) });
    }
  }
  async function senLimite(id, sigue) {
    const v = await dzLee(id, 'trabLimite', sigue); if (!v) return;
    const P = M.personal._p, k = P.TK.get(id); if (!k) return;
    const nombre = espsDeSes(k), etq = k.txt || 'Sesión';
    hojaDia({ titulo: 'Entregar antes del', voz: 'Fecha para entregar la sesión', ex: deQuien(etq, nombre), dia: v.fecha, sinFecha: true, mal: d => (d && k.fecha && d < P.ultDia(k) ? P.SEN_ANTES : ''), alGuardar: d => guardar({ slot: id, campo: 'trabLimite', valor: { fecha: d }, visto: { fecha: v.fecha }, nombre, etq }) });
  }
  C.senhecha = () => { if (L.ses && !L.ses.falta) return senMarcar(L.ses.id, (L.ses.entrega || {}).v || ''); };
  C.senlimite = () => { if (L.ses && !L.ses.falta) return senLimite(L.ses.id, sigueAqui()); };
  C.dzsenfecha = b => dzAbre(b, sigue => senLimite(b.dataset.id, sigue));
  C.dzsenhecha = async b => { const w = b.closest('.mv-dzw'); if (w && w.classList.contains('dz-sale')) return; await dzSalir(w); return senMarcar(b.dataset.id, ''); };
  // from its card: it stays a moment where it was, so that a second tap doesn't fall on the next one (D-787)
  const espToca = (b, fn) => { const P = M.personal._p, id = b.dataset.c, e = ((L.clientes || {}).esps || []).find(x => x.id === id); if (!e || P.espQuieta(id)) return; P.espQueda(P.espFicha(e, hoy(), espOv()), () => { if (RUTA.p === 'clientes') pintarSiQuieto(); }); return fn(e); };
  C.esent = b => espToca(b, () => senMarcar(b.dataset.id, b.dataset.e || ''));
  C.escob = b => espToca(b, e => { const r = X().cob.get(b.dataset.id); if (!r || r.borrado) { aviso(ERR['no existe']); return releer(); } return cobMarcar({ id: r.id, nombre: X().cob.nombre(r, hoy()) }, e.nombre); });
  function hojaSesFecha(v) {
    if (!v || v.falta) return;
    let dia = v.fecha || '', conHora = !!v.hora, hh = (v.hora || '10:00').slice(0, 2), mm = (v.hora || '10:00').slice(3, 5), mes = (v.fecha || hoy()).slice(0, 7);   // sin fecha: ningún día elegido (guardar sin tocar no pone hoy)
    const mins = MINS.includes(mm) ? MINS : [...MINS, mm].sort();
    const dur = () => { if (!v.fin || !v.fin.fecha || !v.fecha) return ''; if (v.fin.hora && v.hora && v.fin.fecha === v.fecha) { const a = +v.hora.slice(0, 2) * 60 + +v.hora.slice(3, 5), b = +v.fin.hora.slice(0, 2) * 60 + +v.fin.hora.slice(3, 5), c = (+hh * 60 + +mm) + (b - a); return c < 1440 ? `Termina a las ${String(Math.floor(c / 60)).padStart(2, '0')}:${String(c % 60).padStart(2, '0')}.` : 'El fin se mueve con el inicio.'; } return 'El fin se mueve con el inicio.'; };
    const pinta = () => `<h2>Fecha y hora</h2><p class="ex">${esc(v.nombre)}</p>${calendarioHTML(dia, mes, null, { pie: `<button type="button" class="lnk" data-a2="sinfecha"${v.fecha ? '' : ' disabled'}>Sin fecha</button>` })}${conHora ? `<div class="ruedas"><span class="banda"></span>${ruedaHTML('h', HORAS, hh)}<b class="dos">:</b>${ruedaHTML('m', mins, mm)}</div><button type="button" class="lnk" data-a2="sinhora" style="margin:4px auto 0;display:flex">Sin hora</button>` : `<button type="button" class="campo" data-a2="ponhora" style="margin-top:10px;border-radius:16px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2)"><span class="k">Hora</span><span class="v">Sin hora</span><span class="chev">${ic('der')}</span></button>`}${v.fin && v.fin.fecha ? `<p class="ex" style="margin:10px 0 0" data-dur>${esc(dur())}</p>` : ''}<div class="pie"><div class="botones"><button type="button" class="btn sua" data-a2="cancelar">Cancelar</button><button type="button" class="btn pri" data-a2="guardar">Guardar</button></div></div>`;
    const h = hoja(pinta(), { etiqueta: 'Fecha y hora' });
    const armar = () => h.querySelectorAll('[data-rueda]').forEach(rr => armarRueda(rr, x => { if (rr.dataset.rueda === 'h') hh = x; else mm = x; const d = h.querySelector('[data-dur]'); if (d) d.textContent = dur(); }));
    const leer = () => { if (!conHora) return; const rh = h.querySelector('[data-rueda="h"]'), rm = h.querySelector('[data-rueda="m"]'); if (rh) hh = rh.getAttribute('aria-valuetext') || hh; if (rm) mm = rm.getAttribute('aria-valuetext') || mm; };
    const repinta = () => { leer(); const y = h.scrollTop; h.innerHTML = '<div class="asa" aria-hidden="true"></div>' + pinta(); armar(); h.scrollTop = y; };
    armar();
    h.addEventListener('click', e => { if (!h.isConnected || !h.classList.contains('on')) return;
      const d = e.target.closest('[data-dia]'); if (d && !d.disabled) { dia = d.dataset.dia; return repinta(); }
      const c = e.target.closest('[data-cal]'); if (c && !c.disabled) { mes = c.dataset.cal; return repinta(); }
      const b = e.target.closest('[data-a2]'); if (!b) return;
      if (b.dataset.a2 === 'cancelar') return cerrarHojas();
      if (b.dataset.a2 === 'sinhora') { leer(); conHora = false; return repinta(); }
      if (b.dataset.a2 === 'ponhora') { conHora = true; return repinta(); }
      if (b.dataset.a2 === 'sinfecha' && !b.disabled) { cerrarHojas(true); return guardar({ slot: v.id, campo: 'sesInicio', valor: { fecha: '' }, visto: { fecha: v.fecha, hora: v.hora }, nombre: v.nombre }); }   // la hora se queda, como en el Mac
      if (b.dataset.a2 === 'guardar' && !dia) { if (!conHora) return cerrarHojas(); return aviso('Elige un día para la sesión.'); }
      if (b.dataset.a2 === 'guardar') { leer(); const valor = { fecha: dia, hora: conHora ? `${hh}:${mm}` : '' }; con(b, () => { cerrarHojas(true); if (valor.fecha !== v.fecha || valor.hora !== v.hora) guardar({ slot: v.id, campo: 'sesInicio', valor, visto: { fecha: v.fecha, hora: v.hora }, nombre: v.nombre }); }); }
    });
  }

  // el caption elegido, al portapapeles tal como se ve: entero, con sus saltos de línea y lo retocado, sin su tono (D-901). Dentro del
  // toque (Safari solo deja copiar ahí); no escribe nada en la Mesa, así que vale sin conexión y en una publicada
  async function copiarCaption(b) {
    const t = b.closest('.cap').querySelector('.cap-t'); if (!t) return;
    try { await navigator.clipboard.writeText(t.textContent); }
    catch (x) { return aviso('No se pudo copiar. Mantén pulsado el texto para copiarlo.', { error: true, ms: 6000 }); }
    b.innerHTML = ic('check', 2.25); clearTimeout(b._vuelve); const m = mvt();
    if (m && m.si() && !m.tecla() && !m.poco()) {   // las hojas se van y el visto se dibuja, uno encima del otro (D-1197)
      b.insertAdjacentHTML('beforeend', ic('copiar')); const v = b.lastElementChild; m.boton.visto(b.firstElementChild, { delay: 70 });
      m.luego(m.anima(v, { opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.85)' }, 150, 'ease-out', { fill: 'forwards' }), () => v.remove());
    }
    b._vuelve = setTimeout(() => { b.innerHTML = ic('copiar'); }, 1800);
    aviso('Caption copiado.', { icono: 'check', ms: 2400 });
  }

  // «Crear enero», as in the Mac (D-948): it makes nothing, it copies what to ask Claude for
  async function copiarCrear(t) {
    try { await navigator.clipboard.writeText(t); } catch (x) { return aviso('No se pudo copiar. Vuelve a intentarlo.', { error: true }); }
    aviso(`Copiado: «${t}». Pégaselo a Claude.`, { icono: 'check', ms: 5000 });
  }

  function accion(a, b, e) {
    switch (a) {
      case 'atras': return atras(b.dataset.destino);
      case 'avt': AVT = !AVT; b.setAttribute('aria-checked', String(AVT)); return leerHoy().then(() => { if (RUTA.p !== 'hoy') return; pintar(); const s = raiz.querySelector('[data-a="avt"]'); if (s) s.focus({ preventScroll: true }); });   // se relee sin pasar por «Leyendo…»
      case 'filtro': FILTRO = FILTRO === b.dataset.k ? null : b.dataset.k; return pintar();
      case 'vertodo': VER_TODO[b.dataset.k] = true; return pintar();
      case 'reintentar': L.error = {}; L.hoy = L.clientes = L.tareas = null; return pintar();
      // a retry that fails again draws the same screen (nothing moves): the notice says it
      case 'escribircli': { ESCRIBIR.add(b.dataset.k); pintar(); const t = raiz.querySelector('[data-resp]'); if (t) t.focus({ preventScroll: true }); return; }
      case 'reconv': if (L.vista) relerConv().then(mal => { if (mal) aviso('No se pudo releer.', { error: true }); }); return;
      case 'dia': DIA_CAL = b.dataset.d; return nbElegido('d');
      case 'pubs': PUBS.abierta = !PUBS.abierta; return pintar();
      case 'copiar': return copiarCaption(b);
      case 'crearmes': return copiarCrear(b.dataset.t);
      case 'plegar': ABIERTO[b.dataset.k] = !ABIERTO[b.dataset.k]; return pintar();
      case 'cvista': { const v = cvDe(b.dataset.v); if (v === CVISTA) return; CVISTA = v; ssS(K_CV, v); pintar(); const t = raiz.querySelector(`[data-a="cvista"][data-v="${v}"]`); if (t) t.focus({ preventScroll: true }); return; }
      case 'tvista': { const v = b.dataset.v, h = rutaTk(v), f = D.activeElement === b; if (rutaAhora() === h) return; ir(h, 'sustituir'); if (f) { const t = raiz.querySelector(`[data-a="tvista"][data-v="${v}"]`); if (t) t.focus({ preventScroll: true }); } return; }   // sin apilar (D-387, D-762)
      case 'esphechas': ESP_H = !ESP_H; pintar(); { const t = raiz.querySelector('[data-a="esphechas"]'); if (t) t.focus({ preventScroll: true }); } return;
      case 'esphhoy': ESP_HH = !ESP_HH; pintar(); { const t = raiz.querySelector('[data-a="esphhoy"]'); if (t) t.focus({ preventScroll: true }); } return;
      case 'tver': {   // una sesión abre su pantalla (D-275); una tarea o una nota, su hoja
        const id = b.dataset.id, x = itemDe(id), hi = L.hoy && (L.hoy.items || []).find(i => i.k && i.k.id === id);
        if ((x && x.tipo === 'sesion') || (hi && (hi.tipo === 'sesion' || hi.k.tipo === 'sesion'))) return avanzar('ses/' + id);
        return verTarea(id);
      }
      case 'enlace': { const u = b && b.dataset.u; if (u && /^https:\/\//.test(u)) { try { window.open(u, '_blank', 'noopener'); } catch (x) { /* */ } } return; }   // el enlace de una entrega (D-290)
      case 'hmov': { const v = L.vista, l = v.historias.filter(h => !h.cancelada).sort((x, y) => String(x.fecha.dia + x.fecha.hora).localeCompare(String(y.fecha.dia + y.fecha.hora))), i = l.findIndex(h => h.id === RUTA.b) + (+b.dataset.d); if (l[i]) ir(`his/${v.key}/${l[i].id}`, 'sustituir'); return; }
      case 'cerrarhoja': if (b && b.classList.contains('velo') && bajarTeclado(b)) return; return pedirCerrar();
      case 'recargar': try { location.reload(); } catch (x) { /* */ } return;
      case 'entrar': try { location.reload(); } catch (x) { /* */ } return;
      case 'codigo': if (M.entrada && M.entrada.pedirCodigo) M.entrada.pedirCodigo(); return;
      case 'version': return hojaVersion();
      case 'otracuenta': return hoja(`<h2>Esta cuenta no es la de la Mesa</h2><p class="ex">Sal y entra con la tuya.</p><div class="botones"><button type="button" class="btn sua" data-a="cerrarhoja">Cerrar</button><button type="button" class="btn pri" data-a="salir">Salir</button></div>`);
      case 'salir': if (M.entrada && M.entrada.salir) M.entrada.salir().then(() => location.reload()); return;
      case 'nube': return hojaNube();
      default: if (C[a]) return C[a](b, e);
    }
  }
  function hojaNube() {
    const e = ST, t = e.vistoA ? horaDe(e.vistoA) : '';
    const quien = e.tiene && e.tiene.dispositivo && M.nube.nombreDe ? M.nube.nombreDe(e.tiene.dispositivo) : '';
    const txt = e.fase === 'sin_conexion' ? X().caida('hoja', t, e.red) : `Lo que ves está al día a las ${t}.${quien ? ` La Mesa está abierta en ${quien}; mirar no la coge.` : ' Mirar no coge la Mesa.'}`;
    hoja(`<h2>La nube</h2><p class="ex">${esc(txt)}</p><div class="botones"><button type="button" class="btn sua ancho" data-a="cerrarhoja">Cerrar</button></div>`, { etiqueta: 'La nube' });   // sin «Bajar ahora»: mira cada 10 s (D-271, punto 8)
  }

  // «Apariencia» (D-271, punto 11, variante A): como el iPhone, claro u oscuro; cambia al momento, se recuerda en este aparato y la hoja
  // se queda abierta para ver el cambio
  C.tema = () => {
    const pinta = () => { const t = temaElegido() || 'auto', fila = (k, ico, txt, sub) => { const on = t === k; return `<button type="button" class="estado-op${on ? ' on' : ''}" data-tema="${k}"${on ? ' aria-current="true"' : ''}><span class="mv-ico">${ic(ico)}</span><span class="mv-tt">${txt}${sub ? `<span class="sub">${sub}</span>` : ''}</span>${on ? `<span class="ck">${ic('check', 2.25)}</span>` : ''}</button>`; };
      return `<h2>Apariencia</h2><p class="ex">Solo en este iPhone.</p><div class="estados">${fila('auto', 'movil', 'Como el iPhone', 'Ahora ' + (MQ && MQ.matches ? 'oscuro' : 'claro'))}${fila('claro', 'sol', 'Claro')}${fila('oscuro', 'luna', 'Oscuro')}</div><div class="pie"><div class="botones"><button type="button" class="btn sua ancho" data-a2="cerrar">Cerrar</button></div></div>`; };
    const h = hoja(pinta(), { etiqueta: 'Apariencia' });
    h.addEventListener('click', e => {
      if (!h.isConnected) return;
      const b = e.target.closest('[data-tema]');
      if (b) { lsS(K_TEMA, b.dataset.tema === 'auto' ? null : b.dataset.tema); tema(); pintarTema(); const y = h.scrollTop; h.innerHTML = '<div class="asa" aria-hidden="true"></div>' + pinta(); h.scrollTop = y; const f = h.querySelector(`[data-tema="${b.dataset.tema}"]`); if (f) f.focus({ preventScroll: true }); return; }
      if (e.target.closest('[data-a2="cerrar"]')) cerrarHojas();
    });
  };
  // la respuesta al cliente: su borrador sobrevive a que iOS cierre la app
  raiz.addEventListener('input', e => {
    const t = e.target;
    if (t.matches('[data-resp]')) { const c = comentariosDe(t.dataset.resp); if (c) lsS('mesa-movil-resp:' + c.pid, t.value || null); const env = t.parentNode.querySelector('.enviar'); if (env) env.disabled = RESP_VA || !t.value.trim() || sinRed(); const e = raiz.querySelector('[data-resp-err]'); if (e) e.hidden = true; t.style.height = 'auto'; t.style.height = Math.min(140, t.scrollHeight) + 'px'; }
    if (t.matches('[data-nueva]')) { const nb = t.closest('[data-nb]'), k = nb ? nb.dataset.nb : 't'; nbDe(k).txt = t.value; nbGuardar(k); }   // cada barra, lo suyo (la del día, D-582), y guardado (D-896)
    if (C.alEscribir) C.alEscribir(e);
  });
  raiz.addEventListener('focusout', () => { setTimeout(() => { if (PEND_PINTAR && !enUso()) pintar(); }, 0); });

  // ---------- el teclado del iPhone: lo que se escribe queda a la vista (visualViewport, como el portal) ----------
  if (D.fonts && D.fonts.ready) D.fonts.ready.then(() => ajustarTitulo(), () => {});   // con la letra cargada, el título se vuelve a medir
  W.addEventListener('orientationchange', () => setTimeout(ajustarTitulo, 120));
  // La hoja sigue al visualViewport cuando cambia de tamaño (sale o se va el teclado) y también cuando iOS lo desplaza sin cambiarlo (al
  // enfocar un campo: antes la hoja quedaba cortada y sus botones a media pantalla; D-286): --vvh su alto y --kb lo que tapa el teclado
  // (con lo desplazado). El cursor queda a la vista entre la cabecera de la hoja y su pie, sin animar (un desplazamiento suave en cada cambio lo
  // hacía saltar); la página de detrás vuelve a donde estaba. Pellizcando (zoom), nada: no es el teclado.
  let VV = { kb: -1, t: -1, h: -1 };
  function cursorALaVista(h, a) {
    let r = null;
    if (a.isContentEditable) {   // la caja del cursor; al final del campo (fuera de un texto), la del final de su último texto
      const s = W.getSelection();
      if (s && s.rangeCount && a.contains(s.getRangeAt(0).endContainer)) {
        const g = s.getRangeAt(0).cloneRange(); g.collapse(false);
        if (g.endContainer.nodeType === 1) { let n = g.endContainer.childNodes[g.endOffset - 1]; while (n && n.nodeType === 1) n = n.lastChild; if (n && n.nodeType === 3) g.setStart(n, n.data.length); }
        r = g.getClientRects()[0] || null;
        if (!r || !(r.height || r.top)) {   // una línea vacía: la caja del carácter de al lado (un campo vacío, la del campo)
          const n = g.endContainer, o = g.endOffset;
          if (n.nodeType === 3 && (o < n.data.length || o > 0)) { const q = D.createRange(); const ade = o < n.data.length; if (ade) q.setStart(n, o), q.setEnd(n, o + 1); else q.setStart(n, o - 1), q.setEnd(n, o); const c = q.getClientRects(); r = (ade ? c[0] : c[c.length - 1]) || null; }
        }
      }
    }
    if (!r || !(r.height || r.top)) { const e = a.getBoundingClientRect(); r = a.isContentEditable ? { top: Math.max(e.top, e.bottom - 32), bottom: e.bottom } : e; }
    const hb = h.getBoundingClientRect(), pie = h.querySelector(':scope > .pie'), abajo = (pie ? pie.getBoundingClientRect().top : hb.bottom) - 8, arriba = hb.top + 8;
    if (r.bottom > abajo) h.scrollTop += Math.ceil(r.bottom - abajo); else if (r.top < arriba) h.scrollTop -= Math.ceil(arriba - r.top);
  }
  function alTeclado() {
    const vv = W.visualViewport; if (!vv || vv.scale > 1.05) return;
    const alto = Math.round(vv.height), t = Math.max(0, Math.round(vv.offsetTop)), kb = Math.max(0, Math.round(W.innerHeight - vv.height - vv.offsetTop));
    const cambia = kb !== VV.kb || t !== VV.t || alto !== VV.h;
    const otroAlto = alto !== VV.h;
    if (cambia) { VV = { kb, t, h: alto }; raiz.style.setProperty('--kb', kb + 'px'); raiz.style.setProperty('--vvh', alto + 'px'); raiz.classList.toggle('teclado', W.innerHeight - vv.height > 60); }   // una hoja sube encima del teclado, sin la zona segura de abajo; el teclado sigue ahí aunque iOS desplace la vista (revisión del lote B)
    if (Y_HOJA != null && capas.querySelector('.hoja.on:not([data-permanente])') && Math.abs(W.scrollY - Y_HOJA) > 1) W.scrollTo(0, Y_HOJA);
    if (!cambia) return;
    ajustarTitulo();
    const a = D.activeElement; if (!esCampo(a) || !raiz.contains(a)) return;
    const h = a.closest('.hoja'); if (h) { cursorALaVista(h, a); return; }
    if (!otroAlto) return;   // un campo de la página: solo cuando sale o se va el teclado (desplazar para releer no lo devuelve al campo)
    const r = a.getBoundingClientRect(), fondo = vv.height + vv.offsetTop;
    if (r.bottom > fondo - 12) W.scrollBy({ top: r.bottom - fondo + 24, behavior: POCO.matches ? 'auto' : 'smooth' });
  }
  if (W.visualViewport) { W.visualViewport.addEventListener('resize', alTeclado, { passive: true }); W.visualViewport.addEventListener('scroll', alTeclado, { passive: true }); alTeclado(); }

  // ---------- la nube: su estado, lo bajado y la red ----------
  function alNube(t, d) {
    if (t === 'estado') { ST.fase = d.fase; ST.vistoA = d.vistoA || ST.vistoA; ST.sinSubir = d.sinSubir || 0; ST.tiene = d.tiene || null; ST.buzon = d.buzon || null; pintarChip(); if (d.fase === 'sin_codigo' && M.entrada && M.entrada.pedirCodigo && !raiz.querySelector('.hoja')) M.entrada.pedirCodigo(); return; }
    if (t === 'releido') { releer(); return; }
    if (t === 'bajando') { if (d && d.h > 0) { TRAB.filasHasta = Date.now() + 300; TRAB.filasP = d.h / (d.h + 500); trabajo(); setTimeout(trabajo, 320); } return; }   // una página tras otra; una sola no llega a verse
    if (C.alNube) C.alNube(t, d);
  }
  const red = v => { ST.red = v; pintarChip(); pintarSiQuieto(); };
  W.addEventListener('online', () => red(true)); W.addEventListener('offline', () => red(false));
  // el día de Madrid (hoy(), del núcleo) con que se leyó la pantalla: al volver a la app y cada minuto, si cambió, se lee y se pinta
  // otra vez (releer: mirar no escribe y lo que está en uso espera), como la página personal del Mac al volver y cada minuto (D-678)
  let DIA_LEIDO = '';
  function alDia() {
    if (raiz.hidden || D.visibilityState === 'hidden' || ST.guardando) return false;   // un cambio a medias: al tic siguiente
    let d = ''; try { d = hoy(); } catch (e) { return false; }
    if (!DIA_LEIDO || d === DIA_LEIDO) { DIA_LEIDO = d; return clientesAlDia(); }
    DIA_LEIDO = d; releer(); return true;
  }
  W.setInterval(alDia, 60000); D.addEventListener('visibilitychange', alDia); W.addEventListener('pageshow', alDia);

  // ---------- arrancar: la entrada (contraseña, código), la Mesa (mirando) y Hoy ----------
  async function arrancar() {
    const E = M.entrada;
    try { if (E) await E.abrir(); } catch (e) { /* la entrada dice lo suyo */ }
    if (E) E.cargaDurante();
    let r;
    try { r = await MV().abrir(); } catch (e) { if (E) E.cargaFin(); fallo('No se pudo abrir la Mesa en este iPhone: ' + ((e && e.message) || e)); return; }
    if (E) E.cargaFin();
    if (M.nube && M.nube.alEstado) { M.nube.alEstado(alNube); const e0 = M.nube.estadoYa ? M.nube.estadoYa() : null; if (e0) alNube('estado', e0); }
    else ST.fase = 'apagada';
    if (r && r.modo === 'vieja') hojaVersion();
    const p = D.getElementById('arranque'); if (p) p.remove();
    let medias = false; try { medias = nbVolver(); } catch (e) { /* un borrador que no se lee no impide abrir la Mesa */ }   // lo escrito sin crear, antes de que se pinte nada (D-896)
    raiz.hidden = false;
    if (!history.state) history.replaceState({ prev: null }, '', location.hash || '#hoy');   // como las demás: sin marca solo llega un enlace (D-886)
    AQUI = entrada();
    RUTA = leerRuta();
    if (hayAv()) await M.avisos.leer().catch(() => null);   // lo encendido y el aviso de cada cosa, antes de pintar (D-474)
    const tk = leerTareas(); tk.then(() => { if (RUTA.p !== 'tareas') raiz.querySelectorAll('.tabs').forEach(n => { n.outerHTML = tabs(RUTA.p === 'mes' || RUTA.p === 'cli' ? 'clientes' : RUTA.p); }); });
    if (medias) { await tk.catch(() => null); await nbClientes(); }
    await pintar();
    try { DIA_LEIDO = hoy(); } catch (e) { /* el día de lo pintado (D-678) */ }
    (W.MESA_CARGA = W.MESA_CARGA || {}).movil = 'ok';
  }
  M.movil = { version: VERSION, pintar, releer, ir, _L: L, _ST: ST, _C: C, _t: { decidirArrastre, cierraArrastre, armarDz: () => armarDz(raiz), alDia, releerTodo } };

  // ===== lote 4: cambiar (D-267, D-268, D-270) =====
  // Cada cambio es una operación {key, slot, campo, valor, visto}: se apunta (localStorage, sobrevive a que iOS cierre la app), se
  // coge la Mesa (el Mac sube lo suyo y la suelta), el núcleo la aplica comparando con lo que se vio y se suelta la Mesa en cuanto ha
  // subido. Un doble toque en «Guardar» guarda una vez. Nada de esto corre solo: solo al tocarlo.
  // La cola: cada operación con su estado. «nueva»: se aplica en este «Guardar». «quedo»: no llegó (sin conexión, «Ahora no», la
  // Mesa en otro aparato, un choque sin decidir) y espera en «sin subir» a que Kevin la suba encima o la descarte: nunca se aplica
  // sola (R4). Al abrir la app, lo que quedó a medias es «quedo».
  const K_OPS = 'mesa-movil-ops';
  // los campos nuevos de la 4.38 (D-272, D-275) van en otra clave: una 4.37 que leyera la cola los quitaría como «campo no válido»
  // (fallo definitivo); así no los ve y esperan a una 4.38 (lección 228). La cola es la unión de las dos, en su orden
  const K_OPS2 = 'mesa-movil-ops2', NUEVOS = /^(tarea(Texto|Fecha|Cliente|Detalles|Eliminar|Devolver)|notaHecha|subtarea|ses[A-Z]\w*)$/;   // D-388: nota hecha, eliminar y devolver
  // los de la 4.65 (D-394: un entregable de una campaña), en una tercera: una 4.64, que lee las dos de antes, nunca los ve
  const K_OPS3 = 'mesa-movil-ops3', NUEVOS3 = /^camp[A-Z]\w*$/;
  // los de la 4.72 (D-423 a D-426: la campaña, una factura cobrada, una entrega entregada, una sesión o reunión nueva), en una cuarta:
  // una 4.71, que lee las tres de antes, nunca los ve. Se miran los primeros (ninguno empieza por «camp», «ses» ni «tarea»)
  const K_OPS4 = 'mesa-movil-ops4', NUEVOS4 = /^(cmpItem|cmpDato|cobCobrada|entHecha|citaNueva)$/;
  // los de la 4.76 (D-460: una sesión o una reunión eliminada), en una quinta: una 4.75, que lee las cuatro de antes, nunca los ve.
  // Se miran los primeros: ninguno casa con las de antes (no empieza por «ses», «tarea» ni «camp»)
  const K_OPS5 = 'mesa-movil-ops5', NUEVOS5 = /^citaEliminar$/;
  // los de la 4.77 (D-474: los avisos, lo encendido y el aviso de cada cosa), en una sexta: una 4.76, que lee las cinco de antes, nunca
  // los ve. Se miran los primeros: ninguno casa con las de antes (no empieza por «ses», «tarea», «camp» ni «cita»)
  const K_OPS6 = 'mesa-movil-ops6', NUEVOS6 = /^aviso[A-Z]\w*$/;
  // los de la 4.82 (D-508: la fecha límite de una entrega, eliminarla y devolverla, el vencimiento de una factura y la fecha de renegociar
  // un acuerdo), en una séptima: una 4.81, que lee las seis de antes, nunca los ve. Se miran los primeros: ninguno casa con las de antes
  // (no empieza por «ses», «tarea», «camp», «cita» ni «aviso», y «entHecha» y «cobCobrada» siguen en la cuarta)
  const K_OPS7 = 'mesa-movil-ops7', NUEVOS7 = /^(ent(Fecha|Eliminar|Devolver)|cobVence|acuRenegociar)$/;
  // la cola del lote 6 de «Mesa 7.0» (D-592): el fin de una tarea de varios días. Una Mesa 4.98 o anterior no la lee (la siguiente, -ops9)
  const K_OPS8 = 'mesa-movil-ops8', NUEVOS8 = /^tareaFin$/;
  // la del lote 9 (D-605): el vídeo de un reel. Una Mesa 5.00 o anterior no la lee (la siguiente, -ops10)
  const K_OPS9 = 'mesa-movil-ops9', NUEVOS9 = /^videoPoner$/;
  // la del lote 6 de «Mesa 8.0» (D-642): el estado de un cliente. Una Mesa 5.06 o anterior no la lee (la siguiente, -ops11)
  const K_OPS10 = 'mesa-movil-ops10', NUEVOS10 = /^cliEstado$/;
  // la del lote M2 de «Mesa y Finanzas» (D-735): una factura cobrada en efectivo. Una Mesa 5.14 o anterior no la lee (la siguiente, -ops13)
  const K_OPS12 = 'mesa-movil-ops12', NUEVOS12 = /^cobEfectivo$/;
  // la del lote 6 de «Clientes y Tareas» (D-785): la entrega de una sesión y hasta cuándo. Una Mesa 5.22 o anterior no la lee (la siguiente, -ops14)
  const K_OPS13 = 'mesa-movil-ops13', NUEVOS13 = /^trab(Entregado|Limite)$/;
  // la del lote 2 de «Sin frontera» (D-837): la hora de una tarea, sus clientes, si es personal y crear una con todo ello. Una Mesa 5.31 o
  // anterior no la lee (la siguiente, -ops15). Se miran los primeros: ninguno casa con las de antes
  const K_OPS14 = 'mesa-movil-ops14', NUEVOS14 = /^tarea(Hora|Clientes|Personal|Crear)$/;
  // la del lote 7b de «Mesa 8.0» (D-646): cada casilla de «Avisos». Una Mesa 5.07 o anterior no la lee (la siguiente, -ops12); se mira
  // la primera: empieza por «av» y no por «aviso» + mayúscula, que recoge la sexta
  const K_OPS11 = 'mesa-movil-ops11', NUEVOS11 = /^avAjuste$/;
  const leerK = k => { try { const l = JSON.parse(lsG(k) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  const opsLeer = () => [...leerK(K_OPS), ...leerK(K_OPS2), ...leerK(K_OPS3), ...leerK(K_OPS4), ...leerK(K_OPS5), ...leerK(K_OPS6), ...leerK(K_OPS7), ...leerK(K_OPS8), ...leerK(K_OPS9), ...leerK(K_OPS10), ...leerK(K_OPS11), ...leerK(K_OPS12), ...leerK(K_OPS13), ...leerK(K_OPS14)].sort((a, b) => (a.at || 0) - (b.at || 0) || !!a.tras - !!b.tras);   // apuntadas en el mismo instante, la atada detrás de la suya: están en colas distintas (D-837)
  const opsGuardar = todas000 => { const a14 = todas000.filter(x => NUEVOS14.test(x.campo)), todas00 = todas000.filter(x => !NUEVOS14.test(x.campo)); lsS(K_OPS14, a14.length ? JSON.stringify(a14) : null); const a13 = todas00.filter(x => NUEVOS13.test(x.campo)), todas0 = todas00.filter(x => !NUEVOS13.test(x.campo)); lsS(K_OPS13, a13.length ? JSON.stringify(a13) : null); const a12 = todas0.filter(x => NUEVOS12.test(x.campo)), todas = todas0.filter(x => !NUEVOS12.test(x.campo)); lsS(K_OPS12, a12.length ? JSON.stringify(a12) : null); const a11 = todas.filter(x => NUEVOS11.test(x.campo)), l000000 = todas.filter(x => !NUEVOS11.test(x.campo)); lsS(K_OPS11, a11.length ? JSON.stringify(a11) : null); const a10 = l000000.filter(x => NUEVOS10.test(x.campo)), l00000 = l000000.filter(x => !NUEVOS10.test(x.campo)); lsS(K_OPS10, a10.length ? JSON.stringify(a10) : null); const a9 = l00000.filter(x => NUEVOS9.test(x.campo)), l0000 = l00000.filter(x => !NUEVOS9.test(x.campo)); lsS(K_OPS9, a9.length ? JSON.stringify(a9) : null); const a8 = l0000.filter(x => NUEVOS8.test(x.campo)), l000 = l0000.filter(x => !NUEVOS8.test(x.campo)); lsS(K_OPS8, a8.length ? JSON.stringify(a8) : null); const a7 = l000.filter(x => NUEVOS7.test(x.campo)), l00 = l000.filter(x => !NUEVOS7.test(x.campo)); lsS(K_OPS7, a7.length ? JSON.stringify(a7) : null); const a6 = l00.filter(x => NUEVOS6.test(x.campo)), l0 = l00.filter(x => !NUEVOS6.test(x.campo)); lsS(K_OPS6, a6.length ? JSON.stringify(a6) : null); const e = l0.filter(x => NUEVOS5.test(x.campo)), l = l0.filter(x => !NUEVOS5.test(x.campo)); lsS(K_OPS5, e.length ? JSON.stringify(e) : null); const q = l.filter(x => NUEVOS4.test(x.campo)), r = l.filter(x => !NUEVOS4.test(x.campo)), c = r.filter(x => NUEVOS3.test(x.campo)), n = r.filter(x => !NUEVOS3.test(x.campo) && NUEVOS.test(x.campo)), v = r.filter(x => !NUEVOS3.test(x.campo) && !NUEVOS.test(x.campo)); lsS(K_OPS, v.length ? JSON.stringify(v) : null); lsS(K_OPS2, n.length ? JSON.stringify(n) : null); lsS(K_OPS3, c.length ? JSON.stringify(c) : null); lsS(K_OPS4, q.length ? JSON.stringify(q) : null); ST.opsN = todas000.filter(x => x.estado !== 'nueva' && !opHijo(x, todas000)).length; try { for (const k of [...VIVOS.keys()]) if (!todas000.some(x => x.id === k)) VIVOS.delete(k); } catch (e) { /* before VIVOS exists */ } pintarChip(); };   // what left the queue (also «Descartar») lets its bytes go (functional review 6)
  // una operación atada a otra (tras: el aviso de una tarea o una sesión nueva, D-581) va con ella: se aplica detrás, cuenta y se enseña
  // como una en «sin subir», sube y se descarta con ella; si la suya no entra, ella tampoco
  // lo que lleva bytes (la tarea con sus fotos de un «Deshacer», D-682): la cola es JSON y un Blob se vuelve {}; su valor entero se
  // queda en la memoria de esta página mientras la operación está en la cola, y es el que se aplica. Tras cerrar la app, el núcleo la
  // devuelve sin lo que perdió sus bytes y lo dice
  const VIVOS = new Map(), conBytes = v => v instanceof Blob || (!!v && typeof v === 'object' && Object.values(v).some(conBytes));
  // its bytes copied to memory: WebKit drops from disk a record's Blobs when the record is deleted (functional review 8, lesson 35)
  const enMemoria = async v => v instanceof Blob ? new Blob([await v.arrayBuffer()], { type: v.type }) : Array.isArray(v) ? Promise.all(v.map(enMemoria))
    : v && typeof v === 'object' && conBytes(v) ? Object.fromEntries(await Promise.all(Object.entries(v).map(async ([k, x]) => [k, await enMemoria(x)]))) : v;
  const opHijo = (x, l) => !!x.tras && l.some(y => y.id === x.tras && y.estado !== 'nueva');
  const opsHijos = id => opsLeer().filter(x => x.tras === id).map(x => x.id);
  const opsQuitar = id => { VIVOS.delete(id); opsGuardar(opsLeer().filter(o => o.id !== id)); };
  const opsMarcar = (ids, estado) => opsGuardar(opsLeer().map(x => (ids.includes(x.id) ? { ...x, estado } : x)));
  opsGuardar(opsLeer().map(x => ({ ...x, estado: 'quedo' })));
  const nuevoOp = () => 'op' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const miles = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');   // 2.200 como en la v3 (es-ES no agrupa 4 cifras)
  const corto2 = id => (M.nube && M.nube.nombreDe ? M.nube.nombreDe(id) : 'otro aparato').replace(/ \([0-9a-f]{4}\)$/, '');
  // la misma operación (un doble toque) y otra del mismo campo (la nueva sustituye a la que aún no se aplicó)
  // lo nuevo (una sesión, un entregable…) lleva su id puesto aquí: un doble toque se reconoce por lo que dice, no por su id
  const firma = op => { const v = op.valor || {}; return op.campo === 'tareaNueva' ? ['tn', v.tipo, v.txt, v.fecha || '', v.cliente || ''].join('|') : op.campo === 'tareaCrear' ? ['tc', v.txt, v.fecha || '', v.hora || '', v.personal ? 'personal' : (v.clientes || []).join(',')].join('|') : op.campo === 'citaNueva' ? ['cn', v.clase, v.txt || '', v.fecha || '', v.hora || '', v.cliente || ''].join('|') : op.campo === 'cmpItem' && v.accion === 'nueva' ? ['ci', op.slot, v.k, JSON.stringify(v.v || {})].join('|') : [op.key, op.slot, op.campo, JSON.stringify(op.valor)].join('|'); };
  // de una campaña (D-423), cada cosa su campo: un dato, el suyo (y cada ojo); un elemento, sus campos cambiados, y borrarlo y devolverlo se
  // sustituyen; uno nuevo nunca sustituye a nada
  const cmpMismo = (x, y) => { const a = x.valor || {}, b = y.valor || {}; if (x.campo === 'cmpDato') return a.k === b.k && (a.ap || '') === (b.ap || ''); if (x.campo !== 'cmpItem') return true; if (a.accion === 'nueva' || b.accion === 'nueva' || a.k !== b.k || a.id !== b.id) return false; const bd = q => q === 'borrar' || q === 'devolver'; return (bd(a.accion) && bd(b.accion)) || (a.accion === 'cambiar' && b.accion === 'cambiar' && Object.keys(a.v || {}).sort().join() === Object.keys(b.v || {}).sort().join()); };
  const cmpClave = op => { const o = op.valor || {}; return op.campo === 'cmpItem' ? [o.k, o.id, o.accion === 'cambiar' ? Object.keys(o.v || {}).sort().join(',') : 'x'].join(':') : op.campo === 'cmpDato' ? o.k + ':' + (o.ap || '') : ''; };
  const mismoCampo = (a, b) => a.campo !== 'tareaNueva' && a.campo !== 'tareaCrear' && a.campo !== 'citaNueva' && campoBase(a.campo) === campoBase(b.campo) && cmpMismo(a, b) && a.key === b.key && a.slot === b.slot && (a.campo !== 'capTexto' || (a.valor || {}).k === (b.valor || {}).k) && (a.campo !== 'subtarea' || ((a.valor || {}).sid === (b.valor || {}).sid && (a.valor || {}).accion === (b.valor || {}).accion)) && (a.campo !== 'sesMaterial' || ((a.valor || {}).ap === (b.valor || {}).ap && (a.valor || {}).m === (b.valor || {}).m)) && (a.campo !== 'sesTexto' || (a.valor || {}).ap === (b.valor || {}).ap) && (a.campo !== 'sesPregunta' || ((a.valor || {}).ap === (b.valor || {}).ap && (a.valor || {}).q === (b.valor || {}).q && ((a.valor || {}).r == null) === ((b.valor || {}).r == null))) && (a.campo !== 'campEnt' || (a.valor || {}).ent === (b.valor || {}).ent) && (a.campo !== 'avisoTipo' || Object.keys(a.valor || {}).sort().join() === Object.keys(b.valor || {}).sort().join());   // cada entregable de una campaña, el suyo (D-394)   // cada subtarea, su campo (D-272); cada cosa del material y cada texto de una sesión, el suyo (D-275)   // un tipo de aviso: su casilla y su «cuándo», cada uno el suyo (D-474)
  let RUN = null, OTRA = false, ENVUELO = null;
  const APLICADO = new Set();   // what was written here (not «ya», not «Lo de la Mesa», not a failure): only that leaves «Deshacer» (o.estricto, D-423)
  const ANTES = new Map();     // lo que había donde se escribió encima («Usar lo mío»), por operación: a eso vuelve su «Deshacer» (D-735)
  const ESCRITOS = new Map();   // lo que escribió este iPhone en cada campo, como quedó guardado: un choque contra eso no es un choque
  const campoDe = op => [op.key, op.slot, campoBase(op.campo), op.campo === 'capTexto' ? (op.valor || {}).k : op.campo === 'subtarea' ? (op.valor || {}).sid + ':' + (op.valor || {}).accion : op.campo === 'sesMaterial' ? (op.valor || {}).ap + ':' + (op.valor || {}).m : op.campo === 'sesTexto' ? (op.valor || {}).ap : op.campo === 'sesPregunta' ? (op.valor || {}).ap + ':' + (op.valor || {}).q : op.campo === 'campEnt' ? (op.valor || {}).ent : cmpClave(op)].join('|');   // the key of a field in ESCRITOS
  // un fallo pasajero deja la operación en «sin subir»; uno definitivo (publicada, fuera del mes, ya no está…) la quita y lo dice
  const pasajero = e => /^(sin turno|sin decidir|otro tablero|sin tareas|sin sesiones)$/.test(String(e)) || /^no se pudo/.test(String(e));
  // el aviso de una tarea sin hora es «Ese día» (D-856): '' si no la tiene (una nueva del iPhone nunca la tiene: va atada a la suya)
  const opAvDia = op => { if (!/^tar\|/.test(op.slot || '')) return null; const r = M.personal._p.TK.get(op.slot.slice(4)); return r ? (/^\d{2}:\d{2}$/.test(r.hora || '') ? null : '') : op.tras ? '' : null; };
  // lo que dice una operación, para la hoja del choque y la de «sin subir»
  function opTexto(op, v) {
    if (op.campo === 'fecha') { const iso = v && typeof v === 'object' ? (v.hora ? X().madridISO(v.dia, v.hora) : v.dia) : v; return iso ? campoFecha({ dia: X().localDay(iso), hora: X().dOnly(iso) ? '' : X().localTime(iso) }) : 'Sin fecha'; }
    if (op.campo === 'estado') { const k = v && v.v; return k ? (X().ESTADOS.find(x => x[0] === k) || [k, k])[1] + (v.motivo ? ' · ' + v.motivo : '') : 'Según sus datos'; }
    if (op.campo === 'cliEstado') return v && v.estado ? X().estado.nombre(v.estado) + (v.estado === 'cancelado' && v.motivo ? ' · ' + v.motivo : '') : '';   // D-642
    if (op.campo === 'capElegir') return v == null ? 'Sin elegir' : typeof v === 'object' ? (v.pick == null ? 'Sin elegir' : `Caption ${v.pick + 1}`) : `Caption ${v + 1}`;
    if (op.campo === 'capTexto') { const t = v && typeof v === 'object' ? v.texto : v; return String(t || '').slice(0, 140) + (String(t || '').length > 140 ? '…' : ''); }
    if (op.campo === 'tarea') return v && v.hecha ? 'Hecha' : 'Sin hacer';
    if (op.campo === 'notaHecha') return v && v.hecha ? 'Hecha' : 'Volver a notas';   // D-388
    if (op.campo === 'campEnt') return v && v.hecho ? 'Hecho' : 'Pendiente';   // D-394
    if (op.campo === 'cmpItem') { const o = op.valor || {}; if (v === op.valor) return o.accion === 'borrar' ? 'Eliminar' : o.accion === 'devolver' ? 'Devolverlo' : o.accion === 'nueva' ? 'Nuevo: ' + cmpTxt(o.k, o.v, true) : cmpTxt(o.k, o.v); return v == null ? 'No está' : v.existe ? 'Está' : cmpTxt(o.k, v); }   // D-423
    if (op.campo === 'cmpDato') { const o = op.valor || {}, x = v === op.valor ? o.v : v; return o.k === 'oculto' ? (x ? 'No lo ve el cliente' : 'Lo ve el cliente') : o.k === 'leads' ? (x == null || x === '' ? 'Sin cifra' : miles(x)) : String(x || '').slice(0, 140) || 'Vacío'; }
    if (campoBase(op.campo) === 'cobCobrada') { const x = v || {}; return x.cobrada ? 'Cobrada el ' + corto(x.cobrada) + (x.efectivo ? ' · efectivo' : '') : 'Sin cobrar'; }   // D-424, D-735
    if (op.campo === 'entHecha') { const x = v || {}; return x.entregada ? 'Entregada el ' + corto(x.entregada) : 'Sin entregar'; }   // D-426
    if (op.campo === 'entFecha') { const x = v || {}; return x.fecha ? 'Antes del ' + corto(x.fecha) : 'Sin fecha'; }   // D-508
    if (op.campo === 'trabEntregado') { const x = v || {}; return x.entregada === 'antes' ? 'Entregada' : x.entregada ? 'Entregada el ' + corto(x.entregada) : 'Sin entregar'; }   // D-785
    if (op.campo === 'trabLimite') { const x = v || {}; return x.fecha ? 'Antes del ' + corto(x.fecha) : 'Sin fecha'; }
    if (op.campo === 'entEliminar') return 'Eliminar';
    if (op.campo === 'entDevolver') return 'Devolverla';
    if (op.campo === 'cobVence') { const x = v || {}; return x.vence ? 'Vence el ' + corto(x.vence) : 'Sin vencimiento'; }
    if (op.campo === 'acuRenegociar') { const x = v || {}; return x.renegociar ? 'Renegociar el ' + corto(x.renegociar) : 'Sin fecha'; }
    if (op.campo === 'citaNueva') return ((v && v.clase === 'reunion') ? 'Reunión' : 'Sesión') + (v && v.txt ? ': ' + v.txt : '');   // D-425
    if (op.campo === 'tareaEliminar' || op.campo === 'citaEliminar') return 'Eliminar';   // D-388, D-460
    if (op.campo === 'avisoAuto' || op.campo === 'avAjuste') return v && v.on ? 'Encendido' : 'Apagado';   // D-474, D-646
    if (op.campo === 'avisoTipo') return 'on' in (op.valor || {}) ? (v && v.on ? 'Encendido' : 'Apagado') : hayAv() ? M.avisos.texto((v && v.cuando) || []) : '';
    if (op.campo === 'avisoCosa') return !v || v.cuando == null ? 'Como su tipo' : hayAv() ? M.avisos.texto(v.cuando, opAvDia(op)) : '';   // D-475
    if (op.campo === 'tareaDevolver') return 'Devolverla';
    if (op.campo === 'tareaNueva') return (v && v.tipo === 'nota' ? 'Nota: ' : 'Tarea: ') + ((v && v.txt) || '');
    if (op.campo === 'tareaTexto' || op.campo === 'tareaDetalles') return String(v || '').slice(0, 140) || 'Vacío';
    if (op.campo === 'tareaFecha') return v ? cap1(DS[dow(v)]) + ' ' + corto(v) : 'Sin fecha';
    if (op.campo === 'tareaFin') return v ? 'Hasta el ' + cap1(DS[dow(v)]) + ' ' + corto(v) : 'Sin fin';   // D-592
    if (op.campo === 'videoPoner') return v ? (M.video && M.video.datos(v)) || 'Vídeo' : 'Sin vídeo';   // D-605
    if (op.campo === 'tareaPersonal' && typeof v === 'boolean') return v ? 'Personal' : 'De trabajo';   // D-837: lo que hay ahora llega como sus clientes o 'personal'
    if (campoBase(op.campo) === 'tareaCliente') { const l = [].concat(v || []); return v === 'personal' ? 'Personal' : l.length ? l.map(nombreCli).join(' · ') : 'Sin cliente'; }
    if (op.campo === 'tareaHora') return v ? String(v) : 'Sin hora';
    if (op.campo === 'tareaCrear') return 'Tarea: ' + ((v && v.txt) || '');
    if (op.campo === 'sesNombre') return String(v || '');
    if (op.campo === 'sesInicio') { const o = v || {}; return o.fecha ? campoFecha({ dia: o.fecha, hora: o.hora || '' }) : 'Sin fecha'; }
    if (op.campo === 'sesClientes') return (v || []).length ? v.map(nombreCli).join(' · ') : 'Sin cliente';
    if (op.campo === 'sesMaterial') return v && v.hecho ? 'Marcado' : 'Sin marcar';
    if (op.campo === 'sesTexto') { const t = v && typeof v === 'object' ? v.texto : v; return String(t || '').slice(0, 140) || 'Vacío'; }
    if (op.campo === 'sesPregunta') { const o = v || {}; return o.r != null && (v !== op.valor || (op.valor || {}).r != null) ? String(o.r).slice(0, 140) || 'Sin respuesta' : o.hecha ? 'Respondida' : 'Sin responder'; }
    if (op.campo === 'subtarea') { const o = op.valor || {}; if (v === op.valor) return o.accion === 'quitar' ? 'Quitarla' : o.accion === 'hecha' ? (o.hecha ? 'Hecha' : 'Sin hacer') : String(o.txt || ''); return v == null ? 'No está' : v.txt != null ? v.txt : v.hecha != null ? (v.hecha ? 'Hecha' : 'Sin hacer') : 'Está'; }
    return '';
  }
  const opQue = op => (({ fecha: 'Fecha y hora', estado: 'Estado', cliEstado: 'Estado del cliente', capElegir: 'Caption elegido', capTexto: 'Caption retocado', tarea: 'Tarea', tareaNueva: 'Nueva', tareaTexto: 'Texto', tareaFecha: 'Fecha', tareaFin: 'Hasta', tareaCliente: 'Cliente', tareaClientes: 'Cliente', tareaPersonal: 'Personal', tareaHora: 'Hora', tareaCrear: 'Nueva', tareaDetalles: 'Detalles', notaHecha: 'Nota hecha', tareaEliminar: 'Eliminar', tareaDevolver: 'Deshacer', subtarea: 'Subtarea', sesNombre: 'Nombre', sesInicio: 'Fecha y hora', sesClientes: 'Clientes', sesMaterial: 'Material', sesTexto: 'Texto', sesPregunta: 'Pregunta', campEnt: 'Entregable', cobCobrada: 'Factura', cobEfectivo: 'Factura', entHecha: 'Entrega', trabEntregado: 'Entrega', trabLimite: 'Entregar antes del', entFecha: 'Fecha límite', entEliminar: 'Eliminar', entDevolver: 'Deshacer', cobVence: 'Vence', acuRenegociar: 'Renegociar el', videoPoner: 'Vídeo', citaNueva: 'Nueva', citaEliminar: 'Eliminar', avisoTipo: 'Avisos', avisoAuto: 'Avisos', avAjuste: 'Avisos', avisoCosa: 'Aviso' })[op.campo] || (op.campo === 'cmpItem' ? CMP_K[(op.valor || {}).k] : op.campo === 'cmpDato' ? CMP_D[(op.valor || {}).k] : '') || op.campo) + (op.etq ? ' · ' + op.etq : '');   // op.etq: la subtarea, la cosa del material o el apartado (revisión del lote B)
  // guardar de fondo (D-271, punto 9): sin hoja que tape la pantalla; sus pasos (coger, aplicar, subir, soltar) llenan el monograma
  const alPaso = n => { TRAB.guardar = [0, 0.25, 0.5, 1][n] ?? 1; trabajo(); };   // el monograma, un cuarto por paso
  // lo que se está guardando: la pantalla enseña ya el valor nuevo, con un aro en el sitio de su flecha
  const enCurso = (key, slot, campo, k) => { const l = opsLeer().filter(x => x.estado === 'nueva' && x.slot === slot && campoBase(x.campo) === campoBase(campo) && (key == null || x.key === key) && (k == null || (x.valor || {}).k === k)); return l.length ? l[l.length - 1] : null; };
  const GIRA = '<span class="mv-gira" role="img" aria-label="Guardando"></span>';
  // una pregunta de un guardado de fondo sale cuando Kevin no tiene otra hoja abierta (nunca le cierra la que está usando)
  async function sinHoja() { for (let i = 0; i < 2400 && capas.querySelector('.hoja.on:not([data-permanente])'); i++) await new Promise(r => setTimeout(r, 250)); }
  // «<aparato> no contesta»: esperar más, usarla aquí o dejarlo (D-254, D-268); cerrada de otro modo (atrás, Esc) es «Ahora no»
  function hojaNoContesta(e, que) {
    return new Promise(res => {
      const quien = corto2(e.dispositivo), h = e.latido ? X().localTime(e.latido) : '', n = +e.cola || 0;
      const el = hoja(`<h2>${esc(quien)} no contesta</h2>${que ? `<p class="ex">Para guardar ${que}.</p>` : ''}<p class="ex">${h ? `Está dormido o cerrado desde las ${esc(h)}. ` : ''}${n ? `Tenía ${esc(plural(n, 'cambio', 'cambios'))} sin subir: se quedan allí, en «quedó sin subir».` : 'No tenía cambios sin subir.'}</p><div class="llave" style="margin:0">${ic('mac')}<span>Al volver a abrirla en ${esc(quien)}, verá lo que cambies aquí.</span></div><div class="botones"><button type="button" class="btn sua" data-r="esperar">Esperar</button><button type="button" class="btn pri" data-r="forzar" data-foco>Usarla aquí</button></div><div class="botones" style="grid-template-columns:1fr;margin-top:8px"><button type="button" class="btn sua" data-r="no">Ahora no</button></div>`, { pregunta: true, etiqueta: quien + ' no contesta', alCerrar: () => res('no') });
      el.addEventListener('click', ev => { if (!el.isConnected) return; const b = ev.target.closest('[data-r]'); if (b) { res(b.dataset.r); cerrarEsta(el); } });
    });
  }
  // el choque: el Mac cambió lo mismo mientras tanto; los dos valores y Kevin decide (R3). Cerrada sin decidir, el cambio espera en
  // «sin subir». Elegir un caption de una tanda que Kevin no vio no se ofrece: vuelve a elegir
  function hojaChoque(op, ch) {
    return new Promise(res => {
      const otraTanda = op.campo === 'capElegir' && (ch.visto || {}).at !== (ch.ahora || {}).at;
      const fila = (k, v) => `<div class="campo" style="cursor:default"><span class="k">${k}</span><span class="v" style="white-space:normal">${esc(v)}</span></div>`;
      // dos vídeos: también sus medidas y cuándo se subió cada uno, por el nombre de su archivo (D-619); sin ellos, lo que haya
      // una factura cobrada en los dos sitios, de otra manera (D-735): también la que no es en efectivo dice cómo
      const dos = campoBase(op.campo) === 'cobCobrada' && !!(op.valor || {}).cobrada && !!(ch.ahora || {}).cobrada;
      const txt = v => dos ? opTexto(op, v) + (v.efectivo ? '' : ' · transferencia') : op.campo !== 'videoPoner' || !v || !M.video ? opTexto(op, v) : [opTexto(op, v), v.ancho && v.alto ? `${v.ancho} × ${v.alto}` : '', M.video.subido ? M.video.subido(v) : ''].filter(Boolean).join(' · ');
      const cuerpo = otraTanda
        ? `<p class="ex">Llegó otra tanda de captions desde que la viste: lo que elegiste era de la anterior. Vuelve a elegir en «Captions».</p><div class="botones" style="grid-template-columns:1fr"><button type="button" class="btn pri" data-r="mesa" data-foco>Entendido</button></div>`
        : `<p class="ex">${esc(opQue(op))}${op.nombre ? ` de <b>${esc(op.nombre)}</b>` : ''}: ${esc(porQueChoque(op, ch))}</p><div class="grupo">${fila('Lo tuyo', txt(op.valor))}${fila('En la Mesa', txt(ch.ahora))}</div><div class="botones"><button type="button" class="btn sua" data-r="mesa">Dejar lo de la Mesa</button><button type="button" class="btn pri" data-r="mio" data-foco>Usar lo mío</button></div>`;
      const el = hoja(`<h2>${otraTanda ? 'Otra tanda de captions' : 'Cambió en la Mesa'}</h2>${cuerpo}`, { pregunta: true, etiqueta: 'Cambió en la Mesa', alCerrar: () => res('cerrar') });
      el.addEventListener('click', ev => { if (!el.isConnected) return; const b = ev.target.closest('[data-r]'); if (b) { res(b.dataset.r); cerrarEsta(el); } });
    });
  }
  function porQueChoque(op, ch) {   // lo que cambió en la Mesa desde que lo viste, cuando los dos valores se leen igual
    const v = ch.visto || {}, a = ch.ahora || {};
    if (op.campo === 'estado' && v.v === a.v && v.sig !== a.sig) return 'desde que la viste cambió su caption, foto o contexto. Mírala antes de decidir.';
    if (op.campo === 'capTexto' && v.at !== a.at) return 'llegó otra tanda de captions desde que empezaste a retocarlo.';
    return 'mientras lo cambiabas, se cambió en otro aparato.';
  }
  // coger la Mesa (con «no contesta» si toca); true si la tiene, false si Kevin dijo «Ahora no»
  async function cogerMesa(prog) {
    try { await MV().reclamar(); } catch (e) { /* esta pestaña */ }
    let t = await M.nube.tomar();
    for (;;) {
      if (t && t.hecho) return true;
      if (t && t.espera) {
        await sinHoja();
        const r = await hojaNoContesta(t.espera, prog && prog.que);
        if (r === 'no') return false;
        if (prog) prog.paso(0);
        t = r === 'forzar' ? await M.nube.forzarAqui(t.espera.turno) : await M.nube.tomar({ esperar: true });
        if (t && t.otraVez) t = await M.nube.tomar();
        continue;
      }
      if (t && /^(parada|dormida)$/.test(t.error)) throw new Error('La Mesa sigue en otra pestaña de este iPhone: tu cambio espera en «sin subir».');
      if (t && t.error === 'apagada') throw new Error('Sin nube en este iPhone: tu cambio espera en «sin subir».');
      throw new Error(t && t.error === 'sin_conexion' ? X().caida('espera', '', ST.red) : t && t.error === 'sin_sesion' ? 'Tu sesión se cerró: entra otra vez.' : t && t.error === 'verificacion' ? 'Falta el código de tu app.' : 'No se pudo coger la Mesa' + (t && t.error ? ` (${t.error})` : '') + '.');
    }
  }
  // apuntar: la operación entra en la cola (un doble toque, una vez; otra del mismo campo que aún no se aplicó, sustituida)
  function apuntar(ops, estado) {
    const l = opsLeer(), nuevas = [];
    for (const op0 of [].concat(ops || [])) {
      const f = firma(op0);
      if (l.some(x => x.estado === 'nueva' && firma(x) === f) || nuevas.some(x => firma(x) === f)) continue;
      const op = { ...op0, id: op0.id || nuevoOp(), at: Date.now(), estado };
      if (conBytes(op0.valor)) VIVOS.set(op.id, op0.valor);   // D-682
      // la sustituida se va con lo atado a ella (tras): un fin atado a una fecha que ya no va, no entra suelto (D-592)
      const fuera = new Set(l.filter(x => x.id !== ENVUELO && mismoCampo(x, op)).map(x => x.id));
      for (const x of l) if (x.tras && fuera.has(x.tras) && x.id !== ENVUELO) fuera.add(x.id);
      for (let i = l.length - 1; i >= 0; i--) if (fuera.has(l[i].id)) { VIVOS.delete(l[i].id); l.splice(i, 1); }
      nuevas.push(op);
    }
    // una atada (tras) cuya operación no quedó apuntada (era repetida de otra que se guarda) no entra sola: sería el aviso de algo que no existe
    const van = nuevas.filter(x => !x.tras || nuevas.some(y => y.id === x.tras) || l.some(y => y.id === x.tras));
    if (van.length) opsGuardar([...l, ...van]);
    return van.map(x => x.id);
  }
  // guardar: apunta y aplica lo nuevo con la Mesa cogida un momento. Lo que llega mientras se guarda se aplica en la misma vuelta
  // (o en la siguiente): nunca se descarta. true si sus operaciones se aplicaron
  const nubeLista = () => !!(M.nube && M.nube.tomar) && ST.fase !== 'apagada', puedeGuardar = () => !sinRed() && nubeLista() && !/^(vieja|sin_sesion|sin_codigo|otra_cuenta)$/.test(ST.fase);   // what guardar needs to write now; those phases are known before tapping (D-507)
  async function guardar(ops, o = {}) {
    LLEGA = null;   // ya está haciendo algo suyo: el filtro no se va solo (D-886)
    const red = !sinRed(), nube = nubeLista();
    const ids = apuntar(ops, red && nube ? 'nueva' : 'quedo');
    pintarSiQuieto();   // lo que se ve al tocar sale en el acto: el valor nuevo con su aro (D-271, punto 9)
    if (!red) { aviso(X().caida('espera', '', ST.red), { error: true, ms: 7000 }); return false; }   // sin red, o el servidor que no contesta (D-683)
    if (!nube) { aviso('Sin nube en este iPhone: tu cambio espera en «sin subir».', { error: true, ms: 7000 }); return false; }
    for (let i = 0; RUN && !RUN.g && i < 50; i++) { const r0 = RUN; await r0.catch(() => null); if (RUN === r0) break; }   // «Subir encima» o «Descartar» de la nube en marcha: primero acaba (nunca en bucle)
    if (!RUN) {
      ST.guardando = true; pintarChip();
      const p = (async () => { let oo = o; do { OTRA = false; await correr(oo, ESCRITOS); oo = {}; } while (OTRA && opsLeer().some(x => x.estado === 'nueva')); })();
      RUN = p; RUN.g = true;
      p.catch(() => null).then(() => { if (RUN === p) RUN = null; ST.guardando = false; TRAB.guardar = null; trabajo(); pintarChip(); });   // se limpia desde fuera: aunque algo fallara antes de su primer await
    } else OTRA = true;
    await RUN;
    if (o.estricto) return ids.length > 0 && ids.every(id => APLICADO.has(id));   // its «Deshacer» only for what was really written
    return !ids.length || !opsLeer().some(x => ids.includes(x.id));
  }
  async function correr(o, escritos = new Map()) {
    const quien = ST.tiene && ST.tiene.dispositivo ? corto2(ST.tiene.dispositivo) : '';
    const prim = opsLeer().find(x => (o.solo ? o.solo.includes(x.id) : x.estado === 'nueva'));
    const prog = { paso: n => alPaso(n), h: null, que: prim ? esc(`«${opQue(prim).toLowerCase()}»${prim.nombre ? ' de ' + prim.nombre : ''}`) : '' };
    const toca = x => (o.solo ? o.solo.includes(x.id) : x.estado === 'nueva');
    const res = { ok: 0, dejados: 0, quedan: 0, por: {}, fallos: [], avisos: [], donde: [] }, hechos = new Set(), caido = new Map();   // caido: la que no entró (su motivo, o 'fuera')
    const queda = (ids, motivo) => { if (!ids.length) return; opsMarcar(ids, 'quedo'); const l = opsLeer(), n = ids.filter(id => { const x = l.find(y => y.id === id); return !x || !opHijo(x, l); }).length; res.quedan += n; res.por[motivo] = (res.por[motivo] || 0) + n; };   // una atada cuenta con la suya (D-581)
    const motivoDe = e => (e === 'sin turno' ? 'turno' : e === 'sin decidir' ? 'decidir' : 'fallo');
    let s = null;
    try {
      prog.paso(0);
      if (!(await cogerMesa(prog))) { opsMarcar(opsLeer().filter(toca).map(x => x.id), 'quedo'); aviso('Tu cambio espera en «sin subir».', { ms: 6000 }); pintarSiQuieto(); return; }   // vuelve lo de la Mesa
      prog.paso(1);
      vuelta: for (;;) {
        const lista = opsLeer().filter(x => toca(x) && !hechos.has(x.id));
        if (!lista.length) break;
        for (const op0 of lista) {
          const op = VIVOS.has(op0.id) ? { ...op0, valor: VIVOS.get(op0.id) } : op0;   // with its bytes, if this page has them (D-682)
          hechos.add(op.id);
          if (!opsLeer().some(x => x.id === op.id)) continue;   // sustituida por otra del mismo campo mientras tanto
          if (op.tras && caido.has(op.tras)) { const m = caido.get(op.tras); if (m === 'fuera') opsQuitar(op.id); else opsMarcar([op.id], 'quedo'); caido.set(op.id, m); continue; }   // atada a una que no entró: va con ella, sin contarse aparte (D-581)
          ENVUELO = op.id;
          // «Subir encima»: lo tuyo encima (R4), salvo un caption elegido de otra tanda, que nunca se elige a ciegas
          const ciego = o.solo && op.campo === 'capElegir';
          let r = await MV().aplicar(o.solo && !ciego ? { ...op, forzar: true } : op);
          if (r && r.choque && ciego) r = (r.choque.visto || {}).at !== (r.choque.ahora || {}).at ? { error: 'Llegó otra tanda de captions: vuelve a elegir' } : await MV().aplicar({ ...op, forzar: true });
          if (r && r.choque && escritos.has(campoDe(op)) && mismoEscrito(op, r.choque.ahora, escritos.get(campoDe(op)))) { ANTES.set(op.id, r.choque.ahora); r = await MV().aplicar({ ...op, forzar: true }); }   // lo que «cambió» lo escribió esta misma vuelta
          if (r && r.choque) {
            await sinHoja();
            const a = await hojaChoque(op, r.choque); if (a === 'mio') ANTES.set(op.id, r.choque.ahora);
            prog.paso(1);
            r = a === 'mio' ? await MV().aplicar({ ...op, forzar: true }) : a === 'mesa' ? { ok: true, dejado: true } : { error: 'sin decidir' };
          }
          ENVUELO = null;
          if (r && r.ok) { opsQuitar(op.id); if (r.dejado) { res.dejados++; caido.set(op.id, 'fuera'); } else { res.ok++; if (!op.tras) res.donde.push(op.okTexto || ''); hoyAplicada(op); if (!r.ya) APLICADO.add(op.id); const vv = /^(tareaNueva|tareaCrear|citaNueva)$/.test(op.campo) ? null : await MV().valor(op).catch(() => null); escritos.set(campoDe(op), vv && !vv.error ? { guardado: vv.v } : op.valor); } res.avisos.push(...(r.avisos || [])); if (r.avisoMal && !res.avisoMal) res.avisoMal = r.avisoMal; if (op.campo === 'capTexto') lsS(K_BORR(op.key, op.slot, op.valor.k), null); }
          else if (r && pasajero(r.error)) {
            queda([op.id], motivoDe(r.error)); caido.set(op.id, motivoDe(r.error));
            if (r.error === 'sin turno') { queda(opsLeer().filter(x => toca(x) && x.estado === 'nueva' && !hechos.has(x.id)).map(x => x.id), 'turno'); break vuelta; }
          }
          else { opsQuitar(op.id); res.fallos.push(errorTexto(r && r.error)); caido.set(op.id, 'fuera'); }
        }
        if (o.solo) break;
      }
      prog.paso(2);
      M.nube.retener(false);
      s = await M.nube.soltar();
      prog.paso(3);
    } catch (e) {
      opsMarcar(opsLeer().filter(x => toca(x) && x.estado === 'nueva').map(x => x.id), 'quedo');
      try { M.nube.retener(false); if (M.nube.conTurno && M.nube.conTurno()) M.nube.soltar(); } catch (x) { /* */ }
      ENVUELO = null;
      aviso((e && e.message) || 'No se pudo guardar: tu cambio espera en «sin subir».', { error: true, ms: 8000 });
      await releerTodo();
      return;
    }
    // un solo aviso, el que más importa: lo que no se pudo, lo que se perdió al soltar, lo que espera, y si no, «Guardado»
    const mas = n => (n > 1 ? ` (y ${n - 1} más)` : '');
    if (res.fallos.length) aviso(res.fallos[0] + mas(res.fallos.length), { error: true, ms: 8000 });
    else if (s && s.error === 'perdida') aviso('La Mesa pasó a otro aparato antes de subir: tu cambio está en «sin subir».', { error: true, ms: 8000 });
    else if (res.quedan) { const n = plural(res.quedan, 'cambio espera', 'cambios esperan'); aviso(res.por.turno ? `La Mesa se soltó a mitad: ${n} en «sin subir».` : res.por.fallo ? `No se pudo guardar en este iPhone: ${n} en «sin subir».` : `Sin decidir: ${n} en «sin subir».`, { error: true, ms: 8000 }); }
    else if (s && s.error === 'sin_conexion') aviso(X().caida('guardado', '', ST.red), { ms: 8000 });   // the network or the server (D-683)
    else if (s && s.error) aviso('Guardado en este iPhone; aún no ha subido: lo intenta otra vez solo.', { ms: 8000 });
    else if (res.ok) { const dd = [...new Set(res.donde)], donde = dd.length === 1 && dd[0] ? dd[0] : 'Guardado.'; aviso(res.avisoMal || (res.avisos.length ? res.avisos[0] : donde), { ok: !res.avisoMal, error: !!res.avisoMal, ms: res.avisos.length ? 8000 : donde.length > 50 ? 6000 : 4200 }); }   // a long «where» stays longer   // «Guardado en …» si todo lo aplicado lo dice igual (D-580)
    else if (res.dejados) aviso('Se queda lo de la Mesa.', { ms: 4200 });
    await releerTodo();
  }
  function mismoEscrito(op, ahora, v) {
    const deQ = campoBase(op.campo) === 'tareaCliente' ? q => (q === 'personal' ? q : [].concat(q || []).sort()) : q => q ?? null;   // de quién es, con la forma de cualquiera de sus tres operaciones (D-837)
    if (v && typeof v === 'object' && 'guardado' in v) return JSON.stringify(deQ(ahora)) === JSON.stringify(deQ(v.guardado));   // como quedó escrito
    if (op.campo === 'fecha') { const iso = v && typeof v === 'object' ? (v.hora ? X().madridISO(v.dia, v.hora) : v.dia) : v; return !!iso && !!ahora && X().sameDate(iso, ahora); }
    if (op.campo === 'estado') return !!ahora && (ahora.v || null) === ((v && v.v) || null) && String(ahora.motivo || '') === String((v && v.v === 'cancelado' && v.motivo) || '');
    if (op.campo === 'cliEstado') return !!ahora && ahora.estado === (v && v.estado) && String(ahora.motivo || '') === String((v && v.estado === 'cancelado' && v.motivo) || '').trim();   // D-642
    if (op.campo === 'capElegir') return !!ahora && ahora.pick === v;
    if (op.campo === 'capTexto') return !!ahora && ahora.texto === (v && v.texto);
    if (op.campo === 'tarea') return !!ahora && !!ahora.hecha === !!(v && v.hecha);
    if (op.campo === 'campEnt') return !!ahora && !!ahora.hecho === !!(v && v.hecho);   // D-394
    return false;
  }
  // lo que necesita la Mesa sin ser una operación («Subir encima» y «Descartar» de lo que apartó la nube): el mismo freno y la misma hoja
  async function conLaMesa(fn) {
    if (RUN) { aviso('Espera: se está guardando.'); return null; }
    let r = null;
    ST.guardando = true; pintarChip();
    const p = (async () => {
      const prog = { paso: n => alPaso(n), h: null, que: '' };
      try {
        prog.paso(0);
        if (!(await cogerMesa(prog))) return;
        prog.paso(1); r = await fn(); prog.paso(2);
      } catch (e) { r = { error: (e && e.message) || String(e) }; }
      finally {
        try { M.nube.retener(false); if (M.nube.conTurno && M.nube.conTurno()) await M.nube.soltar(); } catch (x) { /* */ }
      }
    })();
    RUN = p;
    await p.catch(() => null).then(() => { if (RUN === p) RUN = null; ST.guardando = false; TRAB.guardar = null; trabajo(); pintarChip(); });
    await releerTodo();
    return r;
  }
  const ERR = { publicada: 'Ya está publicada: no se mueve.', 'fuera de la mesa': 'Esa fecha cae fuera de este mes.', 'no existe': 'Ya no está: se quitó en otro aparato.', 'fecha no válida': 'Esa fecha no vale.', 'sin captions': 'Sin captions todavía.', 'una tarea necesita un texto': 'Una tarea necesita un texto.', 'una nota necesita un texto': 'Una nota necesita un texto.', 'una subtarea necesita un texto': 'Una subtarea necesita un texto.', 'cliente no válido': 'Ese cliente ya no está.', 'una sesión necesita un nombre': 'Una sesión necesita un nombre.', perdida: 'La Mesa se soltó antes de subir: sigue en «sin subir».', sin_conexion: 'Sin conexión: sube en cuanto vuelva la red.', no_subio: 'Aún no ha subido: lo intenta otra vez solo.' };
  const errorTexto = e => (e === 'sin_conexion' ? X().caida('sube', '', ST.red) : e ? ERR[e] || cap1(String(e)) + (/[.!?…]$/.test(String(e)) ? '' : '.') : 'No se pudo.');   // the core's rules already end in their stop (D-423)
  async function releerTodo() {
    // in Hoy, what is seen stays until it is read again, as releer() does (D-506): emptied, Hoy drew «Leyendo…» and went to the top
    const enHoy = RUTA.p === 'hoy', enCli = RUTA.p === 'clientes' && !!L.clientes;   // and in Clientes the same (D-779)
    if (!enHoy) L.hoy = null;
    if (!enCli) L.clientes = null;
    L.error = {};
    if (hayAv()) await M.avisos.leer().catch(() => null);   // D-474
    if (L.vista) { const v = await MV().mirar(L.vista.key).catch(() => null); L.vista = v && !v.error ? v : null; if (L.vista) await leerLineas(L.vista.client, true); }
    await leerTareas();
    if (RUTA.p === 'ses' && L.ses && L.ses.id) await leerSes(L.ses.id);   // tras guardar, la sesión con lo guardado (revisión del lote B)
    if (RUTA.p === 'cli' && RUTA.a) await leerCli(RUTA.a);   // D-312
    if (RUTA.p === 'esp' && RUTA.a) await leerEsp(RUTA.a);   // D-386
    if (RUTA.p === 'cmp' && RUTA.a) await leerCmp(RUTA.a);   // D-394
    // Hoy is read again without holding the save («Deshacer», the next change, D-507), and drawn when it comes; meanwhile what was applied
    // stays out (HOY_SALE). A failed read says so, never the old one as if read
    if (enHoy && RUTA.p === 'hoy') leerHoy().then(() => { if (L.error.hoy) L.hoy = null; if (RUTA.p === 'hoy') pintarSiQuieto(); });
    if (RUTA.p !== 'hoy') L.hoy = null;   // left meanwhile: read again on coming back
    if (enCli && RUTA.p !== 'clientes') L.clientes = null;
    else if (enCli) { leerClientes().then(() => { if (L.error.clientes) L.clientes = null; if (RUTA.p === 'clientes') pintarSiQuieto(); }); return; }   // drawn once, when it comes: the old one would show for a moment what was just changed as it was
    // a row on its way out isn't drawn again halfway (D-503), nor one open or under the finger (D-507): closing it draws what waits
    const fv = mvt() ? mvt().boton.falta() : 0;   // nor while its tick is being drawn (D-1194): it is saved, the row goes when it ends
    if (DZ.sale > 0 || DZ.gesto || DZ.abierta) PEND_PINTAR = true; else if (fv > 0) { PEND_PINTAR = true; setTimeout(pintarSiQuieto, fv); } else pintar();
  }
  const pAhora = () => { const v = L.vista; return v && v.key === RUTA.a ? v.posts.find(x => x.id === RUTA.b) : null; };
  async function aqui() { if (!L.vista || L.vista.key !== RUTA.a) return null; const S0 = X().S; if (!S0 || S0.key !== RUTA.a) { const v = await MV().mirar(RUTA.a); if (v && !v.error) L.vista = v; } return X().S; }

  // ---------- fecha y hora: un calendario y ruedas que se usan como las del iPhone, dibujados por la Mesa (D-270) ----------
  const HORAS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0')), MINS = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));
  function calendarioHTML(sel, mesVisto, lim, o = {}) {
    const d1 = mesVisto + '-01', pre = (dow(d1) + 6) % 7, ini = addD(d1, -pre), dias = Array.from({ length: 42 }, (_, i) => addD(ini, i));
    const puede = d => (!lim || (d >= lim.desde && d <= lim.hasta));
    const mAnt = X().addMonths(mesVisto, -1), mSig = X().addMonths(mesVisto, 1), hay = m => !lim || (m + '-31' >= lim.desde && m + '-01' <= lim.hasta);
    return `<div class="selcal"><div class="selcal-h"><b>${esc(mesNombre(mesVisto))} ${mesVisto.slice(0, 4)}</b><span><button type="button" class="ib" data-cal="${mAnt}" aria-label="Mes anterior"${hay(mAnt) ? '' : ' disabled'}>${ic('izq')}</button><button type="button" class="ib" data-cal="${mSig}" aria-label="Mes siguiente"${hay(mSig) ? '' : ' disabled'}>${ic('der')}</button></span></div>
      <div class="cal-s" aria-hidden="true">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}</div>
      <div class="selcal-g" role="grid" aria-label="${esc(mesNombre(mesVisto))}">${dias.map(d => { const en = d.slice(0, 7) === mesVisto, ok = en && puede(d); return `<button type="button" class="sd${en ? '' : ' otro'}${d === sel ? ' sel' : ''}${d === hoy() ? ' hoyd' : ''}" data-dia="${d}" aria-label="${esc(cap1(DL[dow(d)]) + ' ' + corto(d))}"${d === sel ? ' aria-pressed="true"' : ''}${ok ? '' : ' disabled'}${en ? '' : ' tabindex="-1" aria-hidden="true"'}>${+d.slice(8, 10)}</button>`; }).join('')}</div>
      ${o.pie ? `<div class="selcal-pie">${o.pie}</div>` : ''}</div>`;
  }
  // una rueda: desplazamiento nativo con imán (la inercia del iPhone), de 5 en 5, con la hora exacta en su sitio
  function ruedaHTML(nombre, vals, sel) {
    return `<div class="rueda" role="spinbutton" tabindex="0" data-rueda="${nombre}" aria-label="${nombre === 'h' ? 'Hora' : 'Minutos'}" aria-valuenow="${+sel}" aria-valuetext="${esc(sel)}" aria-valuemin="${+vals[0]}" aria-valuemax="${+vals[vals.length - 1]}"><div class="rueda-in">${vals.map(v => `<span data-v="${v}"${v === sel ? ' class="sel"' : ''}>${v}</span>`).join('')}</div></div>`;
  }
  function armarRueda(el, alCambiar) {
    const inn = el.querySelector('.rueda-in'), items = [...inn.children], alto = () => (items[0] ? items[0].offsetHeight : 0);
    let H = alto() || 40, en = Math.max(0, items.findIndex(s => s.classList.contains('sel')));   // en: la opción en la que está
    const idx = () => Math.max(0, Math.min(items.length - 1, Math.round(inn.scrollTop / H)));
    // al girar el iPhone cambia el alto de la fila: se mide otra vez y sigue en la misma hora (D-799)
    const marcar = () => { const n = alto(); if (n && n !== H) { H = n; ir(en); } const i = en = idx(); items.forEach((s, j) => { const d = Math.abs(j - i); s.style.setProperty('--d', Math.min(d, 3)); s.classList.toggle('sel', j === i); }); const v = items[i].dataset.v; el.setAttribute('aria-valuenow', +v); el.setAttribute('aria-valuetext', v); return v; };
    const ir = (i, suave) => { inn.scrollTo({ top: i * H, behavior: suave && !POCO.matches ? 'smooth' : 'auto' }); };
    requestAnimationFrame(() => { ir(en); marcar(); });
    const mira = new ResizeObserver(() => { if (!el.isConnected) mira.disconnect(); else if (alto() !== H) marcar(); }); if (items[0]) mira.observe(items[0]);
    let raf = 0, t = 0;
    inn.addEventListener('scroll', () => { if (!el.isConnected) return; if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (el.isConnected) marcar(); }); clearTimeout(t); t = setTimeout(() => { if (el.isConnected) alCambiar(marcar()); }, 140); }, { passive: true });   // una rueda ya quitada (la hoja se redibujó) no cambia nada
    el.addEventListener('keydown', e => { const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (!d) return; e.preventDefault(); ir(Math.max(0, Math.min(items.length - 1, idx() + d)), true); });
    inn.addEventListener('click', e => { const s = e.target.closest('[data-v]'); if (s) ir(items.indexOf(s), true); });
  }
  async function hojaFecha(p, v, sigue) {   // sigue(): from a swiped row (D-502), whether its screen is still the one it was tapped on
    if (p.publicada || p.tocaria === 'publicado') return aviso('Ya está publicada: no se mueve.');
    await aqui().catch(() => null);
    const lim = MV().dias(v.key) || null;
    if (sigue && !sigue()) return;
    if (!lim) return aviso(NO_MES, { error: true });   // its board could not be read: said, and nothing opens (a sheet without its limits would let any day be picked)
    let dia = p.fecha.dia || (lim && lim.desde) || hoy(), conHora = !p.fecha.sinHora && !!p.fecha.hora, hh = (p.fecha.hora || '13:00').slice(0, 2), mm = (p.fecha.hora || '13:00').slice(3, 5), mes = dia.slice(0, 7);
    const mins = MINS.includes(mm) ? MINS : [...MINS, mm].sort();
    const pinta = () => {
      const avisoZ = p.programada ? `<div class="aviso" style="margin:12px 0 0">${ic('alerta')}<span>Ya está programada en Instagram. Zernio seguirá con ${p.fecha.hora ? 'las ' + esc(p.fecha.hora) : 'su fecha'} hasta que se lo pidas a Claude.</span></div>` : '';
      return `<h2>Fecha y hora</h2><p class="ex">${esc(p.nombre)} · ${esc(p.tipo.txt)}</p>${calendarioHTML(dia, mes, lim)}
        ${conHora ? `<div class="ruedas"><span class="banda"></span>${ruedaHTML('h', HORAS, hh)}<b class="dos">:</b>${ruedaHTML('m', mins, mm)}</div><button type="button" class="lnk" data-a2="sinhora" style="margin:4px auto 0;display:flex">Sin hora</button>` : `<button type="button" class="campo" data-a2="ponhora" style="margin-top:10px;border-radius:16px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line2)"><span class="k">Hora</span><span class="v">Sin hora</span><span class="chev">${ic('der')}</span></button>`}
        ${avisoZ}<div class="pie"><div class="botones"><button type="button" class="btn sua" data-a2="cancelar">Cancelar</button><button type="button" class="btn pri" data-a2="guardar">Guardar</button></div></div>`;
    };
    const h = hoja(pinta(), { etiqueta: 'Fecha y hora' });
    const armar = () => { h.querySelectorAll('[data-rueda]').forEach(r => armarRueda(r, x => { if (r.dataset.rueda === 'h') hh = x; else mm = x; })); };
    const leerRuedas = () => { if (!conHora) return; const rh = h.querySelector('[data-rueda="h"]'), rm = h.querySelector('[data-rueda="m"]'); if (rh) hh = rh.getAttribute('aria-valuetext') || hh; if (rm) mm = rm.getAttribute('aria-valuetext') || mm; };
    const repinta = () => { leerRuedas(); const y = h.scrollTop; h.innerHTML = `<div class="asa" aria-hidden="true"></div>` + pinta(); arrastrable(h); armar(); h.scrollTop = y; };
    armar();
    h.addEventListener('click', async e => { if (!h.isConnected) return;
      const d = e.target.closest('[data-dia]'); if (d && !d.disabled) { dia = d.dataset.dia; return repinta(); }
      const c = e.target.closest('[data-cal]'); if (c && !c.disabled) { mes = c.dataset.cal; return repinta(); }
      const b = e.target.closest('[data-a2]'); if (!b) return;
      if (b.dataset.a2 === 'cancelar') return cerrarHojas();
      if (b.dataset.a2 === 'sinhora') { leerRuedas(); conHora = false; return repinta(); }
      if (b.dataset.a2 === 'ponhora') { conHora = true; return repinta(); }
      if (b.dataset.a2 === 'guardar') {
        leerRuedas();   // lo que se ve, aunque el dedo acabe de soltarla
        const valor = conHora ? { dia, hora: `${hh}:${mm}` } : { dia };
        const igual = p.fecha.dia === dia && (conHora ? p.fecha.hora === valor.hora : !p.fecha.hora);
        con(b, () => { cerrarHojas(true); if (igual) return; guardar({ key: v.key, slot: p.id, campo: 'fecha', valor, visto: p.fecha.iso, nombre: p.nombre }); });
      }
    });
  }
  C.fecha = () => { const p = pAhora(); if (p) hojaFecha(p, L.vista); };

  // la pregunta de cancelar una publicación (D-461), una sola: el paso de «Cancelado» de su hoja «Estado» y, directa, desde su fila
  // deslizada (D-502). av: la línea de dónde sigue programada, del núcleo. Y su operación, con el motivo que haya en la hoja
  const cancHTML = (p, av) => `<h2 class="mv-conf-t">¿Cancelar «${esc(p.nombre)}»?</h2><p class="ex mv-conf-x">${esc(p.fecha && p.fecha.dia ? campoFecha(p.fecha) : 'Sin fecha')}</p><div data-motivo><textarea class="mv-conf-mt" rows="2" maxlength="500" placeholder="Motivo (opcional)" aria-label="Motivo (opcional)" data-mot>${esc(p.motivo || '')}</textarea></div>${av ? `<p class="mv-conf-z">${esc(av)}</p>` : ''}<div class="pie"><div class="botones mv-conf"><button type="button" class="btn pri" data-a2="cancelarpub">Sí, cancelar</button><button type="button" class="btn sua" data-a2="cancelar">No, dejarla</button></div></div>`;
  const cancOp = (h, p, v, visto) => ({ key: v.key, slot: p.id, campo: 'estado', valor: { v: 'cancelado', motivo: h.querySelector('[data-mot]').value }, visto, nombre: p.nombre });
  // ---------- el estado (la hoja de la v3; el porqué de cada uno, del núcleo) ----------
  const SUB = { aprobado: 'Aprobada: lista para programar', noaprobado: 'El cliente pidió cambios', programado: 'Ya está en Zernio', publicado: 'Ya salió en Instagram', cancelado: 'Sale del mes; no se borra nada' };
  C.estado = async () => {
    const p = pAhora(), v = L.vista; if (!p) return;
    await aqui();
    const l = MV().estadosPosibles(v.key, p.id), visto = (await MV().valor({ key: v.key, slot: p.id, campo: 'estado' })).v;
    const h = hoja(`<h2>Estado</h2><p class="ex">${esc(p.nombre)} · ahora ${esc(p.estado.txt)}</p><div class="estados">${l.map(x => `<button type="button" class="estado-op${x.actual ? ' on' : ''}" data-v="${x.v || ''}"${x.ok ? '' : ' disabled'}${x.actual ? ' aria-current="true"' : ''}><span class="es ${esc(x.k)}">${marcaEst(x.k)}<span>${esc(x.txt)}<br><span class="sub">${esc(x.v ? SUB[x.v] : 'Lo que dicen sus datos')}</span>${x.ok ? '' : `<span class="porque">${esc(cap1(x.porque))}</span>`}</span></span>${x.actual ? `<span class="ck">${ic('check', 2.25)}</span>` : ''}</button>`).join('')}</div><div data-motivo hidden><span class="lbl">Motivo (opcional)</span><textarea rows="2" maxlength="500" data-mot>${esc(p.motivo || '')}</textarea></div><div class="pie"><div class="botones"><button type="button" class="btn sua ancho" data-a2="cancelar">Cancelar</button></div></div>`, { etiqueta: 'Estado' });
    h.addEventListener('click', e => { if (!h.isConnected) return;
      const b = e.target.closest('.estado-op'), c = e.target.closest('[data-a2]');
      if (c && c.dataset.a2 === 'cancelar') return cerrarHojas();
      if (c && c.dataset.a2 === 'cancelarpub') { const op = cancOp(h, p, v, visto); cerrarHojas(true); return guardar(op); }
      if (!b || b.disabled) return;
      const nv = b.dataset.v || null, x = l.find(y => (y.v || null) === nv);
      if (x && x.actual && nv !== 'cancelado') return cerrarHojas();
      if (nv === 'cancelado') {   // D-082, D-461: the step of its reason (optional) is its question, without one more tap; the line of
        // where it is programmed, from the core (only for a Programada). The keyboard, only if Kevin touches the reason
        const av = (x && x.aviso) || '';
        rehacerHoja(h, `<div class="asa" aria-hidden="true"></div>` + cancHTML(p, av));
        h.setAttribute('aria-label', 'Cancelar publicación'); const t = h.querySelector('h2'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
        return;
      }
      cerrarHojas(true); guardar({ key: v.key, slot: p.id, campo: 'estado', valor: { v: nv }, visto, nombre: p.nombre });
    });
  };

  // ---------- captions: elegir y retocar (su borrador sobrevive a que iOS cierre la app) ----------
  C.elegir = b => { const p = pAhora(), v = L.vista; if (!p || !p.captions) return; guardar({ key: v.key, slot: p.id, campo: 'capElegir', valor: +b.dataset.k, visto: { at: p.captions.at, pick: p.captions.pick }, nombre: p.nombre }); };
  const K_BORR = (key, slot, k) => `mesa-movil-borrador:${key}|${slot}|${k}`;
  let RET0 = null;
  const baseDe = (key, slot, k) => (RET0 && RET0.key === key && RET0.slot === slot && RET0.k === k ? RET0.base : null);
  // el borrador guarda la versión de la que salió (su tanda y su texto): «Listo» compara con esa, nunca con lo que bajó entretanto
  const borrLeer = (key, slot, k) => { const t = lsG(K_BORR(key, slot, k)); if (t == null) return null; try { const o = JSON.parse(t); if (o && typeof o.texto === 'string') return o; } catch (e) { /* uno de antes, solo texto */ } return { texto: t, base: null }; };
  const borrPoner = (key, slot, k, texto, base) => lsS(K_BORR(key, slot, k), JSON.stringify({ texto, base }));
  C.pantRetocar = () => {
    const v = L.vista, p = v && v.key === RUTA.a && v.posts.find(x => x.id === RUTA.b), k = +RUTA.c, o = p && p.captions && p.captions.opciones.find(x => x.k === k);
    if (!o) return top({ atras: 'Captions', destino: `cap/${RUTA.a}/${RUTA.b}` }) + `<main class="main sin-tabs">${vacio('Este caption ya no está', 'Vuelve a los captions.')}</main>`;
    const b = borrLeer(v.key, p.id, k), borr = b ? b.texto : null, txt = borr != null ? borr : o.texto;
    RET0 = { key: v.key, slot: p.id, k, base: { at: p.captions.at, texto: o.texto } };   // lo que enseña esta pantalla: la base si aún no hay borrador
    const cambio = b && b.base && (b.base.at !== p.captions.at || b.base.texto !== o.texto);   // cambió en la Mesa desde que empezaste
    return top({ atras: 'Captions', destino: `cap/${v.key}/${p.id}`, t: 'Retocar', r: `<button type="button" class="back" style="padding:0 12px;font-weight:600" data-a="listo"${sinRed() ? ' disabled' : ''}>Listo</button>` }) + `<main class="main sin-tabs" id="contenido">
      <div class="editor"><textarea data-ret aria-label="Caption ${k + 1}, tono ${esc(o.tono)}" maxlength="2200">${esc(txt)}</textarea>
      <div class="cuenta"><span>Tono ${esc(o.tono)}${o.editada || txt !== o.original ? ' · retocado' : ''}${borr != null && borr !== o.texto ? ' · borrador sin guardar' : ''}</span><span class="num${txt.length > 2200 ? ' sobra' : ''}" data-cuenta>${miles(txt.length)} / 2.200</span></div></div>${cambio ? '<p class="solo-mac">Este caption cambió en la Mesa desde que empezaste a retocarlo: si guardas tu retoque, verás los dos.</p>' : ''}${sinRed() ? `<p class="solo-mac">${X().caida('cola', '', ST.red)}: no se puede guardar ahora (el borrador se queda).</p>` : ''}</main>`;
  };
  C.alEscribir = e => {
    const t = e.target;
    if (t.matches('[data-ret]')) {
      const k = +RUTA.c, b = borrLeer(RUTA.a, RUTA.b, k), p = pAhora(), o = p && p.captions && p.captions.opciones.find(x => x.k === k);
      borrPoner(RUTA.a, RUTA.b, k, t.value, b && b.base ? b.base : baseDe(RUTA.a, RUTA.b, k) || (o ? { at: p.captions.at, texto: o.texto } : null));   // la base: lo que se veía al dibujar
      const c = raiz.querySelector('[data-cuenta]'); if (c) { c.textContent = `${miles(t.value.length)} / 2.200`; c.classList.toggle('sobra', t.value.length > 2200); } }
  };
  C.listo = async () => {
    const v = L.vista, p = pAhora(), k = +RUTA.c, o = p && p.captions && p.captions.opciones.find(x => x.k === k), t = raiz.querySelector('[data-ret]'); if (!o || !t) return;
    const b = borrLeer(v.key, p.id, k), base = b && b.base ? b.base : baseDe(v.key, p.id, k) || { at: p.captions.at, texto: o.texto };
    if (t.value === base.texto) {   // nada que guardar: lo de la Mesa se queda (aunque cambiara) y un retoque pendiente de ese caption, deshecho, se va
      lsS(K_BORR(v.key, p.id, k), null);
      opsGuardar(opsLeer().filter(x => !(x.campo === 'capTexto' && x.key === v.key && x.slot === p.id && (x.valor || {}).k === k && x.id !== ENVUELO)));
      return atras(`cap/${v.key}/${p.id}`);
    }
    const ok = await guardar({ key: v.key, slot: p.id, campo: 'capTexto', valor: { k, texto: t.value }, visto: base, nombre: p.nombre });
    if (ok) atras(`cap/${v.key}/${p.id}`);
  };

  // ---------- contestar al cliente (va a su web con tu sesión, sin coger la Mesa: D-244, R2) ----------
  let RESP_VA = false;   // while it checks and sends, writing doesn't light «Enviar» again (one message, D-623)
  C.contestar = async b => {
    const p = pAhora(), t = raiz.querySelector('[data-resp]'); if (!p || !t || !t.value.trim() || RESP_VA) return;
    RESP_VA = true; b.disabled = true; const err = raiz.querySelector('[data-resp-err]'), v = t.value.trim();
    try {
      const c = comentariosDe(p.id), suyo = c && c.pid;   // whose draft, taken before sending: in a colab the other client's post has the same id
      const B = await aqui(); const r = B ? await M.web.contestar(B, p.id, v, () => t.value.trim() === v) : { error: 'Abre la publicación otra vez.' };
      if (r && r.ok) { if (t.value.trim() === v) { if (suyo) lsS('mesa-movil-resp:' + suyo, null); t.value = ''; } await leerConv(L.vista.key); pintar(); aviso('Enviado a su web.', { ok: true }); }   // what was written meanwhile stays
      else if (!(r && r.cambiado) && err) { err.hidden = false; err.textContent = (r && r.error) || 'No se pudo enviar.'; }   // written over while checking: nothing to say, the next tap checks it
    } finally { RESP_VA = false; if (b.isConnected) b.disabled = !t.value.trim() || sinRed(); }
  };

  // ---------- tareas y notas ----------
  // lo que dan los botones de una fila deslizada (D-388): operaciones, como todo cambio; eliminar no pregunta y deja «Deshacer»
  function dzSalir(w) {   // the row goes: out to the left and its height folds (D-388; apple-design); with less motion, it fades
    // without the network or the cloud its change stays «sin subir» and the row with it: it only closes (the save's notice says why, D-507)
    if (!puedeGuardar()) { if (DZ.abierta === w) dzCerrar(true); else if (w && w.isConnected) dzPoner(w, 0, true); return Promise.resolve(); }
    return new Promise(res => { if (DZ.abierta === w) DZ.abierta = null; if (!w || !w.isConnected) return res(); w.querySelectorAll('.mv-dzb').forEach(b => { b.tabIndex = -1; });
      w.style.height = w.offsetHeight + 'px'; w.classList.add('dz-sale'); if (!POCO.matches) dzPoner(w, -w.offsetWidth, false);
      DZ.sale++; requestAnimationFrame(() => { w.style.height = POCO.matches ? '' : '0px'; w.style.opacity = '0'; }); setTimeout(() => { DZ.sale--; res(); if (!DZ.sale && PEND_PINTAR) setTimeout(pintarSiQuieto, 0); }, POCO.matches ? 200 : 330); });   // what waited for the row to go is drawn now, whoever called
  }
  const dzNota = async (b, v) => { const x = itemDe(b.dataset.id), w = b.closest('.mv-dzw'); if (w && w.classList.contains('dz-sale')) return; if (!x || x.tipo !== 'nota' || !!x.hecha === v) { dzCerrar(true); return; } await dzSalir(w); guardar({ slot: x.id, campo: 'notaHecha', valor: { hecha: v }, visto: { hecha: !!x.hecha }, nombre: String(x.txt).split('\n')[0] }); };
  C.dzhecha = b => dzNota(b, true); C.dzvolver = b => dzNota(b, false);
  C.dzelim = async b => {
    const x = itemDe(b.dataset.id) || hoyK(b.dataset.id), w = b.closest('.mv-dzw'); if (w && w.classList.contains('dz-sale')) return; if (!x || !/^(tarea|nota)$/.test(x.tipo)) { dzCerrar(true); return; }   // from Tareas, or from Hoy (D-504)
    if (w) w.classList.add('dz-sale');   // already leaving: a second tap does nothing (second review)
    const rec0 = await M.personal.valor(x.id).catch(() => null), rec = rec0 && await enMemoria(rec0).catch(() => rec0); if (!rec) { if (w) w.classList.remove('dz-sale'); dzCerrar(true); aviso(ERR['no existe']); return releer(); }   // ya no estaba: dicho, y su lista se relee (D-504; antes volvía igual)
    await dzSalir(w);
    const nombre = String(x.txt).split('\n')[0], que = x.tipo === 'nota' ? 'Nota eliminada.' : 'Tarea eliminada.';
    if (await guardar({ slot: x.id, campo: 'tareaEliminar', valor: {}, visto: { existe: true }, nombre })) aviso(que, { ok: true, ms: 6000, accion: 'Deshacer', alAccion: () => guardar({ slot: x.id, campo: 'tareaDevolver', valor: { rec }, visto: { existe: false }, nombre }) });
  };
  // ---------- una sesión o una reunión deslizada (D-501): «Fecha» y «Eliminar» abren la hoja y la pregunta de su página ----------
  // El botón lee antes de abrir: nunca una hoja con datos a medias (su fin, «Sin fecha», su web). Mientras lee, su fila sigue abierta y
  // el botón, pulsado (aria-busy): el toque no parece perdido (D-503); la hoja, al abrirse, cierra la fila (con ella abierta, el primer
  // toque en la hoja solo la cerraría). Si no se pudo leer o ya no está, lo dice, no abre nada y la fila se cierra; otro toque mientras
  // lee no abre dos; y si entretanto se cambió de pantalla o se cerró la fila (tocar fuera es «no»), tampoco. Sin red no se cambia,
  // como en su página
  async function dzAbre(b, fn) {
    if (DZ.lee && performance.now() - DZ.lee < 5000) return;
    if (sinRed()) { DZ.tragar = performance.now(); dzCerrar(true); return aviso(noRed(), { error: true }); }
    const w = b.closest('.mv-dzw'), clave = w.dataset.dz, h0 = location.hash, t0 = DZ.lee = performance.now(), n0 = DZ.cierres;
    // su fila, por su clave (un repintado entretanto dibuja otro nodo para la misma fila) y sin haberse cerrado desde entonces
    const hay = () => !!capas.querySelector('.hoja'), suya = () => !!DZ.abierta && DZ.abierta.dataset.dz === clave && DZ.cierres === n0;
    const sigue = () => location.hash === h0 && !hay() && suya();
    // al acabar sin hoja, la fila se cierra y el toque siguiente no cae en ella (un segundo toque abriría su página)
    const soltar = () => { if (DZ.lee === t0) DZ.lee = 0; b.removeAttribute('aria-busy'); if (sigue()) { DZ.tragar = performance.now(); dzCerrar(); } };
    b.setAttribute('aria-busy', 'true');
    const tope = setTimeout(() => { if (DZ.lee !== t0) return; const s = sigue(); soltar(); if (s) aviso(errorTexto(), { error: true }); }, 5000);   // a read that never ends: said, and the row and its buttons are free again
    try { await fn(sigue); }
    catch (e) { if (sigue()) aviso(errorTexto(), { error: true }); }
    finally { clearTimeout(tope); soltar(); }
  }
  async function sesLeida(id, sigue) {
    const r = await sesLee(id); if (!sigue()) return null;   // the screen changed or its row was closed meanwhile: nothing, nor a notice
    if (r.error) { aviso(r.error, { error: true }); return null; }
    if (!r.v) { aviso(`${SES_FALTA[0]}: ${minus1(SES_FALTA[1])}`); releer(); return null; }
    return r.v;
  }
  const dzDe = clave => raiz.querySelector(`.mv-dzw[data-dz="${CSS.escape(clave)}"]`);
  C.dzcliest = b => dzAbre(b, sigue => C.cliest(b, sigue));   // a client's card slid in «Clientes» (D-643)
  C.dzsesfecha = b => dzAbre(b, async sigue => { const v = await sesLeida(b.dataset.id, sigue); if (!v) return; if (sinRed()) return aviso(noRed(), { error: true }); hojaSesFecha(v); });
  C.dzseselim = b => dzAbre(b, async sigue => {
    const id = b.dataset.id;
    // what its web has, read again as when its page opens (D-460), waiting for it a moment at most: late, the question fills it in
    const web = M.web && M.web.enSuWeb ? Promise.race([M.web.enSuWeb(id).then(l => { if (l) SES_WEB.set(id, l); }).catch(() => null), new Promise(r => setTimeout(r, 1500))]) : null;
    const v = await sesLeida(id, sigue); if (!v) return;
    await web; if (!sigue()) return;
    if (sinRed()) return aviso(noRed(), { error: true });   // the connection went while reading: said, as its page (its button is off there)
    hojaSesElim(v, async op => { await dzSalir(dzDe(id)); guardar(op); });   // the row goes and folds, as a task's (D-388); the list stays
  });
  // ---------- una publicación deslizada (D-502): «Fecha» abre la hoja de su página y «Cancelar», directa, su pregunta (D-461) ----------
  // Su publicación sale de la vista del tablero que se está viendo (la lista del mes o el día del calendario); la comprobación de verdad
  // es la de su página y se hace aquí, al pulsar: si su tablero no se pudo leer, se dice y no se abre nada
  const pubDe = b => { const v = L.vista, p = v && v.key === b.dataset.k && v.key === RUTA.a ? v.posts.find(x => x.id === b.dataset.id) : null; return p ? { v, p } : null; };
  async function pubLeida(b, sigue) {
    if (RUTA.p === 'hoy') {
      const v = await MV().mirar(b.dataset.k).catch(() => null);
      if (!sigue()) return null;
      if (sinRed()) { aviso(noRed(), { error: true }); return null; }
      if (!v || v.error) { aviso(NO_MES, { error: true }); return null; }   // its board could not be read: said, and nothing opens
      const p = v.posts.find(y => y.id === b.dataset.id);
      if (!p) { aviso(ERR['no existe']); releer(); return null; }   // taken out on another device: said, and Hoy read again
      if (pubQuieta(p)) { aviso(p.estado.k === 'cancelado' ? 'Ya está cancelada.' : ERR.publicada); releer(); return null; }   // cancelled or published meanwhile: as its page, it isn't moved nor cancelled again (D-507)
      return { v, p };
    }
    const x = pubDe(b), B = x ? await aqui().catch(() => null) : null;
    if (!sigue()) return null;
    if (sinRed()) { aviso(noRed(), { error: true }); return null; }   // the connection went while reading: said, as its page (its fields are off there)
    if (x && (!B || B.key !== x.v.key)) { aviso(NO_MES, { error: true }); return null; }
    if (!x || !B.slots.some(s => s.id === x.p.id)) { aviso(ERR['no existe']); releer(); return null; }   // it was taken out on another device and this list had not been read again
    return x;
  }
  C.dzpubfecha = b => dzAbre(b, async sigue => { const x = await pubLeida(b, sigue); if (x) await hojaFecha(x.p, x.v, sigue); });
  C.dzpubcanc = b => dzAbre(b, async sigue => {
    const x = await pubLeida(b, sigue); if (!x) return; const { v, p } = x;
    const c = MV().estadosPosibles(v.key, p.id).find(y => y.v === 'cancelado'), r = c ? await MV().valor({ key: v.key, slot: p.id, campo: 'estado' }).catch(() => null) : null;
    if (!sigue()) return;
    if (!c || !r || r.error) return aviso(NO_MES, { error: true });
    if (!c.ok) return aviso(errorTexto(c.porque));   // what its sheet «Estado» would say
    const h = hoja(cancHTML(p, c.aviso || ''), { etiqueta: 'Cancelar publicación' });
    h.addEventListener('click', async e => { if (!h.isConnected || !h.classList.contains('on')) return;
      const a = e.target.closest('[data-a2]'); if (!a) return;
      if (a.dataset.a2 === 'cancelar') return cerrarHojas();
      if (a.dataset.a2 !== 'cancelarpub') return;
      const op = cancOp(h, p, v, r.v); cerrarHojas(true);
      if (RUTA.b === 'cal' || RUTA.p === 'hoy') await dzSalir(dzDe(v.key + '|' + p.id));   // in the day of the calendar and in Hoy a cancelled one isn't listed: its row goes and folds (D-504); in the month's list it stays, already cancelled
      guardar(op);
    });
  });
  const opTarea = (x, v) => ({ slot: x.id, campo: 'tarea', valor: { hecha: v }, visto: { hecha: !v }, nombre: String(x.txt).split('\n')[0] });   // done or back: the same operation for its box and its row
  // en «Esta semana» y «Sin fecha», lo que se marca se va de la pantalla («Hechas hoy» está en Hoy): su aviso lleva «Deshacer» (D-763), como al deslizarla en Hoy
  C.hecha = async b => {
    const x = itemDe(b.dataset.id); if (!x) return; if (x.hecha || RUTA.p !== 'tareas' || parteTk() === 'hoy') { guardar(opTarea(x, !x.hecha)); return; }
    if (await guardar(opTarea(x, true), { estricto: true })) aviso(`${x.reunion ? 'Reunión' : x.tipo === 'sesion' ? 'Sesión' : 'Tarea'} hecha.`, { ok: true, ms: 6000, accion: 'Deshacer', alAccion: () => guardar(opTarea(x, false)) });
  };
  // «Hecha» of a task slid in Hoy (D-504), where it has no box: it goes and folds, and «Deshacer» brings it back
  C.dzthecha = async b => {
    const x = hoyK(b.dataset.id), w = b.closest('.mv-dzw'); if (w && w.classList.contains('dz-sale')) return; if (!x || x.tipo !== 'tarea' || x.hecha) { dzCerrar(true); return; }
    await dzSalir(w);
    if (await guardar(opTarea(x, true), { estricto: true })) aviso('Tarea hecha.', { ok: true, ms: 6000, accion: 'Deshacer', alAccion: () => guardar(opTarea(x, false)) });
  };
  // crear desde una barra (D-580 a D-582). Una sesión o una reunión: su hoja con lo de la barra; la barra se vacía al crearla
  // lo que no se verá donde estás (desde el día de un cliente, en otra parte de Tareas o fuera del filtro de un cliente): su aviso al
  // guardarla dice dónde está (D-580, D-582, D-765)
  function nbDonde(x, fecha, q) {   // q: de quién es (PERS, '' o sus clientes)
    if (x.fijo) return fecha ? `Guardado en Tareas, para el ${diaMin(fecha)}.` : 'Guardado en Tareas.';
    const p = TK_PARTES().find(q => q.k === M.personal.partes.de(fecha)), filtro = FILTRO_T && !esDe(q, FILTRO_T) ? `no sale con el filtro de ${tkDe()}.` : '';
    if (p.k !== x.parte) return `Guardado en «${p.titulo}»${fecha ? `, para el ${DS[dow(fecha)]} ${corto(fecha)}` : ''}` + (filtro ? '; ' + filtro : '.');
    return filtro ? 'Guardado: ' + filtro : '';
  }
  async function crearTarea(k) {
    const st = nbDe(k), x = nbCtx(k), tipo = st.tipo || 'tarea', i = raiz.querySelector(`.mv-nb[data-nb="${k}"] [data-nueva]`);
    nbDeLaApp(st, i);
    if (tipo === 'sesion' || tipo === 'reunion') return hojaCita(tipo === 'reunion', x.fijo ? x.cliente : nbCita(st) || deLista(filtroQ())[0] || '', x.fijo, { txt: st.txt.replace(/\s*\n\s*/g, ' ').trim(), fecha: nbFecha(st, x), alCrear: () => nbVaciar(k), donde: (f, c) => nbDonde(x, f, c) });
    if (!st.txt.trim()) { if (i) i.focus(); return; }
    const q = nbQuien(st, x); if (q == null) return preguntarDe(k, x);
    return nacer(k, x, q);
  }
  // guardar la tarea de la barra, de q (PERS, '' o sus clientes); h: la hoja que lo ha preguntado. Su texto y su día se leen aquí, no al abrir la pregunta (D-765)
  async function nacer(k, x, q, h) {
    const st = nbDe(k), txt = st.txt.trim(), fecha = nbFecha(st, x), per = q === PERS, l = deLista(q), donde = nbDonde(x, fecha, q), opT = nuevoOp();
    if (h) cerrarHojas();
    if (!txt) return;
    // de uno o de ninguno, la operación de siempre; personal o de varios, la que lo sabe decir (tareaCrear, mesa-movil-ops14), que pide un id «tk…»
    const id = M.personal.nuevoId(per || l.length > 1 ? 'tk' : 'tarea'), dia = fecha ? { fecha } : {};
    const ops = [{ id: opT, ...(per || l.length > 1 ? { campo: 'tareaCrear', valor: { id, txt, ...dia, ...(per ? { personal: true } : { clientes: l }) } } : { campo: 'tareaNueva', valor: { id, txt, tipo: 'tarea', ...dia, ...(l.length ? { cliente: l[0] } : {}) } }), nombre: txt, ...(donde ? { okTexto: donde } : {}) }];
    // su aviso, detrás de la tarea (la cola las aplica en orden) y atado a ella: si la tarea no entra, él tampoco (tras); en lo que ya pasó, nada (no
    // llegaría: su campana ni se ve, y lo elegido en ella para otro día se va, como en el Mac). El de serie de una personal (D-865), siempre: también sin
    // fecha o con el día ya pasado, para cuando se la pongan o se cambie (D-885)
    const elegido = hayAv() && fecha && !M.avisos.paso(fecha) ? st.aviso : undefined, cuando = per && elegido === undefined && hayAv() ? AV_PERS() : elegido;
    if (Array.isArray(cuando)) ops.push({ slot: 'tar|' + id, campo: 'avisoCosa', valor: { cuando }, visto: { cuando: null }, nombre: txt, tras: opT });
    const g = guardar(ops);   // ya apuntada: la barra se vacía al momento y se guarda de fondo
    const i0 = raiz.querySelector(`.mv-nb[data-nb="${k}"] [data-nueva]`), sigue = h ? st.abierta : !!i0 && D.activeElement === i0;
    nbVaciar(k); if (sigue) nbDe(k).abierta = true;   // su campo conserva el foco (y el teclado): sus tipos se quedan, para la siguiente (D-618)
    pintar();
    // se ha redibujado: al irse la pregunta, el foco vuelve al campo de ahora; ya, dentro del toque: en Safari del iPhone, un foco puesto después no saca el teclado
    if (h) { const c = raiz.querySelector(`.mv-nb[data-nb="${k}"] [data-nueva]`); if (c) { h._antes = c; c.focus({ preventScroll: true }); } }
    await g;
  }
  // «¿Personal o trabajo?» (D-862): al crear una tarea sin decir para quién. «Personal» la guarda; «Trabajo» pasa, en la misma hoja, a «¿Para quién?». Cerrarla no
  // guarda nada, y lo escrito sigue en su campo. Una a la vez (PREG): otro Intro no la abre dos veces
  let PREG = null;
  function preguntarDe(k, x) {
    if (PREG && PREG.isConnected) return;
    const DE = deQuienes({ q: '', seg: false }); let ya = -1e4;   // ya: cuándo cambió de cara; el segundo toque de un doble toque caería en «Listo» o en un nombre
    const quien = `<h2>¿Para quién?</h2>${DE.html()}<div class="pie"><div class="botones"><button type="button" class="btn pri ancho" data-de="listo">Listo</button></div></div>`;
    const h = hoja(nbDe(k).trabajo ? quien : `<h2>¿Personal o trabajo?</h2><div class="mv-dosb"><button type="button" data-de="personal">${ic('cliente')}<span>Personal</span></button><button type="button" data-de="trabajo">${ic('maletin')}<span>Trabajo</span></button></div>`, { etiqueta: nbDe(k).trabajo ? '¿Para quién?' : '¿Personal o trabajo?', alCerrar: () => { PREG = null; h._antes = raiz.querySelector(`.mv-nb[data-nb="${k}"] [data-nueva]`) || h._antes; } });   // el campo de ahora: con la pregunta abierta, la página se ha podido redibujar
    if (!h.isConnected) return;   // la Mesa está parada, con su aviso delante
    PREG = h; DE.armar(h); DE.traer(h);   // tumbado, la rueda entera por encima de «Listo»
    h.addEventListener('click', e => { if (performance.now() - ya < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
    h.addEventListener('click', e => {
      if (!h.isConnected || !h.classList.contains('on')) return; const b = e.target.closest('[data-de]'); if (!b) return;
      if (b.dataset.de !== 'trabajo') { const nace = () => nacer(k, x, b.dataset.de === 'personal' ? PERS : DE.alListo() || '', h); return b.dataset.de === 'listo' && nbDe(k).txt.trim() ? con(b, nace, { corta: true }) : nace(); }
      ya = performance.now(); rehacerHoja(h, '<div class="asa" aria-hidden="true"></div>' + quien); h.setAttribute('aria-label', '¿Para quién?'); DE.armar(h); DE.traer(h);
      const t = h.querySelector('h2'); t.tabIndex = -1; t.focus({ preventScroll: true });
    });
  }
  raiz.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.matches('[data-nueva]')) { e.preventDefault(); const b = e.target.closest('[data-nb]'); crearTarea(b ? b.dataset.nb : 't'); } });
  // sus tipos: salen al tocar el campo, sin redibujarlo; vacía, tocar fuera (no una hoja) los quita
  raiz.addEventListener('focusin', e => { const i = e.target; if (!i.matches || !i.matches('[data-nueva]')) return; const b = i.closest('[data-nb]'), st = nbDe(b.dataset.nb); st.abierta = true; nbDeLaApp(st, i); b.querySelectorAll('[data-nb-pl]').forEach(x => { x.hidden = false; }); });
  // elegir un tipo no baja el teclado: en Safari del iPhone lo que quita el foco es el mousedown que sigue al toque (pointerdown no lo frena)
  const nbSinBlur = e => { const t = e.target; if (t.closest && t.closest('[data-ntipo]') && D.activeElement && D.activeElement.matches && D.activeElement.matches('[data-nueva]')) e.preventDefault(); };
  raiz.addEventListener('mousedown', nbSinBlur);
  // vacía, tocar fuera pliega sus tipos, pero después del toque (su clic, o un momento si no lo hay, como al deslizar): plegarlos en el
  // pointerdown subía lo de debajo y el clic caía en otra cosa
  let nbPlT = 0;
  const nbPlegar = () => {
    if (!nbPlT) return; clearTimeout(nbPlT); nbPlT = 0; window.removeEventListener('click', nbPlegar);   // solo la de Tareas: la del día no se pliega (sus tipos siempre se ven) ni cambia de tipo
    for (const k of ['t']) { const st = nbDe(k); if (!st.abierta || !nbSinNada(st)) continue; st.abierta = false; st.trabajo = false; st.aviso = undefined; const t0 = st.tipo, nb = raiz.querySelector(`.mv-nb[data-nb="${k}"]`); st.tipo = ''; if (t0 && nb && !nbRetocar(nb)) pintarSiQuieto(); raiz.querySelectorAll(`.mv-nb[data-nb="${k}"] [data-nb-pl]`).forEach(x => { x.hidden = true; }); }   // y vuelve a su tipo
  };
  raiz.addEventListener('pointerdown', e => {
    nbSinBlur(e); const t = e.target;
    if (t.closest && t.closest('.mv-nb') && nbPlT) { clearTimeout(nbPlT); nbPlT = 0; window.removeEventListener('click', nbPlegar); return; }   // tocar la barra antes de que se pliegue: no se pliega
    if (!t.closest || t.closest('.mv-nb') || capas.contains(t) || nbPlT) return;
    nbPlT = setTimeout(nbPlegar, 800); window.addEventListener('click', nbPlegar);
  });
  // elegir un tipo retoca la barra en su sitio, con el mismo campo: rehacerla (pintar) cambiaba el campo enfocado y en Safari se cerraba el
  // teclado y se perdía lo escrito sin su input
  function nbRetocar(nb) {   // la barra con lo que dice su estado, sin tocar su campo; false si no se puede (entonces, pintar)
    const k = nb.dataset.nb, x = nbCtx(k), i = nb.querySelector('[data-nueva]');
    const tpl = D.createElement('template'); tpl.innerHTML = nuevaHTML(k === 'd' ? { k, dia: x.dia, cliente: x.cliente } : { k, parte: x.parte });
    const nv = tpl.content.firstElementChild, ni = nv.querySelector('[data-nueva]'), oc = i && i.parentNode, nc = ni && ni.parentNode;
    if (!i || !ni || !oc.classList.contains('nueva')) return false;
    for (const a of ['placeholder', 'aria-label']) i.setAttribute(a, ni.getAttribute(a));
    // el campo, su caja y los botones de tipo no se mueven (sacar del documento, aunque sea un momento, lo que tiene el foco lo desenfoca y
    // VoiceOver pierde su cursor): cambia lo que tienen alrededor, y los tipos, en su sitio. quedan: lo nuevo → lo de antes que se queda
    const sv = [...nb.children].find(n => n.matches('.seg.mv-nb-tipos')), sn = [...nv.children].find(n => n.matches('.seg.mv-nb-tipos')), q = new Map([[nc, oc]]);
    if (sv && sn && sv.children.length === sn.children.length && [...sv.children].every((b0, j) => b0.dataset.ntipo === sn.children[j].dataset.ntipo)) {
      sv.hidden = sn.hidden; [...sn.children].forEach((b1, j) => { const b0 = sv.children[j]; b0.className = b1.className; b0.setAttribute('aria-checked', b1.getAttribute('aria-checked')); b0.disabled = b1.disabled; });
      q.set(sn, sv);
    }
    rodear(oc, nc, new Map([[ni, i]])); rodear(nb, nv, q);
    ULT = '';   // lo dibujado ya no es lo de antes: el próximo pintar() la rehace entera
    return true;
  }
  C.ntipo = b => {
    const nb = b.closest('[data-nb]'); if (!nb) return; const k = nb.dataset.nb, st = nbDe(k), i = nb.querySelector('[data-nueva]');
    if (i) st.txt = i.value;
    const t = b.dataset.ntipo, enBoton = D.activeElement === b; st.tipo = t === 'tarea' ? '' : t; st.abierta = true; nbGuardar(k);
    if (!nbRetocar(nb)) return pintar();
    if (enBoton) { const b2 = nb.querySelector(`[data-ntipo="${t}"]`); if (b2) b2.focus({ preventScroll: true }); }   // el botón tocado ya no está: el foco, al nuevo (VoiceOver)
  };
  // la campana (D-581): la hoja de la fila «Aviso», que aquí devuelve lo elegido sin escribir (la tarea aún no existe)
  C.naviso = b => {
    const nb = b.closest('[data-nb]'); if (!nb) return; const k = nb.dataset.nb, st = nbDe(k), x = nbCtx(k), fecha = nbFecha(st, x); if (!fecha) return;
    hojaAviso({ ref: '', tipo: 'tar', nombre: st.txt.trim() || 'Nueva tarea', fecha, fechaTxt: cap1(DS[dow(fecha)]) + ' ' + corto(fecha) }, { de: b, elegir: { valor: nbAviso(st, x), alListo: v => { st.aviso = v; nbElegido(k); } } });
  };
  C.nfecha = () => {
    const sel = nbFecha(NUEVA, nbCtx('t')), de = NB_DE[NUEVA.tipo] || 'la tarea'; let mes = (sel || hoy()).slice(0, 7);
    const pinta = () => `<h2>Fecha de ${de}</h2>${calendarioHTML(sel, mes, null, { pie: `<button type="button" class="lnk" data-a2="sin"${sel ? '' : ' disabled'}>Sin fecha</button><button type="button" class="lnk" data-a2="hoy">Hoy</button>` })}<div class="pie"><div class="botones"><button type="button" class="btn sua ancho" data-a2="cancelar">Cerrar</button></div></div>`;
    const h = hoja(pinta(), { etiqueta: 'Fecha de ' + de });
    h.addEventListener('click', e => { if (!h.isConnected) return;
      const d = e.target.closest('[data-dia]'), c = e.target.closest('[data-cal]'), b = e.target.closest('[data-a2]');
      if (d && !d.disabled) { NUEVA.fecha = d.dataset.dia; cerrarHojas(); return nbElegido('t'); }
      if (c && !c.disabled) { mes = c.dataset.cal; h.innerHTML = `<div class="asa" aria-hidden="true"></div>` + pinta(); arrastrable(h); return; }
      if (!b) return;
      if (b.dataset.a2 === 'sin') { NUEVA.fecha = nbCtx('t').parte === 'sinfecha' ? '' : 'no'; NUEVA.aviso = undefined; } else if (b.dataset.a2 === 'hoy') NUEVA.fecha = hoy();   // sin fecha no hay cuándo avisar: lo elegido se va (D-581)
      cerrarHojas(); nbElegido('t');
    });
  };
  C.tfil = () => {   // de quién se ven las tareas (D-830): la rueda y «Listo», como la de la barra; girarla no cambia nada
    const voz = 'Ver las tareas de', RC = ruedaCli({ primera: 'Todos', solo: tkClis(), voz });
    const h = hoja(`<h2>Ver</h2>${RC.html}<div class="pie"><div class="botones"><button type="button" class="btn sua" data-a2="cancelar">Cancelar</button><button type="button" class="btn pri" data-a2="listo">Listo</button></div></div>`, { etiqueta: voz });
    RC.armar(h, FILTRO_T); h._antes = h._antes || raiz.querySelector('[data-a="tfil"]');   // Safari no enfoca un botón al tocarlo: sin esto, cerrarla no devolvía el foco a ningún sitio
    h.addEventListener('click', e => { if (!h.isConnected || !h.classList.contains('on')) return; const b = e.target.closest('[data-a2]'); if (!b) return; if (b.dataset.a2 !== 'listo') return cerrarHojas(); const v = RC.leer(); if (v != null) { FILTRO_T = v; LLEGA = null; } con(b, () => cerrarHojas(), { corta: true, solo: true }); pintar(); h._antes = raiz.querySelector('[data-a="tfil"]') || h._antes; });   // la pastilla se ha redibujado: el foco vuelve a la de ahora
  };
  // el icono de la persona. Una tarea: «Personal» | «Trabajo» y la rueda con marcas, como en su ficha, y «Listo» (D-862); una sesión o una reunión lleva un cliente: la rueda sola (D-800). Hasta «Listo» no cambia nada
  C.ncliente = () => {
    nbDeLaApp(NUEVA, raiz.querySelector('.mv-nb[data-nb="t"] [data-nueva]'));   // lo que se elija aquí ya es posterior a lo que dijo la app
    const cita = !!NUEVA.tipo, de = NB_DE[NUEVA.tipo] || 'la tarea', era = nbCita(NUEVA), pie = '<div class="pie"><div class="botones"><button type="button" class="btn sua" data-a2="cancelar">Cancelar</button><button type="button" class="btn pri" data-a2="listo">Listo</button></div></div>';
    const RC = cita ? ruedaCli({ primera: 'Sin cliente' }) : null, DE = cita ? null : deQuienes({ q: nbQuien(NUEVA, nbCtx('t')), fija: true });
    const pinta = () => `<h2>Cliente de ${esc(de)}</h2>${cita ? RC.html : DE.html()}${pie}`, h = hoja(pinta(), { etiqueta: 'Cliente de ' + de });
    if (cita) RC.armar(h, era); else { DE.armar(h); DE.traer(h); }
    h.addEventListener('click', e => {
      if (!h.isConnected || !h.classList.contains('on')) return; const dq = DE ? DE.clic(e.target) : '';
      if (dq) { rehacerHoja(h, '<div class="asa" aria-hidden="true"></div>' + pinta()); DE.armar(h); DE.traer(h); const f = h.querySelector(dq); if (f) f.focus({ preventScroll: true }); return; }
      const b = e.target.closest('[data-a2]'); if (!b) return; if (b.dataset.a2 !== 'listo') return cerrarHojas();
      const v = cita ? RC.leer() : DE.alListo(); if (v != null && (!cita || v !== era)) NUEVA.cliente = cita ? v || null : v === filtroQ() || (!v && filtroQ() == null && !NUEVA.txt.trim()) ? null : v;   // en una sesión, lo que no se toca sigue como estaba. En una tarea, lo que ya valía sin elegir (el filtro) no se fija, ni «Trabajo» sin nadie con la barra vacía: así se vuelve a «sin decir»
      con(b, () => cerrarHojas(), { corta: true, solo: true }); nbElegido('t');
    });
  };

  // ---------- los avisos (D-474, D-475): la pantalla «Avisos» (desde «Ajustes», D-520), la fila «Aviso» de cada cosa y lo que dijo Zernio ----------
  // Todo sale del núcleo (M.avisos): lo encendido, el aviso propio de cada cosa, sus textos y sus momentos (hora de Madrid). Mirar no
  // escribe nada; cada casilla, cada «cuándo» y cada «Aviso» es una operación de su cola (mesa-movil-ops6) que el núcleo aplica con la
  // Mesa cogida. Este iPhone (recibir aquí, probar) habla con el servidor por el núcleo, sin la Mesa.
  const hayAv = () => !!(M.avisos && M.avisos.ajustes && M.avisos.texto);
  const AV_TIPO = { pub: 'Publicaciones', his: 'Historias', ses: 'Sesiones y reuniones', tar: 'Tareas', ent: 'Entregas', cmp: 'Campañas', cob: 'Facturas' };
  const AV_COMO = { pub: 'Como las publicaciones', his: 'Como las historias', ses: 'Como las sesiones', tar: 'Como las tareas', ent: 'Como las entregas', cmp: 'Como las campañas', cob: 'Como las facturas' };
  const AV_EX = { pub: 'Antes de la hora de cada publicación.', his: 'Antes de la hora de cada historia.', ses: 'Antes de que empiece cada sesión o reunión.', tar: 'Antes o a la hora de cada tarea; la que no tiene hora cuenta a las 09:00.', ent: 'Antes del día de cada entrega, que cuenta a las 09:00.', cmp: 'Antes de cada fecha de una campaña, que cuenta a las 09:00.', cob: 'Antes de que venza cada factura; su día cuenta a las 09:00.' };
  // «Avisos» por lo que son (D-646): una fila por cosa y su página; cada casilla, su clave (las de `auto` y el sí o no de cada tipo)
  // y, la de un tipo, su «cuándo» al lado. Lo que dice cada una, el dibujo que vio Kevin en el punto de control 7a
  const AV_PAG = {
    pub: { t: 'Publicaciones', p: 'Fotos, carruseles y reels', s: [['Mientras falte programarla', [['pfalta', 'Falta programar', '2 días antes y 2 h antes']]], ['Cuando ya está programada', [['ppub', 'Al publicarse', 'Lo confirma Zernio'], ['fallo', 'Si no se publica o sale a medias', 'Lo dice Zernio']]], ['Reels, que publicas a mano', [['reel', 'A su hora', '«Reel para publicar»']]], ['Resumen', [['resumen', 'Lo publicado hoy', 'A las 21:00']]]], pie: 'Un reel cuenta como programado cuando lo marcas tú; hasta entonces recibe los mismos «Falta\u00a0programar».' },
    his: { t: 'Historias', p: 'Las mismas reglas que las publicaciones', s: [['Mientras falte programarla', [['hfalta', 'Falta programar', '2 días antes y 2 h antes']]], ['Cuando ya está programada', [['hpub', 'Al publicarse', 'Lo confirma Zernio'], ['hfallo', 'Si no se publica o sale a medias', 'Lo dice Zernio']]]] },
    tar: { t: 'Tareas', p: 'La que no tiene hora cuenta a las 09:00.', s: [['', [['tar', 'Antes o a su hora']]]] },   // D-856
    ses: { t: 'Sesiones y reuniones', p: '', s: [['', [['ses', 'Antes de que empiece']]]] },
    ent: { t: 'Entregas', p: 'Su día cuenta a las 09:00.', s: [['', [['ent', 'Antes de su día']]]] },
    cmp: { t: 'Campañas', p: 'Cada fecha cuenta a las 09:00.', s: [['', [['cmp', 'Antes de cada fecha']]]] },
    fac: { t: 'Facturas', p: 'Su día cuenta a las 09:00.', s: [['', [['cob', 'Antes de que venza'], ['reneg', 'Acuerdo por renegociar', '30 y 7 días antes, a las 09:00']]]] },
    cli: { t: 'Clientes', p: 'Lo que hacen en su web', s: [['', [['cliente', 'Cuando aprueban, piden cambios o\u00a0comentan', '']]]] },
    mesa: { t: 'La Mesa', p: '', s: [['', [['laliga', 'Bloqueo de LaLiga', 'Lo mira el servidor cada 30 min'], ['caduca', 'Algo caduca', '14 y 3 días antes, y la copia del mes']]]] },
  };
  const AV_FILAS = ['pub', 'his', 'tar', 'ses', 'ent', 'cmp', 'fac', 'cli', 'mesa'];
  // el nombre de cada casilla para «sin subir» y los avisos de abajo: el de su página y, si se repite, de qué es
  const AV_NOM = { pfalta: 'Falta programar · publicaciones', ppub: 'Al publicarse · publicaciones', fallo: 'Si no se publica · publicaciones', reel: 'Reel a su hora', resumen: 'Resumen de lo publicado hoy', hfalta: 'Falta programar · historias', hpub: 'Al publicarse · historias', hfallo: 'Si no se publica · historias', reneg: 'Acuerdo por renegociar', cliente: 'Lo que hacen los clientes', laliga: 'Bloqueo de LaLiga', caduca: 'Algo caduca', ...AV_TIPO };
  const AV_PH = { pub: true, his: true };   // a post and a story: «como su tipo» is «Falta programar» or «Al publicarse» (D-645), never «N antes»
  // lo que se ve: lo guardado con lo que se está guardando encima (como cada campo, D-271 punto 9)
  function avTipoVer(k) {
    const t = M.avisos.ajustes().tipos[k] || { on: false, cuando: [] }, l = opsLeer().filter(o => o.estado === 'nueva' && (o.campo === 'avisoTipo' || o.campo === 'avAjuste') && o.slot === k);
    let on = !!t.on, cuando = t.cuando;
    for (const o of l) { const v = o.valor || {}; if ('on' in v) on = !!v.on; if (Array.isArray(v.cuando) && v.cuando.length) cuando = v.cuando; }
    return { on, cuando, pendOn: l.some(o => 'on' in (o.valor || {})), pendCuando: l.some(o => Array.isArray((o.valor || {}).cuando)) };
  }
  const avAutoVer = k => { const l = opsLeer().filter(o => o.estado === 'nueva' && o.slot === k && (o.campo === 'avAjuste' || o.campo === 'avisoAuto')), o = l[l.length - 1]; return { on: o ? !!(o.valor || {}).on : M.avisos.ajustes().auto[k] === true, pend: !!o }; };
  // una casilla de «Avisos», la de un tipo o la de `auto` (D-646)
  const avOnVer = k => { if (M.avisos.AJ_TIPOS.includes(k)) { const v = avTipoVer(k); return { on: v.on, pend: v.pendOn }; } return avAutoVer(k); };
  // lo que le llegaría a una publicación o a una historia «como su tipo» (D-645): del núcleo, con lo que se guarda encima
  const avPH = (tipo, ref) => { const au = {}; for (const k of ['pfalta', 'ppub', 'hfalta', 'hpub', 'reel']) au[k] = avOnVer(k).on; const prog = !!(ref && M.avisos.programada(ref)); return { ...M.avisos.como(tipo, prog, { auto: au, ref }), prog }; };   // a reel: «A su hora», never «Al publicarse» (revisión estética, M1)
  const avPropioVer = ref => { const o = enCurso(null, ref, 'avisoCosa'); return { v: o ? ((o.valor || {}).cuando ?? null) : M.avisos.propio(ref), pend: !!o }; };
  const avTxtTipo = (k, l) => { const t = M.avisos.texto(l); return k === 'tar' && t !== 'Ninguno' ? `${t} · sin hora, a las ${M.avisos.SIN_HORA || '09:00'}` : k === 'cob' && / antes$/.test(t) ? t + ' de que venza' : t; };
  // «Como las sesiones · apagado», «Como las sesiones · El día antes, a las 18:00 · 30 min antes», su propio aviso o «Ninguno»
  const avComoTxt = (tipo, como, ref, fecha) => { if (AV_PH[tipo]) return `${como || AV_COMO[tipo]}\u00a0· ${avPH(tipo, ref).texto}`; const t = avTipoVer(tipo); return `${como || AV_COMO[tipo]}\u00a0· ${t.on ? M.avisos.texto(t.cuando, fecha) : 'apagado'}`; };   // «·» con lo de antes: partida, la línea siguiente no empieza por él
  // fecha (la de la cosa): la que lleva día y no hora dice «Ese día» en vez de «A su hora» (D-856)
  function avValor(ref, tipo, como, fecha) { const p = avPropioVer(ref).v; return p != null ? M.avisos.texto(p, fecha) : avComoTxt(tipo, como, ref, fecha); }
  // la fila en dos niveles, como la fecha con su nota (D-452; revisión estética, M2): arriba lo que llega, corto («El día antes, 18:00 +1»,
  // «Apagado»), y debajo, en gris, de dónde sale; el texto entero, en su aria-label y en su hoja
  const avTipoCorto = (tipo, ref, fecha) => { if (AV_PH[tipo]) { const c = avPH(tipo, ref); return c.on ? c.corto : 'Apagado'; } const t = avTipoVer(tipo); return t.on ? M.avisos.corto(t.cuando, fecha) : 'Apagado'; };
  const avDosHTML = (cuando, origen) => `${esc(cuando)}<span class="por">${esc(origen)}</span>`;
  function avDos(ref, tipo, como, fecha) { const p = avPropioVer(ref).v; return p != null ? avDosHTML(M.avisos.corto(p, fecha), 'Su propio aviso') : avDosHTML(avTipoCorto(tipo, ref, fecha), como || AV_COMO[tipo]); }
  function avCorto(ref, tipo) { const p = avPropioVer(ref).v; return p != null ? M.avisos.corto(p) : avTipoCorto(tipo, ref); }
  // la fila «Aviso» de una cosa, bajo su fecha (D-475); lo que su hoja necesita saber, en AV_CTX
  const AV_CTX = new Map();
  function filaAviso(c) {
    if (!hayAv() || (c.fecha && M.avisos.paso(c.fecha))) return '';   // lo que ya pasó: su aviso ya no puede llegar (revisión estética, M5)
    AV_CTX.set(c.ref, c);
    const pe = avPropioVer(c.ref).pend;
    return `<button type="button" class="campo" data-a="avcosa" data-ref="${esc(c.ref)}" aria-label="${esc('Aviso: ' + avValor(c.ref, c.tipo, c.como, c.fecha))}"${sinRed() || pe ? ' disabled' : ''}${pe ? ' aria-busy="true"' : ''}><span class="k">Aviso</span><span class="v dos">${avDos(c.ref, c.tipo, c.como, c.fecha)}</span>${pe ? GIRA : `<span class="chev">${ic('der')}</span>`}</button>`;
  }
  // ----- el «cuándo»: las de siempre (una tarea, también a su hora: M.avisos.opciones), cada personalizado que ya tiene y uno nuevo («Personalizado»); como mucho 6 -----
  function avEd(l) { const fijas = new Set(), otros = []; for (const c of l || []) { if (typeof c === 'string') fijas.add(c); else if (c && typeof c === 'object') otros.push({ c, on: true }); } return { fijas, otros, pz: { on: false, n: '2', u: 'd', h: '18:00' }, abre: '', err: '' }; }
  const avEdN = st => { const n = +st.pz.n; return /^\d{1,3}$/.test(String(st.pz.n)) && n >= 1 && n <= 999 ? n : null; };
  const avPzC = st => {   // el nuevo, como lo guarda el núcleo; uno igual a uno de siempre, como ese
    const n = avEdN(st); if (n == null) return null;
    const u = st.pz.u, h = (u === 'd' || u === 's') && st.pz.h ? st.pz.h : null;
    if (!h && u === 'h' && (n === 1 || n === 3)) return n + 'h'; if (!h && n === 1 && (u === 'd' || u === 's')) return '1' + u;
    return h ? { n, u, h } : { n, u };
  };
  const avEdLista = st => { const l = M.avisos.opciones('', [...st.fijas]).filter(f => st.fijas.has(f)); for (const o of st.otros) if (o.on) l.push(o.c); if (st.pz.on) { const c = avPzC(st); if (c) l.push(c); } const k = new Set(); return l.filter(c => { const j = JSON.stringify(c); if (k.has(j)) return false; k.add(j); return true; }); };
  const avEdCuenta = st => st.fijas.size + st.otros.filter(o => o.on).length + (st.pz.on ? 1 : 0);
  // cuándo llega, en la hora de Madrid y visto desde ahora («Mañana 10:00», «Mié 2 dic · 10:00»); lo que ya pasó no llega
  const avLlega = (fecha, c) => { if (!fecha || !c) return ''; const t = M.avisos.momentos(fecha, [c])[0]; if (!Number.isFinite(t)) return ''; const a = X().ahora(); return t <= a ? 'Ya pasó: no llegará' : M.avisos.cuando(a, new Date(t).toISOString()); };
  const AV_U = [['m', 'Minutos'], ['h', 'Horas'], ['d', 'Días'], ['s', 'Semanas']];
  const avUTxt = (u, n) => ({ m: n === 1 ? 'minuto' : 'minutos', h: n === 1 ? 'hora' : 'horas', d: n === 1 ? 'día' : 'días', s: n === 1 ? 'semana' : 'semanas' })[u] || u;
  function avEdHTML(st, fecha, off, tipo) {
    const lleno = avEdCuenta(st) >= 6, dis = off ? ' disabled' : '';
    const fila = (attr, on, t, sub, extra) => `<button type="button" class="campo mv-av-f" role="checkbox" aria-checked="${on}" ${attr}${off || (lleno && !on) ? ' disabled' : ''}><span class="casilla" aria-hidden="true">${ic('check', 2.5)}</span><span class="v dos">${esc(t)}<span class="por"${extra || ''}${sub ? '' : ' hidden'}>${esc(sub)}</span></span></button>`;
    let h = M.avisos.opciones(tipo, [...st.fijas]).map(f => fila(`data-av-f="${f}"`, st.fijas.has(f), M.avisos.texto1(f, fecha), st.fijas.has(f) ? avLlega(fecha, f) : '')).join('');
    h += st.otros.map((o, i) => fila(`data-av-o="${i}"`, o.on, M.avisos.texto1(o.c), o.on ? avLlega(fecha, o.c) : '')).join('');
    h += fila('data-av-pz', st.pz.on, 'Personalizado', st.pz.on ? avLlega(fecha, avPzC(st)) : '', ' data-av-pzl');
    if (st.pz.on) {
      const n = avEdN(st), dh = st.pz.u === 'd' || st.pz.u === 's';
      h += `<div class="mv-av-pz"><input type="text" class="mv-av-n" data-av-n inputmode="numeric" pattern="[0-9]*" maxlength="3" value="${esc(st.pz.n)}" aria-label="Cuántos" autocomplete="off" enterkeyhint="done"${dis}><button type="button" class="mv-av-ch" data-av-ab="u" aria-expanded="${st.abre === 'u'}" aria-label="${esc('Unidad: ' + avUTxt(st.pz.u, n == null ? 2 : n))}"${dis}><span data-av-ul>${esc(avUTxt(st.pz.u, n == null ? 2 : n))}</span>${ic(st.abre === 'u' ? 'arriba' : 'abajo', 2)}</button><span>${dh ? 'antes,' : 'antes'}</span>${dh ? `<span class="mv-av-hl"><span>a las</span><button type="button" class="mv-av-ch" data-av-ab="h" aria-expanded="${st.abre === 'h'}" aria-label="${esc('Hora: ' + (st.pz.h || 'su hora'))}"${dis}>${esc(st.pz.h || 'su hora')}</button></span>` : ''}</div>`;
      if (st.abre === 'u') h += `<div class="mv-desp estados mv-av-desp" role="radiogroup" aria-label="Unidad">${AV_U.map(([u, t]) => `<button type="button" class="estado-op${st.pz.u === u ? ' on' : ''}" role="radio" aria-checked="${st.pz.u === u}" data-av-u="${u}"><span class="mv-av-ut">${t}</span>${st.pz.u === u ? `<span class="ck">${ic('check', 2.25)}</span>` : ''}</button>`).join('')}</div>`;
      if (st.abre === 'h' && dh) { const hm = st.pz.h || '18:00', hh = hm.slice(0, 2), mm = hm.slice(3, 5), mins = MINS.includes(mm) ? MINS : [...MINS, mm].sort(); h += `<div class="mv-av-desp"><div class="ruedas"><span class="banda"></span>${ruedaHTML('h', HORAS, hh)}<b class="dos">:</b>${ruedaHTML('m', mins, mm)}</div><button type="button" class="lnk mv-av-suh" data-av-suh>A su hora</button></div>`; }
    }
    return `<div class="grupo mv-av-g1" role="group" aria-label="Cuándo">${h}</div>${lleno ? '<p class="ex mv-av-max">Como mucho 6.</p>' : ''}${st.err ? `<p class="resp-err mv-av-err" role="alert">${esc(st.err)}</p>` : ''}`;
  }
  // las ruedas de la hora, leídas antes de redibujar (lo que se ve, aunque el dedo acabe de soltarlas)
  const avEdRuedas = (st, root) => { if (st.abre !== 'h') return; const rh = root.querySelector('.mv-av-desp [data-rueda="h"]'), rm = root.querySelector('.mv-av-desp [data-rueda="m"]'); if (rh && rm) st.pz.h = `${rh.getAttribute('aria-valuetext')}:${rm.getAttribute('aria-valuetext')}`; };
  const avEdArmar = (st, root) => root.querySelectorAll('.mv-av-desp [data-rueda]').forEach(r => armarRueda(r, x => { if (!r.isConnected) return; const h0 = st.pz.h || '18:00'; st.pz.h = r.dataset.rueda === 'h' ? `${x}:${h0.slice(3, 5)}` : `${h0.slice(0, 2)}:${x}`; }));
  // el número del personalizado: solo cifras; su línea de cuándo llega, al momento
  function avEdInput(e, st, root, fecha) {
    const t = e.target; if (!t || !t.dataset || t.dataset.avN == null) return;
    const v = t.value.replace(/\D/g, '').slice(0, 3); if (t.value !== v) t.value = v; st.pz.n = v; st.err = '';
    const l = root.querySelector('[data-av-pzl]'), x = avLlega(fecha, avPzC(st)); if (l) { l.textContent = x; l.hidden = !x; }
    const u = root.querySelector('[data-av-ul]'), n = avEdN(st); if (u) u.textContent = avUTxt(st.pz.u, n == null ? 2 : n);
  }
  // un toque en el «cuándo»: true si era suyo (quien lo usa lo dibuja otra vez); las ruedas ya leídas
  function avEdClic(t, st, root) {
    const q = s => { const b = t.closest(s); return b && !b.disabled && root.contains(b) ? b : null; };
    let b;
    if ((b = q('[data-av-f]'))) { const f = b.dataset.avF; if (st.fijas.has(f)) st.fijas.delete(f); else st.fijas.add(f); st.err = ''; return true; }
    if ((b = q('[data-av-o]'))) { const o = st.otros[+b.dataset.avO]; if (o) o.on = !o.on; st.err = ''; return true; }
    if ((b = q('[data-av-pz]'))) { st.pz.on = !st.pz.on; st.abre = ''; st.err = ''; return true; }
    if ((b = q('[data-av-ab]'))) { st.abre = st.abre === b.dataset.avAb ? '' : b.dataset.avAb; if (st.abre === 'h' && !st.pz.h) st.pz.h = '18:00'; return true; }
    if ((b = q('[data-av-u]'))) { st.pz.u = b.dataset.avU; st.abre = ''; return true; }
    if ((b = q('[data-av-suh]'))) { st.pz.h = ''; st.abre = ''; return true; }
    return false;
  }
  const avEdMal = st => (st.pz.on && avPzC(st) == null ? 'Pon un número del 1 al 999 en «Personalizado».' : '');
  // ----- la hoja «Aviso» de una cosa (D-475): «Como <su tipo>» o «Su propio aviso»; «Listo», su operación (avisoCosa) -----
  function avRadios(modo, tipo, como, off, ref, fecha) {
    const t = avTipoVer(tipo), ph = AV_PH[tipo] ? avPH(tipo, ref) : null, rad = (m, txt, sub) => `<button type="button" class="campo mv-av-r" role="radio" aria-checked="${modo === m}" data-av-m="${m}"${off ? ' disabled' : ''}><span class="v dos">${esc(txt)}${sub ? `<span class="por">${esc(sub)}</span>` : ''}</span>${modo === m ? `<span class="mv-av-rd">${ic('check', 2.25)}</span>` : ''}</button>`;
    return `<div class="grupo" role="radiogroup" aria-label="Aviso">${rad('tipo', como || AV_COMO[tipo], ph ? (ph.on ? 'Ahora: ' + ph.texto.replace('falta programar', 'falta programar, 2 días y 2 h antes') : 'Ahora, apagado') : t.on ? 'Ahora: ' + M.avisos.texto(t.cuando, fecha) : 'Ahora, apagado')}${rad('propio', 'Su propio aviso', '')}</div>`;
  }
  // o.elegir { valor, alListo }: para algo que aún no existe (la campana de una barra, D-581): empieza en valor y «Listo» devuelve lo elegido
  // a alListo, sin escribir nada
  function hojaAviso(c, o = {}) {
    if (!hayAv() || !c) return null;
    const el = o.elegir, guardado = el ? null : M.avisos.propio(c.ref), p0 = el ? (Array.isArray(el.valor) ? el.valor : null) : avPropioVer(c.ref).v, off = sinRed();
    let modo = p0 == null ? 'tipo' : 'propio';
    const st = avEd(p0 == null ? (AV_PH[c.tipo] ? [] : avTipoVer(c.tipo).cuando) : p0), firma = () => JSON.stringify([modo, modo === 'propio' ? avEdLista(st) : null]), f0 = firma();
    const pinta = () => `<h2>Aviso</h2><p class="ex">${esc([c.nombre, c.fechaTxt].filter(Boolean).join(' · '))}</p>${avRadios(modo, c.tipo, c.como, off, c.ref, c.fecha)}${modo === 'propio' ? avEdHTML(st, c.fecha, off, c.tipo) : ''}${off ? `<p class="ex mv-av-off">${noRed()}</p>` : ''}<div class="pie"><div class="botones mv-conf"><button type="button" class="btn pri" data-av-a="listo"${off ? ' disabled' : ''}>Listo</button></div></div>`;
    const sigue = o.de && mvt() ? mvt().boton.apunta(o.de) : () => {};   // su campana saca las ondas al ponerlo (D-1196)
    const h = hoja(pinta(), { etiqueta: 'Aviso', cambios: () => firma() !== f0, alCerrar: o.alCerrar });
    if (o.sobre && h._velo) { h.classList.add('mv-av-sobre'); h._velo.classList.add('mv-av-sobre'); }   // sobre las historias a pantalla completa
    const repinta = () => { const y = h.scrollTop; rehacerHoja(h, '<div class="asa" aria-hidden="true"></div>' + pinta()); avEdArmar(st, h); h.scrollTop = y; };
    h.addEventListener('input', e => avEdInput(e, st, h, c.fecha));
    h.addEventListener('click', e => {
      if (!h.isConnected || !h.classList.contains('on')) return;
      const t = e.target; avEdRuedas(st, h);
      const m = t.closest('[data-av-m]'); if (m && !m.disabled) { modo = m.dataset.avM; st.err = ''; return repinta(); }
      if (modo === 'propio' && avEdClic(t, st, h)) return repinta();
      const a = t.closest('[data-av-a]'); if (!a || a.disabled) return;
      const mal = modo === 'propio' ? avEdMal(st) : ''; if (mal) { st.err = mal; return repinta(); }
      const valor = modo === 'tipo' ? null : avEdLista(st), igual = JSON.stringify(valor) === JSON.stringify(p0);
      if (!igual) h._alCerrar = null;   // guardado de fondo: no vuelve a la hoja de antes (la de sus cobros), que lo enseñaría a medias
      con(a, () => {
        cerrarHojas(true);
        if (igual && !(el && valor == null)) return;   // nada cambió: nada que guardar. Al crear, «Como las tareas» dicho con «Listo» sí cuenta: una personal no nacería con él (D-865)
        sigue();
        if (el) return el.alListo(valor);
        guardar({ slot: c.ref, campo: 'avisoCosa', valor: { cuando: valor }, visto: { cuando: guardado }, nombre: c.nombre });
      }, { corta: true, solo: !!el });
    });
    return h;
  }
  C.avcosa = b => { const c = AV_CTX.get(b.dataset.ref); if (!c) return; hojaAviso(c, { de: b, sobre: !!b.closest('.ver') }); };
  // ----- dentro de otra hoja (una tarea, una fecha de una campaña): «Aviso» se despliega en ella y se guarda con su «Guardar» -----
  function avDentro(c) {
    const guardado = M.avisos.propio(c.ref), p0 = avPropioVer(c.ref).v, X0 = { modo: p0 == null ? 'tipo' : 'propio' };
    const st = avEd(p0 == null ? (AV_PH[c.tipo] ? [] : avTipoVer(c.tipo).cuando) : p0), firma = () => JSON.stringify([X0.modo, X0.modo === 'propio' ? avEdLista(st) : null]), f0 = firma();
    return {
      st, cambia: () => firma() !== f0,
      txt: () => (X0.modo === 'tipo' ? avComoTxt(c.tipo, c.como, c.ref) : M.avisos.texto(avEdLista(st))),
      dos: fecha => (X0.modo === 'tipo' ? avDosHTML(avTipoCorto(c.tipo, c.ref, fecha), c.como || AV_COMO[c.tipo]) : avDosHTML(M.avisos.corto(avEdLista(st), fecha), 'Su propio aviso')),
      html: (fecha, off) => `<div class="mv-desp mv-av-in">${avRadios(X0.modo, c.tipo, c.como, off, c.ref, fecha)}${X0.modo === 'propio' ? avEdHTML(st, fecha, off, c.tipo) : ''}</div>`,
      clic: (t, root) => { avEdRuedas(st, root); const m = t.closest('[data-av-m]'); if (m && !m.disabled && root.contains(m)) { X0.modo = m.dataset.avM; st.err = ''; return true; } return X0.modo === 'propio' && avEdClic(t, st, root); },
      mal: () => (X0.modo === 'propio' ? avEdMal(st) : ''),
      op: nombre => { if (firma() === f0) return null; const valor = X0.modo === 'tipo' ? null : avEdLista(st); if (JSON.stringify(valor) === JSON.stringify(p0)) return null; return { slot: c.ref, campo: 'avisoCosa', valor: { cuando: valor }, visto: { cuando: guardado }, nombre }; },
    };
  }
  // ----- la pantalla «Avisos» (D-474): este iPhone, lo automático y cada tipo con su «cuándo» -----
  const AP = { estado: null, clave: null, ocupado: false };   // este iPhone: su estado y su clave, leídos al entrar (nunca en el toque)
  const deInicio = () => { try { return W.navigator.standalone === true || !!(W.matchMedia && W.matchMedia('(display-mode: standalone)').matches); } catch (e) { return false; } };
  const AP_ERR = { 'sin permiso': 'Sin permiso: actívalo en los Ajustes del iPhone › Notificaciones › Mesa.', 'sin clave': 'No se pudo preparar este iPhone: vuelve a abrir «Avisos».', 'no se puede': 'Solo desde el icono de la pantalla de inicio, con iOS 18.4 o posterior.', 'no se pudo guardar': 'No se pudo guardar en el servidor: inténtalo otra vez.', 'sin aparato': 'Este iPhone no está recibiendo avisos.', 'sin nube': 'Sin nube en este iPhone: no se puede.' };
  async function leerAvisos() {
    if (!hayAv()) return;
    try { await M.avisos.leer(); L.av = { at: Date.now() }; L.error.av = ''; } catch (e) { L.av = null; L.error.av = 'No se pudo leer los avisos.'; }
    try { AP.estado = await M.avisos.aparato.estado(); } catch (e) { AP.estado = { puede: false, permiso: 'default', suscrito: false }; }
    AP.clave = null;
    if (AP.estado.puede && deInicio() && AP.estado.permiso !== 'denied' && !AP.estado.suscrito) {   // la clave, ya al entrar: pedir el permiso tiene que ser lo primero que espera el toque
      M.avisos.aparato.clave().then(r => r, () => null).then(r => { AP.clave = !!(r && r.ok); if (RUTA.p === 'avisos') pintarSiQuieto(); });
    }
  }
  function apHTML(off) {
    const e = AP.estado;
    if (!e) return '<div class="campo mv-av-no"><span class="v">Leyendo…</span></div>';
    if (!e.puede || !deInicio()) return `<div class="campo mv-av-no"><span class="v dos">${AP_ERR['no se puede']}</span></div>`;
    if (e.permiso === 'denied') return `<div class="campo mv-av-no"><span class="v dos">${esc(AP_ERR['sin permiso'])}</span></div>`;
    const listo = e.suscrito || AP.clave === true;
    return `<button type="button" class="campo mv-av-sw" role="switch" aria-checked="${!!e.suscrito}" data-a="avap"${off || AP.ocupado || !listo ? ' disabled' : ''}${AP.ocupado ? ' aria-busy="true"' : ''}><span class="v">Recibir avisos aquí</span>${AP.ocupado ? GIRA : `<span class="mv-sw" aria-hidden="true" aria-checked="${!!e.suscrito}"><i></i></span>`}</button>${AP.clave === false && !e.suscrito ? `<div class="campo mv-av-no"><span class="v dos">${esc(AP_ERR['sin clave'])}</span></div>` : ''}`;
  }
  const AV_CASILLAS = [...new Set(Object.values(AV_PAG).flatMap(g => g.s.flatMap(([, l]) => l.map(([k]) => k))))];   // las 17 (D-646)
  const avEncendidos = () => AV_CASILLAS.filter(k => avOnVer(k).on).length;   // lo que cuentan «Todo empieza apagado» y la fila «Avisos» de «Ajustes» (D-520, D-646)
  const algoEncendido = () => avEncendidos() > 0;
  // el resumen de cada fila (D-646): lo encendido, en minúscula tras la primera, como mucho tres y «+N»; nada, «Apagado»
  const avRes = l => { const v = l.filter(Boolean); if (!v.length) return 'Apagado'; const t = v.slice(0, 3).join('\u00a0· ') + (v.length > 3 ? `\u00a0+${v.length - 3}` : ''); return t.charAt(0).toUpperCase() + t.slice(1); };   // «·» never starts a line (revisión estética, M2)
  function avResumen(k) {
    const on = x => avOnVer(x).on, cu = x => { const v = avTipoVer(x); if (!v.on) return ''; const p = M.avisos.texto(v.cuando).split(' · '); return p.slice(0, 3).join('\u00a0· ') + (p.length > 3 ? `\u00a0+${p.length - 3}` : ''); };   // as the others: three and «+N» (revisión estética, M2)
    if (k === 'pub') return avRes([on('pfalta') && 'falta programar', on('ppub') && 'al publicarse', on('fallo') && 'si falla', on('reel') && 'reels a su hora', on('resumen') && 'resumen']);
    if (k === 'his') return avRes([on('hfalta') && 'falta programar', on('hpub') && 'al publicarse', on('hfallo') && 'si falla']);
    if (k === 'fac') { const c = cu('cob'); return avRes([c && (/ antes$/.test(c) ? c + ' de que venza' : c), on('reneg') && 'renegociar']); }
    if (k === 'cli') return on('cliente') ? 'Aprueban, piden cambios o comentan' : 'Apagado';
    if (k === 'mesa') return avRes([on('laliga') && 'bloqueo de LaLiga', on('caduca') && 'algo caduca']);
    return cu(k) || 'Apagado';
  }
  // una casilla de su página: la de `auto` sola; la de un tipo, con su «cuándo» al lado (su hoja, C.avcuando)
  function avCasilla(k, n, sub, dis) {
    const v = avOnVer(k), b = dis || (v.pend ? ' disabled' : ''), busy = v.pend ? ' aria-busy="true"' : '';
    if (!M.avisos.AJ_TIPOS.includes(k)) return `<button type="button" class="campo mv-av-f" role="checkbox" aria-checked="${v.on}" data-a="avaj" data-k="${k}"${b}${busy}><span class="casilla" aria-hidden="true">${ic('check', 2.5)}</span><span class="v dos">${esc(n)}${sub ? `<span class="por">${esc(sub)}</span>` : ''}</span>${v.pend ? GIRA : ''}</button>`;
    const t = avTipoVer(k), cu = M.avisos.texto(t.cuando);
    return `<div class="campo mv-av-f mv-av-tp"><button type="button" class="casilla" role="checkbox" aria-checked="${v.on}" aria-label="${esc(n)}" data-a="avaj" data-k="${k}"${b}${busy}>${ic('check', 2.5)}</button><button type="button" class="mv-av-tb" data-a="avcuando" data-k="${k}" aria-label="${esc(`${n}: ${cu}`)}"${dis || (t.pendCuando || v.pend ? ' disabled' : '')}${t.pendCuando || v.pend ? ' aria-busy="true"' : ''}><span class="v dos">${esc(n)}<span class="por">${esc(cu)}</span></span>${t.pendCuando || v.pend ? GIRA : `<span class="chev">${ic('der')}</span>`}</button></div>`;   // saving its yes or no, the ring too, as the boxes beside it (revisión estética, B4)
  }
  const avPagina = () => (AV_PAG[RUTA.a] ? RUTA.a : '');   // #avisos/<cosa>; otra cosa, la página de todas
  C.pantAvisos = () => {
    const pg = avPagina(), G = AV_PAG[pg];
    const titulo = G ? `<div class="titulo"><h1>${esc(G.t)}</h1>${G.p ? `<p>${esc(G.p)}</p>` : ''}</div>` : `<div class="titulo"><h1>Avisos</h1>${!hayAv() || !algoEncendido() ? '<p>Todo empieza apagado: marca lo que quieras recibir.</p>' : ''}</div>`;   // la línea, mientras no haya nada encendido (revisión estética, B5)
    let html = top(G ? { atras: 'Avisos', destino: 'avisos' } : { atras: 'Ajustes', destino: 'ajustes' }) + `<main class="main sin-tabs" id="contenido">${titulo}`;
    if (!hayAv()) return html + mal('No se pudo leer los avisos: recarga la Mesa.', 'recargar') + '</main>';
    if (!L.av) return html + (L.error.av ? mal(L.error.av) : '<div class="lugar">Leyendo…</div>') + '</main>';
    const off = sinRed(), dis = off ? ' disabled' : '', e = AP.estado;
    const sec = (t, cuerpo) => `<section class="sec mv-av-s">${t ? `<div class="sec-h"><h2>${esc(t)}</h2></div>` : ''}<div class="lista">${cuerpo}</div></section>`;
    const pieOff = off ? `<p class="solo-mac">${noRed()}</p>` : '';
    if (G) {
      for (const [t, l] of G.s) html += sec(t, l.map(([k, n, sub]) => avCasilla(k, n, sub, dis)).join(''));
      return html + (G.pie ? `<p class="solo-mac">${esc(G.pie)}</p>` : '') + pieOff + '</main>';
    }
    html += sec('', AV_FILAS.map(k => ajFila('av-' + k, AV_PAG[k].t, '', { act: `data-ir="avisos/${k}"`, nota: avResumen(k) })).join(''));
    const nunca = e && (!e.puede || !deInicio() || e.permiso === 'denied');   // aquí no podrá funcionar nunca: sin el botón (revisión estética, B4)
    html += sec('Este iPhone', apHTML(off) + (nunca ? '' : `<button type="button" class="campo mv-av-pr" data-a="avprobar"${off || AP.ocupado || !(e && e.suscrito && e.puede && deInicio()) ? ' disabled' : ''}>Probar aviso</button>`));   // abajo (Kevin, 7a: «5 A»)
    return html + '<p class="solo-mac">Cada cosa puede llevar su propio aviso en su fila\u00a0«Aviso».</p>' + pieOff + '</main>';
  };
  // ----- «Ajustes» (D-520, D-521): lo de este iPhone en un sitio; el engranaje de Hoy lleva aquí -----
  // Nada nuevo: «Apariencia» es su hoja de siempre (C.tema), «Avisos» su página, «Sincronización» el aviso de la nube (chipDe),
  // la versión la del núcleo (M.version) y la cuenta la sesión que ya hay (M._in.supa). Mirar no escribe nada.
  // leido: la lectura de los avisos de esta visita (undefined leyendo, false si se rompió: sin dato, nunca «Apagados»); ver: lo que
  // dijo «Buscar versión nueva»; visita y n: cada visita y cada búsqueda (lo que llega de una anterior ya no se pinta ni recarga)
  const AJ = { leido: undefined, ver: null, visita: 0, n: 0, saliendo: false };
  function ajEntrar() { AJ.leido = undefined; AJ.ver = null; AJ.visita++; AJ.n++; }   // before its first drawing: nothing of the last visit is seen
  // lo que «Ajustes» cambia en su sitio lo apunta también en lo dibujado: el siguiente repintado no rehace la página (revisión, 9)
  function ajULT() {
    if (RUTA.p !== 'ajustes' || ULT_P !== 'ajustes') return;
    const u = ajCuenta(), cu = raiz.querySelector('[data-aj="cuenta"] .mv-aj-val');
    if (!!cu !== !!(u || AJ.saliendo) || !!raiz.querySelector('[data-aj="avisos"]') !== hayAv()) return;   // another shape: let it draw
    raiz.querySelectorAll('[data-aj="tema"] .mv-aj-val').forEach(v => { if (v.textContent !== ajTema()) v.textContent = ajTema(); });
    raiz.querySelectorAll('[data-aj="avisos"] .mv-aj-val').forEach(v => { if (v.textContent !== ajAvTxt()) v.textContent = ajAvTxt(); });
    if (cu && u && cu.textContent !== u.email) cu.textContent = u.email;
    ajBuscarPintar(true); ajSync();
    ULT = C.pantAjustes();
  }
  const ajAvTxt = () => AJ.leido ? (avEncendidos() ? plural(avEncendidos(), 'encendido', 'encendidos') : 'Apagados') : '';
  async function leerAjustes() {
    const yo = AJ.visita; if (!hayAv()) return;
    let ok = true; try { await M.avisos.leer(); } catch (e) { ok = false; }
    if (yo !== AJ.visita) return;
    AJ.leido = ok;   // painted in its place, also if another drawing came first (revisión, 3)
    raiz.querySelectorAll('[data-aj="avisos"] .mv-aj-val').forEach(v => { v.textContent = ajAvTxt(); }); ajULT();
  }
  const ajTema = () => ({ claro: 'Claro', oscuro: 'Oscuro' }[temaElegido()] || 'Como el iPhone');
  function pintarTema() { raiz.querySelectorAll('[data-aj="tema"] .mv-aj-val').forEach(v => { v.textContent = ajTema(); }); ajULT(); }   // with the sheet open (D-520)
  const ajCuenta = () => { try { const c = X().supa && X().supa(), u = c && c.usuario(); return u && u.email ? u : null; } catch (e) { return null; } };
  // a row: its name on the left (and a note under it), its value on the right; act: what a tap does (none: it only says)
  const ajFila = (k, t, val, o = {}) => {
    const tag = o.act ? 'button' : 'div';
    return `<${tag}${o.act ? ` type="button" ${o.act}` : ''} class="campo mv-aj-f${o.cls ? ' ' + o.cls : ''}" data-aj="${k}"><span class="v${o.nota != null ? ' dos' : ''}"><span class="mv-aj-t">${esc(t)}</span>${o.nota != null ? `<span class="por" aria-live="polite">${esc(o.nota)}</span>` : ''}</span><span class="mv-aj-val">${o.valHTML != null ? o.valHTML : esc(val || '')}</span>${o.act && !o.sinChev ? `<span class="chev">${ic('der')}</span>` : ''}</${tag}>`;
  };
  // «Sincronización»: only with something to say, from the same function as the notice above; painted in its place after each
  // drawing and with the notice, never by drawing the page again (its focus stays where it was)
  const ajSyncTxt = c => c.t + (c.cola ? ` · ${c.cola} sin subir` : '');
  function ajSyncHTML() {
    const c = chipDe();
    // with something not uploaded, its count on a line of its own (its «·» only for VoiceOver): never a «·» starting a line
    const valHTML = c && c.cola ? `${esc(c.t)}<span class="mv-aj-q"><span class="mv-aj-p"> · </span>${c.cola} sin subir</span>` : null;
    return c ? ajFila('sync', 'Sincronización', ajSyncTxt(c), { valHTML, act: `data-a="${c.a}" data-aj-slot data-sig="${esc(c.a + '|' + ajSyncTxt(c))}" data-k="${c.k}"`, cls: 'mv-aj-sync' }) : '<span data-aj-slot data-sig="" hidden></span>';
  }
  function ajSync() {
    raiz.querySelectorAll('[data-aj-slot]').forEach(x => {
      const c = chipDe(), sig = c ? c.a + '|' + ajSyncTxt(c) : ''; if (x.dataset.sig === sig) return;
      const foco = x === D.activeElement, t = D.createElement('template'); t.innerHTML = ajSyncHTML(); const n = t.content.firstChild; x.replaceWith(n);
      const aqui = n.tagName === 'BUTTON' ? n : raiz.querySelector('#contenido h1');
      if (foco && aqui) aqui.focus({ preventScroll: true });
      capas.querySelectorAll('.hoja').forEach(h => { if (h._antes === x) h._antes = aqui; });
    });
  }
  // «Buscar versión nueva» (D-521): never a blind reload. It reads movil.html without cache and its mesa.js ?v=; the same as this
  // one, it says so; another, it reloads (after a save in course); without network or if it fails, it says so. Something not
  // uploaded stays in this iPhone (its queue survives a reload, in «sin subir»): the row says so first, and a second tap reloads
  const AJ_VER = { mirando: 'Mirando…', ultima: 'Tienes la última.', sinred: 'Sin conexión: no se pudo mirar.', fallo: 'No se pudo mirar: inténtalo otra vez.', recargando: 'Recargando…' };
  function ajBuscarDe() {
    const q = sinSubirN();
    if (AJ.ver === 'nueva') AJ.q = q;
    if (AJ.ver === 'nueva') return { t: 'Recargar', nota: 'Hay una versión nueva.' + (q ? ` ${q === 1 ? 'El cambio sin subir se queda' : `Los ${q} cambios sin subir se quedan`} en este iPhone.` : '') };
    return { t: 'Buscar versión nueva', nota: AJ_VER[AJ.ver] || '' };
  }
  const ajBuscar = () => { const b = ajBuscarDe(); return ajFila('buscar', b.t, '', { act: 'data-a="ajbuscar"', nota: b.nota, cls: 'mv-aj-acc', sinChev: true }); };
  function ajBuscarPintar(sinULT) {   // in its place: its focus and its live note stay
    const f = raiz.querySelector('[data-aj="buscar"]'); if (!f) return;
    const b = ajBuscarDe(), t = f.querySelector('.mv-aj-t'), n = f.querySelector('.por');
    if (t.textContent !== b.t) t.textContent = b.t;
    if (n.textContent !== b.nota) n.textContent = b.nota;
    if (!sinULT) ajULT();   // no aria-busy: on the live note's ancestor VoiceOver could skip «Mirando…» (2.ª ronda, 8)
  }
  C.recargar = () => { try { location.reload(); } catch (e) { /* */ } };   // its own name: the battery watches it
  C.ajTope = 10000;   // how long «Buscar versión nueva» waits for movil.html (the battery shortens it)
  // only on «Ajustes», in the same visit and with nothing in use (a sheet, a field); after a save in course: if it left something
  // not uploaded, it says so first, unless the tap was «Recargar», once it said it
  const ajTrasGuardar = async () => { for (let i = 0; RUN && i < 20; i++) await RUN.catch(() => null); };   // every save in course, one after another
  async function ajRecargar(dicho) {
    const yo = ++AJ.n, q0 = AJ.q || 0; AJ.ver = 'recargando'; ajBuscarPintar();
    await ajTrasGuardar();
    if (yo !== AJ.n || RUTA.p !== 'ajustes') return;
    if (dicho && sinSubirN() > q0) dicho = false;   // more not uploaded than it said (a save that failed meanwhile): say it again
    const a = D.activeElement, ocupado = !!capas.querySelector('.hoja.on') || !!(a && raiz.contains(a) && esCampo(a));   // a sheet open or a field in use
    if (ocupado || (!dicho && sinSubirN())) { AJ.ver = 'nueva'; return ajBuscarPintar(); }
    C.recargar();
  }
  C.ajbuscar = async () => {
    if (AJ.ver === 'mirando' || AJ.ver === 'recargando') return;
    if (AJ.ver === 'nueva') return ajRecargar(true);   // the second tap, once it said a new one is there (and what stays)
    if (sinRed()) { AJ.ver = 'sinred'; return ajBuscarPintar(); }
    const yo = ++AJ.n; AJ.ver = 'mirando'; ajBuscarPintar();
    let v = null; const ac = W.AbortController ? new W.AbortController() : null, tope = ac ? W.setTimeout(() => ac.abort(), C.ajTope) : 0;   // never «Mirando…» for ever (LaLiga)
    try { const r = await W.fetch('movil.html', ac ? { cache: 'no-store', signal: ac.signal } : { cache: 'no-store' }); const m = r.ok && /mesa\.js\?v=([\d.]+)/.exec(await r.text()); v = m ? m[1] : null; } catch (e) { v = null; } finally { if (tope) W.clearTimeout(tope); }
    if (yo !== AJ.n || RUTA.p !== 'ajustes') return;   // it left the page, or came back: what it found is no longer asked (revisión, 1)
    if (!v) { AJ.ver = sinRed() ? 'sinred' : 'fallo'; return ajBuscarPintar(); }
    if (v === M.version) { AJ.ver = 'ultima'; return ajBuscarPintar(); }
    AJ.ver = 'nueva';
    if (sinSubirN()) return ajBuscarPintar();
    return ajRecargar(false);
  };
  // «Cerrar sesión» (D-521): asks first and uses the way out that already exists (M.entrada.salir): it closes this iPhone's
  // session and forgets its saved entry; the Mesa's copy and the queue stay (with something not uploaded, the question says so)
  C.ajsalir = () => {
    if (AJ.saliendo) return;
    if (sinRed()) {
      const h0 = hoja(`<h2 class="mv-conf-t">Sin conexión</h2><p class="ex mv-conf-x">Para cerrar la sesión hace falta red: así se cierra también en el servidor.</p><div class="botones mv-conf"><button type="button" class="btn sua" data-a2="no">Entendido</button></div>`, { etiqueta: 'Sin conexión' });
      h0.addEventListener('click', e => { if (e.target.closest('[data-a2]') && h0.isConnected) cerrarHojas(); });
      return;
    }
    const q = sinSubirN();
    const h = hoja(`<h2 class="mv-conf-t">¿Cerrar sesión en este iPhone?</h2>${q ? `<p class="ex mv-conf-x">${q === 1 ? 'El cambio sin subir se queda' : `Los ${q} cambios sin subir se quedan`} en este iPhone.</p>` : ''}<div class="botones mv-conf"><button type="button" class="btn pri" data-a2="si">Cerrar sesión</button><button type="button" class="btn sua" data-a2="no">Ahora no</button></div>`, { etiqueta: '¿Cerrar sesión en este iPhone?' });
    h.addEventListener('click', e => {
      const b = e.target.closest('[data-a2]'); if (!b || !h.isConnected || !h.classList.contains('on')) return;
      if (b.dataset.a2 === 'no') return cerrarHojas();
      cerrarHojas(true);
      const u = ajCuenta(); AJ.saliendo = (u && u.email) || ' ';   // the address it leaves with: the group stays while it goes
      const t = raiz.querySelector('#contenido h1'); if (t) t.focus({ preventScroll: true });
      const f = raiz.querySelector('[data-aj="salir"]'); if (f) f.outerHTML = ajSalirHTML();
      ajULT();
      (async () => { try { await ajTrasGuardar(); if (M.entrada && M.entrada.salir) await M.entrada.salir(); } catch (e) { /* the entry screen says it */ } finally { AJ.saliendo = false; } })();
    });
  };
  const ajSalirHTML = () => AJ.saliendo ? `<button type="button" class="campo mv-aj-f mv-aj-salir" data-aj="salir" disabled><span class="v"><span class="mv-aj-t">Cerrando sesión…</span></span></button>` : `<button type="button" class="campo mv-aj-f mv-aj-salir" data-a="ajsalir" data-aj="salir"><span class="v"><span class="mv-aj-t">Cerrar sesión</span></span></button>`;
  C.pantAjustes = () => {
    const lista = h => `<div class="lista mv-aj-l">${h}</div>`, u = ajCuenta();
    let html = top({ atras: 'Hoy', destino: 'hoy', sinChip: true }) + `<main class="main sin-tabs mv-aj" id="contenido"><div class="titulo"><h1 tabindex="-1" data-aj="titulo">Ajustes</h1><p>Solo en este iPhone, salvo los avisos</p></div>`;
    html += lista(ajFila('tema', 'Apariencia', ajTema(), { act: 'data-a="tema" aria-haspopup="dialog"' })
      + (hayAv() ? ajFila('avisos', 'Avisos', ajAvTxt(), { act: 'data-ir="avisos"' }) : ''));
    html += lista('<span data-aj-slot data-sig="" hidden></span>' + ajFila('version', 'Versión', 'Mesa ' + M.version) + ajBuscar());
    if (u || AJ.saliendo) html += lista(ajFila('cuenta', 'Cuenta', u ? u.email : AJ.saliendo.trim()) + ajSalirHTML());
    return html + '</main>';
  };
  // cada casilla es su operación: lo visto, lo guardado (el núcleo lo compara: cambiado en el Mac, un choque)
  C.avaj = b => { const k = b.dataset.k, v = avOnVer(k); if (v.pend || !AV_CASILLAS.includes(k)) return; const A = M.avisos.ajustes(), g = M.avisos.AJ_TIPOS.includes(k) ? !!(A.tipos[k] || {}).on : A.auto[k] === true; guardar({ slot: k, campo: 'avAjuste', valor: { on: !v.on }, visto: { on: g }, nombre: AV_NOM[k] || k }); };
  // el «cuándo» de un tipo: las suyas (las de una tarea, con «A su hora»), varias a la vez; «Listo», su operación (avisoTipo)
  C.avcuando = b => {
    const k = b.dataset.k; if (!AV_TIPO[k]) return;
    const guardado = M.avisos.ajustes().tipos[k], l0 = avTipoVer(k).cuando, off = sinRed(), st = avEd(l0), f0 = JSON.stringify(avEdLista(st));
    const pinta = () => `<h2>${esc(AV_TIPO[k])}</h2><p class="ex">${esc(AV_EX[k])}</p>${avEdHTML(st, null, off, k)}${off ? `<p class="ex mv-av-off">${noRed()}</p>` : ''}<div class="pie"><div class="botones mv-conf"><button type="button" class="btn pri" data-av-a="listo"${off ? ' disabled' : ''}>Listo</button></div></div>`;
    const h = hoja(pinta(), { etiqueta: 'Cuándo avisa: ' + AV_TIPO[k], cambios: () => JSON.stringify(avEdLista(st)) !== f0 });
    const repinta = () => { const y = h.scrollTop; rehacerHoja(h, '<div class="asa" aria-hidden="true"></div>' + pinta()); avEdArmar(st, h); h.scrollTop = y; };
    h.addEventListener('input', e => avEdInput(e, st, h, ''));
    h.addEventListener('click', e => {
      if (!h.isConnected || !h.classList.contains('on')) return;
      avEdRuedas(st, h); if (avEdClic(e.target, st, h)) return repinta();
      const a = e.target.closest('[data-av-a]'); if (!a || a.disabled) return;
      const mal = avEdMal(st) || (avEdLista(st).length ? '' : 'Marca al menos uno: para no recibir ninguno, quita su casilla en «Avisos».'); if (mal) { st.err = mal; return repinta(); }
      const l = avEdLista(st);
      con(a, () => { cerrarHojas(true); if (JSON.stringify(l) !== JSON.stringify(l0)) guardar({ slot: k, campo: 'avisoTipo', valor: { cuando: l }, visto: guardado, nombre: AV_TIPO[k] }); }, { corta: true });
    });
  };
  // este iPhone: encender o apagar lo pide el núcleo, y es lo primero que espera el toque (iOS pide el permiso solo dentro de él)
  C.avap = () => {
    if (AP.ocupado || !AP.estado || !hayAv()) return;
    const A = M.avisos.aparato, on = !!AP.estado.suscrito;
    let p; try { p = on ? A.apagar() : A.encender(); } catch (e) { p = Promise.resolve({ error: 'no se pudo' }); }
    AP.ocupado = true; pintar();
    Promise.resolve(p).then(r => r, () => ({ error: 'no se pudo' })).then(async r => {
      AP.ocupado = false;
      if (r && r.ok) aviso(on ? 'Este iPhone ya no recibe avisos.' : 'Este iPhone recibirá los avisos.', { ok: true });
      else aviso(AP_ERR[r && r.error] || (on ? 'No se pudo apagar: inténtalo otra vez.' : 'No se pudo encender: inténtalo otra vez.'), { error: true, ms: 7000 });
      await leerAvisos(); if (RUTA.p === 'avisos') pintarSiQuieto();
    });
  };
  C.avprobar = () => {
    if (AP.ocupado || !hayAv()) return;
    AP.ocupado = true; pintar();
    Promise.resolve().then(() => M.avisos.aparato.probar()).then(r => r, () => ({ error: 'no se pudo' })).then(r => {
      AP.ocupado = false;
      if (r && r.ok) aviso('Aviso de prueba enviado: llega en unos segundos.', { ok: true });
      else aviso(AP_ERR[r && r.error] || 'No se pudo enviar el aviso de prueba.', { error: true, ms: 7000 });
      if (RUTA.p === 'avisos') pintarSiQuieto();
    });
  };
  // lo que dijo Zernio de una publicación (D-472), del núcleo, con su tablero: «no se publicó» o «salió a medias»
  const zDe = (s, B) => { try { return X().zFallo ? X().zFallo(s, B) : hayAv() && M.avisos.fallo ? M.avisos.fallo(B.key, s.id) : null; } catch (e) { return null; } };
  const zPalabra = z => (z && z.evento === 'post.partial' ? 'salió a medias' : 'no se publicó');
  const leerFallos = () => { if (hayAv() && M.avisos.leerFallos) Promise.resolve().then(() => M.avisos.leerFallos()).catch(() => null); };
  // cuando cambian los avisos (aquí, en otra pestaña o lo que dijo Zernio): la vista del tablero abierto y lo que se ve, como están ahora
  if (hayAv()) D.addEventListener('mesa-avisos', () => {
    try { if (L.vista) { const vv = MV().vista(); if (vv && vv.key === L.vista.key) L.vista = vv; } } catch (e) { /* la vista dice lo suyo */ }
    if (L.clientes) L.clientes.viejo = true;   // its cards say what failed (D-769)
    if (clientesAlDia()) return;
    if (RUTA.p === 'hoy' && L.hoy) leerHoy().then(pintarSiQuieto);   // una Programada que falló deja de «pasar sola»: Hoy la cuenta en «Se ha pasado»
    else pintarSiQuieto();
  });

  // ---------- «sin subir»: lo que no llegó (de la cola o de la nube), con «Subir encima» o «Descartar» (D-255) ----------
  C.sinsubir = async () => {
    if (RUN) return aviso('Espera: se está guardando.');
    const ops0 = opsLeer().filter(x => x.estado !== 'nueva'), ops = ops0.filter(x => !opHijo(x, ops0)), nube = M.nube && M.nube.sinSubir ? await M.nube.sinSubir().catch(() => []) : [];   // una atada, con la suya (D-581)
    const ALM = { boards: 'Tablero', tareas: 'Tarea o nota', clients: 'Cliente', files: 'Foto', campanas: 'Campaña' };
    const fila2 = (t, s, d) => `<div class="campo" style="cursor:default;align-items:flex-start;padding-top:12px;padding-bottom:12px"><span class="v" style="display:block;white-space:normal"><b>${esc(t)}</b><span class="por">${esc(s)}</span></span></div><div class="botones" style="margin:0 0 12px;padding:0 12px">${d}</div>`;
    const fin = deFinanzas(), bz = ST.buzon || {}, quien = bz.de ? corto2(bz.de) : '', suyos = ops.length + nube.length, uno = fin === 1;   // what waits from Finanzas (D-848)
    const titulo = suyos || !fin ? 'Sin subir' : 'De Finanzas';
    const finTxt = bz.nueva ? `${uno ? 'Pide' : 'Piden'} una Mesa más nueva que esta: búscala en «Ajustes».` : bz.callado ? `La Mesa está en ${quien}, que no contesta. ${uno ? 'Entra' : 'Entran'} cuando la abras allí, o ahora desde este iPhone.` : `La Mesa está abierta en ${quien}. Si no ${uno ? 'entra solo' : 'entran solos'}, recárgala allí o ${uno ? 'apúntalo' : 'apúntalos'} ahora desde este iPhone.`;
    const h = hoja(`<h2>${titulo}</h2>${suyos || !fin ? `<p class="ex">${esc(plural(suyos, 'cambio no llegó', 'cambios no llegaron'))} a la Mesa.</p>` : ''}`
      + (ops.length ? `<div class="grupo">${ops.map(op => fila2(opQue(op) + (op.nombre ? ' · ' + op.nombre : ''), opTexto(op, op.valor), `<button type="button" class="btn sua" data-des="${esc(op.id)}">Descartar</button><button type="button" class="btn pri" data-sub="${esc(op.id)}">Subir encima</button>`)).join('')}</div>` : '')
      + (nube.length ? `<div class="grupo" style="margin-top:12px">${nube.map((x, i) => fila2(`${ALM[x.a] || x.a}`, x.mensaje || x.motivo || '', `<button type="button" class="btn sua" data-ndes="${i}">Descartar</button><button type="button" class="btn pri" data-nsub="${i}">Subir encima</button>`)).join('')}</div>` : '')
      + (fin ? `<div class="grupo"${suyos ? ' style="margin-top:12px"' : ''}>${fila2(plural(fin, 'cambio hecho en Finanzas', 'cambios hechos en Finanzas'), finTxt, bz.nueva ? '' : '<button type="button" class="btn pri ancho" data-fin>' + (uno ? 'Apuntarlo ahora' : 'Apuntarlos ahora') + '</button>')}</div>` : '')
      + `<div class="pie"><div class="botones"><button type="button" class="btn sua ancho" data-a2="cancelar">Cerrar</button></div></div>`, { etiqueta: titulo });
    h.addEventListener('click', async e => { if (!h.isConnected) return;
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.a2) return cerrarHojas();
      if (b.dataset.des) { const op = opsLeer().find(x => x.id === b.dataset.des); if (op && op.campo === 'capTexto') lsS(K_BORR(op.key, op.slot, op.valor.k), null); const hj = opsHijos(b.dataset.des); opsGuardar(opsLeer().filter(o => o.id !== b.dataset.des && !hj.includes(o.id))); cerrarHojas(); return pintar(); }
      if (b.dataset.sub) { cerrarHojas(true); if (RUN) return aviso('Espera: se está guardando.'); return guardar([], { solo: [b.dataset.sub, ...opsHijos(b.dataset.sub)] }); }
      if (b.dataset.fin != null) {
        cerrarHojas(true); const r = await conLaMesa(() => M.nube.buzon());
        if (r) aviso(r.error ? (r.error === 'sin_conexion' ? errorTexto(r.error) : 'No se pudo: lo de Finanzas sigue esperando.') : r.dichas > r.hechas ? 'Hecho. Lo que no pudo entrar te lo dice Finanzas.' : ST.buzon ? 'Aún queda algo de Finanzas por entrar.' : 'Lo de Finanzas ya está en la Mesa.', { ok: !r.error, error: !!r.error });
        return;
      }
      const i = b.dataset.nsub ?? b.dataset.ndes; if (i == null) return;
      const x = nube[+i], encima = b.dataset.nsub != null; cerrarHojas(true);
      const r = await conLaMesa(() => (encima ? M.nube.subirEncima([[x.a, x.k]]) : M.nube.descartar([[x.a, x.k]])));
      if (r) aviso(r.error ? errorTexto(r.error) : encima ? 'Subido encima.' : 'Descartado.', { ok: !r.error, error: !!r.error });
    });
  };
  C.alNube = (t, d) => {
    if (t === 'pausa' && d && d.motivo === 'perdido') aviso(`La Mesa la cogió ${corto2(d.dispositivo)}: lo que no subió está en «sin subir».`, { error: true, ms: 8000 });
  };

  arrancar();
})();
