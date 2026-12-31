// finanzas.js · 1.5 · Finanzas y Personal dentro de la Mesa (encargo «Mesa dentro», lotes 5 y 6: D-816 a D-822, D-826 y D-827; `sabe` e `ir`, D-912; `mas` y `nuevo`, D-976; `buscar`, D-982). Solo en el Mac
// (index.html) y solo para Kevin: el servidor tiene que decir que esta cuenta es la suya. Un empleado, ni marco ni petición.
// Se carga en async y empieza cuando la Mesa ha terminado de abrir: la Mesa nunca lo espera.
//
// Finanzas va en un marco a ventana completa, debajo de #mesa. La barra de la izquierda la pinta ella; la Mesa se aparta lo que mida
// (MESA._in.anchura.poner) y, al ir a una parte de Finanzas, se esconde sin recargarse. Las dos se hablan con postMessage, cada una con
// el origen exacto de la otra, y nunca va un dato: ni en un mensaje, ni en la dirección, ni en la consola.
//   Finanzas → Mesa  {fp: 1, que: 'lista' | 'ancho', ancho} · {que: 'delante', quien} · {que: 'nombre', texto, y} · {que: 'sin-subir', hay}
//                    {que: 'sabe', cosas}, detrás de cada «lista»: qué se le puede pedir. Vale hasta la «lista» siguiente
//                    {que: 'mas', x, y, lado}: han pulsado el + de la barra con la Mesa delante; dónde está su dibujo y cuánto mide (px de la ventana)
//                    {que: 'buscar'}: han pulsado su lupa con la Mesa delante
//   Mesa → Finanzas  {mesa: 1, que: 'delante', quien}, a cada «lista» y cuando la Mesa cambia sola quién va delante
//                    {que: 'sabe', cosas}, al recibir «lista»: qué quiere recibir la Mesa (`mas`, `buscar`) · {que: 'ir', parte: 'ingresos'}
//                    {que: 'nuevo', cosa: 'cobro' | 'gasto' | 'ingreso' | 'traspaso'}: pasa delante con esa hoja abierta
// Si Finanzas no contesta, la Mesa queda como siempre, a todo el ancho, y se intenta la próxima vez que se abra.
(function () {
  'use strict';
  const VERSION = '1.5';
  const M = window.MESA, D = document, R = D.documentElement;
  if (!M || R.hasAttribute('data-movil')) return;
  const I = () => M._in || {}, raiz = () => (I().root ? I().root() : null);
  const LOCAL = /^(127\.0\.0\.1|localhost|\[::1\])$/;

  // Con quién se habla. En una copia de pruebas servida en este ordenador, solo con el que diga `mesa-finanzas` (localStorage), que
  // también tiene que ser de aquí; sin él, con nadie.
  function origen() {
    if (!LOCAL.test(location.hostname)) return 'https://personal.uribevisuals.studio';
    try { const u = new URL(localStorage.getItem('mesa-finanzas')); return /^https?:$/.test(u.protocol) && LOCAL.test(u.hostname) ? u.origin : null; } catch (e) { return null; }
  }

  // `lista`, Finanzas ha contestado y su barra está puesta; `ancho`, el último que dijo; `delante`, quién va delante; `vc`, hay una «Vista
  // cliente» puesta; `foco`, lo que tenía el foco en la Mesa cuando se fue al marco; `sabe`, lo que Finanzas dijo que se le puede pedir
  const st = { marco: null, de: null, quien: null, lista: false, ancho: 0, delante: 'mesa', sinSubir: false, vc: false, foco: null, sabe: [] };
  const enFinanzas = () => st.lista && st.delante === 'finanzas' && !st.vc;
  const manda = o => { if (st.marco && st.marco.contentWindow) st.marco.contentWindow.postMessage({ mesa: 1, ...o }, st.de); }, di = quien => manda({ que: 'delante', quien });
  // Y al revés, qué sabe hacer esta Mesa (D-976): `mas`, su + con la Mesa delante, que pinta portada.js. Se dice detrás de cada «lista» y, si ese archivo
  // llega después, en cuanto llega: mientras no esté, el + de la barra hace lo suyo en Finanzas
  const elMas = () => { const p = M.personal && M.personal._p; return (p && p.EXT.portada && p.EXT.portada.mas) || null; };
  const elBus = () => { const p = M.personal && M.personal._p; return (p && p.EXT.buscador) || null; };   // y `buscar`, su lupa, que abre buscador.js (D-982)
  const digo = () => { if (st.lista) manda({ que: 'sabe', cosas: [...(elMas() ? ['mas'] : []), ...(elBus() ? ['buscar'] : [])] }); }, cierraLoSuyo = ya => { for (const x of [elMas(), elBus()]) if (x) x.cerrar(ya); };
  // Qué se le puede pedir a Finanzas (D-912): lo que ella dijo y, además, con su barra puesta: sin barra no puede ponerse delante. Cada vez
  // que cambia, «mesa-finanzas»: la tarjeta «Por cobrar» se abre, o deja de abrirse
  const PARTES = ['ingresos', 'nuevo'], NUEVO = ['cobro', 'gasto', 'ingreso', 'traspaso'], sabe = c => st.lista && st.ancho > 0 && !st.vc && st.sabe.includes(c);
  let dicho = '';
  const avisa = () => { const y = PARTES.filter(sabe).join(); if (y !== dicho) { dicho = y; D.dispatchEvent(new Event('mesa-finanzas')); } };

  const CSS = `#fin-marco{position:fixed;inset:0;width:100%;height:100%;border:0;visibility:hidden}
html.fin-barra #fin-marco,html.fin-delante #fin-marco{visibility:visible}
/* con Finanzas delante, nada de la Mesa a la vista ni con foco: lo suyo flota dentro de #mesa, avisos incluidos (D-303). No es «display»: perdería el desplazamiento y mediría cero */
html.fin-delante #mesa,html.fin-delante #mesa *,html.fin-delante #mesa *::before,html.fin-delante #mesa *::after{visibility:hidden!important;transition-delay:0s!important}
#mesa .fin-nombre{position:fixed;z-index:120;left:calc(var(--md-barra, 0px) + 6px);display:flex;align-items:center;height:34px;padding:0 12px;border-radius:10px;background:var(--tip);color:var(--on-ink);font-size:13.5px;font-weight:600;white-space:nowrap;pointer-events:none;transition:opacity .12s ease-out,translate .12s ease-out}
#mesa .fin-nombre.en{opacity:0;translate:-4px 0}
@media (prefers-reduced-motion:reduce){#mesa .fin-nombre.en{translate:none}}
@media print{html.fin-barra:not(.fin-delante) #fin-marco,#mesa .fin-nombre{visibility:hidden}}`;
  function estilo() { if (D.getElementById('mesa-fin-css')) return; const s = D.createElement('style'); s.id = 'mesa-fin-css'; s.textContent = CSS; D.head.append(s); }

  // ---------- el sitio de la barra ----------
  // Una sola llamada a anchura.poner por pliegue: el ancho cambia de golpe, y lo que se mueve es el dibujo, con la misma curva y los
  // mismos 200 ms que la página de Finanzas. Con márgenes opuestos, no con «transform»: así #mesa no mide otra cosa por el camino y lo
  // que va fijo a la ventana (un diálogo, un menú) no se mueve de su sitio. La sombra tapa el hueco que deja a la derecha.
  const QUIETO = window.matchMedia('(prefers-reduced-motion: reduce)');
  let anim = null, estirada = 0;
  window.addEventListener('resize', e => { if (e.isTrusted) estirada = performance.now(); });   // al estirar la ventana Finanzas no se desliza: la Mesa tampoco
  function poner() {
    if (boton || arrastra) { debe = true; return; }   // con algo cogido no se mueve nada debajo del ratón: al soltarlo
    debe = false;
    const r = raiz(), fin = enFinanzas(), barra = st.lista && !st.vc ? st.ancho : 0, A = I().anchura; if (!r || !A) return;
    const antes = r.getBoundingClientRect().left, seVe = !R.classList.contains('fin-delante') && !fin, cambia = A.barra() !== barra;
    R.classList.toggle('fin-barra', barra > 0); R.classList.toggle('fin-delante', fin);
    if (!fin && luego) { setTimeout(luego); luego = null; }
    if (!cambia) return;
    if (anim) { anim.cancel(); anim = null; }
    A.poner(barra);
    if (M.avisosUI && M.avisosUI.colocar) M.avisosUI.colocar();   // los que no oyen «resize»: el globo de un aviso, y en el editor su clic derecho y la «Vista previa»
    if (M.libre && M.libre.alAncho) M.libre.alAncho();
    const d = antes - barra;
    if (!d || !barra || !seVe || !r.animate || QUIETO.matches || performance.now() - estirada < 400) return;
    const hueco = '320px 0 0 0 var(--bg)';
    anim = r.animate([{ marginLeft: d + 'px', marginRight: -d + 'px', boxShadow: hueco }, { marginLeft: '0px', marginRight: '0px', boxShadow: hueco }], { duration: 200, easing: 'cubic-bezier(.22,1,.36,1)' });
    anim.onfinish = () => { anim = null; };
  }

  // ---------- quién va delante ----------
  const callarVideos = () => { const r = raiz(); if (r) for (const v of r.querySelectorAll('video,audio')) if (!v.paused) v.pause(); };
  D.addEventListener('play', e => { if (enFinanzas() && e.target && e.target.pause) e.target.pause(); }, true);   // el que empezaba a cargar al irse
  // Una recarga de la Mesa que no se acaba de pulsar («Usar aquí», cuando el otro aparato la suelta) espera a que vuelva: se llevaría lo que se escribe en Finanzas
  let luego = null; const alVolver = f => { if (enFinanzas()) luego = f; else f(); };
  function cambiar(quien) {
    const era = enFinanzas(); st.delante = quien; nombre('');
    if (enFinanzas()) { cierraLoSuyo(true); if (!era) callarVideos(); const a = D.activeElement; if (a !== st.marco && a !== D.body) st.foco = a; poner(); if (a !== st.marco) st.marco.focus(); }   // solo si no lo tiene ya: si no, su campo lo pierde
    else { poner(); aLaMesa(); if (era && M.nube && M.nube.buzon) M.nube.buzon().catch(() => {}); }   // lo que se haya cambiado allí entra ya (D-847)
  }

  // ---------- el foco ----------
  // Pulsar la barra se lo lleva al marco; al dejar la Mesa delante vuelve a donde estaba, y si no estaba en nada, a la página: ⌘Z y los
  // atajos son de la Mesa otra vez. Se guarda solo lo que lo tenía justo al irse.
  let ult = null, ultT = -1e9, tab = -1e9, vacia = 0;
  D.addEventListener('focusout', e => { ult = e.target; ultT = performance.now(); if (ult === st.marco && !enFinanzas()) st.foco = null; }, true);
  function alMarco() {   // el foco acaba de entrar en el marco
    if (ult && ult !== st.marco && performance.now() - ultT < 150) st.foco = ult; else if (!enFinanzas()) st.foco = null;
  }
  // El foco sale del marco en el acto; da lo que lo tenía en la Mesa antes de irse a él
  function sacar() {
    const m = st.marco, deAlli = D.activeElement === m, f = st.foco; clearTimeout(vacia); st.foco = null;
    if (D.hasFocus()) window.focus(); if (deAlli) m.blur();   // en este orden: al revés, en Safari el foco se queda en el marco. Nunca trae al frente una ventana que está detrás
    return f;
  }
  function aLaMesa() {
    const m = st.marco; clearTimeout(vacia); if (!m || (D.activeElement !== m && D.activeElement !== D.body && D.activeElement) || (D.activeElement !== m && !st.foco)) return;
    devolver(sacar());
  }
  function devolver(f) {
    const tapa = raiz() && raiz().querySelector('.lock');   // una pausa puesta mientras tanto: lo que se teclee no va a un campo tapado
    if (f && f.isConnected && f.getClientRects().length && (!tapa || tapa.contains(f))) f.focus({ preventScroll: true });
  }
  D.addEventListener('focusin', e => { if (st.marco && e.target === st.marco) alMarco(); }, true);
  window.addEventListener('blur', () => {
    soltar(); const m = st.marco; if (!m || D.activeElement !== m) return; alMarco();
    // Una zona vacía de la barra se queda el foco sin decir nada: vuelve solo. Con el tabulador no: ahí se está recorriendo la barra
    clearTimeout(vacia); if (enFinanzas() || performance.now() - tab < 400) return;
    vacia = setTimeout(() => { if (!enFinanzas() && D.activeElement === m && D.hasFocus()) aLaMesa(); }, 300);
  });
  window.addEventListener('keydown', e => {
    if (e.key === 'Tab') tab = performance.now();
    if (!enFinanzas()) return; e.stopImmediatePropagation(); if (D.activeElement !== st.marco) st.marco.focus();   // con la Mesa escondida, ninguna tecla es suya
  }, true);

  // ---------- el ratón ----------
  // Con un botón puesto en la Mesa, o algo cogido, el marco lo deja pasar: si no, se comería el soltar y el arrastre se quedaría pegado
  let boton = false, arrastra = false, debe = false;
  const pasa = () => { if (st.marco) st.marco.style.pointerEvents = boton || arrastra ? 'none' : ''; };
  function soltar() { if (!boton && !arrastra) return; boton = arrastra = false; pasa(); if (debe) setTimeout(poner); }   // detrás de quien atiende el soltar: mira dónde ha caído con el dibujo de antes
  window.addEventListener('pointerdown', e => { if (!e.button && !e.ctrlKey) { boton = true; pasa(); } }, true);
  window.addEventListener('dragstart', () => { arrastra = true; pasa(); }, true);
  window.addEventListener('pointerup', soltar, true);
  window.addEventListener('pointercancel', () => { boton = false; if (!arrastra) { boton = true; soltar(); } }, true);   // al coger algo, el navegador cancela el puntero: sigue siendo un arrastre
  for (const s of ['dragend', 'drop', 'contextmenu']) window.addEventListener(s, soltar, true);
  window.addEventListener('pointermove', e => { if ((boton || arrastra) && !e.buttons) soltar(); }, true);   // lo que se cogió desapareció, o el botón se soltó en un menú del sistema

  // ---------- el nombre al pasar por la barra plegada ----------
  // El de Finanzas quedaría debajo de la Mesa: lo pinta ella, con la forma del suyo. Es solo texto
  let nom = null;
  function nombre(texto, y) {
    const t = typeof texto === 'string' ? texto.trim().slice(0, 40) : '', r = raiz(), era = !!nom; if (nom) { nom.remove(); nom = null; }
    if (!t || !r || !st.lista || st.vc || st.delante !== 'mesa' || !Number.isFinite(y)) return;
    nom = D.createElement('div'); nom.className = 'fin-nombre' + (era ? '' : ' en'); nom.setAttribute('aria-hidden', 'true'); nom.textContent = t;
    nom.style.top = Math.max(4, Math.min(window.innerHeight - 38, Math.round(y) - 17)) + 'px'; r.append(nom);
    if (!era) { void nom.offsetWidth; nom.classList.remove('en'); }
  }

  // ---------- «Vista cliente» ----------
  // Las tres (la del tablero, la de un esporádico y la de una campaña): quien mira la pantalla no ve el menú de sus cuentas
  function vista() {
    const r = raiz(), p = M.personal && M.personal._p, s = p && p.st; if (!r) return false;
    return r.classList.contains('client') || !!(s && s.on && (s.camp ? s.campVc === s.camp : s.esp && s.espVc === s.esp));
  }
  function mirar() {
    const v = vista(); if (v === st.vc || !st.marco) return; st.vc = v; nombre('');
    if (v && st.delante === 'finanzas') st.delante = 'mesa';
    if (st.lista) di(st.delante);   // también al quitarla: con dos «atrás» seguidos Finanzas podía creer que iba ella
    poner(); if (!enFinanzas()) aLaMesa(); avisa();
  }
  const ojos = new MutationObserver(mirar);

  // ---------- lo que dice Finanzas ----------
  // ¿Pinta Finanzas su barra en este marco? No, con 760 px o menos, ni en una pantalla táctil de 500 o menos de alto: la misma regla que su `tema.js`
  const cabe = () => { const m = st.marco; return m.clientWidth > 760 && !(m.clientHeight <= 500 && window.matchMedia('(pointer: coarse)').matches); };
  const px = a => (Number.isFinite(a) ? Math.max(0, Math.min(400, Math.round(a))) : 0);
  // Quiere ponerse delante y no puede: se le contesta que sigue la Mesa. Si insiste en el acto es que tiene algo abierto y no lo suelta
  let ultNo = -1e9;
  const sigueLaMesa = () => { if (performance.now() - ultNo < 250) return false; di('mesa'); ultNo = performance.now(); return true; };
  function oir(e) {
    const m = st.marco, d = e.data; if (!m || e.source !== m.contentWindow || e.origin !== st.de || !d || d.fp !== 1) return;
    if (d.que === 'lista') {
      st.sabe = [];
      if (falta) { falta = false; clearTimeout(tl); } else oida = true; saludo = suya();
      const vuelve = st.lista; st.lista = true; st.ancho = px(d.ancho); st.sinSubir = false; nombre('');
      if (!st.ancho) st.delante = 'mesa';
      di(st.delante); digo(); if (vuelve) poner(); if (enFinanzas() || !vuelve) cambiar(st.delante);
    } else if (d.que === 'ancho') {
      // Al imprimir la página desde el menú del navegador, en Safari Finanzas se mide en la hoja, dice 0 y en el acto lo de antes: si aquí cabe su barra, no se le hace caso (D-827)
      const a = px(d.ancho); if (!a && cabe()) return; st.ancho = a; nombre('');
      if (!st.ancho && st.delante === 'finanzas') { di('mesa'); cambiar('mesa'); ultNo = performance.now(); avisa(); return; }   // sin barra no hay cómo volver: se pone la Mesa delante. Con algo abierto, Finanzas contesta que sigue ella
      poner(); if (!enFinanzas()) aLaMesa();
    } else if (d.que === 'delante' && (d.quien === 'mesa' || d.quien === 'finanzas')) {
      // «atrás» con la «Vista cliente» puesta, o en una ventana sin sitio para la barra: saldría Finanzas sin forma de volver
      if (d.quien === 'finanzas' && (st.vc || (st.lista && !st.ancho && st.delante === 'mesa')) && (sigueLaMesa() || st.vc)) return;
      cambiar(d.quien);
    } else if (d.que === 'nombre') nombre(d.texto, d.y);
    else if (d.que === 'sin-subir') st.sinSubir = d.hay === true;
    else if (d.que === 'mas') { mas(d); return; }
    else if (d.que === 'buscar') { buscar(); return; }
    else if (d.que === 'sabe') st.sabe = st.lista && Array.isArray(d.cosas) ? PARTES.filter(c => d.cosas.includes(c)) : [];
    avisa();
  }
  // El + de la barra con la Mesa delante (D-976): dice dónde está su dibujo, y portada.js pone el suyo encima, con su menú. El foco viene en el acto: si
  // no, Esc no llegaría hasta que volviera solo. `foco`, lo que lo tenía en la Mesa: al cerrar el menú vuelve ahí
  function mas(d) {
    const x = elMas(), bien = (v, a) => Number.isFinite(v) && v >= 0 && v <= a; if (!x || !st.lista || !st.ancho || st.vc || st.delante !== 'mesa') return;
    if (!bien(d.x, 400) || !bien(d.y, window.innerHeight) || !bien(d.lado, 100) || !d.lado) return;
    nombre(''); const a = D.activeElement, f = sacar() || (a && a !== st.marco && a !== D.body ? a : null); if (!x.abrir({ x: d.x, y: d.y, lado: d.lado, foco: f })) devolver(f);
  }
  // Y su lupa, igual: con la Mesa delante, busca en la Mesa. No dice nada más: ni qué se busca ni dónde está
  function buscar() {
    const x = elBus(); if (!x || !st.lista || !st.ancho || st.vc || st.delante !== 'mesa') return;
    nombre(''); const a = D.activeElement, f = sacar() || (a && a !== st.marco && a !== D.body ? a : null); if (!x.abrir({ foco: f })) devolver(f);
  }
  window.addEventListener('message', oir);

  // En Safari, lo que Finanzas guarda dentro del marco se borra al cerrarlo: si le queda algo sin subir, se pregunta antes. En una
  // recarga de la propia Mesa no se pierde nada, y no pregunta (MESA._in.recargar)
  window.addEventListener('beforeunload', e => { if (!st.marco || !st.sinSubir || I().recargando) return; e.preventDefault(); e.returnValue = ''; });

  // El marco se recarga solo (al bloquearse, con una versión nueva) y la barra se queda. Si después de cargar no dice nada, algo ha ido
  // mal: la Mesa vuelve a todo el ancho y delante. `oida`: la «lista» llegó antes que el «load» de su carga; `falta`, al revés
  // En Safari, «atrás» y «adelante» dentro del marco lanzan otro «load» sin haber cargado nada (D-826). `saludo` es el `postMessage` de la página
  // que dijo «lista»: allí es el mismo mientras no se cargue otra, y entonces no falta nada. En Chrome no cambia nunca, y ese «load» no lo lanza
  const SAFARI = 'GestureEvent' in window, suya = () => { try { return st.marco.contentWindow.postMessage; } catch (e) { return null; } };
  let oida = false, falta = false, tl = 0, ESPERA = 6000, saludo = null, safari = SAFARI;
  function cargado() { if (oida) { oida = false; return; } if (safari && st.lista && saludo && suya() === saludo) return; falta = true; clearTimeout(tl); tl = setTimeout(sinBarra, ESPERA); }
  function sinBarra() { if (!st.lista) return; st.lista = st.sinSubir = false; st.sabe = []; st.delante = 'mesa'; nombre(''); poner(); aLaMesa(); avisa(); }

  // ---------- poner el marco y quitarlo ----------
  let src = null;   // las pruebas
  function crear() {
    const r = raiz(), de = origen(); if (st.marco || !de || !r || !r.isConnected) return;
    estilo(); st.vc = vista(); st.de = de;
    const m = st.marco = D.createElement('iframe'); m.id = 'fin-marco'; m.title = 'Finanzas y Personal';
    m.allow = 'clipboard-write; web-share; publickey-credentials-get; publickey-credentials-create';   // copiar, compartir y entrar con la huella o la cara
    m.addEventListener('load', cargado); m.src = src || de + '/?dentro=1';
    r.before(m); pasa(); ojos.observe(r, { attributes: true, attributeFilter: ['class'] });
  }
  function quitar() {
    n++; clearTimeout(t); clearTimeout(tl); clearTimeout(vacia); ojos.disconnect(); const m = st.marco; if (!m) return;
    const era = D.activeElement === m; Object.assign(st, { lista: false, ancho: 0, delante: 'mesa', sinSubir: false, sabe: [] }); nombre(''); boton = arrastra = false; poner();
    m.remove(); Object.assign(st, { marco: null, de: null, quien: null, vc: false, foco: null }); oida = falta = false; saludo = null; if (era) window.focus(); avisa();
  }

  // Solo Kevin: lo dice el servidor. Sin red o sin sesión todavía no se sabe, y «no lo sé» no es «no»: se vuelve a preguntar. `no`, la
  // cuenta que no es: vale hasta que la sesión cambie, porque a la suya también le dice que no si le falta el código de los 30 días
  let n = 0, t = 0, veces = 0, abierta = false, no = null;
  const sesion = () => { const c = I().supa ? I().supa() : null, u = c && c.usuario(); return u ? u.id : null; };
  async function empezar() {
    clearTimeout(t); if (!abierta || st.marco || !origen()) return;
    const yo = ++n, W = M.web, id = sesion(); if (id && id === no) return;
    if (!W || !W.dueno) { if ((window.MESA_CARGA || {}).web !== 'fallo') t = setTimeout(empezar, 300); return; }
    oirSesion(); let r = null; try { r = await W.dueno(); } catch (e) { /* aún no se sabe */ }
    if (yo !== n || st.marco || sesion() !== id) return;
    if (r === true) { st.quien = id; crear(); } else if (r === false) no = id; else t = setTimeout(empezar, Math.min(60000, 2000 * 2 ** Math.min(5, veces++)));
  }
  window.addEventListener('online', () => { if (abierta && !st.marco) empezar(); });
  // La sesión se cierra (aquí o en otra pestaña) o cambia: el marco fuera antes de nada
  let oyendo = null;
  function oirSesion() {
    const c = I().supa ? I().supa() : null; if (!c || c === oyendo || !c.alCambiar) return; oyendo = c;
    c.alCambiar(u => { if (c !== oyendo) return; const id = u ? u.id : null; if (st.marco && id === st.quien) return; if (st.marco) quitar(); no = null; if (id) { veces = 0; clearTimeout(t); t = setTimeout(empezar); } });   // detrás de web.js, que también oye esto y olvida lo que sabía de la cuenta
  }
  const alAbrir = () => { abierta = true; setTimeout(empezar, 0); };
  if (window.MESA_ABIERTA) alAbrir(); else D.addEventListener('mesa-abierta', alAbrir, { once: true });

  if (M._in) M._in.finanzas = { version: VERSION, mirar, alVolver, sabe, ir: parte => { if (!sabe(parte)) return false; manda({ que: 'ir', parte }); return true; },
    digo, nuevo: cosa => { if (!NUEVO.includes(cosa) || !sabe('nuevo')) return false; manda({ que: 'nuevo', cosa }); return true; }, estado: () => ({ marco: !!st.marco, lista: st.lista, ancho: st.ancho, delante: st.delante, vista: st.vc, sinSubir: st.sinSubir }) };
  if (M._test) M._test.finanzas = { empezar: o => { src = (o && o.src) || null; if (o && o.espera) ESPERA = o.espera; safari = o && typeof o.safari === 'boolean' ? o.safari : SAFARI; no = null; veces = 0; abierta = true; return empezar(); }, quitar: () => { quitar(); src = null; ESPERA = 6000; safari = SAFARI; no = null; }, marco: () => st.marco, foco: () => st.foco };
  (window.MESA_CARGA = window.MESA_CARGA || {}).finanzas = 'ok';   // D-115
})();
