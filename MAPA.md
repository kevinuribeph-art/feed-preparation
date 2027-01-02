# Mapa de la Mesa

El detalle de cada archivo: qué hace, qué carga cada página y en qué orden, sus decisiones, sus almacenes, el servidor y sus
órdenes. Es lo que decía «Stack» de `CLAUDE.md` hasta el 16/12/2026, tal cual salvo el tamaño de `mesa.js` (decía 300 KB)
(D-724). `CLAUDE.md` lleva el mapa corto y las reglas; aquí se busca con grep, sin leerlo entero. Un archivo nuevo o uno que
cambia de papel: su línea en el mapa de `CLAUDE.md` y su detalle aquí, en el mismo PR. Este repo es público: nada de clientes.

## Stack
- HTML + JavaScript sin framework, sin build y sin dependencias: se edita el archivo y se publica tal cual. **Todo lo de la Mesa
  vive en `mesa/`** (D-276), como el portal en `portal/`: los nombres de archivo de esta sección y de «Publicar» son desde ahí.
  Lleva sus cabeceras en `mesa/_headers` y una copia de lo que comparte con el portal en `mesa/portal/` (`supa.js` y, de `marca/`,
  `logo-ink.svg`, `logo-paper.svg`, `monograma.svg`, `icono-32.png` e `icono-180.png`), en las mismas rutas públicas: `portal/`
  manda. Cloudflare Pages publica `mesa/` tal cual (proyecto `uribevisuals-mesa`: orden `exit 0`, salida `mesa`).
  Y `.well-known/apple-app-site-association` (D-802): el archivo con el que Apple sabe que `movil.html#pub/…` es de la app del iPhone.
- `index.html` lleva la CSP de la Mesa en un `<meta>` (D-252: ningún script en línea ni manejador `on…=`; todo script es un
  archivo) y carga, sin async, `tema.js` (el tema oscuro antes de pintar), `mesa.js` (núcleo, expone `window.MESA`), `solomira.js` (justo detrás de `mesa.js`: la
  cara de «solo mira» de una ventana, D-541 a D-545: el estado de la cabecera y la guarda
  que frena, antes que cualquier manejador, lo que cambia; `MESA._in.soloMira`, en las pruebas `MESA._test.soloMira`; el núcleo que mira
  sin turno ni tapa y no escribe, «mira», D-552 a D-557: `MESA._in.mira`, `tapada`, la navegación de la interfaz por
  `MESA._in.ir` y, en las pruebas, `MESA._test.sinTurno`; encendidos por el lote 4 (D-558 a D-562): varias ventanas del mismo navegador,
  la que pierde el turno o abre con la Mesa en uso mira sin tapa, puesta al día por piezas, y «Usar aquí» coge el turno sin recargar;
  y por el lote 5 (D-565 a D-567), entre aparatos: con la Mesa en otro ordenador, otro navegador o el iPhone tampoco tapa; mira y
  baja cada 10 s la ventana del cerrojo (`MESA._in.bajaAqui`), «Usar aquí» la pide, recarga y vuelve al mismo sitio
  (`MESA._in.vvGuardarVista`), «Cancelar» la deja de pedir y antes pregunta si el editor del otro tiene cambios sin aplicar;
  `arranque.js` abre con `MESA._in.arrancar`, los módulos avisan con `MESA._in.avisoTurno` y, en las pruebas, `MESA._test.vv`),
  `portal/supa.js` (la sesión de Supabase: una sola instancia para toda la Mesa, `MESA._in.supa`), `entrada.js` (la entrada, D-262:
  contraseña en cada ventana nueva, el código de la app a los 30 días, el alta, «¿Olvidaste?» y la pantalla de carga; guarda la
  sesión cifrada con la contraseña; va antes que la nube, que crea la sesión al cargar), `cambios.js` (el motor de cambios, D-1002 a D-1007,
  `window.NubeCambios`: qué cambió en un registro, campo a campo (`diferencia`), ponerlo en otro (`aplicar`) sumar lo de aquí a lo que llega (`fusionar`) y «me quedo la mía» (`insistir`), con las
  reglas de cada almacén en `REGLAS`, `GRUPOS` y `CUELGAN`; puro, sin DOM, red, reloj ni `window.MESA`; lo llama `nube.js`, en sombra, y `movil.html` no lo carga), `nube.js` (la nube: sube
  por detrás cada cambio del diario y, al abrir, baja lo último antes de dibujar; una Mesa a la vez entre ordenadores; apagada
  salvo que se active en un navegador, D-253 a D-257; con ella, las fotos suben y bajan con su worker `nube-fotos.js`, D-259, y detrás sube el original de cada foto que entra, con su cola en el núcleo, `NubeNucleo.originales`, D-1063 a D-1067), `arranque.js` (abre la Mesa) y `vigia.js` (marca los módulos que no
  cargan y avisa de lo que bloquea la CSP); y, en async, `kits/motor.js` (motor de
  diseño), `diseno.js` (diseñador), `libre.js` (editor de diapositivas), `calendario.js` (calendario y la ventana del día, `MESA.diaVentana`, D-390, que también crea en ese día, con el mismo menú en su clic derecho, D-584, D-585; las tareas de un cliente en sus calendarios, D-586; lo de varios días, una barra con carriles en todos los calendarios del Mac, D-632 a D-635, con su regla en el núcleo, `M._in.barras` y `M._in.carriles`; su motor de arrastre, también el de la Lista de Tareas, D-412), `revisar.js` (revisión antes de subir o programar), `historias.js` (historias de Instagram), `carpetas.js` (subir y crear carpetas en la bandeja; antes de subir, compara a la vista la misma foto vuelta a exportar, D-528 a D-531), `descargar.js` (descargar fotos de las publicaciones o de la bandeja elegidas con ⌘+clic), `controles.js` (desplegables, fecha y hora propios de la Mesa: el `<select>` o el `<input>` nativo sigue oculto como fuente de verdad; la hora de una tarea, al pie del calendario de su fecha, D-384) y `personal.js` (la página personal que abre el logo: avisos, clientes y tareas, con las notas que quedan al final de «Sin fecha», `MESA.personal.notasSueltas()`, D-760, D-761; el estado de cada cliente, Lead · Activo ·
  En pausa · Terminado · Cancelado, con su rueda en el filtro de «Clientes» (D-950; en el iPhone, la píldora «Activos N ⌄», D-759), y su «Estado» del clic derecho, D-637 a D-641; el dato y
  sus reglas, en `mesa.js`: `MESA.estadoCliente` y `M._in.estado`; el fin de una tarea de varios días, `fin`,
  y las reglas del fin, también las de una sesión: `ultDia`, `enTramo`, `moverInicio`, `finHTML`, D-590, D-591; la entrega de una sesión, `MESA.personal.entrega`, D-782; y los esporádicos en sus grupos, con la tarjeta del PC y del iPhone, `espGrupos`, `espFicha`, D-786; y de quién es una tarea en el Mac, un globo propio que cuelga de `#mesa`, `.pp-dq`: la pregunta «¿Personal o trabajo?» y los clientes con marcas, que abren la barra, la ficha y la ventana del día por `MESA.personal.pregunta`, D-870 a D-877) `escritura.js` (escritura rápida de la página personal: marcas y menú «/») y `sesiones.js` (sesiones y clientes esporádicos de la página personal, con la página de cada esporádico en su sitio, D-377, y su «Vista cliente» con lo que ve en su web, D-378; sus fotos, en el almacén `tfotos`; las preguntas de una reunión con sus respuestas y la lista que se reutiliza, `MESA.preguntas`, D-383) y `cobros.js` (la pestaña «Cobros» de «Editar cliente»: los acuerdos de cada cliente con sus facturas y, debajo, sus «Cobros puntuales» (de una sesión o de otro concepto, D-525), su IVA («Sin IVA» del cliente, «Separar el IVA…», D-374) y el catálogo de paquetes, que rellenan el acuerdo (D-375); la factura de cada mes de un acuerdo mensual la crea sola la Mesa su día y va sola a su web, y «Renegociar el» se pone solo en los acuerdos por tramos, todo en el núcleo (`MESA.cobros.solas()` dice lo que haría, D-533 a D-538); y «Tu plan» o «Tus pagos» de la «Vista cliente» (D-376); lo que dice el pago de un mes, para la pestaña «Pagos» del calendario (`delMes`, D-577, D-630; qué pago es de qué mes, `cob.pagosMes` en el núcleo); los datos, en `mesa.js`: almacenes `cobros`, `cfacturas`, `acuerdos` y `paquetes`, con base e IVA) y `estilo.js` (la pestaña «Estilo» de «Editar cliente»: el estilo de cada cliente, lo que tenía su página «Skill» de Notion, solo para Kevin y Claude; los datos y `MESA.estilo`, en `mesa.js`: almacén `estilos`; D-356) y `entregas.js` (la página de un cliente de solo contenido, sin meses, D-312: sus entregas, sus sesiones y su acuerdo; los datos, en `mesa.js`: almacén `entregas`) e `informe.js` (en la «Vista cliente», el porqué del mes y cómo fue el anterior; los datos, en `mesa.js`: almacén `meses` y `MESA.informe`; en la vista de Kevin del Mac, «Por qué» y «Pagos», pestañas junto a «Calendario» que pinta `calendario.js` desde la zona `kevin` del registro de «Vista cliente», D-627 a D-631) y `web.js` («Web del cliente»: envía al servidor del portal lo que ve el cliente, D-241, también lo de un esporádico: sus sesiones con lo que ve, sus tareas y notas con el ojo abierto y la conversación de cada sesión, D-378; lo de su web va en el indicador único junto a «Calendario» (`calendario.js`, D-372), con todos los meses del cliente, por mes y un «Enviar todo» (D-418), y lo enviado de cada publicación, campo a campo, y la huella de lo demás (la del cliente y la de cada mes), en el almacén `enviados`, D-355, D-372 y D-418; el estado a Programada o Publicada, el ojo y una sesión eliminada van solos (D-419, D-420, D-460: `MESA.web.quitarSesion`, también desde el iPhone, que solo entonces escribe en `enviados`); habla con él con `portal/supa.js`, que comparte con el portal) y `copia.js` («Exportar», con clic derecho en el símbolo: la copia completa, un `.tar` por cliente y uno general a tamaño original, y su importación por partes, D-249) y `campanas.js` (las campañas de un cliente, mensual o esporádico, D-391 a D-394: su línea arriba de la página de su cliente, «Nueva campaña…» y su página, el tablero A1, en el sitio de la página personal, con su línea de tiempo, entregables, brief, calendario, acciones, creadores y números; su «Vista cliente» y «Ver el feed»; en el iPhone, solo su lectura, `M.campanasUI.movil`; los datos, en `mesa.js`: almacén `campanas`, `M._in.camp` y `MESA.campanas`) y `avisos.js` (la fila «Aviso» de cada cosa con fecha en el escritorio y su globo, D-475; las reglas, la lista para el servidor, los momentos y lo que dijo Zernio, en `mesa.js`: almacén `avisos` y `MESA.avisos`, D-471, D-472; lo que ofrece cada cosa, `MESA.avisos.opciones`: una tarea, también a su hora, D-856, D-857) y `video.js` (el vídeo de un reel, D-599 a D-603: prepara el MP4 con su índice delante sin cargarlo en memoria, lo sube por
  partes al almacén `videos` (TUS de Supabase, trozos de 6 MB, sigue si se corta la red) con su registro, lo firma con la sesión de Kevin
  para verlo en el sitio de la portada y tiene al día el registro (`MESA.video.repasar`); las reglas (qué es una referencia, su mes, una
  Publicada), en el núcleo: `M._in.video`). La mesa nunca espera a los async; `portal/supa.js` y `nube.js` van sin async porque la nube baja antes de dibujar (D-253).
- La Mesa en el iPhone (D-267 a D-270): `movil.html` (`<html data-movil>`, la misma CSP que `index.html`) carga, sin async, `tema.js`,
  `vigia.js`, `mesa.js`, `portal/supa.js`, `entrada.js`, `nube.js`, `personal.js`, `web.js`, `escritura.js`, `sesiones.js`, `campanas.js`
  (solo su lectura, `M.campanasUI.movil`, D-394), `video.js` (ver el vídeo de un reel, D-601, y subirlo, cambiarlo o quitarlo desde la página de su publicación, D-605), `rueda.js` (la columna que gira, `window.RuedaComun`: el cliente en rueda, `ruedaCli` de `movil.js`, D-800, y el filtro de Tareas, `C.tfil`, D-830; copia byte a byte de `app/rueda.js` de Finanzas y Personal, que manda, D-801), `visto.js` (el visto al confirmar, `window.VistoComun`, también en el Mac y en async: la ventana se recoge en el botón; copia byte a byte de `app/visto.js` de Finanzas, que manda, D-1202) y su cara, `movil.js` (Hoy con el engranaje de «Ajustes» (`#ajustes`: Apariencia, Avisos, Sincronización, Versión y Cuenta, D-520 a D-523), Clientes con «Inicio · Mensuales · Esporádicos» (quién sale en «Inicio», en qué grupo y con qué palabras, en el núcleo: `inicio()` de `MESA.personal.datos`, D-776 a D-781), los esporádicos en «Por cerrar», «Con cita», «Cerrados» y «Sin cita» (D-786) y la página de cada uno, Tareas en tres partes, «Hoy», «Esta semana» y «Sin fecha» (`#tareas`, `#tareas/semana`, `#tareas/sinfecha`; qué va en cada una, sus grupos, su número y lo de la derecha de cada fila, en el núcleo: `MESA.personal.partes`, D-762 a D-764, D-767; una nota sin sitio, al final de «Sin fecha», D-766) y su barra, que crea una tarea, una sesión o una reunión (sin «+ Nuevo») con el día de su parte (D-765); de quién es una tarea, en su fila (maletín y clientes, o nada si es personal, D-860), en el filtro («Personal», D-861), al crearla (`preguntarDe`: «¿Personal o trabajo?» y «¿Para quién?»; `NUEVA.cliente`, D-862; la app lo salta con `data-nueva="trabajo"`, D-866) y en su ficha (D-864), con la misma pieza (`deQuienes`: «Personal» | «Trabajo», burbujas y `ruedaCli` con `marcas`, D-863); con la campana de una tarea con fecha (D-580, D-581), el calendario del mes de un cliente con la barra de su día (D-582), el mes, la publicación, captions, historias y sesiones, la página de un cliente de solo contenido, con la casilla de cada entrega (D-426), y la de una campaña, donde se cambia casi todo: un «+» en cada
  apartado, sus hojas, deslizar para quitar y el ojo de cada apartado, D-394, D-423; cambiar fecha y hora, estado, captions,
  tareas y sesiones, crear una sesión o una reunión (D-425; en Tareas, desde su barra, D-580), eliminarla con su pregunta, que la quita al momento de su web (D-460), «Marcar cobrada» desde la línea de cobro de «Clientes» (D-424), deslizar una tarea o una
  nota («Hecha», «Eliminar» en terracota con «Deshacer», D-427), una sesión o una reunión («Fecha» · «Eliminar») y una publicación («Fecha» · «Cancelar»), con la
  hoja y la pregunta de su página (D-500 a D-503), también en Hoy, donde además una tarea da «Hecha» · «Eliminar», una entrega «Fecha» · «Hecha» ·
  «Eliminar» (tres botones de 72 px), una factura retrasada «Fecha» · «Cobrado», un acuerdo «Fecha» · «Hecho» y un entregable de campaña vencido
  «Hecho» (D-504 a D-507, D-509; una sola hoja de fecha sin horas, `hojaDia`); en la página de un cliente de solo contenido cada entrega se desliza
  («Fecha» · «Eliminar») y tocar su texto abre su hoja; tocar un acuerdo, la suya; la hoja «Cobros» da «Cambiar fecha» (D-509), y contestar al
  cliente; D-386 a D-389). Lo nuevo del lote 6 va en su propia cola,
  `mesa-movil-ops4`, la sesión eliminada (D-460), en `mesa-movil-ops5`, y los avisos (D-474: «Avisos» `#avisos`, desde «Ajustes» (D-520), con «Recibir avisos aquí» y
  «Probar aviso», y la fila «Aviso» de cada cosa), en `mesa-movil-ops6`, y la fecha límite de una entrega, eliminarla y devolverla, el vencimiento
  de una factura y la fecha de renegociar de un acuerdo (D-508: `entFecha`, `entEliminar`, `entDevolver`, `cobVence`, `acuRenegociar`, con su
  regla en el núcleo), en `mesa-movil-ops7`, y el fin de una tarea de varios días (D-592: «Hasta» en su hoja, `tareaFin`), en
  `mesa-movil-ops8`, y el vídeo de un reel (D-605: `videoPoner`, la referencia que deja la subida o `null`), en `mesa-movil-ops9`, y el estado de un
  cliente (D-642: `cliEstado`, `{estado, motivo}`, con su regla en el núcleo; en «Clientes», deslizando su tarjeta, «Estado», D-643), en `mesa-movil-ops10`, y cada casilla de «Avisos», que va por cosas con una página cada una (D-645, D-646: `avAjuste`, su clave y `{on}`; el «cuándo» de un tipo sigue en la sexta), en `mesa-movil-ops11`, y una factura cobrada en efectivo (D-735: `cobEfectivo`, su fecha y el efectivo a la vez, con su regla en el núcleo; el mismo campo que `cobCobrada`), en `mesa-movil-ops12`, y la entrega de una sesión y su fecha límite (D-785: `trabEntregado` y `trabLimite`), en `mesa-movil-ops13`, y la hora, los clientes, «personal» y crear una tarea (D-837: `tareaHora`, `tareaClientes`, `tareaPersonal` y `tareaCrear`, con su id puesto por quien la pide), en `mesa-movil-ops14`: cada una, una cola que una Mesa anterior
  no lee (la siguiente, `-ops15`). El
  mismo núcleo, sin escritorio: `MESA._in.movil` mira sin escribir y aplica cada cambio como una operación; la nube del iPhone mira en
  pausa y coge la Mesa solo para cada cambio. `movil.webmanifest` es el icono de la pantalla de inicio; en un iPhone, `tema.js` lleva la
  dirección de siempre a `movil.html`. Ninguna regla de la Mesa en `movil.js`: todo sale del núcleo. Lo escrito sin crear en sus dos barras (D-896) se
  guarda solo en ese iPhone, en `localStorage` (`mesa-movil-nueva` y `mesa-movil-nueva-dia`).
- `kits/<marca>.json` + `kits/fonts/`: kits de marca para el diseñador y el editor.
- Los datos de la Mesa viven en IndexedDB del navegador donde se abre (aislados por origen). El único servidor (Supabase,
  Fráncfort) guarda lo que ve cada cliente en su portal (D-241): esquema en `servidor/esquema.sql`. En el mismo proyecto, con su
  propio esquema `mesa` y sus permisos, el servidor guarda también la Mesa (traspaso C, D-251): `servidor/mesa.sql`; el contrato,
  en `.claude/rediseno/traspaso/contrato.md`. Cada escritura en IndexedDB se apunta en el almacén `diario` (D-250) y, al completarse, se avisa a las otras pestañas por el canal `mesa-feed` de lo que escribió, por piezas (D-546); oírlas y repintar solo esa pieza (`MESA._in.piezas`: `oir`, `pintar`, `aLaVista`, D-547 a D-550) lo hace la ventana que mira (D-559). Con `nube.js`
  encendida (D-253), la Mesa de Kevin sube allí cada cambio y baja lo último al abrir; lo que sabe del servidor, en el almacén
  `nube` (IndexedDB 23), y el último valor de cada registro que bajó o que el servidor confirmó, en `bases` (IndexedDB 45, D-1022), con el que
  calcula por detrás, en sombra, los cambios que mandaría (D-1023 a D-1027; `MESA.nube.sombra()`, solo cuentas). Desde el esquema 5 (D-278), dos disparadores en `auth.sessions` y `auth.one_time_tokens` apuntan en la
  actividad las entradas y los códigos del portal, que la Mesa enseña en «Avisos»; nunca paran una entrada. Desde el esquema 6
  (D-298, D-299), «Es mío» / «No lo reconozco» de un aparato nuevo (el segundo cierra todas las sesiones) y el «Visto» de los
  avisos se guardan en el servidor; `es_dueno()` pide además que la sesión siga abierta en `auth.sessions` (`sesion_viva()`). Desde
  el esquema 9 (D-566, D-567), el latido dice si el editor de quien tiene la Mesa tiene cambios sin aplicar (`mesa.turno.editor`,
  que da `mesa_turno_ver`) y `mesa_turno_no_pedir` retira una petición («Cancelar» de «no contesta»).
  Lo que se cambia en Finanzas (D-846 a D-848, esquema 12) espera en `mesa.buzon`: `mesa_buzon_dejar` y `mesa_buzon_ver`, Kevin con su sesión; `mesa_buzon_tomar` y
  `mesa_buzon_hecho`, quien tiene el turno. En la Mesa: `buzon()` y `buzonMirar()` en `nube.js`, `MESA._in.movil.buzon` (la lista cerrada `BUZON`) en `mesa.js`, el parámetro `fuera` de
  `personal.js` (sin ⌘Z) y «N de Finanzas» en `movil.js`; en los turnos y los avisos, nada nuevo.
  Solo por ahí, sin cola del iPhone (D-878 a D-882, desde la 5.36): `cobNuevo`, `cobCantidad`, `cobFechas`, `cobEliminar` y `cobDevolver`, junto a `cobVence` en `mesa.js`. El PDF de uno borrado así espera 30 días en `cfacturas`, con su nombre en la lápida (`pdf`, D-894 y D-895).
  Los originales y de quién es cada archivo (D-1032 a D-1036, esquema 14): el almacén `originales`, `mesa.archivos` con `mesa.archivos_clientes` y `mesa.espejo`;
  `mesa_archivos_apuntar` y `mesa_archivos_ver`, Kevin con su sesión y sin turno. La Mesa sube ahí el original de cada foto que entra (D-1064) y lo apunta; el espejo lo escribe solo la orden de la copia, con `mesa.copia_espejo` (esquema 17, D-1084), que solo puede llamar su usuario.
  Una foto que se vuelve a guardar (D-1212 a D-1214, `mesa.js`, delante de la única transacción): en Safari, `idbPut` e `idbEntra` copian antes los bytes de lo leído del disco; lo que lee y escribe en la misma transacción pide antes su `propiasDe(almacén, clave, sitio)` y dentro usa `con(v)`; lo que un módulo guarda en memoria, `propiasEn(objetos, campos)` (`personal.js`). `NUBE.reponerMini(id)` baja otra vez una miniatura que ya no se lee. En las pruebas, `MESA._test.copiaBytes(true)` lo enciende en Chrome.
  En la Mesa: la cola, en `nube` con la clave `['o', almacén, clave]` → `{t, g?, sha?, donde?, dicho?}` (`g`: va entera; sin ella solo se apunta), escrita por `txEntra`/`idbEntra` (`mesa.js`) en la transacción de la foto; `NUBE.original` dice si una lo es y `NUBE.alEntrar` despierta la cola.
  `M.nube.originales()` → `{faltan, subiendo, quedan}`; en la batería, `_originales`, `_ticOriginales` y `_tiempo`.
  La mudanza de los de antes (D-1072 a D-1076): `M.nube.mudarOriginales()`, `mudanza()` (sus cuentas), `pararOriginales()`, `seguirOriginales()` y `comprobarOriginales()`;
  en el núcleo, `mudar`, `parar`, `seguir`, `comprobar` y `mudanza` de `NubeNucleo.originales`; en `nubeAlmacen`, `mudanza`, `ponerMudanza`, `encolarOriginales` y `fotosDe`.
  Traer un original (D-1092 a D-1099): en el núcleo, `NubeNucleo.prestar({reloj, servidor, pide, huella, puede, trozo?})` → `{original(ref, avanza), suelta, red, info}`, con `PRESTA` (tiempos y topes) y `NO_TRAE` (motivos); un error lleva `{original: true, codigo, fid}`.
  En la Mesa, `NUBE.traerOriginal` y, en `MESA._in`, `getOriginal(id, avanza)`, `fotoPara(id, largo, {copia, exige, avanza})` → `{blob, largo}`, `bastaCopia(f, anchoRecorte, ancho)` y `kCopia(f)`. Lo usan `runJob` (programar), `descargar.js` (`traedor`), `libre.js` (`conOriginal`, F, `prepararDibujo`) y `diseno.js` (`renderFull`);
  siguen con la copia las vistas previas, la foto final del kit, «Exportar», la web del cliente y el iPhone. En la batería, `orMundo()` (37): un aparato con solo copias y los originales en un almacén de mentira; `M.nube._trae()`, lo prestado.
  La puerta (D-1042, esquema 15): las 22 funciones que se llaman con una sesión empiezan por `mesa.puerta`; las 7 de las tareas, no. Quién escribió cada registro, en `usuario` (D-1043), también en el historial y en `mesa_bajar`.
  El timbre (D-1052 a D-1054, esquema 16): `mesa_escribir` acaba en `mesa.timbre(orden)` si el orden avanzó; quién lo oye, en las políticas `mesa_timbre_oir`, `mesa_timbre_solo_dueno` y `mesa_timbre_cerrado` de `realtime.messages`. Un fallo suyo, `timbre_fallo` en la actividad. El que oye, `tests/oyente.mjs`.
- `tools/zernio.mjs`: script Node 18+ sin dependencias para la API de Zernio. Solo en local, nunca en el navegador. Su `resumen`
  (solo lectura) da las cifras de cada publicación y los seguidores de la cuenta (D-430), que «Cómo fue» enseña en vez de «Publicaciones».
- `tools/web.mjs`: script Node 18+ sin dependencias para el servidor del portal (esquema, entrada, altas) y el de la Mesa (`mesa`,
  `mesa-version`, `mesa-epoca`, `actividad`), las cuentas del portal (`cuentas`, solo lee, D-363), la función `zernio` del servidor (`zernio`, D-261) y la entrada de Kevin (`codigo`:
  el interruptor del código de su app; `rescate`: quitar su código y sus sesiones si pierde el iPhone y el Mac; D-262) y las claves
  heredadas de Supabase (`heredada`, D-280: apagadas y su secreto revocado en los dos proyectos). Solo en local.
  `entrada real` pone también los límites de los códigos (D-278: uno cada 3 min por correo, 60 por hora, 10 por IP cada 5 min) y
  rechaza las contraseñas filtradas. `alta` da de alta una cuenta de cliente y le manda la bienvenida (D-273) con `tools/correo.mjs` (el correo, su logo `tools/correo-logo.png` y un SMTP mínimo, sin
  dependencias), desde el buzón de los códigos (`SMTP_*`); en pruebas nunca envía.
  En el real, `borrar-cliente` pide `--si` y su nombre repetido (`--repite=`) y lo apunta en la actividad, y `mesa-version`, `--si` y nunca
  más alta que la Mesa publicada (D-707); `quitar <p> <correo> [cliente]` le quita la web a una persona y cierra sus sesiones, y
  `entrada` pone 90 días sin entrar antes de pedir el código otra vez (D-708; pide un plan de pago).
- `servidor/funciones/zernio.ts`: función de Supabase que hace lo de `presign`, `schedule`, `posts` y `update` de
  `tools/zernio.mjs` con la clave como secreto del proyecto, solo para la sesión de Kevin (D-261), y además `subir` (la foto en el
  cuerpo, con su huella: la sube a Zernio desde Fráncfort y da su `publicUrl`), `cuentas`, `post` y `borrar` (D-487). Desde el
  lote 7 de «Mesa 6.0» las skills programan por ella desde la Mesa: `MESA.zernio.{subir, programar, posts, post, cambiar, borrar,
  cuentas}` (en `mesa.js`, con `funcion()` de `portal/supa.js`, D-488); `MESA.startZernio` y `tools/zernio.mjs`, de reserva.
  `zernio-falso.ts`, su Zernio simulado, y `servidor/zernio-pruebas.sql`, lo que guarda de lo subido, solo en el proyecto de pruebas.
  Desde el lote 5 de «Mesa 10.0» (D-717 a D-719) la función y `tools/zernio.mjs` hablan con la v2 de Zernio (`api.zernio.com/v2`),
  con las mismas órdenes y salidas, y la v1 queda de reserva: `node tools/web.mjs zernio <p> --v1` (secreto `ZERNIO_VERSION=1`) y
  `ZERNIO_VERSION=1` para `tools/zernio.mjs`. `presign` y el aviso «Publicado» (el webhook) siguen en la v1.
- Los avisos del iPhone (D-471, D-472, esquema `mesa` 7; por lo que son, D-645 a D-648, esquema `mesa` 11: «Falta programar» lo pone la Mesa en su lista; «Publicado», `post.published` de Zernio, lo avisa la pasada): la lista que sube la Mesa (`mesa_avisos_poner`, con el turno), los aparatos
  (`mesa_avisos_aparato`, `mesa_avisos_clave`, `mesa_avisos_probar`) y lo que dijo Zernio (`mesa_zernio_eventos`), todo por RPC.
  `servidor/funciones/avisos.ts` (sin JWT: `tic`, con su llave propia `AVISOS_TIC`, y `zernio`, con su firma) manda el Web Push
  declarativo de iOS 18.4 (VAPID y `aes128gcm` sin librerías) solo a `*.push.apple.com`; la tarea de cada minuto (pg_cron + pg_net, en
  Vault solo su dirección y su llave) la despierta; `push-falso.ts`, solo en pruebas. Órdenes: `node tools/web.mjs avisos <p> [--si]`
  (la función y sus secretos, que se guardan en `.env` para no cambiarlos), `avisos-tarea <p> si|no [--si]` y `avisos-zernio <p>
  si|no [--si]` (el aviso automático en la cuenta de Zernio).
- La guardia de LaLiga y lo que caduca (D-481 a D-483, esquema `mesa` 8): `servidor/funciones/guardia.ts` (sin JWT, su llave
  `GUARDIA_LLAVE`), que la tarea `mesa-guardia` (cada 30 min, `servidor/guardia-tarea.sql`) despierta, mira en hayahora si se bloquean
  el portal, la Mesa, su nube, el almacén R2 de Zernio o zernio.com (sus IP, resueltas en cada pasada) y lo que caduca
  (`mesa.caducidades`); avisa al iPhone (`auto.laliga`, `auto.caduca`, por `mesa.avisos_cola`, que recoge `mesa_avisos_tic`), por
  correo (el buzón de los códigos, 465) y en «Avisos» (actividad `laliga`, `laliga_fin`, `guardia_*`). Los hosts y las caducidades,
  en `.claude/guardia.json` (fuera de git: el R2 de Zernio y las fechas no van al repo). Sus avisos al iPhone y «3 h sin mirar» van por
  la tarea de los avisos (`mesa-avisos`): sin ella quedan el correo y «Avisos». Órdenes: `node tools/web.mjs guardia <p>
  [ver|probar|quitar] [--si]`, `guardia-tarea <p> si|no [--si]` y `caducidades <p> [poner] [--si]`.
- Los vídeos de los reels (D-595 a D-597, esquema `mesa` 10): en `servidor/esquema.sql`, el almacén privado `videos` del portal
  (500 MB por archivo, `VIDEO_TOPE`; MP4 y MOV; ruta `<cliente>/<id de la publicación>/<nombre nuevo>`; solo Kevin sube y nadie
  borra con su sesión), el registro `public.videos` (solo Kevin; `subido` y `quitado` con la hora del servidor) y la columna
  `publicaciones.video`. Los clientes los ven por `firmar` (una hora, solo el que nombra una fila visible suya); Kevin firma con su
  sesión. `servidor/funciones/videos.ts` (sin JWT, su llave `VIDEOS_LLAVE`), que la tarea `mesa-videos` despierta a las 04:00 de
  Madrid (`servidor/videos-tarea.sql`: 02:00 y 03:00 UTC, en Vault su dirección y su llave), borra por la API de Storage los de un
  mes de dos meses atrás (y su referencia en el portal), los quitados y los archivos sin registro de más de dos días, y apunta
  `videos_borrados` o `videos_fallo` en la actividad (`mesa_videos_pendientes`, `mesa_videos_hecho`, solo para la función), y la hora de
  cada pasada en `mesa.videos_pasada`. Nunca borra uno que nombra una publicación sin registro; `borrar-cliente` borra también sus vídeos.
  `servidor/videos-pruebas.sql`, solo en pruebas (deja mover el «hoy» de una pasada). Órdenes: `node tools/web.mjs videos <p>
  [ver|probar|quitar] [--si]` (también sube el tope global de archivos del proyecto, `config/storage`, si es menor: hace falta el
  plan Pro) y `videos-tarea <p> si|no [--si]`.
  La Mesa sube y ve los vídeos con `mesa/video.js` (D-600 a D-603; el iPhone también sube, D-605), y los sube por partes con `mesa/partes.js` (`window.MesaPartes.crear({almacen, red, token, proyecto, que, alPedir?, trozo?})` → `crear`, `mirar`, `trozo`, `mandar`, `quitar` y `cortar`; sus cortes, `Corte`; D-1062, también para los originales): `portal/supa.js` da a la Mesa `token()` (uno vivo en cada parte) y
  `firmarSesion` (Kevin firma con su sesión); su web envía la referencia con la publicación (`publicaciones.video`) y el portal la
  lee con `leerCon` y la firma con `firmar`; las CSP llevan `media-src` (el proyecto) en los seis sitios.
- Las copias (D-484): `tools/huellas.mjs <.tar>…` comprueba un «Exportar todo»; `tools/copia-fuera.mjs` (restic, cifrado aquí antes
  de salir) la copia fuera de casa, con lo que copia y adónde en `.claude/copia.json` (fuera de git) y su clave en `.env` (`COPIA_CLAVE`);
  nunca `forget` ni `prune`. Cada origen con su etiqueta (`mac`, `base`, `nube`; D-992) y sus órdenes: `estado`, `iniciar --si`, `copiar [--si]`,
  `comprobar [--n=]`, `restaurar <destino> [--solo=] [--copia=] [--si]`, `programar [--hora=] [--si]`, `desprogramar` y `noche` (la que lanza launchd, D-993; lo
  apuntado, en `~/Library/Logs/copia-fuera/`: `estado.json`, con la última buena y el último intento de cada etiqueta, `arranque.json` y `copia.log`; en el repositorio, cada copia entera deja su marca
  `buena-<etiqueta>` + `de-<id>`, D-994). Los archivos de la nube (D-1082 a D-1088): `nube <p> [--si]` y `volver-archivos <carpeta> [--si]`; `tools/copia-nube.mjs` lista con `listaSql` lo que no está en
  `mesa.espejo`, pide los enlaces a la función `copia-archivos` (`servidor/funciones/copia-archivos.ts`) y va por tandas; la marca de cada tanda lleva `lista: [[ruta, tam, sha256], …]`. Exporta
  `configuracion`, `entorno`, `copias`, `respaldar` y `Fallo`. Volver a trabajar (restaurar Supabase, un Mac nuevo, un Supabase nuevo, desde la copia), con sus tiempos:
  `docs/volver-a-trabajar.md` (D-705: tras `mesa-epoca`, cada Mesa aparta lo suyo más nuevo antes de bajar, como al traerla).
- La batería, de una orden (D-897): `tools/bateria.mjs` copia `mesa/`, `portal/` y `tests/` a una carpeta temporal, la sirve en
  127.0.0.1 en un puerto libre (nunca la carpeta del repo) y la reparte en varios Chrome sin ventana, cada uno con su perfil (su
  almacén): trozos seguidos, cortados solo entre familias, con lo que tardó cada prueba (`tests/bateria-tiempos.json`; se pone al
  día con `--tiempos`). Comprueba que las pruebas de la página (`window.PRUEBAS`, de `tests/regresion/99-pasar.js`) son las repartidas y que
  al juntar está cada una, una sola vez; lo que cae lo repite sin carga con las de su familia que van delante. Sale con 0, con 1
  (algo falla) o con 2 (no se pudo pasar entera). Qué Chrome (D-898): el que se pida (`--chrome`, `CHROME`), el de pruebas más nuevo
  de `~/.cache/puppeteer/` o Google Chrome; `--cual` lo dice y sale. Su prueba: `tests/bateria.mjs`.
  Las pruebas (D-902): `tests/regresion.js` mira que sea local y carga, en el orden de su índice, los archivos de `tests/regresion/`:
  `01-herramientas.js` (lo común), uno por zona y `99-pasar.js` (`pasar()`, el botón, `?auto`). Son archivos clásicos: comparten nombres.
  Si falta uno, no llega a su última línea (`BATERIA.llega()`) o repite una prueba, la página no empieza y lo dice (`BATERIA.quejas()`);
  la carpeta frente al índice y los nombres repetidos los mira `tools/bateria.mjs` (`fuenteDe`), que con `--raiz` lee también una de antes, de una pieza.
  Las esperas de la batería (D-899, `01-herramientas.js`): `hasta` no se rinde antes de 6 s (`HASTA_MIN`), salvo con `justo`.
- `mesa.js` pesa unos 1,3 MB: busca con grep en vez de leerlo entero. Una función nueva grande va
  en su propio archivo, como `libre.js`.
- El portal también en Fly.io (D-468), con su propia dirección (los fines de semana de partido bloquean las de Cloudflare): la app
  `uribevisuals` en París, Caddy (`fly/Dockerfile`, fijado por su huella) con `fly/Caddyfile`, que lo sirve igual que Pages, y
  `fly/fly.toml` (una máquina encendida y otra de reserva parada). `.dockerignore` deja entrar solo `portal/` y el `Caddyfile`. La
  Action `.github/workflows/fly.yml` lo prueba en cada PR y lo despliega al entrar en `main`; `.github/dependabot.yml`, Caddy y la
  acción al día una vez al mes. `tools/comparar-sitio.mjs`: la tabla de cómo sirve un sitio, comparar dos y las huellas de lo
  servido. Hasta el cambio de DNS (con Kevin), `clientes.` sigue apuntando a Pages; Pages sigue publicando el portal siempre.

## El inicio (D-906 a D-974)
- **`portada.js`** (async, detrás de `personal.js`; solo en `index.html`): las cuatro tarjetas de arriba, Hoy, Falta programar, Esperando al
  cliente y Por cobrar. Se engancha con `EXT.portada = { html(R), z(), clic(k, el, e), tras(enInicio), cerrar(), globo }`. `personal.js`
  pinta la fecha y el hueco de las cuatro (`cabeza`), así que nada se mueve al llegar; si no carga, lo dice (`.pt-mal`) y lo demás sale igual.
- **Las cuentas,** puras y sin pantalla, en `MESA.portada._r`: `faltan(d, dias)`, `porHacer`, `salen`, `esperan`, `porCliente`, `retrasadas`, `deHoy`,
  `deManana`, `de(q)` (Todo, Trabajo, Personal) y `cobros(l, hoy)`. y de la ventana, `lunes(dia)`, `semana(d, lunes)` y `toca(x)`. `d` sale de `MESA.portada.datos()`. Cuentan sobre `R.entero()` de `calcular`: todo lo
  que hay, sin periodo y con las tareas, aunque Avisos enseñe menos (D-908). Ninguna tarjeta filtra Avisos (D-928).
- **Avisos (D-930 a D-937):** lo dibuja `portada.js`: `EXT.portada.avisos(R)` y `avisosN(R)` (cuántos, con el panel plegado). Sus cuentas, en `_r`: `avisos(d)` →
  `{ p, h, m, r, s, f }` (se ha pasado, hoy, mañana, más adelante, sin prisa y lo que falta por programar, lo mismo que la tarjeta) y `junta(l)` (las historias de un
  cliente en varios días, en una fila). Cada grupo, `.pp-grupo[data-cat]`: `pasado`, `hoy`, `man`, `prox`, `calma`; con «Programar», `falta`. Lo elegido y la nube
  desplegada, en `st.avf` y `st.avn`. `R.items` y `R.cifras` no los usa: son del iPhone (`datos()`, con `avTareas`).
- **La ventana encima (D-916):** `VENTANAS` de `portada.js`, una entrada por ventana: `{ nombre, de() (su tarjeta), html(R), clic(k, el, e), fotos(R) }`, con la
  cabecera de `venCab(título, porHacer)`. `EXT.portada.venAbrir(k)` y `venCerrar()`; `personal.js` la pinta al final de la página con
  `EXT.portada.ventana(R)`, así que un dato que llega la pone al día en su sitio. Lo suyo (`V`: semana, clientes, «Por hacer») vive solo mientras está
  abierta. Es `position:absolute` dentro de `#mesa`, para no medir la barra de Finanzas dos veces. Qué falta, con palabras: `_falta` (D-918).
- **La ventana «Esperando al cliente» (D-922 a D-928):** `VENTANAS.esp`. Lo que hace vive en el núcleo, `MESA._in.espera`: `aprobar(key, id)` →
  `{ ok, s, B, paso }` o `{ error }` (`mira`, `ocupada`, `no existe`, `cambio`, `guardar`), en cualquier tablero sin abrirlo; `volver(paso)`, su «Deshacer»;
  `recordar(id)`, el día en que se copió el recordatorio, en todos sus tableros; `enviada(l)`, la llama `web.js` al enviar; `tiene(clis, id, copias)`,
  desde cuándo la tiene el cliente (null, no la tiene); `leido()`, si se ha podido leer lo enviado. El dato: `esperaCliente = { v, desde, enviada?, recordado? }`.
  En `web.js`: `estadoYa(s, B, clis)` sube solo el estado y devuelve `''` o por qué no (`red`, `sesion`, `cambios`, `cliente`); `estadoZ`, lo mismo tras un
  ⌘Z; `motivo(cli, id)`, `pide(cli, id)`, `mirado(cli, id)` y `lectura()`: lo que escribió el cliente, si pide cambios, si ya se miró y cómo fue la lectura. Un paso de ⌘Z de la ventana lleva `esp`: solo esos mueven la web. `EXT.portada.z()`: el ⌘Z de la página deshace la última aprobación.
- **La ventana de tareas (D-938 a D-942):** `VENTANAS.tareas`; se abre con `venAbrir('tareas', { vista })` o `MESA.personal.set({ vista: 'semana' | 'mes' })`, y
  `{ vista: 'lista' }` la cierra. Sus días y su «Sin fecha» los dibuja `personal.js`: `_p.tareasHTML(R, null, true)` → `{ nueva, cuerpo, sin }`; lo que cuenta y enseña,
  `_p.cosasV(R)` y `_p.pasaV(k, filtro)`; sus fechas, `_p.tramoV(hoy)`. Su estado, en `_p.st`: `vista`, `tsem`, `tmes`, `tf` (el filtro, `{ q, t, noh }`) y `nuevaV` (su
  campo; el de la página, `nueva`). En qué campo o en qué lista se está, `enVen(el)`. Un selector de una fila dice siempre dónde: `.pt-dia` («Tu día»), `.pt-v` (la ventana) o `.pp-ep-tn` (la página de un esporádico).
- **Las ventanas, una encima de otra (D-943):** `V.bajo` es la de debajo (con `inert`); una entrada de `VENTANAS` con `encima: true` se abre sobre la que haya. Hoy, solo
  «Retrasadas» (`retr`), que abren la pastilla de la tarjeta Hoy y la ventana de tareas; las filas salen de `retrasadas(d)` y lo que hacen, de `pasar(ids, día)` y `enEntregable(id, vale, fn)`.
- **El arrastre (`calendario.js`, D-373, D-940):** solo en la ventana de Tareas; los destinos son `PP_D` (los días y `.pp-sin`). Suelta con `MESA.personal.arrastre.poner(id, día)` (`aplicarZona`, en `personal.js`). El de la Lista (D-412, D-413) se fue con ella (D-972).
- **La rejilla (D-964, D-965):** su CSS está en `personal.js` (`.pp-in`), para que nada se mueva al llegar `portada.js`: desde 1.100 px de hueco, cuatro columnas en una pantalla (la página llena el alto y
  baja cada `.pt-baj` por dentro; si no da para una lista útil, baja la página); de 720 a 1.099, dos; con menos, una. En el papel sale entera.
- **«Tu día» (D-966 a D-974):** en `portada.js`: `diaHTML(R)` (la tarjeta: título, filtro, campo, tira y lista), `listaD` (la lista) y `filaD(x, día, hoy, ahora)` (una fila). Lo que cuenta, `cosasD(R)`; qué se mira, `miraD(hoy)`,
  desde `st.td` = `{ v, d, l, solo }`: `v`, `d` un día, `s` la semana, `m` el mes y `t` todo; `d`, el día, `''` hoy o `'sin'`; `l`, el lunes de la tira; `solo`, sin mañana. Vuelve a hoy al entrar en la página (`TD0`).
  Las reglas puras, en `_r`: `delDia(l, día)`, `conRaya(l, hoy, ahora)` y `porDias(l, d0, d1, addD)`. `trasDia` la coloca en la hora que es una vez y no la mueve si ya la movió él; `reloj` y `minuto`, la raya de cada
  minuto sin dibujar la página (`EXT.portada.lista.minuto`). El filtro es `st.tf`, el mismo de la ventana (`etiqueta()`, lo que dice). `baseDia()`, el día de una tarea sin día; `creada(r)`, enseña la recién hecha; `marcaEnt(el)`, marcar un entregable.
- **La rueda que marca varias (D-941):** `EXT.portada.ruedaVarias({ nombre, opciones(), marcas(), alTocar(v) })` → `{ el, armar(), poner(), tecla(e), medir() }`. `armar` va con el
  hueco ya a la vista; `poner` la pone al día sin moverla; `tecla` devuelve si la tecla era suya. Va dentro de un globo hecho a mano: `globo.abrir({ …, armar, poner, tecla, clase, izq })`.
- **La fila de un cliente (D-946 a D-953):** `filaHTML(f, u, o)`, `filaVoz(f, u)` y `tarjetaCSS(raíz)` (`personal.js`), una pieza para el Mac y el iPhone. `f`, de `fila` (o `filaEsp`): `meses`, `crea`, `sig` y
  `dias` (7, `k`: falta, espera, ok, sesion, sin); `u`, su línea de `urgencia`; `o`, lo de cada cara: `av`, `bt`, `cob(c, id, nombre)` → `[etiqueta, atributos]` y `crea(f, frase)`. Las clases, `clf-…`; `.tj-…` es ya solo de los esporádicos.
- **El filtro de Clientes (D-950):** `st.cf` `{ t, e, u, c, o }`; las reglas, en `personal.js` (`cliTodos(R)`, `pasaCF(x, f)`, `cfPon`, `cfN`, `CF0`); el globo, en `portada.js` (`cliFiltroAbrir`). `cestPoner(lista, estado)` hace que se vea
  uno recién creado. `ruedaVarias` admite `una: true` (marca redonda, una sola).
- **La tarea nueva (D-956 a D-961):** el campo y su pastilla, en `personal.js` (`nuevaHTML(ven)`, `pastillaN`, `camposNueva(ven)`, `avisoN`, `ponAviso`, `ponerNueva`;
  lo elegido, en `st.nueva` y, el de la ventana de Tareas, en `st.nuevaV`; sin día elegido, el que se mira: `baseN(ven)`, D-970); su ventana, en `portada.js`: `EXT.portada.campo` = `{ abrir(ven, teclado), abierto(ven), cerrar(foco), soltar() }`
  (`soltar`, al pasar a solo mirar: `vvSoltarCampo`, en `mesa.js`). El botón y la pastilla, `data-pp="ntodo"`. Con ella abierta, `alTeclear` de `personal.js` no hace nada.
- **La hora con dos ruedas (D-959):** `EXT.portada.ruedasHora({ hora: 'HH:MM', alMover(h) })` → `{ el, armar(), valor(), tecla(e), foco() }`; `armar` ya con el elemento en la página; `valor()`, al confirmarla.
- **El globo de un filtro:** `EXT.portada.globo.abrir({ de, ancla, nombre, opciones, valor, alMover, alCerrar })`, con la rueda de `rueda.js`, que
  desde D-913 carga también `index.html`. Cuelga de `#mesa` (`.pt-glo`), fuera de la página: un dato que llega la redibuja y él sigue abierto.
- **Un clic:** `data-pp` con prefijo `pt-` va a `portada.js`. Cada uno nuevo, con su línea en la tabla de `solomira.js` (`ver` o `cambiar`).
- **Marcar una factura cobrada:** `_p.cobrar(id)`, una sola para todas las pantallas del inicio (D-911).

## Lo que se mueve (D-1102 a D-1114, D-1192 a D-1198)
- **La pieza:** `MESA._in.mueve` (en `mesa.js`, arriba del todo, para las dos caras): `anima(el, de, a, ms, curva, más)` (WAAPI; `null` si no toca, y
  con «reducir movimiento» se queda solo en lo que aparece), `luego(an, fn)`, `tecla()`, `hace()`, `poco()`, `si()`, `quieto(v)` (lo apaga) y las curvas `E` y `EM`.
- **La regla:** primero se dibuja lo de verdad, como siempre, y después se mueve. Lo que se va es una copia sin pulsar ni leer. Como lo de casi todo se dibuja
  entero, quien mueve algo guarda desde cuándo y cada dibujo lo sigue por donde iba. Nada de esto decide ni guarda nada.
- **Quién mueve qué:** las ventanas, `detEntra`, `detSale` (la copia es `.detail.va[hidden]`: un `querySelector('.detail')` da siempre la de verdad, que va
  delante, y `.detail:not([hidden])` no la ve); la foto soltada, `vueloDe`, `vuela`; los avisos, `toastsMueve`, `toastVa`; el carrusel, `pasarFoto`; la bandeja,
  `bandejaNuevas` (`mesa.js`). «Feed · Historias», `ver` (`historias.js`). El mes, `saleMes`, `entraMes` (`calendario.js`). El cobro nuevo, `naceCobro` (`cobros.js`). Las
  tarjetas del inicio, `mueveTarjetas` (`portada.js`, en `EXT.portada.tras`). El envío, `avance` y `st.fin` (`web.js`; lo llama `vencPintar`).
- **El iPhone (`movil.js`):** `paso(k, o)` antes de navegar (`entra`, `sale`, `mes`), `pasoGuarda` y `pasoPon` en `dibujar`; `TOCA` y `tocado`, lo que cambia en su sitio (selector,
  casilla, calendario de una hoja). `VUELTA` distingue «‹» del gesto de Safari. La capa que se va (`.mv-sal`) va siempre detrás de lo nuevo.
- **Los botones pequeños (D-1192 a D-1198):** `MESA._in.mueve.boton` (en `mesa.js`, detrás de la pieza). Oye el clic en captura, reconoce el botón por sus `data-…` (`QUIEN`) y mueve su dibujo
  cuando enseña otro estado, aunque se haya repintado. Las duraciones, en `SON`. Un botón nuevo con uno de esos dibujos se mueve solo si cambia su icono o su `aria-…`. `apunta(b)` lo sigue desde
  antes (un aviso que se guarda más tarde), `hecho(b, e)` dibuja el visto de un `.pt-o` y devuelve cuándo acaba, `visto(svg, más)` dibuja uno suelto y `falta()` dice los ms que le quedan al que
  se esté dibujando. Quien quite una fila por marcarla espera a eso: en el Mac, `p.alVer(promesa)` (y `p.viendo`); en el iPhone, el repintado tras guardar ya mira `falta()`.
- **Medir una ventana que entra:** su tarjeta crece desde su centro 0,2 s; quien guarde una medida de ella la corrige (`toastSitio`) o usa `offset…`, que no lo nota.
- **En la batería,** apagado (`mvQuieta`, en `01-herramientas.js`) salvo en `38-animaciones.js`, que lo enciende con `MV(…)`.

## El buscador (D-982 a D-988)
- **`buscador.js`** (async, detrás de `portada.js`; solo en `index.html`): ⌘K y la lupa de la barra. Se registra en `MESA.personal._p.EXT.buscador` =
  `{ abrir({foco}), cerrar({ya}), abierto() }` (`abrir` dice si se ha abierto) y llama a `MESA._in.finanzas.digo()`, que suma `buscar` a lo que la Mesa sabe.
- **Las filas:** `filasDe(R, pide)` saca de la lectura del inicio una lista plana, `{ k (tipo), u (clave), t, s, m, g (grupo), o (orden), x (lo que también casa), r (marcar), ab (abrir) }`;
  las claves, `cli:`, `pub:`, `hs:cliente|día`, `tk:`, `fac:`, `cam:` y `ent:campaña|entregable`. Un tipo nuevo: su entrada en `TIPOS` y sus filas ahí. Las cuentas, sin `document`, en
  `MESA.buscador._r` (`llano`, `busca`, `grupos`, `reciente`, `tres`); lo que hay a la vista, `MESA.buscador.filas()`.
- **La lectura:** `alMomento()` (lo que ya hay, con el mes abierto en su sitio) y `leer()` (todo). Desde un tablero, primero una y luego la otra. No toca `p.D`, la lectura de la página.
- **Lo que hace:** `HACER` (`hac:…`), `crearTarea(texto)` (por el campo de «Tu día») y `haz(fila)` (marcar). `donde()` dice si se puede abrir encima de lo que haya; una ventana nueva que tape algo
  a medias tiene que salir ahí.
- **Lo que guarda:** `localStorage` `mesa-buscador`, seis claves de lo abierto desde aquí. Nada de lo que se escribe (D-987).
- Su capa, `.bu`, va dentro de `#mesa`, por encima de todo y también de la barra (`#mesa.bu-on`); sus teclas, por `MESA._in.teclaEncima`, detrás de las del menú del +. Cada `data-bu` nuevo, con su línea
  en `solomira.js`.

## Finanzas dentro (D-816 a D-822, D-826, D-827, D-912, D-976 a D-982)
- **`finanzas.js`** (async; nunca en `movil.html`): el marco `#fin-marco`, debajo de `#mesa`, con
  `https://personal.uribevisuals.studio/?dentro=1`. Empieza con `mesa-abierta` (lo lanza `arranque.js`, que deja `window.MESA_ABIERTA`) y
  pregunta a `MESA.web.dueno()` (`true`, `false` o `null`, que es «aún no se sabe»). Su estilo va en `#mesa-fin-css`; en `<html>` pone `fin-barra`
  (hay barra) y `fin-delante` (va delante Finanzas); el nombre del icono plegado es `.fin-nombre`.
- **El contrato** (cada mensaje, con el origen exacto; ni un dato en ninguno):

  | De | Mensaje | Qué quiere decir |
  |---|---|---|
  | Finanzas | `{fp: 1, que: 'lista', ancho}` | está puesta; la Mesa se aparta y contesta `delante` |
  | Finanzas | `{fp: 1, que: 'ancho', ancho}` | la barra mide ahora 236, 64 o 0 (0, con la ventana a 760 px o menos, o táctil y a 500 o menos de alto; si cabe, la Mesa no se lo cree, D-827) |
  | Finanzas | `{fp: 1, que: 'delante', quien}` | `'mesa'` o `'finanzas'`: quién va delante |
  | Finanzas | `{fp: 1, que: 'nombre', texto, y}` | el nombre del icono bajo el ratón, con la barra plegada; vacío, fuera |
  | Finanzas | `{fp: 1, que: 'sin-subir', hay}` | le queda algo sin subir (la Mesa pregunta antes de cerrarse) |
  | la Mesa | `{mesa: 1, que: 'delante', quien}` | a cada `lista`, y cuando es ella la que cambia quién va delante |
  | la Mesa | `{mesa: 1, que: 'sabe', cosas: ['mas', 'buscar']}` | tras cada `lista`: qué se le puede pedir a la Mesa (D-912, D-976, D-982); `mas`, si portada.js ha llegado, y `buscar`, si buscador.js; y otra vez cuando llega cada uno |
  | Finanzas | `{fp: 1, que: 'mas', x, y, lado}` | han pulsado su + con la Mesa delante: dónde está su dibujo y cuánto mide, en px de la ventana. Una sola vez |
  | Finanzas | `{fp: 1, que: 'buscar'}` | han pulsado su lupa con la Mesa delante. Una sola vez |
  | Finanzas | `{fp: 1, que: 'sabe', cosas: ['ingresos', 'nuevo']}` | qué se le puede pedir a ella. Lo que no esté en la lista, o que no lo diga, es que no |
  | la Mesa | `{mesa: 1, que: 'ir', parte: 'ingresos'}` | que se ponga delante en esa parte; solo si dijo que sabe y su barra está puesta |
  | la Mesa | `{mesa: 1, que: 'nuevo', cosa}` | que se ponga delante con esa hoja abierta: `cobro`, `gasto`, `ingreso` o `traspaso`; solo si dijo que sabe `nuevo` |

  El menú del + (D-976 a D-980) lo pinta `portada.js` (`.pt-mas`, por encima de todo, también de la barra): `MESA.personal._p.EXT.portada.mas`, con
  `abrir({x, y, lado, foco})`, `cerrar(ya)`, `abierto()` y `crear(cosa)`, que crea una tarea, sesión, reunión, cobro, gasto, ingreso o traspaso desde
  cualquier sitio de la Mesa (`false` si no se puede, y ya está dicho). `MESA._in.finanzas.nuevo(cosa)` manda el mensaje.
  Sus teclas, por `MESA._in.teclaEncima`, que el núcleo llama antes que a ningún otro oyente. `.pt-tapa`, fuera de `#mesa`, 300 ms: para el segundo clic de uno doble.
  Desde fuera: `MESA._in.finanzas.sabe('ingresos')` y `MESA._in.finanzas.ir('ingresos')` (dice si lo ha pedido). Cuando cambia lo que se puede
  pedir, `document` recibe `mesa-finanzas`. Una `lista` nueva, quedarse sin barra o quitar el marco lo olvidan.

- **Lo que usa de los demás:** `MESA._in.anchura.poner` (el hueco, D-810), `MESA.avisosUI.colocar` y `MESA.libre.alAncho` (los que no oyen `resize`),
  `MESA._in.recargar()` y `MESA._in.recargando` (D-821). `personal.js` llama a `MESA._in.finanzas.mirar()` al acabar de pintar, para las «Vista cliente» de un
  esporádico y de una campaña. `nube.js` recarga dentro de `MESA._in.finanzas.alVolver(f)`: con Finanzas delante, `f` espera a que vuelva la Mesa.
  `MESA._in.finanzas.estado()` dice cómo está todo.
- **El `load` del marco:** en Safari llega también con cada «atrás» y «adelante» de dentro, sin haber cargado nada; se descarta si la página es la que ya dijo `lista` (`saludo`, D-826).
- **En una copia de 127.0.0.1:** `localStorage['mesa-finanzas']` en la Mesa y `localStorage['fp-mesa']` en Finanzas, cada una con el origen de la otra, y
  un servidor que cambie `frame-src` y `frame-ancestors`. En la batería, una Finanzas de mentira (`tests/finanzas-falsa.js`) en un `blob:`:
  `MESA._test.finanzas.empezar({src, espera, safari})`, `.quitar()`, `.marco()` y `.foco()`.
