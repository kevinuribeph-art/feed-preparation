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
El detalle de cada archivo (qué hace, qué carga cada página y en qué orden, sus decisiones, sus almacenes y sus órdenes), en
`MAPA.md`, tal como estaba aquí hasta el 16/12/2026 (D-724): búscalo con grep cuando toques un archivo, sin leerlo entero.
Aquí, el mapa y las reglas.
- HTML + JavaScript sin framework, sin build y sin dependencias: se edita el archivo y se publica tal cual. **Todo lo de la Mesa
  vive en `mesa/`** (D-276) y el portal en `portal/`; `mesa/portal/` lleva una copia de lo que comparte con el portal
  (`supa.js` y cinco archivos de `marca/`): `portal/` manda. Los nombres de esta sección y de «Publicar» son desde `mesa/`.
- **Las dos páginas.** `index.html` (el Mac) y `movil.html` (el iPhone, D-267 a D-270; la misma CSP) llevan la CSP en un `<meta>`
  (D-252: ningún script en línea ni manejador `on…=`; todo script es un archivo). En el Mac van sin async `tema.js`, `vigia.js`,
  `mesa.js`, `solomira.js` (justo detrás), `portal/supa.js`, `entrada.js`, `cambios.js`, `nube.js` y `arranque.js` (`portal/supa.js`,
  `cambios.js` y `nube.js`, porque la nube baja antes de dibujar, D-253); lo demás, en async, y la Mesa nunca lo espera. En el iPhone, todo sin async y `movil.js` el último. El orden
  exacto, en las páginas.
- **Qué hay en cada archivo** (las reglas de todo viven en el núcleo, `mesa.js`; los módulos pintan):

  | Archivo | Qué es |
  |---|---|
  | `mesa.js` | el núcleo, `window.MESA`: datos, reglas, almacenes de IndexedDB (unos 1,3 MB: con grep, nunca entero) |
  | `solomira.js` | la ventana que solo mira y su guarda, varias ventanas y otros aparatos (D-541 a D-567) |
  | `entrada.js` · `nube.js` · `nube-fotos.js` · `cambios.js` · `partes.js` | la entrada (D-262) · la nube (D-253 a D-257) y la cola de los originales (D-1063) · el worker de sus fotos (D-259) · el motor de cambios, que la nube usa en sombra (D-1002, D-1024) · subir por partes, para los vídeos y los originales (D-1062) |
  | `tema.js` · `arranque.js` · `vigia.js` | el tema oscuro antes de pintar · abrir la Mesa · los módulos que no cargan y la CSP |
  | `kits/motor.js` · `diseno.js` · `libre.js` | el motor de diseño · el diseñador · el editor de diapositivas |
  | `calendario.js` | los calendarios, la ventana del día (D-390), lo de varios días (D-632 a D-635), «Por qué» y «Pagos» (D-627 a D-631) |
  | `revisar.js` · `historias.js` · `carpetas.js` · `descargar.js` · `controles.js` | revisar · historias · subir y crear carpetas · descargar · desplegables, fecha y hora |
  | `personal.js` · `portada.js` · `buscador.js` · `escritura.js` · `sesiones.js` | la página personal · sus cuatro tarjetas de arriba, «Tu día» y sus ventanas (D-906, D-916, D-966) · el buscador, ⌘K y la lupa (D-982) · su escritura rápida · sesiones y esporádicos |
  | `cobros.js` · `estilo.js` · `entregas.js` · `informe.js` | cobros y facturas · el estilo de cada cliente · un cliente de solo contenido · el porqué y «Cómo fue» |
  | `web.js` · `copia.js` · `campanas.js` · `avisos.js` · `video.js` | «Web del cliente» (D-241) · «Exportar» (D-249) · campañas (D-391) · la fila «Aviso» (D-475) · el vídeo de un reel (D-599) |
  | `finanzas.js` | Finanzas y Personal en su marco, dentro de la Mesa del Mac y solo para Kevin (D-816 a D-822, D-826, D-827): ver «Finanzas dentro» |
  | `rueda.js` | la rueda del cliente en el iPhone (D-800) y la de los filtros del inicio en el Mac (D-913): copia byte a byte de la de Finanzas, que manda (D-801) |
  | `visto.js` | el visto al confirmar: la ventana se recoge en el botón pulsado (D-1202 a D-1206); copia byte a byte de la de Finanzas, que manda. Se usa con `MESA._in.confirma` |
  | `movil.js` | la cara del iPhone: ninguna regla de la Mesa aquí, todo sale del núcleo |
  | `kits/<marca>.json` + `kits/fonts/` | los kits de marca del diseñador y del editor |
- **Finanzas dentro (D-816 a D-822, D-826, D-827, D-912, D-976):** la barra de la izquierda y todo lo que hay detrás son de Finanzas (`finanzas-personal`), en un marco
  debajo de `#mesa`; aquí solo están `finanzas.js`, el menú del + (`portada.js`) y el buscador (`buscador.js`). Se hablan con `postMessage` y el origen exacto, sin un solo dato: el contrato, en `MAPA.md`. Lo que abre algo de Finanzas, solo si ella dijo `sabe` (D-912): si calla, ni se abre ni lo parece.
  Lo nuevo de la Mesa que flote va dentro de `#mesa` (si no, se quedaría encima de Finanzas), una recarga propia pasa por `MESA._in.recargar()`
  (D-821; si no se acaba de pulsar, dentro de `MESA._in.finanzas.alVolver`) y una «Vista cliente» nueva se suma a `vista()` de `finanzas.js` (D-820).
- **El iPhone** aplica cada cambio como una operación en una cola que una Mesa anterior no lee: lo nuevo de cada lote, en su propia
  cola (hoy hasta `mesa-movil-ops14`; la siguiente, `-ops15`). `MESA._in.movil` mira sin escribir.
- **Los datos** viven en IndexedDB del navegador donde se abre (aislados por origen); cada escritura se apunta en `diario` (D-250) y
  avisa a las otras pestañas por piezas (D-546). Lo que no se exporta: `diario`, `nube` y `bases` (lo último que el servidor sabe de cada registro, D-1022). El único servidor (Supabase, Fráncfort) guarda lo que ve cada cliente
  (`servidor/esquema.sql`, D-241) y, en su esquema `mesa`, la Mesa (`servidor/mesa.sql`, D-251; contrato en
  `.claude/rediseno/traspaso/contrato.md`).
- **El servidor:** las funciones de `servidor/funciones/` (`zernio`, `avisos`, `guardia`, `videos`, `firmar`; sus simuladas, solo en
  pruebas) y sus tareas de pg_cron. Las órdenes, solo en local y sin dependencias: `tools/web.mjs` (servidor, entrada, altas,
  cuentas, avisos, guardia, vídeos; lo del real sin vuelta atrás pide `--si`, D-707, D-708), `tools/zernio.mjs` (la API de Zernio,
  por la v2 con la v1 de reserva, D-717 a D-719) y `tools/correo.mjs`. Las copias: `tools/huellas.mjs`, `tools/copia-fuera.mjs`
  (la base, con `copia-base.mjs`; los archivos de la nube, con `copia-nube.mjs`, D-1082 a D-1088; su máquina de Fly, `copia-maquina.mjs` y `fly-copia/`, D-1012 a D-1018) y `docs/volver-a-trabajar.md` (D-484, D-705).
- **Los originales (D-1032 a D-1036, esquema 14):** el almacén `originales` y, en `mesa`, de quién es cada archivo y qué hay en la copia. `mesa.espejo` lo escribe solo la orden de la
  copia, con `mesa.copia_espejo` (esquema 17, D-1084): ninguna función que se pueda llamar por la API lo toca (AO19). El contrato, en `contrato.md`.
- **Subir el original (D-1062 a D-1067):** cada foto que entra deja su entrada `['o', …]` en `nube`, en la misma transacción (`idbEntra`, nunca `idbPut`, si escribes una foto que entra), y su original sube por
  partes y por detrás. Nada lo espera, y solo cuenta con el «ok» de `mesa_archivos_apuntar`. Las de antes, solo con `MESA.nube.mudarOriginales()`
  (D-1072 a D-1076): la misma cola con `m`, detrás de las nuevas; sus cuentas, en `mudanza` (almacén `nube`), y la comprobación, en `comprobar().originales`.
- **Volver a guardar una foto (D-1212 a D-1214):** en Safari, una foto leída de IndexedDB se pierde si su ficha se escribe otra vez con ella o se borra. `idbPut` e `idbEntra` ya la copian antes; quien lea y
  escriba una ficha con fotos en la misma transacción, con `propiasDe`; y una foto guardada en memoria por un módulo, con `propiasEn` antes de escribir. Solo se ve en WebKit y con fotos de antes de recargar.
- **Traer el original (D-1092 a D-1099):** de una foto con solo su copia, `MESA._in.getOriginal(id, avanza)` lo baja, lo comprueba y lo presta: no se guarda (ni `M.blobs` ni `idbPut`) y nada se queda con él. Si lo que
  sale de la Mesa pide más píxeles que la copia, `bastaCopia` o `fotoPara` deciden; lo que solo se ve en pantalla sigue con `getBlob`.
- **La puerta (D-1042, D-1043, esquema 15):** toda función `mesa_*` que se llama con una sesión empieza por `mesa.puerta`, lo primero, y ninguna mira por su cuenta quién es Kevin (PU1, PU2), salvo
  `mesa_yo` (`esquema.sql`); las de las tareas, con su llave, no pasan por ella. Cada registro dice en `usuario` qué cuenta lo escribió.
- **El timbre (D-1052 a D-1054, esquema 16):** cuando una escritura avanza el orden, `mesa.timbre` manda `{orden}` al canal privado `mesa` del tiempo real; si falla, la escritura sigue. Solo lo oye Kevin
  (políticas `mesa_timbre_…` de `realtime.messages`, que la copia de la base no lleva: las pone `web.mjs mesa`). La Mesa aún no escucha; el que oye, `tests/oyente.mjs`.
- **El buzón (D-846 a D-848):** lo que se cambia en Finanzas lo aplica la Mesa que tiene el turno, con las operaciones del iPhone. Un campo nuevo que Finanzas pueda pedir entra en la lista
  `BUZON` de `mesa.js`, y su petición dice en `desde` la primera versión de la Mesa que lo entiende; nada de eso es un paso de ⌘Z ni abre una pregunta.
- **Finanzas y Personal comparte los dos proyectos de Supabase** (otro repo, `finanzas-personal`; D-730): son suyos los esquemas `nucleo`, `finanzas` y
  `personal`, `public.fp_*`, el almacén `finanzas` (políticas `finanzas_…`) y las funciones, tareas y secretos `fp-…` y `FP_…` (en pruebas desde su lote F1; en el
  real desde el F10). No se tocan desde aquí, y `public.es_dueno()` no cambia de nombre ni de sentido sin mirar allí.
- **El portal también en Fly.io** (D-468; `fly/`, `.github/workflows/fly.yml`): desde el 20/12/2026 `clientes.` apunta a Fly (A `137.66.35.111`, TTL 300; sin AAAA hasta probarlo desde una red con IPv6). Vuelta atrás: CNAME
  `clientes` → `uribevisuals-clientes.pages.dev`.
- Una función nueva grande va en su propio archivo, como `libre.js`.
- **Reglas por ancho (D-810, D-811, D-813, D-814):** la Mesa mira su hueco, la ventana menos la barra que lleve a la izquierda (la de Finanzas, solo en el Mac de Kevin). En el código, nunca
  `matchMedia` por ancho: `MESA._in.anchura.mira('(max-width:720px)')`, y el ancho útil, `MESA._in.anchura.util()`. En el CSS, `@media` como siempre, solo
  `(min-width:Npx)` o `(max-width:Npx)` unidas con «and» (MD1). Un ancho en `vw`, siempre
  `(100vw - var(--md-barra, 0px))`, y nunca `innerWidth` para decidir un diseño (MD20). Un menú con coordenadas de ventana, con su tope izquierdo en
  `MESA._in.anchura.barra()` más su margen; un fantasma de arrastre, sin sumarla. Libres, `movil.js` y `entrada.js`; `visto.js` solo mira con él si la ventana cambia de ancho (D-1202).

## Publicar
- Cloudflare Pages publica desde `main` la carpeta `mesa/` en `mesa.uribevisuals.studio` y `portal/` en `uribevisuals-clientes.pages.dev`
  (era `clientes.` hasta el 20/12/2026; hoy lo sirve Fly, y Pages queda de vuelta atrás).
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
- **El archivo de Apple (D-802):** `mesa/.well-known/apple-app-site-association` deja que `movil.html#pub/…` se abra en la app del iPhone; no se
  quita ni se amplía (MC8). El iPhone lee la copia de Apple, que tarda en ponerse al día: se publica antes de instalar la app que lo necesite.
- En cada publicación sube la versión: `M.version` en `mesa.js` y el `?v=` de `mesa.js` en
  `index.html` y en `movil.html`, los tres iguales. Si cambias `nube-fotos.js` (el worker de las fotos), sube `FOTOS_V` en `nube.js` y el `?v=` de
  `nube.js`. Si cambias `tema.js`, `arranque.js`, `vigia.js`, `solomira.js`, `entrada.js`, `cambios.js`, `nube.js`, `partes.js`, `diseno.js`, `libre.js`, `calendario.js`, `revisar.js`, `historias.js`, `carpetas.js`, `descargar.js`, `controles.js`, `personal.js`, `portada.js`, `buscador.js`, `escritura.js`, `sesiones.js`, `cobros.js`, `estilo.js`, `entregas.js`, `informe.js`, `web.js`, `copia.js`, `campanas.js`, `avisos.js`, `video.js`, `finanzas.js`, `portal/supa.js` o `kits/motor.js`, sube también
  su `?v=` en `index.html` (y en `movil.html` si la carga; `movil.js`, solo allí). Sin esto el navegador sigue sirviendo la versión en caché.
- **La caché larga (D-721):** `mesa/_headers` guarda un año en el navegador cada `.js` (`/*.js`, `immutable`: todos se piden con `?v=`); las dos
  páginas, el manifiesto, `kits/*.json`, `kits/fonts/` y `portal/marca/` siguen sin ella. Un archivo cambiado sin subir su `?v=` (el worker,
  `FOTOS_V`) se quedaría viejo hasta un año: `node tests/mesa-carpeta.mjs` (JN3) lo compara con `origin/main` (al día: `git fetch`) y falla.
  Un `.js` nuevo, siempre con `?v=` (JN2). Un `?v=` nunca baja ni se repite (JN3): para deshacer, un PR que sube versiones, nunca
  «Rollback» de Pages; si un `.js` se queda viejo, se sube su `?v=` y se publica, sin borrar los datos del sitio. Tras publicar, `curl -sI` de un `.js` con `?v=` (la caché larga) y de `/`, `movil.html`, el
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
- De una orden (D-897): `node tools/bateria.mjs` hace esa copia, la sirve y pasa la batería repartida en cuatro Chrome sin ventana
  (unos 10 minutos; en una ventana, 38); `--solo=M3,E2`, solo esas; `--ventanas 1`, entera en una. Lo que cae lo repite sin carga y,
  si pasa, lo dice. Sale con 0 solo si están todas y en verde. Su prueba, sin red: `node tests/bateria.mjs`, antes de cada PR que
  toque `tools/bateria.mjs`, `tests/regresion.js`, `tests/regresion/99-pasar.js` o `01-herramientas.js`.
- Qué Chrome (D-898): el de pruebas de Google (`chrome-headless-shell`) más nuevo de `~/.cache/puppeteer/`, que no asoma en el Dock; si no
  está, Google Chrome (su icono salta cada vez que arranca), y lo dice. Un guion que lance su propio Chrome sin ventana, con el de
  `node tools/bateria.mjs --cual`. Nunca dentro de Documentos, Escritorio o Descargas: macOS pregunta y sus páginas no arrancan. Cómo
  bajarlo (con el OK de Kevin) y ponerlo al día, en la cabecera de `tools/bateria.mjs`.
- Cada fallo corregido suma su prueba en el archivo de su zona de `tests/regresion/`, con su prefijo y detrás de las suyas (D-902). El índice y
  el orden, en `tests/regresion.js`, que solo los carga; un archivo nuevo, con su línea allí, delante de `99-pasar.js`.
- Las esperas de la batería (D-899): `hasta(fn, ms, qué)` nunca se rinde antes de 6 s, diga lo que diga `ms` (con el Mac cargado lo
  esperado llega, pero tarde; la prueba que pasa no tarda más). Si el plazo es lo que se prueba, `hasta(fn, ms, qué, true)`. Nunca un
  `espera(n)` corto con una afirmación detrás: `hasta` con lo que se espera. Una prueba prepara todo lo que necesita: tiene que pasar sola.
- Lo propio de Safari se prueba en WebKit con el arnés `wk2` (`.claude/rediseno/mesa-60/scripts/lote-2/`, fuera de git): un WKWebView con
  su propio almacén que pasa `tests/regresion.html?auto&solo=…`, con ratón de verdad y capturas (YB3). Su ventana no se ve ni se pone
  delante y la página se cree con foco, como en el Safari de delante (para verla, `WK_VISIBLE=1`). Safari solo lee
  `-webkit-user-select` (D-456): cada `user-select` lleva su gemelo (YB1). `MESA.fotosRotas()` dice qué foto está en gris y cuál (D-457).
- `tools/zernio.mjs resumen` tiene su prueba aparte, sin red ni clave de verdad: `node tests/zernio-resumen.mjs`.
  Desde D-718 prueba también las demás órdenes, por la v2 y por la reserva (JM9 a JM13).
- El núcleo de la nube (`nube.js`: turno, versiones, páginas, cola, reescanear y reconciliar; las fotos, `subirTodo`, `comprobar`
  y «traer»), sin red, con un servidor, un almacén y un reloj simulados: `node tests/nube-simulada.mjs`, también con la sombra
  encendida en todos (`SOMBRA=1`, D-1024). Con `SOLO='JT34|JT35'`, solo esos grupos. Antes de cada PR que toque `nube.js`, `cambios.js` o `partes.js`, enteras en verde.
- El motor de cambios (`cambios.js`, D-1002 a D-1007), sin red, con registros de los 17 almacenes: `node tests/cambios.mjs` (unos 12 s; `VUELTAS=4`, cuatro
  veces más azar). Antes de cada PR que toque `cambios.js` o la forma en que la Mesa guarda algo, entera en verde; un campo que la Mesa cambie sola, con su regla en `REGLAS`; los que solo tienen sentido juntos, en `GRUPOS`.
- El aviso de los códigos de entrada de `portal/supa.js` y sus archivos (subir solo con el 409, bajar), también sin red: `node tests/portal-supa.mjs`.
- El correo de bienvenida y su envío (`tools/correo.mjs`), sin red (SMTP simulado en 127.0.0.1): `node tests/correo.mjs`; la orden
  `alta`, en `tests/portal-aislamiento.mjs` contra pruebas. Antes de cada PR que toque `tools/correo.mjs` o `alta`, las dos en verde.
- La carpeta que publica el dominio (`mesa/`: lo que lleva, lo que no, sus cabeceras y las del portal, y las copias del portal), sin red:
  `node tests/mesa-carpeta.mjs`. Antes de cada PR que toque `mesa/`, la CSP, `portal/supa.js` o `portal/marca/`.
- La caché larga (D-721) en `mesa-carpeta`: JN1 (a qué va), JN2 (todo `.js` con `?v=`) y JN3 (lo cambiado frente a `origin/main` sube su
  `?v=`; con otra base, `MESA_BASE=<commit>`). Antes de cada PR que toque `mesa/`, con `origin/main` al día.
- El portal en Fly.io (D-468), sin red: `node tests/fly.mjs` (el `Caddyfile` frente a `portal/_headers`, la imagen, `.dockerignore`, la
  Action y `fly.toml`). Con red, `node tests/fly.mjs --sirve <url> [--host clientes.uribevisuals.studio]`: cada respuesta es la que daría
  Pages con estos archivos (contra `https://clientes.uribevisuals.studio`, que desde el 20/12/2026 sirve Fly, tiene que pasar también; cuando lo servía Pages, así
  se supo que el modelo es el de Pages). Para probar el `Caddyfile` en el Mac, Caddy 2.11.9 (con su huella) sirviendo una copia de `portal/` sin `_headers` y con
  sus `.etag`, con `RAIZ` y `PUERTO`. Antes de cada PR que toque `portal/`, `fly/`, `.dockerignore` o la Action; la Action lo pasa
  también, con la imagen construida, en todos los PR.
- El aislamiento del portal tiene su prueba contra el proyecto de pruebas de Supabase, nunca el real:
  `node tests/portal-aislamiento.mjs`. Antes de cada PR que toque el servidor, el portal o lo que la Mesa envía, entera en verde.
- El servidor de la Mesa (esquema `mesa`, D-251), igual, contra el proyecto de pruebas y nunca el real: `node tests/mesa-servidor.mjs`
  (necesita `node tools/web.mjs mesa pruebas` aplicado; sin red, `--sin-red`: las políticas del almacén, JP1, la puerta, PU1, y el que oye el timbre, TI1; con red pide Node 22 o más, por el WebSocket). Antes de cada PR que toque `servidor/mesa.sql`, entera en verde.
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
- Las copias, sin red: `node tests/huellas.mjs` y `node tests/copia-fuera.mjs` (un restic inventado, y `launchctl` y los avisos de macOS también); con `--con-restic`, además
  una copia y una vuelta con el restic de verdad en una carpeta temporal. Antes de cada PR que toque `tools/copia-fuera.mjs`, con las dos.
- La copia de la base (D-1015 a D-1018), sin red: `node tests/copia-base.mjs` (restic, Postgres y `fly` inventados). Con Postgres 17 de verdad y la imagen de
  la máquina, la Action `copia.yml` en cada PR que la toque. Antes de cada PR que toque `tools/copia-*.mjs`, `fly-copia/`, `servidor/mesa.sql` o `servidor/esquema.sql`, en verde.
- La copia de los archivos de la nube (D-1082 a D-1088), sin red y con el restic de verdad: `node tests/copia-nube.mjs` (Node 22.18 o más). Lo que habla con el almacén no sabe subir ni borrar
  (JT383): lo que sube, solo `copia-nube-vuelta.mjs`, que la máquina no lleva. Antes de cada PR que toque `tools/copia-*.mjs`, `fly-copia/` o `servidor/funciones/copia-archivos.ts`, en verde.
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
- La clave nunca va a `mesa.js`, a Notion, a un commit ni al chat. No muestres `.env` ni lo copies: solo va dentro de la copia
  cifrada (`tools/copia-fuera.mjs`, D-995).
- La mesa nunca ve la clave: sube cada recorte a la función `zernio` (`MESA.zernio.subir`, D-488), que lo pasa a Zernio; el camino de
  antes (URLs firmadas de `tools/zernio.mjs` y `MESA.startZernio`) sigue para cuando Kevin lo pida.
- Las de los avisos (`AVISOS_PRUEBAS_…` y `AVISOS_REAL_…`: la pareja VAPID, la llave de la tarea y el secreto del aviso de Zernio) las crea
  una sola vez `tools/web.mjs avisos` y las añade al final de `.env` (nunca cambia ni quita una línea; decisión de Kevin del 30/11/2026).
- Con `guardia real --si`, la clave del buzón de los códigos (`SMTP_CLAVE`) vive también como secreto `GUARDIA_SMTP_CLAVE` del proyecto real
  (como ya vivía en el SMTP de Supabase): si cambia la contraseña de acceso@, ponla en `.env` y en el SMTP de Supabase y vuelve a pasar
  `guardia real --si` (si no, la Mesa avisa «No puedo mandarte los correos de la guardia»).
- La llave de la guardia (`GUARDIA_PRUEBAS_LLAVE`, `GUARDIA_REAL_LLAVE`) y la de los vídeos (`VIDEOS_PRUEBAS_LLAVE`, `VIDEOS_REAL_LLAVE`)
  las crean igual, una vez, `tools/web.mjs guardia` y `tools/web.mjs videos`; `COPIA_CLAVE` (la
  del repositorio de las copias) la pone Kevin y la guarda también en su app Contraseñas: sin ella la copia no se puede leer. Las de la copia de la base (`COPIA_NUBE_CLAVE`,
  `COPIA_BASE_PRUEBAS_CLAVE`, `COPIA_BASE_REAL_CLAVE`) y las de leer los archivos (`COPIA_ARCHIVOS_PRUEBAS_LLAVE`, `COPIA_ARCHIVOS_REAL_LLAVE`) las crea una vez cada orden; `SUPABASE_ENSAYO_…`, las pone Kevin, solo para devolverla.
- Las de Supabase (`SUPABASE_ACCESS_TOKEN`, `SUPABASE_REAL_TOKEN`, `SUPABASE_PRUEBAS_*`, `SUPABASE_*`) y las del buzón de los códigos (`SMTP_*`) viven igual, solo en `.env`; las lee
  `tools/web.mjs`. Solo la clave «publishable» puede ir en una página (está hecha para eso, con los permisos por fila). Solo claves
  nuevas (`sb_publishable_…`, `sb_secret_…`): las heredadas (anon, service_role) están apagadas y revocadas (D-280); `tools/web.mjs` no
  acepta una JWT y las funciones del servidor leen solo las nuevas de su entorno.

## Qué no se toca
- Los nombres de la API `window.MESA` y `tools/zernio.mjs` (nombre, ruta y comandos): una skill
  externa depende de ellos.
- `.env`, y la línea `.env` de `.gitignore`.
- `.claude/`: excluido de git en `.git/info/exclude`; `.claude/skill/` es otro repo. `.claude/guardia.json` y `.claude/copia.json`, fuera de
  git (el R2 de Zernio y las fechas no van al repo).
- Las copias con restic: nunca `forget` ni `prune`, tampoco en la de la nube; la llave de la máquina, solo la que añade (D-1016); su llave (en `~/.ssh`) no va en la copia; la tarea de cada noche (`programar`), solo con el
  OK de Kevin y desde la carpeta base (D-993). El DNS del portal se cambia con Kevin. `videos <p>` sube el tope global de archivos del
  proyecto (hace falta el plan Pro).
