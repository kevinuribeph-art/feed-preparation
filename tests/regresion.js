// Batería de regresión de la Mesa: una prueba por fallo ya corregido (ver CLAUDE.md, «Probar»).
// Abre ../mesa/index.html en un iframe del mismo origen y lo maneja con window.MESA (MESA._test, MESA._in) y el estado del
// editor (MESA.libre._ed()). Tablero sintético de un cliente de prueba, fotos hechas con canvas; al final lo borra todo.
// Solo corre en 127.0.0.1 / localhost: en otro sitio (la web publicada) iría sobre los datos reales de ese navegador.
// ?solo=M3,E2 pasa solo esas pruebas; ?auto la lanza al cargar. window.RESULTADO guarda el último resultado.
// De una orden y repartida en varias ventanas: node tools/bateria.mjs (D-897), que lee window.PRUEBAS.
//
// Las pruebas están en tests/regresion/, un archivo por zona (D-902). Este solo los carga, uno detrás de otro y en el orden del
// índice, que es el orden en que pasan. Son archivos clásicos: lo que uno declara lo ven los siguientes, y ningún nombre de primer nivel se repite.
//   · Dónde está una prueba: grep -n "('MV31'" tests/regresion/*.js (si sale también con `rehacer`, la que corre es esa)
//   · Una prueba nueva: en el archivo de su zona, con su prefijo y detrás de las suyas. Un archivo nuevo: con su línea en el
//     índice (99-pasar.js, siempre el último), y dentro la primera y la última línea de cualquiera de los otros.
//   · Un archivo que falta, que no llega a su última línea o que repite una prueba: la batería no empieza y dice cuál. Un archivo
//     de la carpeta que no está en el índice no lo puede ver una página: lo ve node tools/bateria.mjs, en cada pasada.
(() => {
  'use strict';
  const LOCAL = ['127.0.0.1', 'localhost', '[::1]', '::1'];
  if (!LOCAL.includes(location.hostname)) {
    document.querySelector('main').innerHTML = '<p class="no"><b>Esta batería solo corre en 127.0.0.1 o localhost</b>, sobre una copia de la mesa. '
      + 'Aquí trabajaría con los datos reales de este navegador. Ver CLAUDE.md, «Probar».</p>';
    return;
  }

  // Una línea por archivo, en su orden; la lee también tools/bateria.mjs, así que cada una se queda con esta forma.
  // ---- índice ----
  const INDICE = [
    '01-herramientas.js',                       // lo común a todas: el tablero de prueba, las esperas, las fotos inventadas
    '02-mesa-e-historias.js',                   // el tablero, sus huecos y sus fotos; las historias
    '03-editor.js',                             // la portada en un hueco y el editor de diapositivas
    '04-carpetas-descargar-y-pasos.js',         // las carpetas de la bandeja, descargar fotos y la barra de pasos del mes
    '05-calendario-disenador-y-auditoria.js',   // el calendario en hoy, el diseñador, los plegados, la bandeja y la auditoría
    '06-rendimiento-ubicaciones-y-tema.js',     // rendimiento y memoria, preguntas 1/2, marcas de la bandeja, ubicaciones, etiquetas y el tema oscuro
    '07-interfaz.js',                           // ajustes de interfaz, el calendario de una publicación y los paneles plegables
    '08-aspecto-y-pagina-personal.js',          // la revisión estética y la página personal: tareas, preguntas y foto de perfil
    '09-campanas-y-notas.js',                   // las campañas, la hora de una tarea y las notas hechas
    '10-escritura-y-sesiones.js',               // la escritura rápida, los detalles y las sesiones
    '11-tareas-avisos-y-arrastrar.js',          // Tareas, «Avisos» y arrastrar en los calendarios
    '12-cobros-e-informe.js',                   // los cobros, el porqué del mes y «Cómo fue»
    '13-exportar-y-web-del-cliente.js',         // «Exportar todo», el diario de cambios y «Web del cliente»
    '14-nube-entrada-y-seguridad.js',           // la nube, la entrada, la CSP, las fotos rotas y lo propio de WebKit
    '15-iphone-a.js',                           // la Mesa en el iPhone, primera parte
    '16-iphone-b.js',                           // la Mesa en el iPhone, segunda parte
    '17-menus-clientes-y-preguntas.js',         // los clics derechos, los clientes de solo contenido, las reuniones y sus preguntas
    '18-acuerdos-iva-y-paquetes.js',            // los acuerdos, el IVA, los paquetes y «Tu plan»
    '19-feed-continuo.js',                      // el feed seguido de todos los meses
    '20-sin-notion-y-esporadicos.js',           // sin Notion, los esporádicos y cambiar el tipo de una publicación
    '21-tareas-web-e-iphone.js',                // las hechas de hoy, el nombre del mes, la web del cliente al día y retoques del iPhone
    '22-iphone-sesiones-y-avisos.js',           // arreglos rápidos, sesiones y avisos en el iPhone, y programar desde el servidor
    '23-iphone-deslizar.js',                    // deslizar las filas en el iPhone
    '24-planos-ajustes-y-facturas.js',          // los planos, «Ajustes» del iPhone, subir fotos iguales y las facturas solas
    '25-varias-ventanas.js',                    // la ventana que solo mira, varias ventanas y otros aparatos
    '26-del-cliente-pagos-y-tareas.js',         // «Ver» un aviso, «Del cliente», el pago de un mes y la barra de Tareas
    '27-varios-dias-y-video.js',                // la ventana del día, lo de varios días y el vídeo de un reel
    '28-video-registro-y-barras.js',            // las subidas de vídeo, «Por qué», «Pagos» y las barras de varios días
    '29-estados-avisos-y-portal.js',            // los estados de un cliente, los avisos por casillas y la web en el móvil
    '30-ensayo-portal-y-arreglos.js',           // ensayar en la web del cliente y los arreglos de la revisión completa
    '31-efectivo-y-estilo-c.js',                // los cobros en efectivo, el estilo C y la hoja «Estado»
    '32-clientes-y-tareas.js',                  // las filas de clientes y tareas
    '33-ruedas-y-mesa-dentro.js',               // las ruedas del iPhone y Finanzas dentro de la Mesa
    '34-sin-frontera-a.js',                     // tareas y cobros desde las dos apps, primera parte
    '35-sin-frontera-b.js',                     // segunda parte, lo que no se pierde, el calendario en Safari y copiar el caption
    '36-inicio-mesa.js',                        // la fecha y las cuatro tarjetas de arriba del inicio
    '37-varios-aparatos.js',                    // varios aparatos a la vez: el motor de cambios
    '38-animaciones.js',                        // lo que se mueve al cambiar algo
    '39-fotos-en-safari.js',                    // las fotos que se vuelven a guardar
    '99-pasar.js',                              // el botón, `?auto` y `?solo=`: siempre el último
  ];
  // ---- /índice ----

  const hechos = new Set(), repetidas = [], porque = new Map();
  const nombre = u => String(u || '').split(/[?#]/)[0].split('/').pop();
  window.BATERIA = {
    llega: () => {
      const a = nombre(document.currentScript && document.currentScript.src);
      hechos.add(a);
      if (a === INDICE[INDICE.length - 1]) removeEventListener('error', alFallar, true);   // empiezan las pruebas: sus errores no son de cargar
    },
    repetida: id => { repetidas.push(id); },
    // por qué no se puede pasar, o '' si está todo
    quejas() {
      const faltan = INDICE.filter(a => !hechos.has(a) || porque.has(a)), unas = v => v.slice(0, 3).join(' · ') + (v.length > 3 ? ` · y ${v.length - 3} más` : '');
      return [faltan.length && `archivos que faltan o no cargan enteros: ${unas(faltan.map(a => a + (porque.has(a) ? ` (${porque.get(a)})` : '')))}`,
        repetidas.length && `pruebas repetidas: ${unas(repetidas)}`].filter(Boolean).join('; ');
    },
  };
  const alFallar = e => {                              // por qué no carga entero, aunque falle después de su última línea
    const a = nombre(e.target && e.target.src || e.filename);
    if (INDICE.includes(a) && !porque.has(a)) porque.set(a, e.message ? `${e.message}, línea ${e.lineno}` : 'no está');
  };
  addEventListener('error', alFallar, true);
  addEventListener('load', () => {
    const error = BATERIA.quejas();
    if (!error) return;
    document.getElementById('go').disabled = true;
    document.getElementById('resumen').textContent = 'No se pudo pasar la batería: ' + error;
    window.RESULTADO = { ok: false, version: null, pasan: 0, fallan: 0, pruebas: [], error };
  });
  for (const a of INDICE) document.write(`<script src="regresion/${a}"></` + 'script>');
})();
