# Mesa de trabajo (feed-preparation)

App web estática para preparar el feed mensual de Instagram: tablero de publicaciones,
diseñador de carruseles y editor libre de diapositivas.
Publicada en https://mesa.uribevisuals.studio (Cloudflare Pages: la carpeta `mesa/` tal cual, D-276). GitHub Pages (`github.io`)
está apagado (20/11/2026, D-277): el repo ya no se publica allí.

**Este repo es público.** Nada de datos de clientes, credenciales ni flujos internos en archivos
rastreados. Las notas privadas van en `CLAUDE.local.md` (ignorado por git).

## Decisiones
Antes de cambiar cualquier cosa de la Mesa, lee entero DECISIONES.md: las vigentes, una línea cada una (D-722). Si una toca
lo que vas a cambiar, lee su texto entero en DECISIONES-historial.md (`grep -n '^| D-NNN ' DECISIONES-historial.md`). Si la
petición contradice una decisión vigente, para antes de tocar código: cita la decisión vigente y la nueva, y pregunta cuál
gana. Cuando Kevin conteste, registra la ganadora como decisión nueva y marca la otra como sustituida. Toda petición que
cambie el comportamiento de la Mesa se registra en el mismo PR, choque o no con algo: su fila entera en
DECISIONES-historial.md y su línea en DECISIONES.md (cómo, en la cabecera de cada uno).

## Stack
- HTML + JavaScript sin framework, sin build y sin dependencias: se edita el archivo y se publica tal cual. **Todo lo de la Mesa
  vive en `mesa/`** (D-276), como el portal en `portal/`: los nombres de archivo de esta sección y de «Publicar» son desde ahí.
  Lleva sus cabeceras en `mesa/_headers` y una copia de lo que comparte con el portal en `mesa/portal/` (`supa.js` y, de `marca/`,
  `logo-ink.svg`, `logo-paper.svg`, `monograma.svg`, `icono-32.png` e `icono-180.png`), en las mismas rutas públicas: `portal/`
  manda. Cloudflare Pages publica `mesa/` tal cual (proyecto `uribevisuals-mesa`: orden `exit 0`, salida `mesa`).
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
  sesión cifrada con la contraseña; va antes que la nube, que crea la sesión al cargar), `nube.js` (la nube: sube
  por detrás cada cambio del diario y, al abrir, baja lo último antes de dibujar; una Mesa a la vez entre ordenadores; apagada
  salvo que se active en un navegador, D-253 a D-257; con ella, las fotos suben y bajan con su worker `nube-fotos.js`, D-259), `arranque.js` (abre la Mesa) y `vigia.js` (marca los módulos que no
  cargan y avisa de lo que bloquea la CSP); y, en async, `kits/motor.js` (motor de
  diseño), `diseno.js` (diseñador), `libre.js` (editor de diapositivas), `calendario.js` (calendario y la ventana del día, `MESA.diaVentana`, D-390, que también crea en ese día, con el mismo menú en su clic derecho, D-584, D-585; las tareas de un cliente en sus calendarios, D-586; lo de varios días, una barra con carriles en todos los calendarios del Mac, D-632 a D-635, con su regla en el núcleo, `M._in.barras` y `M._in.carriles`; su motor de arrastre, también el de la Lista de Tareas, D-412), `revisar.js` (revisión antes de subir o programar), `historias.js` (historias de Instagram), `carpetas.js` (subir y crear carpetas en la bandeja; antes de subir, compara a la vista la misma foto vuelta a exportar, D-528 a D-531), `descargar.js` (descargar fotos de las publicaciones o de la bandeja elegidas con ⌘+clic), `controles.js` (desplegables, fecha y hora propios de la Mesa: el `<select>` o el `<input>` nativo sigue oculto como fuente de verdad; la hora de una tarea, al pie del calendario de su fecha, D-384) y `personal.js` (la página personal que abre el logo: avisos, clientes, tareas y notas; el estado de cada cliente, Lead · Activo ·
  En pausa · Terminado · Cancelado, con su desplegable «Activos N ⌄» en «Clientes» y su «Estado» del clic derecho, D-637 a D-641; el dato y
  sus reglas, en `mesa.js`: `MESA.estadoCliente` y `M._in.estado`; el fin de una tarea de varios días, `fin`,
  y las reglas del fin, también las de una sesión: `ultDia`, `enTramo`, `moverInicio`, `finHTML`, D-590, D-591) `escritura.js` (escritura rápida de la página personal: marcas y menú «/») y `sesiones.js` (sesiones y clientes esporádicos de la página personal, con la página de cada esporádico en su sitio, D-377, y su «Vista cliente» con lo que ve en su web, D-378; sus fotos, en el almacén `tfotos`; las preguntas de una reunión con sus respuestas y la lista que se reutiliza, `MESA.preguntas`, D-383) y `cobros.js` (la pestaña «Cobros» de «Editar cliente»: los acuerdos de cada cliente con sus facturas y, debajo, sus «Cobros puntuales» (de una sesión o de otro concepto, D-525), su IVA («Sin IVA» del cliente, «Separar el IVA…», D-374) y el catálogo de paquetes, que rellenan el acuerdo (D-375); la factura de cada mes de un acuerdo mensual la crea sola la Mesa su día y va sola a su web, y «Renegociar el» se pone solo en los acuerdos por tramos, todo en el núcleo (`MESA.cobros.solas()` dice lo que haría, D-533 a D-538); y «Tu plan» o «Tus pagos» de la «Vista cliente» (D-376); lo que dice el pago de un mes, para la pestaña «Pagos» del calendario (`delMes`, D-577, D-630; qué pago es de qué mes, `cob.pagosMes` en el núcleo); los datos, en `mesa.js`: almacenes `cobros`, `cfacturas`, `acuerdos` y `paquetes`, con base e IVA) y `estilo.js` (la pestaña «Estilo» de «Editar cliente»: el estilo de cada cliente, lo que tenía su página «Skill» de Notion, solo para Kevin y Claude; los datos y `MESA.estilo`, en `mesa.js`: almacén `estilos`; D-356) y `entregas.js` (la página de un cliente de solo contenido, sin meses, D-312: sus entregas, sus sesiones y su acuerdo; los datos, en `mesa.js`: almacén `entregas`) e `informe.js` (en la «Vista cliente», el porqué del mes y cómo fue el anterior; los datos, en `mesa.js`: almacén `meses` y `MESA.informe`; en la vista de Kevin del Mac, «Por qué» y «Pagos», pestañas junto a «Calendario» que pinta `calendario.js` desde la zona `kevin` del registro de «Vista cliente», D-627 a D-631) y `web.js` («Web del cliente»: envía al servidor del portal lo que ve el cliente, D-241, también lo de un esporádico: sus sesiones con lo que ve, sus tareas y notas con el ojo abierto y la conversación de cada sesión, D-378; lo de su web va en el indicador único junto a «Calendario» (`calendario.js`, D-372), con todos los meses del cliente, por mes y un «Enviar todo» (D-418), y lo enviado de cada publicación, campo a campo, y la huella de lo demás (la del cliente y la de cada mes), en el almacén `enviados`, D-355, D-372 y D-418; el estado a Programada o Publicada, el ojo y una sesión eliminada van solos (D-419, D-420, D-460: `MESA.web.quitarSesion`, también desde el iPhone, que solo entonces escribe en `enviados`); habla con él con `portal/supa.js`, que comparte con el portal) y `copia.js` («Exportar», con clic derecho en el símbolo: la copia completa, un `.tar` por cliente y uno general a tamaño original, y su importación por partes, D-249) y `campanas.js` (las campañas de un cliente, mensual o esporádico, D-391 a D-394: su línea arriba de la página de su cliente, «Nueva campaña…» y su página, el tablero A1, en el sitio de la página personal, con su línea de tiempo, entregables, brief, calendario, acciones, creadores y números; su «Vista cliente» y «Ver el feed»; en el iPhone, solo su lectura, `M.campanasUI.movil`; los datos, en `mesa.js`: almacén `campanas`, `M._in.camp` y `MESA.campanas`) y `avisos.js` (la fila «Aviso» de cada cosa con fecha en el escritorio y su globo, D-475; las reglas, la lista para el servidor, los momentos y lo que dijo Zernio, en `mesa.js`: almacén `avisos` y `MESA.avisos`, D-471, D-472) y `video.js` (el vídeo de un reel, D-599 a D-603: prepara el MP4 con su índice delante sin cargarlo en memoria, lo sube por
  partes al almacén `videos` (TUS de Supabase, trozos de 6 MB, sigue si se corta la red) con su registro, lo firma con la sesión de Kevin
  para verlo en el sitio de la portada y tiene al día el registro (`MESA.video.repasar`); las reglas (qué es una referencia, su mes, una
  Publicada), en el núcleo: `M._in.video`). La mesa nunca espera a los async; `portal/supa.js` y `nube.js` van sin async porque la nube baja antes de dibujar (D-253).
- La Mesa en el iPhone (D-267 a D-270): `movil.html` (`<html data-movil>`, la misma CSP que `index.html`) carga, sin async, `tema.js`,
  `vigia.js`, `mesa.js`, `portal/supa.js`, `entrada.js`, `nube.js`, `personal.js`, `web.js`, `escritura.js`, `sesiones.js`, `campanas.js`
  (solo su lectura, `M.campanasUI.movil`, D-394), `video.js` (ver el vídeo de un reel, D-601, y subirlo, cambiarlo o quitarlo desde la página de su publicación, D-605) y su cara, `movil.js` (Hoy con el engranaje de «Ajustes» (`#ajustes`: Apariencia, Avisos, Sincronización, Versión y Cuenta, D-520 a D-523), Clientes con «Mensuales · Esporádicos» y la página de cada esporádico, Tareas con «Tareas · Notas», «Hechas hoy · N» (D-411) y «Más adelante» hasta 1S · 1M · 3M, con la regla de la Lista del Mac (D-625) y su barra, que crea una tarea, una nota, una sesión o una reunión (sin «+ Nuevo»), con la campana de una tarea con fecha (D-580, D-581), el calendario del mes de un cliente con la barra de su día (D-582), el mes, la publicación, captions, historias y sesiones, la página de un cliente de solo contenido, con la casilla de cada entrega (D-426), y la de una campaña, donde se cambia casi todo: un «+» en cada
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
  cliente (D-642: `cliEstado`, `{estado, motivo}`, con su regla en el núcleo; en «Clientes», deslizando su tarjeta, «Estado», D-643), en `mesa-movil-ops10`, y cada casilla de «Avisos», que va por cosas con una página cada una (D-645, D-646: `avAjuste`, su clave y `{on}`; el «cuándo» de un tipo sigue en la sexta), en `mesa-movil-ops11`: cada una, una cola que una Mesa anterior
  no lee (la siguiente, `-ops12`). El
  mismo núcleo, sin escritorio: `MESA._in.movil` mira sin escribir y aplica cada cambio como una operación; la nube del iPhone mira en
  pausa y coge la Mesa solo para cada cambio. `movil.webmanifest` es el icono de la pantalla de inicio; en un iPhone, `tema.js` lleva la
  dirección de siempre a `movil.html`. Ninguna regla de la Mesa en `movil.js`: todo sale del núcleo.
- `kits/<marca>.json` + `kits/fonts/`: kits de marca para el diseñador y el editor.
- Los datos de la Mesa viven en IndexedDB del navegador donde se abre (aislados por origen). El único servidor (Supabase,
  Fráncfort) guarda lo que ve cada cliente en su portal (D-241): esquema en `servidor/esquema.sql`. En el mismo proyecto, con su
  propio esquema `mesa` y sus permisos, el servidor guarda también la Mesa (traspaso C, D-251): `servidor/mesa.sql`; el contrato,
  en `.claude/rediseno/traspaso/contrato.md`. Cada escritura en IndexedDB se apunta en el almacén `diario` (D-250) y, al completarse, se avisa a las otras pestañas por el canal `mesa-feed` de lo que escribió, por piezas (D-546); oírlas y repintar solo esa pieza (`MESA._in.piezas`: `oir`, `pintar`, `aLaVista`, D-547 a D-550) lo hace la ventana que mira (D-559). Con `nube.js`
  encendida (D-253), la Mesa de Kevin sube allí cada cambio y baja lo último al abrir; lo que sabe del servidor, en el almacén
  `nube` (IndexedDB 23). Desde el esquema 5 (D-278), dos disparadores en `auth.sessions` y `auth.one_time_tokens` apuntan en la
  actividad las entradas y los códigos del portal, que la Mesa enseña en «Avisos»; nunca paran una entrada. Desde el esquema 6
  (D-298, D-299), «Es mío» / «No lo reconozco» de un aparato nuevo (el segundo cierra todas las sesiones) y el «Visto» de los
  avisos se guardan en el servidor; `es_dueno()` pide además que la sesión siga abierta en `auth.sessions` (`sesion_viva()`). Desde
  el esquema 9 (D-566, D-567), el latido dice si el editor de quien tiene la Mesa tiene cambios sin aplicar (`mesa.turno.editor`,
  que da `mesa_turno_ver`) y `mesa_turno_no_pedir` retira una petición («Cancelar» de «no contesta»).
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
  La Mesa sube y ve los vídeos con `mesa/video.js` (D-600 a D-603; el iPhone también sube, D-605): `portal/supa.js` da a la Mesa `token()` (uno vivo en cada parte) y
  `firmarSesion` (Kevin firma con su sesión); su web envía la referencia con la publicación (`publicaciones.video`) y el portal la
  lee con `leerCon` y la firma con `firmar`; las CSP llevan `media-src` (el proyecto) en los seis sitios.
- Las copias (D-484): `tools/huellas.mjs <.tar>…` comprueba un «Exportar todo»; `tools/copia-fuera.mjs` (restic, cifrado aquí antes
  de salir) la copia fuera de casa, con lo que copia y adónde en `.claude/copia.json` (fuera de git) y su clave en `.env` (`COPIA_CLAVE`);
  nunca `forget` ni `prune`. Volver a trabajar (restaurar Supabase, un Mac nuevo, un Supabase nuevo), con sus tiempos:
  `docs/volver-a-trabajar.md` (D-705: tras `mesa-epoca`, cada Mesa aparta lo suyo más nuevo antes de bajar, como al traerla).
- `mesa.js` pesa unos 300 KB: busca con grep en vez de leerlo entero. Una función nueva grande va
  en su propio archivo, como `libre.js`.
- El portal también en Fly.io (D-468), con su propia dirección (los fines de semana de partido bloquean las de Cloudflare): la app
  `uribevisuals` en París, Caddy (`fly/Dockerfile`, fijado por su huella) con `fly/Caddyfile`, que lo sirve igual que Pages, y
  `fly/fly.toml` (una máquina encendida y otra de reserva parada). `.dockerignore` deja entrar solo `portal/` y el `Caddyfile`. La
  Action `.github/workflows/fly.yml` lo prueba en cada PR y lo despliega al entrar en `main`; `.github/dependabot.yml`, Caddy y la
  acción al día una vez al mes. `tools/comparar-sitio.mjs`: la tabla de cómo sirve un sitio, comparar dos y las huellas de lo
  servido. Hasta el cambio de DNS (con Kevin), `clientes.` sigue apuntando a Pages; Pages sigue publicando el portal siempre.

## Publicar
- Cloudflare Pages publica desde `main` la carpeta `mesa/` en `mesa.uribevisuals.studio` y `portal/` en `clientes.uribevisuals.studio`.
  Cada cambio va en una rama y entra por PR.
- Un archivo nuevo de la Mesa va dentro de `mesa/`. `tests/mesa-carpeta.mjs` falla si una de las dos páginas, el manifiesto o
  `nube.js` piden algo que no está en `mesa/`, si entra algo ajeno o si la CSP de `movil.html` no es la de `index.html`.
- **Lo compartido con el portal:** `portal/` manda. Si cambias `portal/supa.js` o uno de esos cinco archivos de `portal/marca/`, cópialo
  igual a `mesa/portal/…` en el mismo PR y sube su `?v=` en `mesa/index.html`, `mesa/movil.html` y las páginas del portal que lo
  cargan. `mesa-carpeta` (MC5) falla si las dos copias no son iguales byte a byte.
- **Las cabeceras de la Mesa,** en `mesa/_headers` (D-277): su CSP es la del `<meta>` de `mesa/index.html` (y de `mesa/movil.html`)
  con el servidor del proyecto real, `https://ipqeywhhuncpnqkvfxpn.supabase.co` (el de `portal/config.js`), en vez de
  `https://*.supabase.co`, más `frame-ancestors 'none'`; y la misma `Permissions-Policy` que `portal/_headers`. El `<meta>` sigue con
  el comodín: las copias de prueba en 127.0.0.1 no tienen cabeceras y hablan con el proyecto de pruebas (con las dos políticas, el
  navegador aplica las dos). Si cambias la CSP, cámbiala en los tres sitios; `portal/_headers` tampoco lleva el comodín (MC4 lo
  comprueba). Si el proyecto real cambiara de dirección, cambia las dos `_headers`.
- En cada publicación sube la versión: `M.version` en `mesa.js` y el `?v=` de `mesa.js` en
  `index.html` y en `movil.html`, los tres iguales. Si cambias `nube-fotos.js` (el worker de las fotos), sube `FOTOS_V` en `nube.js` y el `?v=` de
  `nube.js`. Si cambias `tema.js`, `arranque.js`, `vigia.js`, `solomira.js`, `entrada.js`, `nube.js`, `diseno.js`, `libre.js`, `calendario.js`, `revisar.js`, `historias.js`, `carpetas.js`, `descargar.js`, `controles.js`, `personal.js`, `escritura.js`, `sesiones.js`, `cobros.js`, `estilo.js`, `entregas.js`, `informe.js`, `web.js`, `copia.js`, `campanas.js`, `avisos.js`, `video.js`, `portal/supa.js` o `kits/motor.js`, sube también
  su `?v=` en `index.html` (y en `movil.html` si la carga; `movil.js`, solo allí). Sin esto el navegador sigue sirviendo la versión en caché.
- **La caché larga (D-721):** `mesa/_headers` guarda un año en el navegador cada `.js` (`/*.js`, `immutable`: todos se piden con `?v=`); las dos
  páginas, el manifiesto, `kits/*.json`, `kits/fonts/` y `portal/marca/` siguen sin ella. Un archivo cambiado sin subir su `?v=` (el worker,
  `FOTOS_V`) se quedaría viejo hasta un año: `node tests/mesa-carpeta.mjs` (JN3) lo compara con `origin/main` (al día: `git fetch`) y falla.
  Un `.js` nuevo, siempre con `?v=` (JN2). Tras publicar, `curl -sI` de un `.js` con `?v=` (la caché larga) y de `/`, `movil.html`, el
  manifiesto, un kit, una fuente y un icono (sin ella).
- Si un tablero empieza a guardar algo que el código anterior no conoce, sube también la versión de IndexedDB en `db()`: si no, una pestaña antigua lo pisa (D-060).
- Si subes la versión de IndexedDB, tras comprobar con curl que Pages sirve la nueva, sube la mínima del servidor a esa versión
  de la Mesa (`node tools/web.mjs mesa-version real <x.yy> --si`, con su OK): una Mesa más vieja deja de bajar y subir y pide recargar (D-060
  entre ordenadores, D-257).
- Tras publicar, comprueba con `curl` que `mesa.uribevisuals.studio` sirve los archivos nuevos, sus cabeceras (`curl -sI`) y que no
  sirve `tools/`, `tests/`, `servidor/` ni los `.md`.
- **El portal en Fly.io (D-468):** cada cambio de `portal/` que entra en `main` lo despliega también la Action en Fly y comprueba que
  sirve ese commit archivo a archivo. Tras fusionar algo del portal, mira que salió en verde (`gh run list --workflow fly.yml -L 3`)
  antes de tocar el servidor real o de darlo por publicado; si falló, GitHub manda un correo y Fly sigue con la versión anterior.
  Si cambias `portal/_headers`, cambia igual sus cabeceras en `fly/Caddyfile` (FL1 lo exige); una página nueva del portal, en la
  raíz y en minúsculas, y una extensión nueva, con su tipo en el `Caddyfile` (FL7). A mano, `fly deploy` solo desde una copia de
  `git archive` (nunca desde el repo: subiría lo que no está en git) y con `--depot=false`; nunca relances la Action con depuración.
  Cada día la Action mira, sin secretos, que `clientes.` sirve `main` como Pages. Comprobar lo que sirve Fly:
  `node tools/comparar-sitio.mjs huellas portal --base https://uribevisuals.fly.dev --host clientes.uribevisuals.studio`.

## Probar
- Nunca abras la URL publicada (`mesa.uribevisuals.studio`) en el navegador integrado de Claude para probar:
  ahí están los datos reales de Kevin.
  Ábrela solo para lo que Kevin pida hacer en su mesa.
- Prueba siempre en localhost sobre una copia: copia `mesa/`, `portal/` y `tests/` a una carpeta temporal (las pruebas abren
  `../mesa/` y la IC1 y `portal-supa` leen `portal/`) y sírvela en 127.0.0.1, en un puerto nuevo (cada puerto es un almacenamiento
  aparte). La Mesa queda en `/mesa/` y la batería en `/tests/regresion.html`. Vuelve a copiar tras cada cambio.
- Batería de regresión: `tests/regresion.html` en esa copia, en un puerto sin otros datos (si los hay, se niega)
  («Pasar la batería», o `?auto`; `?solo=M3,E2` pasa solo esas). Antes de cada PR se pasa entera y tiene que pasar entera; la comprobación manual de la misma página también.
- Cada fallo corregido suma su prueba en `tests/regresion.js`.
- Lo propio de Safari se prueba en WebKit con el arnés `wk2` (`.claude/rediseno/mesa-60/scripts/lote-2/`, fuera de git): un WKWebView con
  su propio almacén que pasa `tests/regresion.html?auto&solo=…`, con ratón de verdad y capturas (YB3). Safari solo lee
  `-webkit-user-select` (D-456): cada `user-select` lleva su gemelo (YB1). `MESA.fotosRotas()` dice qué foto está en gris y cuál (D-457).
- `tools/zernio.mjs resumen` tiene su prueba aparte, sin red ni clave de verdad: `node tests/zernio-resumen.mjs`.
  Desde D-718 prueba también las demás órdenes, por la v2 y por la reserva (JM9 a JM13).
- El núcleo de la nube (`nube.js`: turno, versiones, páginas, cola, reescanear y reconciliar; las fotos, `subirTodo`, `comprobar`
  y «traer»), sin red, con un servidor, un almacén y un reloj simulados: `node tests/nube-simulada.mjs`. Antes de cada PR que toque `nube.js`, entera en verde.
- El aviso de los códigos de entrada de `portal/supa.js` y sus archivos (subir solo con el 409, bajar), también sin red: `node tests/portal-supa.mjs`.
- El correo de bienvenida y su envío (`tools/correo.mjs`), sin red (SMTP simulado en 127.0.0.1): `node tests/correo.mjs`; la orden
  `alta`, en `tests/portal-aislamiento.mjs` contra pruebas. Antes de cada PR que toque `tools/correo.mjs` o `alta`, las dos en verde.
- La carpeta que publica el dominio (`mesa/`: lo que lleva, lo que no, sus cabeceras y las del portal, y las copias del portal), sin red:
  `node tests/mesa-carpeta.mjs`. Antes de cada PR que toque `mesa/`, la CSP, `portal/supa.js` o `portal/marca/`.
- La caché larga (D-721) en `mesa-carpeta`: JN1 (a qué va), JN2 (todo `.js` con `?v=`) y JN3 (lo cambiado frente a `origin/main` sube su
  `?v=`; con otra base, `MESA_BASE=<commit>`). Antes de cada PR que toque `mesa/`, con `origin/main` al día.
- El portal en Fly.io (D-468), sin red: `node tests/fly.mjs` (el `Caddyfile` frente a `portal/_headers`, la imagen, `.dockerignore`, la
  Action y `fly.toml`). Con red, `node tests/fly.mjs --sirve <url> [--host clientes.uribevisuals.studio]`: cada respuesta es la que daría
  Pages con estos archivos (contra `https://clientes.uribevisuals.studio` tiene que pasar también: así se sabe que el modelo es el de
  Pages). Para probar el `Caddyfile` en el Mac, Caddy 2.11.9 (con su huella) sirviendo una copia de `portal/` sin `_headers` y con
  sus `.etag`, con `RAIZ` y `PUERTO`. Antes de cada PR que toque `portal/`, `fly/`, `.dockerignore` o la Action; la Action lo pasa
  también, con la imagen construida, en todos los PR.
- El aislamiento del portal tiene su prueba contra el proyecto de pruebas de Supabase, nunca el real:
  `node tests/portal-aislamiento.mjs`. Antes de cada PR que toque el servidor, el portal o lo que la Mesa envía, entera en verde.
- El servidor de la Mesa (esquema `mesa`, D-251), igual, contra el proyecto de pruebas y nunca el real: `node tests/mesa-servidor.mjs`
  (necesita `node tools/web.mjs mesa pruebas` aplicado). Antes de cada PR que toque `servidor/mesa.sql`, entera en verde.
- La entrada de la Mesa en el servidor (D-262: el código de la app, el interruptor `exigir_codigo`, «¿Olvidaste?» y el rescate),
  contra el proyecto de pruebas y nunca el real: `node tests/entrada-servidor.mjs` (deja el interruptor como estaba). Los Kevin
  inventados de las pruebas del servidor entran con el código de su app (`tests/codigo-app.mjs`). Antes de cada PR que toque
  `servidor/esquema.sql`, `servidor/mesa.sql`, la entrada o `tools/web.mjs`, entera en verde.
- La función `zernio` (D-261), contra el proyecto de pruebas y un Zernio simulado, nunca el real ni la clave real:
  `node tests/zernio-servidor.mjs` (la despliega en pruebas, con `servidor/zernio-pruebas.sql`, y deja sus secretos como estaban;
  `subir` comprueba con el simulado que la foto llega entera). Antes de cada PR que toque `servidor/funciones/zernio*.ts`,
  `servidor/zernio-pruebas.sql` o la orden `zernio` de `tools/web.mjs`, entera en verde, con `mesa-servidor` y `portal-aislamiento`.
- Los avisos (D-471, D-472), contra el proyecto de pruebas, un Zernio simulado y `push-falso` (nunca a Apple ni al real):
  `node tests/avisos-servidor.mjs` (necesita `web.mjs mesa pruebas`, `avisos pruebas`, `avisos-tarea pruebas si` y `avisos-zernio pruebas si`).
  Sin red: `node tests/avisos-servidor.mjs --sin-red` (las órdenes, con un `.env` inventado) y `node tests/webpush.mjs` (el cifrado).
  Antes de cada PR que toque `servidor/mesa.sql`, `servidor/funciones/avisos.ts` o esas órdenes, entera en verde. La entrega de verdad, solo en
  el iPhone de Kevin con la Mesa publicada («Avisos» → «Probar aviso»).
- La guardia y las caducidades (D-481, D-482), contra el proyecto de pruebas (nunca un correo de verdad: quedan en su tabla):
  `node tests/guardia-servidor.mjs` (necesita `web.mjs mesa pruebas` y `guardia pruebas`); sin red, `--sin-red` (lo que lee de hayahora,
  el SMTP con un servidor simulado en 127.0.0.1 y las órdenes con un `.env` inventado). Antes de cada PR que toque `servidor/mesa.sql`,
  `servidor/funciones/guardia.ts`, `avisos.ts` o esas órdenes, entera en verde, con `avisos-servidor` y `mesa-servidor`. Un correo de
  verdad, solo en el real con su OK (`guardia real probar --si`).
- Los vídeos (D-595 a D-597), contra el proyecto de pruebas (nunca el real) y con el cerrojo `supabase`: `node tests/videos-servidor.mjs`
  (necesita `web.mjs esquema pruebas`, `mesa pruebas`, `videos pruebas` y `funciones pruebas`; la tarea, solo si pruebas puede
  encender pg_cron y pg_net sin mandar avisos de verdad); sin red, `--sin-red`. En pruebas (plan gratis) el tope de 500 MB se prueba
  con un almacén pequeño. Antes de cada PR que toque `servidor/esquema.sql`, `servidor/mesa.sql`, `servidor/funciones/videos.ts` o
  `firmar.ts`, `servidor/videos-*.sql` o esas órdenes, entera en verde, con `portal-aislamiento` y `mesa-servidor`.
- Las copias, sin red: `node tests/huellas.mjs` y `node tests/copia-fuera.mjs` (un restic inventado).
- Las órdenes de `tools/web.mjs` que tocan el real sin vuelta atrás (`borrar-cliente`, `mesa-version`, `quitar`, la inactividad de
  `entrada`), sin red: `node tests/ordenes-real.mjs`. Antes de cada PR que toque `tools/web.mjs`, en verde.
- No sirvas la carpeta del repo: expondría `.env`, y el servidor de preview no puede leer carpetas
  protegidas de macOS (Escritorio, Documentos).
- Datos de prueba: una exportación de la mesa (clic derecho en el símbolo → «Exportar…») o un tablero de prueba nuevo.

## Zernio y `.env`
- `ZERNIO_API_KEY` vive solo en `.env` (fuera de git, permisos 600). `tools/zernio.mjs` la lee del
  entorno o del `.env` junto al repo; ver los comandos en su cabecera. Con D-261 vive también como secreto de la función
  `zernio` del proyecto real (la pone `node tools/web.mjs zernio real --si`, con el OK de Kevin); al proyecto de pruebas nunca va
  la real.
- La clave nunca va a `mesa.js`, a Notion, a un commit ni al chat. No muestres ni copies `.env`.
- La mesa nunca ve la clave: sube cada recorte a la función `zernio` (`MESA.zernio.subir`, D-488), que lo pasa a Zernio; el camino de
  antes (URLs firmadas de `tools/zernio.mjs` y `MESA.startZernio`) sigue para cuando Kevin lo pida.
- Las de los avisos (`AVISOS_PRUEBAS_…` y `AVISOS_REAL_…`: la pareja VAPID, la llave de la tarea y el secreto del aviso de Zernio) las crea
  una sola vez `tools/web.mjs avisos` y las añade al final de `.env` (nunca cambia ni quita una línea; decisión de Kevin del 30/11/2026).
- Con `guardia real --si`, la clave del buzón de los códigos (`SMTP_CLAVE`) vive también como secreto `GUARDIA_SMTP_CLAVE` del proyecto real
  (como ya vivía en el SMTP de Supabase): si cambia la contraseña de acceso@, ponla en `.env` y en el SMTP de Supabase y vuelve a pasar
  `guardia real --si` (si no, la Mesa avisa «No puedo mandarte los correos de la guardia»).
- La llave de la guardia (`GUARDIA_PRUEBAS_LLAVE`, `GUARDIA_REAL_LLAVE`) y la de los vídeos (`VIDEOS_PRUEBAS_LLAVE`, `VIDEOS_REAL_LLAVE`)
  las crean igual, una vez, `tools/web.mjs guardia` y `tools/web.mjs videos`; `COPIA_CLAVE` (la
  del repositorio de las copias) la pone Kevin y la guarda también en su app Contraseñas: sin ella la copia no se puede leer.
- Las de Supabase (`SUPABASE_ACCESS_TOKEN`, `SUPABASE_REAL_TOKEN`, `SUPABASE_PRUEBAS_*`, `SUPABASE_*`) y las del buzón de los códigos (`SMTP_*`) viven igual, solo en `.env`; las lee
  `tools/web.mjs`. Solo la clave «publishable» puede ir en una página (está hecha para eso, con los permisos por fila). Solo claves
  nuevas (`sb_publishable_…`, `sb_secret_…`): las heredadas (anon, service_role) están apagadas y revocadas (D-280); `tools/web.mjs` no
  acepta una JWT y las funciones del servidor leen solo las nuevas de su entorno.

## Qué no se toca
- Los nombres de la API `window.MESA` y `tools/zernio.mjs` (nombre, ruta y comandos): una skill
  externa depende de ellos.
- `.env`, y la línea `.env` de `.gitignore`.
- `.claude/`: excluido de git en `.git/info/exclude`; `.claude/skill/` es otro repo.
