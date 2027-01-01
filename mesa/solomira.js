// solomira.js · 1.4 · la cara de «solo mira» de una ventana de la Mesa (varias ventanas, lote 1: D-541 a D-545). APAGADA:
// en producción nadie la enciende todavía (lo hará el lote 4, cuando una ventana pierda el turno o abra con la Mesa en
// uso en otra); en las pruebas, MESA._test.soloMira(si, info).
//  · el modo (D-541): MESA._in.soloMira.poner(si, info), .activo() y .alUsarAqui (la función de «Usar aquí»: aquí, vacía);
//  · la guarda (D-542): un solo sitio, en window y en captura, antes que cualquier manejador de la Mesa. Cada control es
//    «ver» (pasa), «cambiar» (se frena y sale el aviso de abajo) o está sin clasificar (se frena sin aviso y la batería lo
//    da por fallo). Lo que no es un control (un hueco, texto corriente) pasa. La tabla está aquí abajo;
//  · los campos (D-543): en solo lectura al entrar el foco; se pueden seleccionar y copiar;
//  · el estado (D-544): en la cabecera, junto al estado de la nube, el ojo, «Mirando · en uso en …» y «Usar aquí».
// 1.1 (lote 3, D-555): «Visto» de un aviso de la nube pasa a «cambiar» (escribe en su almacén y en el servidor).
// 1.2 (lote 4, D-559): encendida de verdad (mesa.js la pone al perder el turno o al abrir con la Mesa en uso); `avisar()` da el
// aviso desde fuera (los módulos, al ir a cambiar algo); un arrastre que empezó antes de mirar no se suelta en ningún sitio.
// 1.3 (lote 5, D-565 a D-567): también cuando la Mesa está en otro aparato («en uso en Mac · Safari (a1b2)», y su aviso lo nombra);
// con la nube, «Mirando…» abre el panel de la nube (su estado no se ve mientras dice que todo va bien); «Cancelar» de «no contesta», «ver».
// 1.4 (Mesa 7.0, lote 1, D-572): «Ver» del aviso de la revisión, «ver»; fuera «revisar» (ya no hay botón).
// 1.7 (Mesa 7.0, lote 6, D-590): el fin de una tarea en su tarjeta («– Fin», su fecha y su ×), «cambiar».
// 1.8 (Mesa 7.0, lote 8, D-600, D-601): el vídeo de un reel: subirlo, cambiarlo y quitarlo, «cambiar»; verlo, cerrarlo y cancelar
// una subida, «ver» (una subida no escribe en la Mesa: su referencia la pone la ventana con el turno).
// 1.9 (Mesa 8.0, lote 4, D-628): las pestañas de Kevin junto a «Calendario» («Por qué», «Pagos») y su panel, «ver»; fuera la regla
// de la barra del mes y su globo (ya no están).
// 1.10 (Mesa 8.0, lote 6, D-640, D-641): el desplegable «Activos N ⌄», «ver»; cambiar el estado de un cliente (su «Estado» del
// clic derecho, su pregunta, «Editar cliente» y la página de un esporádico), «cambiar».
// Va sin `async`, justo detrás de mesa.js: en window, en captura, mandan por orden de registro, y varios módulos `async`
// se registran ahí al cargar. Apagado, cada oyente vuelve en su primera línea y no hay ni un nodo ni un estilo suyo.
(function () {
  'use strict';
  var G = window, D = document, M = G.MESA;
  if (G.MESA_A_MOVIL || !M || !M._in) return;   // un iPhone va a movil.html (tema.js, D-269); sin núcleo no hay nada que guardar
  var X = M._in;
  var ON = false, INFO = { quien: '' };
  var CLAVE = 'vv-solo-mira', AVISO = 'Esta ventana solo mira: la Mesa se está usando en otra.', AVISO_SOLA = 'Esta ventana solo mira.';

  // ---------- la tabla ----------
  // Una regla vale 'ver', 'cambiar' o { clic, doble, intro } (lo que falta es «ver»; `doble` e `intro`, lo que diga `clic`).
  // `intro` es la tecla Intro; el espacio cuenta como un clic.
  // Por cada elemento, del que recibe el gesto hacia arriba, se mira por este orden: ANTES, las familias de atributos y
  // DESPUES. El primer elemento con regla decide; un control sin regla propia queda sin clasificar (no hereda la de su caja).
  var ANTES = [
    // lo que nunca puede quedar frenado: «Usar aquí» (el de la cabecera y el del aviso) y las capas que tapan
    ['.vv-est, .vv-est *', 'ver'],
    ['.toast[data-msg="' + CLAVE + '"] button', 'ver'],
    ['.toast[data-fija] button', 'ver'],                             // «Cerrar» de un aviso que se queda (el del editor, D-559): solo lo quita
    ['.lock, .lock *', 'ver'],
    ['.toast button[data-toast="ver"]', 'ver'],                     // «Ver» del aviso de la revisión (D-572): solo enseña la lista
    ['.toast button', 'cambiar'],                                  // «Deshacer» y parecidos: son de un cambio
    ['[data-act="rv-ir"][data-ed]', 'cambiar']                     // de «Revisar» al editor
  ];
  // Familias de atributos: sus valores «ver» y «cambiar» ('*' = todos). Un valor que no está en ninguna lista queda sin clasificar.
  var FAM = [
    ['data-act', {
      ver: 'tdescargar tfold cp-entrar cp-pest cp-cerrar cp-cancelar tfil close ignav igedit prev next pick client rv-ir tvnav prevtotray recargar takeover unlock-once',
      cambiar: 'add del carpeta-borrar repe unpick left right cover caporig setcover fmt center newclient nc-atras editclient avpick avdel delfiller xfer-go editar perquitar aprobar reactivar addmode tvsel pickcover unlock-always prevlock prevhide prevrestore delclient cp-ir cp-todas cp-nueva cp-subir'
    }],
    ['data-pp', {
      ver: 'logo pt-prog pt-esp pt-cob pt-hoy pt-retr pt-tar pt-vfil pt-vfqx pt-cfil pt-cfqx pt-ccr pt-vcer pt-vnav pt-vhoy pt-vhac pt-vcli pt-avf pt-avn pt-ddia pt-dsem pt-dcasa pt-dfil pt-dfqx mas fila tvista tnav trango hhoy nhechas tver foto fnav ampliar cerrar esp sentrega cliente abrir hs campana ep-volver ep-vc ep-vses ep-campana ep-mas cmp-volver cmp-vc cmp-cita cmp-reu cmp-vcita cmp-pub cmp-vpub cmp-tablero cmp-vistazo cmp-plg cmp-mes cmp-vermas cmp-dchip cmp-mas',
      cambiar: 'pt-dent pt-cobrar pt-rok pt-rdia pt-rdel pt-rtod pt-vcop pt-vapr esp-nuevo entrega es-ent es-cob cobro reprog ck tn-ojo nueva ntodo ct cn cd lfecha lcli cst csck cmas csx ep-nom ep-nuevo ep-iva ep-est cmp-nom cmp-obj cmp-nuevo cmp-hito cmp-ent cmp-ehecho cmp-ojo cmp-ojob cmp-aest cmp-atxt cmp-acu cmp-cre cmp-leads cmp-anuncio cmp-cobro cmp-grupo fin fin-x fin-fecha',   // fin…: el fin de una tarea en su tarjeta (D-590)
      mixto: { 'ov': { clic: 'ver', intro: 'cambiar' }, 'cmp-tab': { clic: 'ver', doble: 'cambiar' }, 'cmp-ap': { clic: 'ver', doble: 'cambiar' } }
    }],
    ['data-hj', {
      ver: 'plegar pq-plg tira vista mas ap-mas it-asa',
      cambiar: 'ojo ojo-ap ap-nuevo asa tab-mas it-nuevo it-hecho en-mas en-in g-nuevo modo pq-hecha pq-nueva pq-nueva-arr pq-grupo-arr pq-grupo pq-cargar mat-plsel mat-pl mat-nueva mat-en mat mat-x mat-mas mat-in clase fecha hora fin fin-x fin-fecha fin-hora ent-fecha ent-hecha cli-x cli-mas',
      mixto: { 'tab': { clic: 'ver', doble: 'cambiar' } }
    }],
    ['data-mas', { ver: 'cerrar mov volver', cambiar: 'tarea sesion reunion cobro gasto ingreso traspaso' }],   // el + de la barra (portada.js, D-980)
    ['data-bu', { ver: 'cerrar campo tipo abrir', cambiar: 'marcar' }],   // el buscador (buscador.js, D-988): se busca y se abre; en su campo se escribe, porque no guarda nada
    ['data-ns', { cambiar: '*' }], ['data-ml', { cambiar: '*' }], ['data-pql', { cambiar: '*' }], ['data-pas', { cambiar: '*' }],
    ['data-cal', { ver: 'prev next fold venc vcir vctab kvtab av-abrir av-ses v-abrir v-x', cambiar: 'paso v-pub v-rep v-can v-rep-ok v-can-ok' }],
    ['data-hv', { ver: 'ver ir nav', cambiar: 'add cancelar reactivar borrar' }],
    ['data-hv-c', { cambiar: '*' }],
    ['data-dl', { ver: '*' }], ['data-dlb', { ver: '*' }],
    ['data-co', {
      ver: 'tab dl plan ver-ant fechas ver-pdf acu-pleg paq-volver sep-no listas-ok',
      cambiar: 'sep-abrir sep-op sep-ok listas-cambiar inc-quitar inc-nuevo tarifa-imp tarifa-meses lista-tarifa acu-nuevo paq-nuevo paq-neto paq-nombre paq-precio paq-perm nueva nuevo-ses cobrada efectivo via subir quitar iva-fac cuota cuota-otro con num imp fecha iva-cli'
    }],
    ['data-est', { cambiar: '*' }],
    ['data-en', { ver: 'sesion', cambiar: 'ck abrir cerrar borrar nueva nueva-sesion nueva-reunion cobros campo' }],
    ['data-web', { ver: 'lista abrir repasar', cambiar: 'entrar salir enviar enviar-mes' }],
    ['data-cp', { ver: 'cancelar parar', cambiar: 'bajar' }],
    ['data-av-modo', { cambiar: '*' }], ['data-av-op', { cambiar: '*' }], ['data-av-pz', { cambiar: '*' }], ['data-av-listo', { cambiar: '*' }],
    ['data-vd', { ver: 'ver cerrar cancelar', cambiar: 'subir cambiar quitar igual reintentar' }],   // el vídeo de un reel (D-600, D-601)
    ['data-nube', { ver: 'panel recargar entrar usar esperar forzar cancelar', cambiar: 'visto descartar encima descartar-todo encima-todo mio ajeno ajeno-si traer traer-si originales-parar originales-seguir' }]   // «Visto» writes in the cloud's store and on the server: «cambiar» since lot 3 (D-555)
  ];
  var DESPUES = [
    // la cabecera y la barra del mes
    ['.appbar .brand', 'ver'],                                     // el símbolo: la página personal
    ['.mescab .mescab-fl, .mescab button[data-mes]', 'ver'],       // los meses
    ['input.clientToggle', 'ver'],                                 // «Vista cliente»
    ['.clf-b, .clf-b *', 'ver'],                                   // el nombre de un cliente, en Clientes: abre su fila (D-946)
    ['.pt-tdo, .pt-tdo *', 'cambiar'],                             // la ventana de la tarea nueva (D-956)
    ['.pt-glo, .pt-glo *', 'ver'],                                 // la rueda de un filtro del inicio (portada.js, D-908)
    ['[data-tema]', 'ver'],                                        // el tema, en el menú del símbolo
    // el feed, la bandeja y la ventana de una publicación
    ['.cappick, .pinToggle, input.zoomr', 'cambiar'],
    ['.detail .vd-ver, .detail .vd-ver *', 'ver'],                 // el vídeo de un reel que se está viendo, con sus controles (D-601)
    ['.detail .stage', 'cambiar'],                                 // la foto grande: pulsarla reencuadra (y guarda al soltar)
    ['.detail .ptools .zoom', { clic: 'ver', doble: 'cambiar' }],  // «Zoom»: con doble clic, sin zoom y centrada (D-159)
    ['.detail label.dcl[for]', { clic: 'ver', doble: 'cambiar' }], // «Inicio de ciclo»: con doble clic, el día 1
    ['input.picker, input.avin, input.xferin, input.vdin', 'cambiar'],   // «Añadir fotos», la foto de perfil, «Importar», el vídeo de un reel
    ['.trayhead .ttam input', 'ver'],                              // la barra de tamaño
    ['.main .side > .csplit', 'ver'],                              // el separador de la columna
    ['.tray .cptab', 'ver'],
    ['.titem[data-file], .tcarpeta[data-id]', 'ver'],              // la foto en grande; entrar en una carpeta
    ['.pit[data-memo]', { clic: 'ver', doble: 'cambiar' }],        // la Nota: se lee; con doble clic se escribe
    ['.cell.past[data-prev], .cell[data-slot], .cell.filler', 'ver'],
    ['.feed > .grid', 'ver'],                                      // el feed con el foco: su menú (⇧F10)
    ['.webres, .webenv, .webabrir', 'cambiar'],                    // «Del cliente»: resolver, responder, escribirle
    ['.av-fila[data-av-ref], .av-chip', 'cambiar'],                // la fila «Aviso»: su ventana guarda al cerrarse
    // el calendario, las historias y «Descargar»
    ['.cal .chip[data-slot], .cal .chip[data-prev], .cal .chip[data-ses], .cal .chip[data-ent], .cal .chip[data-hito], .cal .chip[data-tk]', 'ver'],   // una tarea de un cliente (D-586)
    ['.side > .cal .vcp-panel', 'ver'],                            // el panel de una pestaña del calendario: «Por qué», «Pagos» (D-628) y los de «Vista cliente»
    ['.cal .cprov', { clic: 'ver', doble: 'cambiar' }],            // «provisional»: el doble clic fija el mes
    ['.dv .dv-f[data-dv], .dv .dv-f[data-dv] *', 'ver'],          // la ventana del día (lo de dentro es un dibujo: abre su fila)
    ['.dv .dv-in, .dv .dv-b, .dv .dv-b *', 'cambiar'],             // lo que crea en ese día: su campo «Nueva tarea» y sus botones (D-584)
    ['.hv-post[data-slot], .hv-card[data-h]', 'ver'],
    ['.detail[data-dlg="descargar"] input', 'ver'],                // qué se descarga
    ['.est-h', 'ver'],
    // la página personal, la hoja de una sesión, un esporádico y una campaña
    ['.pp-em.ca[data-ln], .pp-ecm.ca', 'cambiar'],                 // una casilla dibujada en un texto
    ['a.pp-ea, a.pp-pl-en, a.if-zernio', 'ver'],
    ['.pp-csub[data-sid]', 'cambiar'],
    ['[data-campo^="tab:"], [data-campo^="g:"], [data-campo^="pg:"]', { clic: 'ver', doble: 'cambiar' }],
    ['[data-campo]', 'cambiar'],                                   // un clic escribe ahí (D-209)
    ['.pp-hj-sep', 'ver'],
    ['.pp-hj-asa, .pp-pl-asa', 'ver'],                             // su menú se abre; arrastrarlas, no (ARRASTRA)
    ['.pp-fo', 'ver'],
    ['.pp-sm, .pp-sm *', 'cambiar'],                               // el menú «/»
    ['.pp-mests [role="menuitemradio"], .pp-estq input, .pp-estq button', 'cambiar'],   // el estado de un cliente: los cinco y su pregunta (D-641)
    ['[data-vz], [data-cmp-abrir], [data-cmp-vuelta]', 'ver'],
    ['.pp-sd[data-day], .pp-md[data-day], .cmp-dd[data-day]', 'ver'],   // la ventana del día
    ['[data-tid]:not([data-tid="nueva"]), [data-nid]', 'ver'],     // abre su tarjeta para mirar
    ['.pp-cd', 'cambiar'],                                         // los detalles, leyendo: un clic los pone a escribir
    ['.pp-card.pp-hj', { clic: 'ver', doble: 'cambiar' }],         // la hoja de una sesión: el doble clic escribe donde cae
    ['.pp-card', { clic: 'ver', doble: 'cambiar', intro: 'cambiar' }],   // la tarjeta: el doble clic o Intro la ponen a escribir
    // un formulario: su botón de enviar
    ['form button[type="submit"], form input[type="submit"], form button:not([type])', 'cambiar']
  ];
  // Las entradas de los menús (clic derecho, «⋯», ⇧F10) no tienen más identidad que su texto: «ver» las que solo abren o
  // enseñan; «cambiar», las demás que se conocen. Una entrada nueva o con el texto cambiado queda sin clasificar.
  var MENU_VER = ['Abrir', 'Abrir la campaña', 'Abrir en una pestaña nueva', 'Copiar', 'Abrir todas las notas', 'Cerrar todas las notas', 'Editar cliente…', 'Estado'];   // «Estado» abre los cinco en su sitio (D-641)
  var MENU_VER_RE = [/^Descargar \d+ fotos?$/];
  var MENU_CAMBIAR = ['Nuevo cliente', 'Nueva campaña…', 'Exportar…', 'Importar…', 'Quitar portada', 'Quitar hueco', '+ Hueco', 'Pegar', 'Borrar carpeta…',
    'Nueva carpeta…', 'Subir carpeta…', 'Nueva sesión', 'Nueva reunión', 'Nueva tarea', 'Nueva historia', 'Hecha', 'Volver a notas', 'Eliminar', 'Hecho',
    'Borrar esporádico', 'Quitar la foto', 'Quitar las fotos', 'Eliminar tarea', 'Duplicar sesión', 'Eliminar sesión', 'Editar plantillas', 'Campaña', 'Sesión',
    'Reunión', 'Tarea', 'Nota', 'Entregable', 'Hito', 'Acción', 'Creador', 'Anuncio', 'Cobro', 'Pasar a mensual…', 'Cargar preguntas de descubrimiento',
    'Editar la lista de preguntas', 'Mover a la otra columna', 'Subir', 'Bajar', 'Quitar apartado', 'Borrar la foto', 'Quitar de aquí', 'Quitar el enlace',
    'Mover a la izquierda', 'Mover a la derecha', 'Borrar pestaña', 'Borrar vídeo', 'Borrar plano', 'Borrar', 'Borrar pregunta', 'Borrar grupo',
    'Cambiar el nombre', 'Idea', 'Sí', 'Descartada', 'Quitar de la campaña', 'Eliminar campaña', 'Borrar factura', 'Borrar acuerdo', 'Borrar paquete',
    '21 % de IVA', 'Sin IVA', 'Otro concepto…', 'Nueva entrega', 'Nuevo entregable'];   // las dos del clic derecho de un día (D-585)
  var MENU_CAMBIAR_RE = [/^Volver a «/, /^Cambiar la fecha de /, /^Separar el IVA: /];
  var MENU_ENTRADA = '.cpmenu [role="menuitem"]';
  // Los desplegables, la fecha y la hora propios (controles.js): el control a la vista vale lo que su nativo, oculto a su lado
  var GEMELO = '.mx-sel, .mx-f, .mx-f *, .mx-pop, .mx-pop *';
  var FIJO = { clic: 'cambiar', doble: 'cambiar', intro: 'cambiar' };
  // De dónde sale un arrastre que cambia algo (los que solo mueven la ventana —el separador, la barra de tamaño, las
  // pestañas de la bandeja— no están): con el modo encendido no empieza ninguno.
  var ARRASTRA = '.titem[data-file], .tcarpeta[data-id], .cell.full[data-slot], .cell.past[data-prev], .pit[data-memo], .detail .card.post .strip .th[data-act="pick"], '
    + '.cal .chip[data-slot], .cal .chip[data-ses], .cal .chip[data-ent], .cal .chip[data-tk], .hv-card[data-h], '
    + '.pp-hj-asa, .pp-pl-asa, button.pp-pl-tab[data-tab], .pp-fi, .pp-mt';
  // Un clic derecho que cambia sin pasar por un menú
  var MENU_DIRECTO = '[data-pp="cmp-grupo"]';
  // Atajos que cambian: [combinación, selector que tiene que estar a la vista en #mesa (vacío = siempre)]. «mod» es ⌘ o Ctrl.
  var ATAJOS = [
    ['mod+z', ''], ['mod+shift+z', ''], ['mod+v', ''],
    ['mod+e', '.detail[data-slot]:not([hidden]):not([data-dlg]), .detail[data-dlg="historia"]:not([hidden])'], ['mod+d', '.detail[data-dlg="historia"]:not([hidden])'],
    ['1', '.detail[data-dlg="addmode"]:not([hidden])'], ['2', '.detail[data-dlg="addmode"]:not([hidden])']
  ];
  // Qué es un control cuando ninguna regla lo nombra: un campo de texto se deja en solo lectura; lo demás se frena sin aviso
  var CONTROL = 'button, a[href], input, select, textarea, summary, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"], '
    + '[role="button"], [role="tab"], [role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"], [role="option"], [role="switch"], [role="checkbox"], '
    + '[role="radio"], [role="link"], [role="slider"], [role="combobox"], [tabindex="0"], [draggable="true"]';
  var CAMPO_TXT = /^(text|search|url|tel|email|password|number|date|time|datetime-local|month|week|)$/;

  // ---------- clasificar ----------
  var FAMX = FAM.map(function (f) {
    var o = f[1], m = { atr: f[0], ver: {}, cambiar: {}, todo: o.cambiar === '*' ? 'cambiar' : o.ver === '*' ? 'ver' : '', mixto: o.mixto || {} };
    (o.ver && o.ver !== '*' ? o.ver.split(' ') : []).forEach(function (v) { m.ver[v] = 1; });
    (o.cambiar && o.cambiar !== '*' ? o.cambiar.split(' ') : []).forEach(function (v) { m.cambiar[v] = 1; });
    return m;
  });
  function raiz() { var r = X.root && X.root(); return r && r.isConnected ? r : null; }
  function elem(t) { return t && t.nodeType === 1 ? t : t && t.parentElement ? t.parentElement : null; }
  function dentro(e) { var r = raiz(), t = elem(e.target); return r && t && r.contains(t) ? t : null; }
  function esCampoTxt(el) {
    var n = el.tagName;
    if (n === 'TEXTAREA') return true;
    if (n === 'INPUT') return CAMPO_TXT.test((el.getAttribute('type') || '').toLowerCase());
    return el.isContentEditable === true;
  }
  function textoEntrada(b) {   // el texto de una entrada de menú, sin su segunda línea ni su atajo
    var t = '', i, n, c = b.childNodes;
    for (i = 0; i < c.length; i++) {
      n = c[i];
      if (n.nodeType === 3) t += n.nodeValue;
      else if (n.nodeType === 1 && n.tagName.toLowerCase() !== 'svg' && !(n.classList.contains('sub') || n.classList.contains('kb'))) t += textoEntrada(n);
    }
    return t.replace(/\s+/g, ' ').trim();
  }
  function enLista(el, L) { for (var i = 0; i < L.length; i++) if (el.matches(L[i][0])) return L[i][1]; return null; }
  function nativoDe(el) {   // el <select> o el <input> nativo de un control de controles.js
    var a, g;
    if (el.closest('.mx-pop')) { a = M.controles && M.controles.abierto && M.controles.abierto(); return a && a.de || null; }
    g = el.closest('.mx-sel, .mx-f'); if (!g) return null;
    a = g._nat || g.previousElementSibling;
    return a && a.matches && a.matches('select, input') ? a : null;
  }
  function reglaGemelo(el) {
    var n = nativoDe(el), v = n ? clase(n, 'clic') : '?';
    if (v === 'ver') return 'ver';                                                // un filtro: se abre y se elige
    if (el.closest('.mx-pop') && el.closest('.mx-nav')) return 'ver';             // pasar de mes en un calendario abierto no elige nada
    return v === '?' || v === null ? '?' : FIJO;                                   // no se abren (ni el campo de la fecha, que es de texto)
  }
  function reglaDe(el) {   // la regla de ESTE elemento: 'ver', 'cambiar', un objeto por gesto, '?' (control sin clasificar) o null
    var i, f, v;
    v = enLista(el, ANTES); if (v) return v;
    if (el.matches(GEMELO)) return reglaGemelo(el);
    if (el.matches(MENU_ENTRADA)) {
      v = textoEntrada(el);
      if (MENU_VER.indexOf(v) >= 0) return 'ver';
      if (MENU_CAMBIAR.indexOf(v) >= 0) return 'cambiar';
      for (i = 0; i < MENU_VER_RE.length; i++) if (MENU_VER_RE[i].test(v)) return 'ver';
      for (i = 0; i < MENU_CAMBIAR_RE.length; i++) if (MENU_CAMBIAR_RE[i].test(v)) return 'cambiar';
      return '?';
    }
    for (i = 0; i < FAMX.length; i++) {
      f = FAMX[i]; v = el.getAttribute(f.atr);
      if (v === null) continue;
      if (f.mixto[v]) return f.mixto[v];
      if (f.ver[v]) return 'ver';
      if (f.cambiar[v]) return 'cambiar';
      if (f.todo) return f.todo;
      return '?';
    }
    return enLista(el, DESPUES);
  }
  // Qué es un gesto ('clic', 'doble', 'intro') sobre `t`: 'ver', 'cambiar', 'campo' (un campo de texto o un desplegable:
  // se mira, no se escribe), '?' (un control sin clasificar) o null (no es un control).
  function clase(t, gesto) {
    var r = raiz(), el = t, x;
    for (; el && el !== r && el.nodeType === 1; el = el.parentElement) {
      x = reglaDe(el);
      if (x !== null) {
        if (typeof x !== 'string') return x[gesto] || (gesto !== 'clic' && x.clic) || 'ver';
        return x === 'cambiar' && (esCampoTxt(el) || el.tagName === 'SELECT') ? 'campo' : x;
      }
      if (el.matches(CONTROL)) return esCampoTxt(el) || el.tagName === 'SELECT' ? 'campo' : '?';
    }
    return null;
  }

  // ---------- el aviso ----------
  var avisoT = 0;
  function usar() { var f = API.alUsarAqui; if (typeof f === 'function') { try { f(); } catch (e) { if (X.toast) X.toast('No se pudo usar la Mesa aquí: ' + (e && e.message || e)); } } }
  function aviso() {
    var r = raiz(), ya = r && r.querySelector('.toasts .toast[data-msg="' + CLAVE + '"]');
    if (ya && Date.now() - avisoT < 2500) return;   // el mismo aviso no se apila ni vuelve a entrar con cada toque
    avisoT = Date.now();
    X.toast(!INFO.quien ? AVISO_SOLA : INFO.quien === 'otra ventana' ? AVISO : 'Esta ventana solo mira: la Mesa se está usando en ' + INFO.quien + '.', { key: CLAVE, action: 'Usar aquí', onAction: usar });
  }
  var REG = [];   // lo último frenado, para las pruebas: {t: tipo, v: 'cambiar' | '?', f: firma}
  function firma(el) {
    if (!el || !el.tagName) return '';
    var s = el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).join('.') : '');
    ['data-act', 'data-pp', 'data-hj', 'data-cal', 'data-co', 'data-nube', 'data-web'].forEach(function (a) { if (el.hasAttribute(a)) s += '[' + a + '="' + el.getAttribute(a) + '"]'; });
    return s;
  }
  function apunta(e, v, t) { REG.push({ t: e.type, v: v, f: firma(t) }); if (REG.length > 80) REG.shift(); }
  function frena(e, cancela) { e.stopImmediatePropagation(); if (cancela !== false && e.cancelable) e.preventDefault(); }

  // ---------- los campos: en solo lectura mientras se mira ----------
  // Cada campo que se deja en solo lectura lleva la marca `data-vv-ro`: si un redibujo en su sitio (morfar, personal.js)
  // le devuelve sus atributos, la marca se va con ellos; entonces se vuelve a poner, y al apagar solo se toca lo que la lleva.
  var LEIDOS = [];   // [elemento, 'ro' | valor de contenteditable]
  var MARCA = 'data-vv-ro';
  function leido(c) { for (var i = 0; i < LEIDOS.length; i++) if (LEIDOS[i][0] === c) return LEIDOS[i]; return null; }
  function soloLeer(t) {
    var c = t.closest('input, textarea, [contenteditable]'), p;
    if (!c || clase(c, 'clic') === 'ver') return;
    p = leido(c);
    if (p && c.hasAttribute(MARCA)) return;                                    // ya está
    if (!esCampoTxt(c) && !p) return;
    if (c.tagName === 'INPUT' || c.tagName === 'TEXTAREA') {
      if (c.readOnly) return;                                                  // ya lo estaba por su cuenta: no es nuestro
      c.readOnly = true; c.setAttribute(MARCA, ''); if (!p) LEIDOS.push([c, 'ro']);
    } else {
      if (c.getAttribute('contenteditable') === 'false') return;
      if (p) p[1] = c.getAttribute('contenteditable'); else LEIDOS.push([c, c.getAttribute('contenteditable')]);
      c.setAttribute('contenteditable', 'false'); c.setAttribute(MARCA, '');
    }
  }
  function devolverCampos() {
    LEIDOS.forEach(function (p) {
      var c = p[0]; if (!c.hasAttribute(MARCA)) return;                         // redibujado después: lo que lleva es lo suyo
      c.removeAttribute(MARCA);
      // solo si sigue como lo dejó la guarda: si su módulo acabó de escribir y le quitó lo editable, se queda así
      if (p[1] === 'ro') { if (c.readOnly) c.readOnly = false; }
      else if (c.getAttribute('contenteditable') === 'false') { if (p[1] === null) c.removeAttribute('contenteditable'); else c.setAttribute('contenteditable', p[1]); }
    });
    LEIDOS = [];
  }

  // ---------- la guarda ----------
  var GESTO = null;      // el gesto del puntero en curso: {v} (frenado) o {arr, x, y, id, t, cancelado} (de donde sale un arrastre)
  var ZOOM = { t: 0, x: 0, y: 0 };   // dónde y cuándo se pulsó «Zoom»: su doble clic puede acabar a su lado (cercaDelZoom, mesa.js)
  var SOLO_TEXTO = '[data-campo], [data-pp="ct"], [data-pp="cn"], .pp-cd';   // texto que escribe al pulsarlo: se puede seleccionar y copiar
  var TECLAS = {};       // teclas frenadas al bajar: su keyup y su keypress tampoco llegan
  function alPulsar(e) {   // pointerdown, mousedown
    if (!ON) return;
    var t = dentro(e), v;
    if (e.type === 'pointerdown') GESTO = null;
    if (!t || e.button === 2) return;
    if (e.type === 'pointerdown' && t.closest('.detail .ptools .zoom')) ZOOM = { t: Date.now(), x: e.clientX, y: e.clientY };
    v = clase(t, 'clic');
    if (v === 'cambiar' || v === '?' || (v === 'campo' && t.closest('select'))) {
      if (e.type === 'pointerdown') GESTO = { v: v };
      // ni su foco: un campo que lo pierde guarda al salir, y el navegador cambia solo una barra o un desplegable al pulsar.
      // Un texto que escribe al pulsarlo sí deja seleccionar, si ningún campo tiene el foco
      frena(e, !(v === 'cambiar' && t.closest(SOLO_TEXTO) && !t.closest(CONTROL) && !campoConFoco()));
      return;
    }
    if (v === 'campo') soloLeer(t);   // antes de que el clic le dé el foco
    if (e.type === 'pointerdown' && e.button === 0 && t.closest(ARRASTRA)) GESTO = { arr: true, x: e.clientX, y: e.clientY, id: e.pointerId, t: t, tipo: e.pointerType };
  }
  function alMover(e) {   // pointermove, mousemove: un arrastre que cambiaría algo no llega a empezar
    if (!ON || !GESTO || !GESTO.arr) return;
    e.stopImmediatePropagation();
    if (GESTO.cancelado || e.type !== 'pointermove') return;
    if (Math.hypot(e.clientX - GESTO.x, e.clientY - GESTO.y) < 6) return;
    GESTO.cancelado = true;
    // quien se preparó al pulsar lo deja como cuando el navegador se lleva el gesto: con su `pointercancel`
    try { GESTO.t.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, composed: true, pointerId: GESTO.id, pointerType: GESTO.tipo || 'mouse', isPrimary: true })); } catch (x) { /* */ }
    apunta(e, 'cambiar', GESTO.t); aviso();
  }
  function alSoltar(e) {   // pointerup, mouseup
    if (!ON || !GESTO) return;
    if (GESTO.v || GESTO.cancelado) e.stopImmediatePropagation();
  }
  function campoConFoco() { var a = D.activeElement, r = raiz(); return !!(a && r && r.contains(a) && (esCampoTxt(a) || leido(a))); }   // también uno que la guarda dejó en solo lectura
  function cercaDelZoom(e) { return Date.now() - ZOOM.t < 700 && Math.abs(e.clientX - ZOOM.x) < 24 && Math.abs(e.clientY - ZOOM.y) < 24; }
  function alClic(e) {   // click, dblclick, auxclick
    if (!ON) return;
    var t = dentro(e), v, g = GESTO;
    if (e.type === 'click') GESTO = null;
    if (!t) return;
    if (e.type === 'click' && g && g.cancelado) { frena(e); return; }   // el clic que acaba un arrastre frenado no cuenta
    v = clase(t, e.type === 'dblclick' ? 'doble' : 'clic');
    if (v === 'campo' && t.closest('select')) v = 'cambiar';
    if (e.type === 'dblclick' && v !== 'cambiar' && cercaDelZoom(e)) v = 'cambiar';
    if (v === 'cambiar' && e.type === 'click' && t.closest(SOLO_TEXTO) && !G.getSelection().isCollapsed) { frena(e); return; }   // seleccionaba texto
    if (v === 'cambiar') { frena(e); apunta(e, v, t); aviso(); }
    else if (v === '?') { frena(e); apunta(e, v, t); }
  }
  function alMenu(e) {   // contextmenu: los menús se abren; lo que cambia sin menú, no
    if (!ON) return;
    var t = dentro(e);
    if (t && t.closest(MENU_DIRECTO)) { frena(e); apunta(e, 'cambiar', t); aviso(); }
  }
  function combo(e) {
    var k = e.key || ''; if (k.length === 1) k = k.toLowerCase();
    return (e.metaKey || e.ctrlKey ? 'mod+' : '') + (e.altKey ? 'alt+' : '') + (e.shiftKey && (k.length > 1 || e.metaKey || e.ctrlKey) ? 'shift+' : '') + k;
  }
  var TECLA_LIBRE = /^(Tab|Escape|Shift|Meta|Control|Alt|AltGraph|CapsLock|ContextMenu|F\d+|Dead|Process|Unidentified)$/;
  var DE_CAMBIO = /^(z|y|v|x|Enter|Backspace|Delete)$/i;   // con ⌘ o Ctrl; ⌘E y ⌘D, solo los de ATAJOS (la Mesa los usa en una publicación y en una historia)
  var NAVEGA = /^(ArrowLeft|ArrowRight|ArrowUp|ArrowDown|Home|End|PageUp|PageDown)$/;   // con ⌘ o Ctrl: lo que la Mesa usa para cambiar; lo demás es del navegador
  function atajo(e, r) {   // ¿es uno de ATAJOS, con su ventana a la vista?
    var c = combo(e), i, a;
    for (i = 0; i < ATAJOS.length; i++) { a = ATAJOS[i]; if (a[0] === c && (!a[1] || r.querySelector(a[1]))) return true; }
    return false;
  }
  function tragar(e, t, v, dice) { frena(e); TECLAS[e.code || e.key] = 1; apunta(e, v, t); if (dice) aviso(); }
  function alTeclear(e) {   // keydown
    if (!ON) return;
    var r = raiz(), t = elem(e.target), k = e.key || '', mod = e.metaKey || e.ctrlKey, campo, v, intro;
    if (!r) return;
    if (t && !r.contains(t) && t !== D.body && t !== D.documentElement) return;   // otra capa (la entrada): no es de la Mesa
    campo = t && r.contains(t) ? t.closest('input, textarea, [contenteditable], select') : null;
    if (campo && campo.tagName !== 'SELECT') soloLeer(campo);                  // antes que nada: una tecla muerta o el IME empiezan aquí
    if (TECLA_LIBRE.test(k) && !(k === 'F4' && t && t.closest && t.closest('.mx-f'))) return;
    if (campo && (esCampoTxt(campo) || campo.tagName === 'SELECT' || leido(campo))) {
      if (clase(campo, 'clic') === 'ver') return;                                // un filtro o una búsqueda: se escribe en él
      soloLeer(campo);
      if (mod && !e.altKey && /^[ca]$/i.test(k)) return;                         // seleccionar y copiar
      if (!mod && campo.tagName !== 'SELECT' && NAVEGA.test(k) && !campo.closest('.mx-f')) return;   // mover el cursor (con ⌥, por palabras)
      if (mod && atajo(e, r)) { tragar(e, campo, 'cambiar', true); return; }   // ⌘Z, ⌘V, y ⌘E y ⌘D donde la Mesa los usa
      if (mod && !DE_CAMBIO.test(k)) return;                                     // los atajos del navegador no se tocan
      tragar(e, campo, 'cambiar', k.length === 1 || /^(Enter|Backspace|Delete)$/.test(k));
      return;
    }
    if (atajo(e, r)) { tragar(e, t, 'cambiar', true); return; }
    if (!t || !r.contains(t)) return;
    if (!mod && NAVEGA.test(k) && t.closest('.cpmenu')) return;                // en un menú, las flechas van de entrada en entrada
    intro = k === 'Enter' || k === ' ';
    // Intro es su propio gesto (la tarjeta se pone a escribir); el espacio, el del clic (en un botón lo pulsa; en la tarjeta la desplaza)
    v = clase(t, k === 'Enter' ? 'intro' : 'clic');
    if (v !== 'cambiar' && v !== '?') return;
    if (mod && !DE_CAMBIO.test(k)) return;
    // con el foco en algo que cambia, ninguna tecla suya llega (las flechas de un grupo de opciones eligen)
    tragar(e, t, v, intro && v === 'cambiar');
  }
  function alTeclaDespues(e) {   // keypress, keyup: los de una tecla frenada
    if (!ON) return;
    var c = e.code || e.key;
    if (TECLAS[c]) { e.stopImmediatePropagation(); if (e.type === 'keyup') delete TECLAS[c]; else if (e.cancelable) e.preventDefault(); }
  }
  function alEscribir(e) {   // beforeinput, paste, cut
    if (!ON) return;
    var r = raiz(), t = elem(e.target), c;
    if (!r || !t) return;
    if (!r.contains(t)) { if (e.type === 'paste' && (t === D.body || t === D.documentElement)) frena(e); return; }
    c = t.closest('input, textarea, [contenteditable]');
    if (c && clase(c, 'clic') === 'ver') return;
    frena(e); apunta(e, 'cambiar', t);
  }
  function alCambiar(e) {   // change, submit
    if (!ON) return;
    var t = dentro(e), v;
    if (!t) return;
    v = clase(t, 'clic');
    if (v === 'ver') return;
    frena(e); apunta(e, v === '?' ? '?' : 'cambiar', t);
    if (e.type === 'submit') aviso();
  }
  function conArchivos(e) { var d = e.dataTransfer, ty = d && d.types; return !!ty && Array.prototype.indexOf.call(ty, 'Files') >= 0; }
  function alArrastrar(e) {   // dragstart, dragenter, dragover, dragleave, drop
    if (!ON) return;
    var t;
    if (e.type === 'dragstart') {
      t = dentro(e);
      if (!t || (t.closest('textarea, input') && !t.closest('[draggable="true"]'))) return;   // texto seleccionado en un campo: se puede llevar fuera
      frena(e); apunta(e, 'cambiar', t); aviso();
      return;
    }
    if (!conArchivos(e)) {   // un texto soltado en un campo que no es de mirar, tampoco
      t = e.type === 'drop' && dentro(e); t = t && t.closest('input, textarea, [contenteditable]');
      if (t && clase(t, 'clic') !== 'ver') { frena(e, true); apunta(e, 'cambiar', t); return; }
      if (e.type === 'drop' && dentro(e)) frena(e, true);   // lote 4: un arrastre que empezó con el turno no cae en ningún sitio (no empieza ninguno mirando)
      return;
    }
    // un archivo soltado no entra; y hay que cancelarlo: si solo se frena, el navegador lo abre y se va de la Mesa
    frena(e, true);
    if (e.type === 'drop') { apunta(e, 'cambiar', elem(e.target)); aviso(); } else if (e.dataTransfer) { try { e.dataTransfer.dropEffect = 'none'; } catch (x) { /* */ } }
  }
  function alEnfocar(e) { if (!ON) return; var t = dentro(e); if (t) soloLeer(t); }   // focusin

  [['pointerdown', alPulsar], ['mousedown', alPulsar], ['pointermove', alMover], ['mousemove', alMover], ['pointerup', alSoltar], ['mouseup', alSoltar],
    ['click', alClic], ['dblclick', alClic], ['auxclick', alClic], ['contextmenu', alMenu], ['keydown', alTeclear], ['keypress', alTeclaDespues], ['keyup', alTeclaDespues],
    ['beforeinput', alEscribir], ['paste', alEscribir], ['cut', alEscribir], ['change', alCambiar], ['submit', alCambiar],
    ['dragstart', alArrastrar], ['dragenter', alArrastrar], ['dragover', alArrastrar], ['dragleave', alArrastrar], ['drop', alArrastrar], ['focusin', alEnfocar]
  ].forEach(function (p) {
    // si algo falla dentro, el gesto se frena (nunca pasa sin mirar)
    G.addEventListener(p[0], function (e) { if (!ON) return; try { p[1](e); } catch (x) { try { frena(e); apunta(e, '?', elem(e.target)); } catch (y) { /* */ } } }, true);
  });

  // ---------- el estado en la cabecera ----------
  var OJO = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.33' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath vector-effect='non-scaling-stroke' d='M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0'/%3E%3Ccircle vector-effect='non-scaling-stroke' cx='12' cy='12' r='3'/%3E%3C/svg%3E\")";   // Lucide eye, con el trazo de la Mesa (D-168)
  var OCULTO = 'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
  var ESTILO = '#mesa .vv-est{flex:0 1000 auto;align-self:center;display:inline-flex;align-items:center;gap:6px;height:28px;margin:0 0 0 4px;padding:0 0 0 8px;color:var(--ink-2);font-size:12px;white-space:nowrap;position:relative}'
    + "#mesa .vv-est::before{content:'';flex:none;width:14px;height:14px;background:currentColor;-webkit-mask:" + OJO + ' center/contain no-repeat;mask:' + OJO + ' center/contain no-repeat}'
    + '#mesa .vv-est .vv-txt{display:inline-grid;grid-template-columns:auto minmax(0,max-content);max-width:340px}'   // su mínimo es solo «Mirando»
    + '#mesa .vv-est .vv-q{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:pre}'   // lo de detrás de «Mirando» cede antes que las pestañas
    + '#mesa .vv-est .vv-txt[data-nube]{cursor:pointer;border-radius:6px}#mesa .vv-est .vv-txt[data-nube]:hover{color:var(--ink)}'   // la puerta del panel de la nube (lote 5)
    + '#mesa.vv-mira .appbar .tabs{flex:1 1 auto}'   // mientras se mira, el estado encoge antes (flex-shrink 1000) y las pestañas solo cuando ya es «Mirando» y el botón
    + '#mesa .vv-est .vv-usar{margin:0 4px 0 6px;border-color:var(--line);color:var(--ink);font-weight:600}'   // la forma que tenía «Revisar» (.mchip.rvbtn, quitado en D-572)
    + '#mesa.client .appbar .vv-est{display:none}'                                          // en «Vista cliente» no se ve, como el estado de la nube
    + '#mesa.vv-mira .appbar .nubest[data-k="ok"]{display:none}'                            // la nube solo calla cuando dice que todo va bien
    + '@media (max-width:760px){#mesa .vv-est .vv-txt{' + OCULTO + '}#mesa .vv-est{margin-left:2px;padding-left:6px}#mesa .vv-est .vv-usar{margin-left:2px}}';
  function textoEstado() { return 'Mirando' + (INFO.quien ? ' · en uso en ' + INFO.quien : ''); }
  function colgar() {   // el estado, hermano del de la nube (ese botón es de nube.js: ni se toca ni se le mete nada dentro)
    var r = raiz(), cab = r && r.querySelector('.appbar'), e, nb;
    if (!ON || !cab) return;
    if (!D.getElementById('mesa-solomira-css')) X.estilo('mesa-solomira-css', ESTILO);
    r.classList.add('vv-mira');
    e = cab.querySelector('.vv-est');
    if (!e) {
      e = D.createElement('span'); e.className = 'vv-est';   // la región viva es solo el texto: el botón queda fuera, con su propio título
      e.innerHTML = '<span class="vv-txt" role="status"><span class="vv-t">Mirando</span><span class="vv-q"></span></span><button type="button" class="mchip vv-usar" title="Usar la Mesa en esta ventana">Usar aquí</button>';
      e.querySelector('.vv-usar').addEventListener('click', usar);
      nb = cab.querySelector('.nubest');
      if (nb) nb.after(e); else cab.append(e);
    }
    e.querySelector('.vv-q').textContent = INFO.quien ? ' · en uso en ' + INFO.quien : '';
    e.title = textoEstado();
    puerta(e.querySelector('.vv-txt'));
  }
  // con la nube encendida, «Mirando…» es la puerta del panel de la nube (lote 5): su estado se calla mientras todo va bien
  // (solo en una ventana que abrió la nube: en otra, su panel diría «Apagada»); a 760 px o menos el texto no se ve: tampoco se enfoca
  var ESTRECHA = X.anchura.mira('(max-width:760px)');
  function puerta(t) {
    var M = G.MESA, n = !!(X.NUBE && X.NUBE.activa && M && M.nube && M.nube._nucleo && M.nube._nucleo());
    if (!t) return;
    if ((t.dataset.nube === 'panel') !== n) {
      var q = t.querySelector('.vv-q');
      if (n) {
        t.dataset.nube = 'panel'; t.setAttribute('role', 'button'); t.title = 'Ver el estado de la nube';
        if (q) q.setAttribute('role', 'status');   // lo que cambia se sigue anunciando, sin mezclar el botón con la región viva
        if (!t.__vvp) { t.__vvp = true; t.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && t.dataset.nube === 'panel') { e.preventDefault(); t.click(); } }); }
      } else { delete t.dataset.nube; t.setAttribute('role', 'status'); if (q) q.removeAttribute('role'); t.removeAttribute('tabindex'); t.removeAttribute('title'); }
    }
    if (n) t.tabIndex = ESTRECHA.matches ? -1 : 0;
    if (!ESTRECHA.__vvp) { ESTRECHA.__vvp = true; var f = function () { var r = X.root && X.root(), x = r && r.querySelector('.appbar .vv-est .vv-txt'); if (x) puerta(x); }; ESTRECHA.addEventListener('change', f); }
  }
  function descolgar() {
    var r = X.root && X.root(), e = r && r.querySelector('.appbar .vv-est'), s = D.getElementById('mesa-solomira-css'), a;
    if (e) e.remove();
    if (r) { r.classList.remove('vv-mira'); a = r.querySelector('.toasts .toast[data-msg="' + CLAVE + '"]'); if (a) a.remove(); }
    if (s) s.remove();
  }

  // ---------- el modo ----------
  function poner(si, info) {
    var a, r;
    INFO = { quien: info && info.quien ? String(info.quien) : '' };
    if (!si) { if (!ON) return false; ON = false; GESTO = null; TECLAS = {}; devolverCampos(); descolgar(); return false; }
    if (!ON && M.controles && M.controles.cerrar) { try { M.controles.cerrar({ sinGuardar: true }); } catch (e) { /* */ } }   // lo abierto se cierra antes de mirar, sin elegir ni guardar la hora escrita
    if (!ON) { try { a = M.personal._p.EXT; if (a.portada) a.portada.mas.cerrar(true); if (a.buscador) a.buscador.cerrar(); } catch (e) { /* */ } }   // el menú del + (D-980) y el buscador, que ofrecen crear y marcar
    ON = true; GESTO = null; TECLAS = {};
    if (X.pick && X.pick() && X.pickOff) X.pickOff();   // una foto elegida en la bandeja ya no va a ninguna casilla
    colgar();
    r = raiz(); a = D.activeElement; if (a && a !== D.body && r && r.contains(a)) soloLeer(a);   // el campo que ya tenía el foco
    return true;
  }
  var API = X.soloMira = {
    version: '1.25',   // 1.25: «Parar» and «Seguir» of the originals in the cloud's panel, «cambiar» (D-1075). 1.24: the search, «ver» but its «Marcar hecha» (D-988). 1.23: the menu of the + of the bar: what it makes, «cambiar» (D-980). 1.22: «Tu día»: its days, weeks, filter and «Hoy», «ver»; marking a deliverable in it, «cambiar» (D-966, D-969). 1.21: the window of a new task, «cambiar» (D-956, D-961). 1.20: the filter of Clientes looks (D-950). 1.19: the window of Tareas, its filter and «Retrasadas», «ver»; what changes a task there, «cambiar» (D-938, D-943). 1.18: the four buttons of Avisos and the line of the cloud, «ver»; without «avtareas» (D-930, D-935). 1.17: «Esperando al cliente»: it opens looking; copying and approving, «cambiar» (D-922). 1.16: the window of «Falta programar»: it opens, moves and filters, «ver» (D-916). 1.15: the four cards over the page: they open and filter, «ver»; their circle marks an invoice paid, «cambiar» (D-906 to D-911). 1.14: the width, from MESA._in.anchura (D-811). 1.12: Tareas without its note button; a note left in «Sin fecha» isn't dragged while watching (D-760, D-761). 1.11: an invoice paid in cash: «Efectivo» and how it was paid, «cambiar» (D-733). 1.10: a client's state — the dropdown «Activos N ⌄», «ver»; changing it (a block's «Estado», its question, «Editar cliente» and a sporadic client's page), «cambiar» (D-640, D-641). 1.9: las pestañas de Kevin («Por qué», «Pagos») y su panel, «ver» (D-628). 1.8: el vídeo de un reel: ver, «ver»; subir, cambiar y quitar, «cambiar» (D-600, D-601). 1.7: el fin de una tarea (D-590). 1.6: lo que crea un día (el campo y los botones de su ventana, «Nueva entrega», «Nuevo entregable»), una tarea en un calendario y la campana de una tarea nueva (D-584 a D-588)
    poner: poner,
    activo: function () { return ON; },
    alUsarAqui: null,                                   // la pone mesa.js (lote 4): lo que hacen «Usar aquí» de la cabecera y el del aviso
    avisar: function () { if (ON) aviso(); },           // el aviso de abajo, desde un módulo que iba a cambiar algo (lote 4)
    armar: colgar,                                      // al construirse la cabecera (mesa.js): si ya se mira, cuelga el estado
    clasificar: function (el, gesto) { return clase(el, gesto || 'clic'); },
    arrastra: function (el) { return !!(el && el.closest && el.closest(ARRASTRA)); },
    control: CONTROL,
    frenados: function () { return REG.slice(); },
    olvidar: function () { REG = []; }
  };
  // el gancho de las pruebas: lo único que enciende el modo hasta el lote 4
  if (M._test) M._test.soloMira = function (si, info) { return poner(!!si, info); };
  (G.MESA_CARGA = G.MESA_CARGA || {}).solomira = 'ok';
})();
