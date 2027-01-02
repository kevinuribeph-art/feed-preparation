// web.js · Enviar a la web del cliente (D-241, lote 2 del portal). Mesa ≥ 4.32 (1.1: la sesión, la misma instancia de Supa que la nube, D-253).
// Desde el tablero abierto, Kevin envía al servidor un paquete por cliente y mes con lo que ve el cliente en su portal, ya
// filtrado aquí (lección 81): nunca la Nota, el contexto, los captions sin elegir, nombres de archivo, ids de Notion ni nada
// de otros clientes. La sesión de Kevin la lleva `portal/supa.js`; las aprobaciones y comentarios se leen en el lote 4.
(function webBoot() {
  'use strict';
  const M = window.MESA = window.MESA || {};
  const VERSION = '1.33';   // 1.33: the send fills its pill with what has gone up and ends in a tick (D-1112). 1.32: a post approved from «Esperando al cliente» shows approved in its web at once; what the client wrote and whether it could be read (D-923, D-925 to D-927). 1.31: a task of several clients goes to the web of each sporadic one, without the others' names (D-834). 1.30: dueno(), whether this account is Kevin's (D-816). 1.28: without an invoice's PDF in this browser, «Enviar» stops and says which (D-691); 1.27: what Kevin writes to the client passes the rule of other clients' names before it goes (mensajeMal; D-623); 1.26: a reel's video goes with its post, in every row (null if none, or once its month is no longer kept); it enters the approved version as a photo, only when the reel has one, so the others keep their print (D-602). 1.25: a sporadic client's task of several days sends its last day, `fin`, only when it has one; every row sent carries it (null if none) (D-593). 1.24: «Del cliente» only with something to read, else the line «Escribir al cliente» in its place, also in a sporadic client's session sheet; `caja` in conversacion() for the iPhone (D-574); a collab names its partner (sinOtros, D-575). 1.23: a window that loses the turn sends at once the eye's change still waiting (ojoYa); in a window that looks, «Esta pestaña está en pausa…» of the eye and of «Enviar» goes to its one notice, «Esta ventana solo mira…» with «Usar aquí» (X.avisoTurno; varias ventanas, lot 4, D-559). 1.22: a window that only looks («mira», D-556) asks the server nothing and writes no «read» nor pending (1.21 went in the ?v= only). 1.20: a cobro puntual that names another client, told by its concept (D-526). 1.19: one Zernio said failed goes to its web as «aprobada», by itself (D-473). 1.18: a session eliminated goes from its web at once, only it, its print up to date where its month was (quitarSesion, enSuWeb; D-460). 1.17: each session with its kind and its end's time (sesiones.tipo, D-429). 1.16: every board of the client counted by one function, by month, one «Enviar todo», the client's part once, a month never sent apart (D-418); Programada → Publicada at its time doesn't count and a state by hand goes by itself (D-419); the eye's notice with «Deshacer» and its lone send (D-420). 1.15: the summary of «Cómo fue» goes without the month in its posts' names (D-415). 1.14: a session's questions checked for other clients' names, its content's size said before sending (D-383); a note «Hecha» doesn't go (D-385). 1.13: a sporadic client's web: its sessions with what it sees, its tasks and notes, its photos, its conversation (D-378)   // 1.12: «Tu plan»: each month's price without IVA, its IVA, what it doesn't include and its conditions (D-376). 1.11: its web in the indicator beside «Calendario»: a row per post whose content changes and «El orden del feed» in one line, «Entrar», «Salir» or «Reintentar»; the client's comments and a change of theirs not applied stay until the post is opened; the print of the rest in «enviados» (D-372). 1.10: «Web al día» / «Web: N cambios» abre la lista de lo que el cliente verá distinto, con «Enviar»; lo enviado se apunta campo a campo y, lo de antes, se toma del servidor (D-355). 1.9: what was read of each month of the open client is kept while the active month changes (feed continuo, D-317); an older board's pinned posts go by their date (D-327). 1.8: un cliente de solo contenido se envía por cliente, desde su página: todas sus sesiones y su huella por cliente (D-312). 1.7: el acuerdo de hoy de cuándo a cuándo, si se renueva, su paquete y lo que incluye (D-308). 1.6: el enlace de métricas (D-294); el acuerdo, el tramo de cada factura, la reunión con el ojo abierto y las entregas de un cliente de solo contenido (D-297); M.web.hilo, lo ya leído de una publicación para su ventana en la «Vista cliente» (D-295). 1.5: la cuota solo si paga cada mes y cada factura por su primer mes (D-288); una reunión no se envía (D-291). 1.4: en el iPhone (D-267) no arranca solo; conversacion(B), contestar(B, slot, texto) y leido(pid, hora) para su cara, nunca estadoWeb ni lecturas (R2); «desde el escritorio». 1.3: con la entrada de la Mesa (D-262) no hay código por correo aquí: sin sesión, la Mesa vuelve a su entrada
  const I = () => M._in;
  if (M.web && M.web._off) { try { M.web._off(); } catch (e) { /* una versión anterior ya no está */ } }
  const OFF = [];
  const SES_TIPOS = ['foto', 'video', 'fotovideo', 'libre', 'reunion'];   // a session's kinds its web knows (sesiones.tipo, D-429)
  const MOVIL = document.documentElement.hasAttribute('data-movil');   // the iPhone (D-267): it reads and replies, nothing else
  const on = (t, ty, f, o) => { t.addEventListener(ty, f, o); OFF.push(() => t.removeEventListener(ty, f, o)); };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = (m, o) => I().toast(m, o);
  const lsG = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const lsS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };

  // ---------- El proyecto y la sesión ----------
  // La misma instancia de Supa que la nube (D-253): la da mesa.js (`MESA._in.supa`), con el proyecto real fuera de este Mac y, en
  // una copia de pruebas servida aquí (127.0.0.1), el de `localStorage['mesa-web-proyecto']`, nunca el real.
  let SB = null;
  function sb() {
    const c = I() && I().supa ? I().supa() : null;
    if (c !== SB) {
      SB = c;
      if (SB) SB.alCambiar(u => { if (SB !== c) return; st.dueno = null; olvidar(); SOLAS.clear(); SOLA_MAL.clear(); conv.clear(); RESP.clear(); PIDIO.clear(); if (!u) { MOTIVO.clear(); MIRADO.clear(); LEIDO.at = 0; LEIDO.mal = 'sesion'; } else if (LEIDO.mal === 'sesion') LEIDO.mal = ''; HECHAS.clear(); if (MOVIL) return; if (I() && I().render) I().render(); if (!u && M.personal && M.personal.abierta && M.personal.abierta()) M.personal.render(); pedirRepaso(); });   // on the iPhone a session that changes only empties what was read
    }
    return SB;
  }

  // ---------- Lo que ve el cliente, publicación a publicación ----------
  const TIPO = { 'Foto': 'foto', 'Carrusel': 'carrusel', 'Reel': 'reel', 'Collab Reel': 'collab_reel', 'Trial Reel': 'trial_reel' };
  const ESTADO = { empezar: 'preparando', captions: 'preparando', aprobar: 'por_aprobar', noaprobado: 'cambios', aprobado: 'aprobada', programado: 'programada', publicado: 'publicada' };
  const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  const sha = async t => hex(await crypto.subtle.digest('SHA-256', typeof t === 'string' ? new TextEncoder().encode(t) : t));
  const PID = new Map();
  const pidDe = async (cli, id) => { const k = cli + '|' + id; if (!PID.has(k)) PID.set(k, (await sha(k)).slice(0, 16)); return PID.get(k); };
  const mesNatural = iso => { const d = I().localDay(iso); return d ? d.slice(0, 7) : null; };

  // Una publicación tal como la ve el cliente, sin imágenes (las imágenes se sacan al enviar). `version` es la huella de su
  // contenido: tipo, nombre, fecha, caption elegido, fotos y recortes. Una aprobación vale para una versión (D-241).
  async function fila(s, B, orden) {
    const X = I(), vivo = X.vivo(s), dia = X.localDay(s.date), sinHora = !!(dia && X.dOnly(s.date));
    const fecha = !dia ? null : sinHora ? X.madridISO(dia, '00:00') : new Date(X.ts(s.date)).toISOString();
    const caption = X.capFinal(s) || '';
    const nombre = X.shortLabel(s.name, s.type) || s.type;
    const V = X.video, vr = V && X.isReel(s.type) && V.ref(s.video) ? s.video.ruta : null;   // a reel's video, as a photo (D-602): only when it has one, so the others keep their print; its month passing changes nothing
    const fotos = [X.publishList(s), X.cropSig(s, B)], contenido = [TIPO[s.type] || 'foto', nombre, fecha, sinHora, caption, ...fotos, ...(vr ? [vr] : [])];
    return {
      s, pid: await pidDe(B.client, s.id), version: await sha(JSON.stringify(contenido)), firmaFotos: await sha(JSON.stringify(fotos)),
      firma: X.webFirma ? X.webFirma(s, B) : null,   // lo enviado, campo a campo, para la marca de cambios (D-355)
      fallo: vivo && estWeb(X, s, B) === 'aprobada' && ESTADO[X.estadoDe(s, B)] !== 'aprobada',   // D-473: what Zernio said failed
      fila: { cliente_id: B.client, mes: mesNatural(s.date) || B.month, orden: vivo ? orden : 999, tipo: TIPO[s.type] || 'foto', nombre: nombre.slice(0, 80),
        fecha, sin_hora: sinHora, caption: caption.slice(0, 2200), estado: vivo ? estWeb(X, s, B) : 'preparando', visible: vivo,
        video: V ? V.fila(V.de(s, B)) : null },   // every row with it (PostgREST: the same keys in all); null once its month is no longer kept (D-597)
    };
  }
  // El orden del feed: las fijadas primero, después las vivas por fecha (como la cuadrícula, D-152). Las fijadas solo valen en el
  // tablero más nuevo del cliente; las de un tablero anterior van por su fecha, como en el feed seguido (D-321, D-327).
  function ordenFeed(B) {
    const X = I(), pins = X.fijadasFeed ? X.fijadasFeed(B) : (B.pins || []).filter(id => B.slots.some(x => x.id === id && X.vivo(x)));
    return [...pins.map(id => B.slots.find(x => x.id === id)), ...B.slots.filter(x => !pins.includes(x.id) && X.vivo(x))];
  }
  const mesesT = B => B.contenido ? [] : [...new Set([...(B.slots || []).map(s => mesNatural(s.date) || B.month), ...(I().boardMonths ? I().boardMonths(B) || [] : [])].filter(Boolean))].sort();
  async function filas(B) {
    const orden = ordenFeed(B), out = [];
    for (const s of B.slots) out.push(await fila(s, B, Math.max(0, orden.indexOf(s))));
    return out;
  }

  // ---------- Imágenes: recortadas como en el feed, a 1440 y a 480 px, nombradas por su huella ----------
  async function lienzoA(blob, rect, w, h, lado, kMax = 1) {   // kMax: a working copy's real pixels per px of the original (lot 4): never enlarged
    const r = rect || { x: 0, y: 0, w, h };
    const k = Math.min(1, kMax, lado / Math.max(r.w, r.h));
    const bmp = await createImageBitmap(blob, { resizeWidth: Math.max(1, Math.round(w * k)), resizeHeight: Math.max(1, Math.round(h * k)), resizeQuality: 'high' });
    const cw = Math.max(1, Math.round(r.w * k)), ch = Math.max(1, Math.round(r.h * k));
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    cv.getContext('2d').drawImage(bmp, Math.round(r.x * k), Math.round(r.y * k), cw, ch, 0, 0, cw, ch);
    if (bmp.close) bmp.close();
    const out = await new Promise((res, rej) => cv.toBlob(b => b ? res(b) : rej(new Error('no se pudo dibujar la imagen')), 'image/jpeg', 0.86));
    cv.width = cv.height = 0;
    return { blob: out, w: cw, h: ch };
  }
  async function imagenesDe(s, B) {
    const X = I(), out = [];
    await X.loadThumbs(X.publishList(s));
    for (const fid of X.publishList(s)) {
      const f = M.files[fid]; if (!f) throw new Error(`falta una foto de «${X.shortLabel(s.name, s.type)}» en esta Mesa`);
      const blob = await X.getBlob(fid), rect = f.design ? null : X.postRect(fid, s, B);
      const g = await lienzoA(blob, rect, f.w, f.h, 1440, f.copia && f.copia.w ? f.copia.w / f.w : 1), m = await lienzoA(g.blob, null, g.w, g.h, 480);
      const h = await sha(await g.blob.arrayBuffer());
      out.push({ ruta: `${B.client}/${h}.jpg`, mini: `${B.client}/${h}-m.jpg`, an: g.w, al: g.h, _g: g.blob, _m: m.blob });
    }
    return out;
  }

  // ---------- Lo que se envía: el tablero abierto o la página de un cliente de solo contenido ----------
  // Un cliente de solo contenido no tiene meses (D-312): lo suyo va por cliente, como un tablero sin publicaciones con su propia
  // clave (su huella y lo que se quita, por cliente). Es siempre el mismo objeto mientras su página está abierta.
  const PAG = new Map();
  // a page without months (D-312, D-378): always the same object for a client; a sporadic one has its own key (passed to «Solo
  // contenido», the same id is another page)
  const pagina = (cli, esp) => { const k = (esp ? 'esp:' : '') + cli; if (!PAG.has(k)) PAG.set(k, { key: 'cliente:' + cli, client: cli, slots: [], pins: [], contenido: true, ...(esp ? { esporadico: true } : {}) }); return PAG.get(k); };
  function tablero() {
    const X = I(); if (!X) return null;
    // a sporadic client's page (D-378): its sessions, its tasks and notes it sees and its payments, before the board behind it
    const ep = M.personal && M.personal._p && M.personal._p.espWeb ? M.personal._p.espWeb() : null;
    if (ep) return pagina(ep, true);
    if (X.S) return X.S;
    const cli = X.contCli ? X.contCli() : null; if (!cli) return null;
    return pagina(cli, false);
  }

  // ---------- El paquete del tablero abierto ----------
  // { cliente, publicaciones, sesiones, meses, pagos, problemas }. Sin imágenes; `enviar` las saca de lo que cambió.
  // La cuenta de la agencia no es «otro cliente»: sus créditos (@uribe.visuals) pueden salir en un caption (lección 84).
  const AGENCIA = ['uribe'];
  // what of these texts names another client (D-243, D-379); a collab's partner may be named (D-575): each text says where it is
  // ({pub: id}, {mes: 'AAAA-MM'}) and, only if something is refused, its partners are read (socios) and it is looked at again. A
  // reading that fails gives none: it refuses, as before
  async function sinOtros(cli, textos, esporadicos, yo0, conSocios) {
    const X = I(), mira = soc => { const l = []; l.quien = []; X.mesOtros(cli, textos.map(([d, t, k]) => [d, t, soc && k ? (k.pub ? soc.pub.get(k.pub) : soc.mes.get(k.mes)) || null : null]), (m, q) => { l.push(m); l.quien.push(q || null); }, esporadicos, AGENCIA.filter(a => a !== cli), yo0); return l; };   // quien: who each one names
    const l = mira(null); if (!l.length || !conSocios || !X.socios) return l;
    const soc = await X.socios(cli).catch(() => null);
    if (!soc) l.sinLeer = true;   // its partners couldn't be read: stopped as before, but it isn't known that it names another
    return soc ? mira(soc) : l;
  }
  // what Kevin writes to the client (D-623): the same rule as what goes to its web (D-379, D-575), before it goes. '' when it may
  // go, else why not. pub: the post the conversation is about (a collab's partner may be named there); a sporadic is read from its
  // record (it isn't in CL; never a partner). A reading that fails isn't a verdict: it doesn't go and it says so (M7-6)
  async function mensajeMal(cli, texto, pub = null) {
    if (AGENCIA.includes(cli)) return '';
    try {   // never throws: a check that fails stops the message and says so (its button doesn't stay off without a why)
      const tareas = await I().idbAll('tareas');
      const E = (tareas || []).find(t => t && t.id === cli && t.tipo === 'esporadico' && !t.pasado);
      const esps = (tareas || []).filter(t => t && t.tipo === 'esporadico' && !t.pasado && t.txt && t.id !== cli).map(t => String(t.txt));
      const l = await sinOtros(cli, [['No se envió', texto, pub && !E ? { pub } : null]], esps, E ? { id: cli, name: E.txt } : null, !!pub && !E);
      if (!l.length) return '';
      const q = l.quien && l.quien[0], quien = q ? `«${q.c}»${q.x ? ` (por «${q.x}»)` : ''}` : '';   // a message's own why, short (the web's stays as it is)
      const por = quien ? `No se envió: nombras a ${quien}, otro cliente.` : l[0] + '.';
      return l.sinLeer && !(q && !q.id) ? `${por} Si es su socio en esta colaboración, no se pudo comprobar: inténtalo otra vez.` : `${por} Escríbelo sin su nombre.`;   // a sporadic is never a partner   // without its partners read, the name's why first: it may not be a collab
    } catch (e) { try { console.warn('[web] mensajeMal:', e); } catch (e2) { /* */ } return 'No se pudo comprobar lo que escribes: inténtalo otra vez.'; }
  }
  // the summary of «Cómo fue» as the client sees it: its posts' names without their month (D-415); the same object if none has it
  const sinMesRes = (res, mes) => { const X = I(), f = mes >= '2027-01' ? X.sinMesMano : X.sinMes, q = f ? p => (p && typeof p.nombre === 'string' ? f(p.nombre) : p && p.nombre) : null;   // one by hand too, from 2027
    return q && Array.isArray(res.posts) && res.posts.some(p => q(p) !== (p && p.nombre)) ? { ...res, posts: res.posts.map(p => (q(p) !== p.nombre ? { ...p, nombre: q(p) } : p)) } : res; };
  // ctx (D-418, D-420): { tareas } read once for several boards (or as they were before an eye changed), { sinPubs } without the
  // posts' rows when only what isn't a post is counted
  async function paquete(B0, ctx = {}) {
    const X = I(), B = B0 || tablero();
    if (!B) return { error: 'sin tablero abierto' };
    const cli = B.client, tareas0 = B.esporadico ? ctx.tareas || await X.idbAll('tareas') : null;
    const E = B.esporadico ? (tareas0 || []).find(t => t && t.id === cli && t.tipo === 'esporadico' && !t.pasado) : null;   // D-378
    if (B.esporadico && !E) return { error: 'este esporádico ya no está' };
    if (E && !(M.sesiones && M.sesiones.paraCliente)) return { error: 'no se cargó sesiones.js: recarga la página' };
    const c = E ? { id: cli, name: E.txt } : X.CL.find(x => x.id === cli) || {};
    const pubs = B.contenido || ctx.sinPubs ? [] : await filas(B);
    const meses = mesesT(B);
    const previo = meses.length ? X.addMonths(meses[0], -1) : null;
    const tareas = tareas0 || ctx.tareas || await X.idbAll('tareas');   // si falla, no se envía (una lectura fallida no es «sin sesiones»: lección 94)
    // una reunión con el ojo abierto va como «reunion» (D-297); con el ojo tachado, nada (como cualquier sesión)
    const ses = tareas.filter(t => t.tipo === 'sesion' && !(t.sesion && t.sesion.visible === false) && /^\d{4}-\d{2}-\d{2}$/.test(t.fecha || '')
      && (Array.isArray(t.clientes) ? t.clientes : t.cliente ? [t.cliente] : []).includes(cli) && (B.contenido || meses.includes(t.fecha.slice(0, 7))))   // de solo contenido, todas las suyas (D-312)
      .map(t => {
        const fin = t.fin && /^\d{4}-\d{2}-\d{2}$/.test(t.fin.fecha || '') && t.fin.fecha >= t.fecha ? t.fin.fecha : null;
        const inicio = X.madridISO(t.fecha, /^\d\d:\d\d$/.test(t.hora || '') ? t.hora : '00:00');
        // its end with its time (D-429): what its «Vista cliente» says («10:00 – 14:00»); without a time, 23:59 of that day, as
        // until the 4.72 (the portal reads 23:59 as a day without a time); an end before its start never goes (the server refuses it)
        let finIso = fin ? X.madridISO(fin, /^\d\d:\d\d$/.test(t.fin.hora || '') ? t.fin.hora : '23:59') : null;
        if (finIso && Date.parse(finIso) < Date.parse(inicio)) finIso = X.madridISO(fin, '23:59');
        const clase = t.sesion && t.sesion.clase;
        return { cliente_id: cli, id: String(t.id).slice(0, 60), mes: t.fecha.slice(0, 7), nombre: String(t.txt || (clase === 'reunion' ? 'Reunión' : 'Sesión')).slice(0, 80),
          inicio, fin: finIso, sin_hora: !/^\d\d:\d\d$/.test(t.hora || ''),
          clase: clase === 'reunion' ? 'reunion' : 'sesion', tipo: SES_TIPOS.includes(clase) ? clase : null,   // its kind, for its web to say it (D-429)
          // a sporadic client sees what each session has with the eye open (D-378); the photos, by their id until it's sent
          ...(E ? (v => ({ contenido: v ? v.contenido : [], _fotos: v ? v.fotos : [] }))(M.sesiones.paraCliente(t)) : {}) };
      });
    const mesesInfo = [];
    for (const m of [previo, ...meses].filter(Boolean)) {
      const r = M.informe && M.informe.ver ? await M.informe.ver(cli, m) : null;
      if (r && !r.error && (r.porque || r.resumen)) mesesInfo.push({ cliente_id: cli, mes: m, porque: r.porque || null, resumen: r.resumen ? sinMesRes(r.resumen, m) : null });
    }
    if (X.cob && X.cob.leer) await X.cob.leer();
    if (X.cob && X.cob.mal && X.cob.mal()) return { error: 'no se pudieron leer las facturas o los acuerdos: recarga la página' };   // nunca «sin acuerdo» por una lectura fallida (lección 94)
    // ctx.hoy, ctx.sin: its card as it was on the day of a send, without the invoices the Mesa made alone its web doesn't have
    // yet (D-534); its payments, as today
    const cob = X.cob, H = X.hoy(), Hc = ctx.hoy || H, sin = ctx.sin || null, vivos = cob ? cob.vivos(cli).filter(r => !(sin && sin.has(r.id))) : [];
    // solo lo que enseña «Tus pagos»: pendientes, retrasados y cobrados; nunca un borrador sin emitir (D-237)
    const pagos = vivos.filter(r => +r.importe >= 0 && ['pendiente', 'retrasada', 'cobrada'].includes(cob.estado(r, H).k)).map(r => ({ cliente_id: cli, id: String(r.id).slice(0, 80), periodo: /^\d{4}-\d{2}$/.test(r.periodo || '') ? r.periodo : null,
      concepto: r.concepto ? String(r.concepto).slice(0, 120) : null, importe_cent: Math.round((+r.importe || 0) * 100), factura: r.factura ? String(r.factura).slice(0, 40) : null,
      emitida: r.emitida || null, vence: r.vence || null, cobrada: r.cobrada || null, _pdf: r.pdf || null,
      hasta: /^\d{4}-\d{2}$/.test(r.periodo || '') && cob.hasta && cob.hasta(r) !== r.periodo ? cob.hasta(r) : null }));   // el tramo que cubre (D-297)
    // el acuerdo como lo ve el cliente (D-297): cada cuánto paga, cuánto en cada pago y el tramo que cubre hoy; la cuota, como
    // siempre, solo si paga cada mes (un portal viejo la lee «al mes»); la fecha de renegociar, nunca
    const q = cob && !E ? cob.cuota(c, Hc.slice(0, 7)) : null, prox = cob && q ? cob.proxima(cli, Hc, sin) : null, mensual = q && (q.pago || 'mensual') === 'mensual';   // the agreement of today (D-305)
    const tr = q && cob.tramo ? cob.tramo(q, Hc.slice(0, 7)) : null, rg = q && cob.rango ? cob.rango(q, Hc.slice(0, 7)) : null;
    const cliente = { id: cli, nombre: String(c.name || cli).slice(0, 80), handle: c.handle ? String(c.handle).replace(/^@/, '').slice(0, 40) : null,
      cuota_cent: mensual ? Math.round(q.importe * 100) : null, proxima_emision: prox && prox.emitida ? prox.emitida : null,
      servicio: X.servicio ? X.servicio(c) : 'redes', pago: q ? q.pago || 'mensual' : null, pago_cent: q ? Math.round(q.importe * 100) : null,
      cubre_de: tr ? tr.de : null, cubre_hasta: tr ? tr.hasta : null,
      // el acuerdo de hoy de cuándo a cuándo (sin fin, sin «hasta»), si un pago por tramos se renueva, y su paquete con lo que
      // incluye (D-307, D-308); nunca la fecha de renegociar
      acuerdo_de: rg ? rg.de : null, acuerdo_hasta: rg && rg.hasta ? rg.hasta : null, acuerdo_renueva: q ? !!(q.renueva && !q.cubreHasta && (q.pago || 'mensual') !== 'unico') : null,
      paquete: q && q.paquete && q.paquete.nombre ? String(q.paquete.nombre).slice(0, 60) : null, incluye: q && q.paquete && q.paquete.incluye && q.paquete.incluye.length ? q.paquete.incluye.slice(0, 20).map(x => String(x).slice(0, 80)) : null,
      // «Tu plan» (D-376): what it costs each month without IVA and its IVA (only an agreement separated, D-374), and what it
      // doesn't include and its conditions (D-375)
      ...planWeb(q, cob),
      metricas: c.metricas && X.metricasOk && X.metricasOk(c.metricas) && /^https:\/\//.test(c.metricas) ? c.metricas : null, _foto: c.foto || null };   // «Ver más en Zernio» (D-294)
    if (E) Object.assign(cliente, { handle: null, servicio: 'sesiones', metricas: null, _foto: null });   // a sporadic client: its sessions (D-378)
    // its tasks and notes with the eye open (D-378): their text, a task's day and if it's done; nothing else of them. A task of several
    // days (D-593): its last day, `fin`, only when it has one (a row without it is the same as before: its print doesn't change); when
    // sent, every row carries `fin` (null if none), as the server asks the same keys in each row (conFin)
    const tareasNotas = !E ? null : tareas.filter(t => t && (t.tipo === 'tarea' || (t.tipo === 'nota' && !t.hecha)) && X.deQuien.clientes(t).includes(cli) && t.visible === true && String(t.txt || '').trim())   // a note «Hecha» doesn't go (D-385)
      .sort((a, b) => (a.tipo === b.tipo ? 0 : a.tipo === 'tarea' ? -1 : 1) || String(a.fecha || '9999').localeCompare(String(b.fecha || '9999')) || String(a.creada || '').localeCompare(String(b.creada || '')) || String(a.id).localeCompare(String(b.id)))
      .map((t, i) => ({ cliente_id: cli, id: String(t.id).slice(0, 60), tipo: t.tipo, texto: String(t.txt).slice(0, 4000), fecha: t.tipo === 'tarea' && /^\d{4}-\d{2}-\d{2}$/.test(t.fecha || '') ? t.fecha : null, ...(finDe(t) ? { fin: finDe(t) } : {}), hecha: !!t.hecha, orden: i }));
    // Las entregas de un cliente de solo contenido (D-297), todas las suyas (son pocas): qué, cuánto, su fecha y, solo entregada,
    // su enlace. Leídas del almacén: una lectura fallida no es «sin entregas» (lección 94), no se envía.
    const contenido = cliente.servicio === 'contenido';
    const entregas = !contenido ? [] : ((await X.idbAll('entregas')) || []).filter(r => r && !r.borrado && r.cliente === cli && /^\d{4}-\d{2}-\d{2}$/.test(r.fecha || '') && String(r.que || '').trim() && /^[A-Za-z0-9_.-]{1,60}$/.test(String(r.id)))
      .map(r => ({ cliente_id: cli, id: String(r.id), fecha: r.fecha, que: String(r.que).trim().slice(0, 200), cuanto: String(r.cuanto || '').trim() ? String(r.cuanto).trim().slice(0, 120) : null,
        enlace: /^\d{4}-\d{2}-\d{2}$/.test(r.entregada || '') && /^https:\/\/\S+$/.test(r.enlace || '') && r.enlace.length <= 1000 ? r.enlace : null, entregada: /^\d{4}-\d{2}-\d{2}$/.test(r.entregada || '') ? r.entregada : null }))
      .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id.localeCompare(b.id));
    // Ningún texto que va a la web nombra a otro cliente (lecciones 82 y 84): si no, no se envía.
    const problemas = [], esporadicos = tareas.filter(t => t.tipo === 'esporadico' && !t.pasado && t.txt && t.id !== cli).map(t => String(t.txt));   // its own name, not another client's
    // a collab names its partner (D-575): a post's texts ({pub}) in that collab, the why and «Cómo fue» ({mes}) of a month with a
    // collab with it; the partners are looked for only when something is refused (reading every board costs)
    const textos = [...pubs.flatMap(p => [[`«${p.fila.nombre}», nombre`, p.fila.nombre, { pub: p.s.id }], [`«${p.fila.nombre}», caption`, p.fila.caption, { pub: p.s.id }]]),
      ...ses.map(x => [`sesión «${x.nombre}»`, x.nombre]), ...pagos.map(p => [p.factura || p.periodo ? `cobro ${p.factura || p.periodo}, concepto` : `cobro «${p.concepto || ''}»`, p.concepto || '']),   // a «cobro puntual» without its number, by its concept (D-526)
      ...entregas.flatMap(e => [[`entrega «${e.que}»`, e.que], [`entrega «${e.que}», cuánto`, e.cuanto || '']]),
      // a sporadic client's: what it sees of each session and its tasks and notes (D-378)
      ...ses.flatMap(x => (x.contenido || []).flatMap(a => [[`sesión «${x.nombre}», ${a.nombre}`, a.nombre], [`sesión «${x.nombre}», ${a.nombre}`, a.texto || ''],
        ...(a.pestanas || []).flatMap(p => [[`sesión «${x.nombre}», ${a.nombre}`, p.nombre], ...p.items.flatMap(it => [[`sesión «${x.nombre}», ${a.nombre}`, it.titulo], [`sesión «${x.nombre}», ${a.nombre}`, it.texto]])]),
        ...(a.grupos || []).flatMap(g => [[`sesión «${x.nombre}», ${a.nombre}`, g.nombre], ...(g.items || []).flatMap(i => [[`sesión «${x.nombre}», ${a.nombre}`, i.p], [`sesión «${x.nombre}», ${a.nombre}`, i.r]])]), ...(a.familias || []).flatMap(f => [[`sesión «${x.nombre}», ${a.nombre}`, f.nombre], ...f.cosas.map(k => [`sesión «${x.nombre}», ${a.nombre}`, k])])])),
      ...(tareasNotas || []).map(t => [`${t.tipo === 'nota' ? 'nota' : 'tarea'} «${t.texto.slice(0, 30)}»`, t.texto])];
    mesesInfo.forEach(r => { const sm = { mes: r.mes }; (r.porque && r.porque.partes || []).forEach((q, i) => textos.push([`por qué de ${r.mes}`, q.t, sm], [`por qué de ${r.mes}`, q.x, sm]));
      if (r.resumen) { (r.resumen.posts || []).forEach(q => textos.push([`resumen de ${r.mes}`, q.nombre, sm])); textos.push([`resumen de ${r.mes}`, r.resumen.frase || '', sm]); } });
    // La propia agencia no pasa esta comprobación: sus captions enseñan trabajos para clientes y su web solo la ve Kevin (D-245).
    if (!AGENCIA.includes(cli)) problemas.push(...await sinOtros(cli, textos, esporadicos, E ? { id: cli, name: E.txt } : null, !E && !B.contenido));   // a sporadic's own name and words are its (it isn't in CL)
    const demasiadas = ses.filter(x => (x._fotos || []).length > 100).map(x => `la sesión «${x.nombre}» lleva ${x._fotos.length} fotos a la vista y su web admite 100: tacha el ojo de un apartado o quita fotos`);   // sesiones.fotos: 200 rutas (D-378)
    // its content has its top in the server (sesiones.contenido, 200 KB): said here, never a silent refusal (D-383)
    ses.filter(x => x.contenido && new TextEncoder().encode(JSON.stringify(x.contenido)).length > 190000).forEach(x => demasiadas.push(`la sesión «${x.nombre}» lleva demasiado texto a la vista para su web: tacha el ojo de un apartado o acorta lo escrito`));
    const mesesQuitar = [previo, ...meses].filter(m => m && !mesesInfo.some(r => r.mes === m));
    return { cliente, publicaciones: pubs, sesiones: ses, meses: mesesInfo, mesesTablero: meses, mesesQuitar, pagos, entregas, contenido, problemas, demasiadas, esporadico: !!E, tareasNotas, previo };
  }

  // ---------- Estado de la barra ----------
  // D-418: what its web still has to get of every board of the open client (all its months) is counted by one function, repaso:
  // the open board each time and the others' copies (MEM: read once) only when a copy changes, against one reading of the server
  // with every month of the client. Its rows go by month, the open one first, and one «Enviar todo» sends them; what isn't of a
  // month (its card, payments, plan) counts and goes once.
  const st = { clave: '', cliente: '', servidor: null, servMeses: '', cambios: null, grupos: null, enviando: null, fin: 0, error: '', dueno: null, firma: '', extraOk: false, extraT: 0 };
  const TAB = new Map();   // board key → { B, pubs, P, h: {comb, cli, mes}, hB } of the open client
  function olvidar() { st.servidor = null; st.servMeses = ''; st.cambios = null; st.grupos = null; st.firma = ''; st.extraOk = false; TAB.clear(); }
  function aOtroMes(B) {
    if (st.cliente !== B.client) { olvidar(); st.cliente = B.client; }   // another client: nothing of the one before
    st.clave = B.key;
    Promise.resolve().then(() => { const X = I(); if (X && X.renderBar) X.renderBar(); });   // the indicator follows the month it comes to
    if (!conv.has(B.key)) leerConversacion().catch(() => null);
    if (B.esporadico) leerSes(B.client).catch(() => null);   // its sessions' conversation (D-378)
  }
  const IMG = new Map();   // «pid|firma de sus fotos» → sus imágenes ya enviadas en esta pestaña: un cambio de caption no las rehace
  // ms (D-418): every month of the client's boards; without it, the board's; of a page without months, all of the client (D-312)
  async function leerServidor(cli, B, ms0) {
    const c = sb(); if (!c || !c.usuario()) return null;
    const ms = ms0 || (B && !B.contenido ? [...new Set([...(I().boardMonths ? I().boardMonths(B) || [] : []), ...B.slots.map(s => mesNatural(s.date)).filter(Boolean)])] : []);
    const l = await c.leer(`publicaciones?cliente_id=eq.${encodeURIComponent(cli)}&select=pid,version,estado,orden,visible,mes,nombre,fecha,sin_hora,caption,tipo,imagenes,enviada` + (ms.length ? `&mes=in.(${ms.map(m => `"${m}"`).join(',')})` : ''));
    return new Map((l || []).map(r => [r.pid, r]));
  }
  // The state the client sees (D-419): a Programada whose time came shows as Publicada in its web by itself (`visto` in portal.js),
  // with the clock of the Mesa (the battery's): Programada → Publicada at its time is not a change to send
  // the state its web shows (D-473): one Zernio said failed goes back to «Aprobada» until it is programmed again or cancelled
  const estWeb = (X, s, B) => { const e = ESTADO[X.estadoDe(s, B)] || 'preparando'; return (e === 'programada' && X.zFallo && X.zFallo(s, B)) || (e === 'publicada' && X.zFalloSola && X.zFalloSola(s, B)) ? 'aprobada' : e; };   // also one that passed on its own (M2)
  const veWeb = (e, f) => (e === 'programada' && f && Date.parse(f) <= (I().ahora ? I().ahora() : Date.now()) ? 'publicada' : e);
  const igual = (p, r) => r && r.version === p.version && veWeb(r.estado, r.fecha) === veWeb(p.fila.estado, p.fila.fecha) && r.orden === p.fila.orden && r.visible === p.fila.visible && r.mes === p.fila.mes;
  // Las del servidor que se ven y ya no están en ningún tablero del cliente (D-418: los tiene todos): se ocultan en su web.
  function sobranDe(Ls, serv) {
    const quedan = new Set(Ls.flatMap(e => e.pubs.map(p => p.pid)));
    return [...serv.values()].filter(r => r.visible && !quedan.has(r.pid));
  }
  // Lo que no es una publicación (cliente, sesiones, porqué y resumen, cobros) cuenta como un cambio si no es lo último
  // que se envió desde aquí (su huella, por proyecto y tablero).
  // Since the 4.58 (D-372) it lives in 'enviados', with what was sent: it goes with the cloud and another Mac doesn't count a change
  // of more. The one of before, in this browser's localStorage, is taken once as it is (and left there).
  const claveHuella = B => { const c = sb(); return 'mesa-web-huella:' + (c ? c._url : '') + ':' + B.key; };
  // It goes to the store only if it is what there is now (an older one, of a send another Mac made later, would show a change there
  // that isn't), and with an old date: a real send wins over it in a copy or the cloud (revisión del lote 3)
  async function huellaVista(B, ahora, leido) {
    const X = I(), c = sb(), url = c ? c._url : '';
    if (X.envLeer && !leido) await X.envLeer().catch(() => null);
    let h = X.envHuella ? X.envHuella(B, url) : null;
    if (h == null) { const v = lsG(claveHuella(B)); if (v && /^[0-9a-f]{64}$/.test(v)) { h = v; if (v === ahora && !X.locked && !MOVIL && X.envHuellaPoner) await X.envHuellaPoner(B, url, v, '2000-01-01T00:00:00.000Z').catch(() => 0); } }
    return h;
  }
  function planWeb(q, cob) {
    const sp = q && cob && cob.ivaSep ? cob.ivaSep(q) : null, n = q && q.pago === 'unico' ? 1 : (q && cob.paso ? cob.paso(q) : 1) || 1, l = (k, m) => q && q.paquete && Array.isArray(q.paquete[k]) && q.paquete[k].length ? q.paquete[k].slice(0, 20).map(x => String(x).slice(0, m)) : null;
    return { plan_mes_cent: sp ? Math.round(sp.base / n * 100) : null, iva: sp ? sp.iva : null, no_incluye: l('noIncluye', 80), condiciones: l('condiciones', 160) };
  }
  // a task's last day for its web (D-593): only a task with a valid day and a valid end after it
  const DIA_RE = /^\d{4}-\d{2}-\d{2}$/;
  const finDe = t => (t && t.tipo === 'tarea' && DIA_RE.test(t.fecha || '') && t.fin && DIA_RE.test(t.fin.fecha || '') && t.fin.fecha > t.fecha ? t.fin.fecha : null);
  // on sending, every row with `fin` (null if none: the server asks the same columns in all, and a removed end goes as null). The
  // column must be on the server before this Mesa is published (D-593: the schema goes before merging), or a sporadic client's sending fails
  const conFin = r => ('fin' in r ? r : { ...r, fin: null });
  const huellaExtra = P => sha(JSON.stringify([P.cliente, P.sesiones, P.meses, P.mesesQuitar, P.pagos, P.entregas || [], ...(P.tareasNotas ? [P.tareasNotas] : [])]));   // a sporadic client's tasks and notes (D-378); the others', as they were
  // D-418: its two parts. The client's (its card, payments, plan, deliveries) is one for every board; a board's months part
  // (sessions, the why and the summary) leaves out its month before when another board of the client has it (it isn't counted twice)
  async function huellas(P, sinPrevio) {
    const pr = sinPrevio && P.previo, mm = pr ? P.meses.filter(r => r.mes !== pr) : P.meses, mq = pr ? P.mesesQuitar.filter(m => m !== pr) : P.mesesQuitar;
    return { comb: await huellaExtra(P), cli: await sha(JSON.stringify([P.cliente, P.pagos, P.entregas || []])), mes: await sha(JSON.stringify([P.sesiones, mm, mq, ...(P.tareasNotas ? [P.tareasNotas] : [])])) };
  }
  const enviadoT = (T, url) => !!(I().envHu && I().envHu(T.client, '@mes:' + T.key, url)) || !!recComb(T, url);
  const cubierto = (e, Ls, url) => !!(e.P && e.P.previo) && Ls.some(o => o !== e && enviadoT(o.B, url) && mesesT(o.B).includes(e.P.previo));
  // what was sent of a part: its own print if it is the newest, else the whole one of before (a 4.69 tab that sent after, or what
  // was sent before the 4.70); none, never sent
  function recComb(B, url) { const X = I(), r = X.envHu ? X.envHu(B.client, B.key, url) : null; if (r) return r; const v = lsG(claveHuella(B)); return /^[0-9a-f]{64}$/.test(v) ? { huella: v, at: '2000-01-01T00:00:00.000Z' } : null; }
  function mesAlDia(B, h, url) {
    const rM = I().envHu ? I().envHu(B.client, '@mes:' + B.key, url) : null, rC = recComb(B, url);
    if (rM && (!rC || rM.at >= rC.at)) return rM.huella === h.mes;
    return !!rC && rC.huella === h.comb;
  }
  function cliAlDia(Ls, url) {
    const cli = Ls[0].B.client, rK = I().envHu ? I().envHu(cli, '@cli', url) : null, rs = Ls.map(e => [e, recComb(e.B, url)]).filter(x => x[1] && (!rK || x[1].at > rK.at));
    if (rK && !rs.length) return rK.huella === Ls[0].h.cli;
    return rs.some(([e, r]) => r.huella === e.h.comb);
  }
  // a month its web has nothing of yet (D-418): none of its posts on the server and nothing else sent of it
  const nunca = (e, serv, url) => !e.B.contenido && !e.pubs.some(p => serv.has(p.pid)) && !(I().envHu && I().envHu(e.B.client, '@mes:' + e.B.key, url)) && !recComb(e.B, url);
  async function repaso(todo) {
    const X = I(), B = tablero(), c = sb();
    if (MOVIL || !B || !c || !c.usuario() || st.enviando || X.locked) return;
    if (st.clave !== B.key || st.cliente !== B.client) aOtroMes(B);
    try {
      if (st.dueno == null) { await esDueno(c); X.renderBar(); }
      if (st.dueno === false) return;   // otra cuenta: la barra lo dice y no ofrece nada
      const Ts = B.contenido || !X.webTableros ? [B] : await X.webTableros();
      if (!Ts || tablero() !== B || Ts[0] !== B) return;
      const ms = mesesCli(Ts), mk = B.contenido ? '*' : ms.join(',');
      if (!st.servidor || st.servMeses !== mk) {
        st.servidor = await leerServidor(B.client, B, B.contenido ? null : ms); st.servMeses = mk; st.firma = '';
        const d = X.root().querySelector('.detail'); if (d && !d.hidden && d.querySelector('.webdel[data-sin-serv]')) pintarDetalle(d);
      }
      if (tablero() !== B) return;
      const serv = st.servidor, Ls = [];
      for (const T of Ts) {   // the open board every time (it changes in place); another, only when its copy is another one
        let e = TAB.get(T.key);
        if (!e || e.B !== T || T === B || todo) { const pubs = await filas(T); if (tablero() !== B) return; e = { ...(e || {}), B: T, pubs }; TAB.set(T.key, e); }
        Ls.push(e);
      }
      for (const k of [...TAB.keys()]) if (!Ts.some(T => T.key === k)) TAB.delete(k);
      if (todo || !st.extraOk || Date.now() - st.extraT > 30000 || Ls.some(e => !e.h || e.hB !== e.B)) {   // leer tareas, informe y cobros, cada 30 s como mucho
        st.extraT = Date.now();
        const ctx = { tareas: await X.idbAll('tareas'), sinPubs: true }; if (tablero() !== B) return;
        for (const e of Ls) { const P = await paquete(e.B, ctx); if (tablero() !== B) return; if (P.error) throw new Error(P.error); e.P = P; e.hB = e.B; }   // sin poder leer, nunca «al día» (revisión del lote B)
        if (X.envLeer) await X.envLeer().catch(() => null);   // read once for every board (B6)
        for (const e of Ls) { e.h = await huellas(e.P, cubierto(e, Ls, c._url)); await huellaVista(e.B, e.h.comb, true); }   // the one of before (localStorage), taken once
        if (tablero() !== B) return;
        st.extraOk = true; st.firma = '';
      }
      const errorAntes = st.error; st.error = '';
      await aprender(B, Ls[0].pubs, serv); if (tablero() !== B) return;
      linea();   // «Aún no está en la web», ahora que se sabe, después de apuntar lo enviado antes (D-355)
      await autoEstados(B, Ls, serv, c); if (tablero() !== B) return;   // D-419
      const G = gruposDe(B, Ls, serv, c._url), n = G.reduce((t, g) => t + g.filas.length, 0), h = G.map(g => g.key + '§' + g.filas.map(x => x.html).join('')).join('|');
      if (n !== st.cambios || errorAntes || h !== st.firma) { st.cambios = n; st.grupos = G; st.firma = h; X.renderBar(); }
    } catch (e) { const m = String(e.message || e); if (m !== st.error) { st.error = m; X.renderBar(); }
      const d = X.root().querySelector('.detail'); if (d && !d.hidden && d.querySelector('.webdel.webespera[data-sin-serv]')) pintarDetalle(d); }   // its place was waiting for this: nothing now (D-574)
  }
  const mesesCli = Ts => [...new Set(Ts.flatMap(T => mesesT(T)))].sort();
  // The groups of the indicator (D-418): what isn't of a month first; then each board with something to send, the open one first
  // and the others newest first; a month its web has nothing of, one row with its own «Enviar» (never in «Enviar todo»), only
  // if it is the open one or it isn't over yet (one of the past was left out on purpose)
  function gruposDe(B, Ls, serv, url) {
    const X = I(), G = [], aparte = [], hoy = X.hoy(), sobran = sobranDe(Ls, serv);
    const duenoDe = r => (Ls.find(e => mesesT(e.B).includes(r.mes)) || Ls[0]).B.key;
    // until a send of this version (its own print of the client's part), each board one row as before: what changed can't be told apart
    const enviados = Ls.filter(e => !nunca(e, serv, url)), todos = Ls.every(e => e.h), partes = !!(I().envHu && I().envHu(B.client, '@cli', url));
    const sm = SOLA_MAL.get(B.client);   // the invoice the Mesa made alone that couldn't go by itself (D-534)
    if (!B.contenido && partes && enviados.length && todos && !cliAlDia(Ls, url)) G.push({ key: '@cli', titulo: '', filas: [{ k: 'cli', html: `<li data-k="web|cli"><b>Su ficha, su plan o sus pagos</b> <span class="vque">· ${sm ? esc('no se pudo enviar sola su factura: ' + sm) : 'cambiaron desde el envío'}</span></li>` }] });
    for (const e of [Ls[0], ...Ls.slice(1).sort((a, b) => String(b.B.month).localeCompare(String(a.B.month)))]) {
      const T = e.B, titulo = T.contenido ? '' : X.rangeLabel(T.month, T.span || 1, false, T.cycleDay);
      if (nunca(e, serv, url)) {
        const vivo = T === B || (X.boardMonths(T) || []).some(m => m >= X.cycleOf(hoy, T.cycleDay));
        if (vivo) aparte.push({ key: T.key, titulo: '', nunca: true, filas: [{ k: 'nunca', html: `<li data-k="web|nunca|${esc(T.key)}"><span class="vque avtx"><b>${esc(titulo)}</b> · aún no está en su web</span> <button type="button" class="btn2" data-web="enviar-mes" data-key="${esc(T.key)}">Enviar</button></li>` }] });
        continue;
      }
      const F = listaDe(T, e.pubs, serv, sobran.filter(r => duenoDe(r) === T.key).map(r => r.pid), T !== B);
      // a page without months, one row as before; a board, its months'
      const ext = e.h && (T.contenido ? !(mesAlDia(T, e.h, url) && cliAlDia([e], url)) : !mesAlDia(T, e.h, url));
      const qm = ext ? [...QUITA.values()].find(q => q.clis.includes(T.client) && (T.contenido || T.esporadico || mesesT(T).includes(q.mes))) : null;   // D-460
      if (ext) F.push({ k: 'extra', html: `<li data-k="web|extra|${esc(T.key)}"><b>${T.esporadico ? 'Sus sesiones, tareas, notas o pagos' : T.contenido || !partes ? 'Sesiones, pagos o el porqué del mes' : 'Sesiones o el porqué del mes'}</b> <span class="vque">· ${qm ? esc(`no se pudo quitar «${qm.nombre}»: ${qm.porque}`) : T.contenido && sm ? esc('no se pudo enviar sola su factura: ' + sm) : 'cambiaron desde el envío'}</span></li>` });
      if (F.length) G.push({ key: T.key, titulo, filas: F });
    }
    return [...G, ...aparte];   // the months never sent, at the end, apart
  }
  // Lo enviado antes de la 4.54 no está apuntado aquí: se toma del servidor, que es lo que ve el cliente (sus fotos, solo si la
  // publicación sigue igual: si no, no se sabe y la marca no dice «foto o encuadre») (D-355)
  function linea() {
    const X = I(), d = X.root().querySelector('.detail');
    if (d && !d.hidden && d.dataset.slot && X.pnotHTML && X.slot) { const pn = d.querySelector('.phead .pnot'), s0 = X.slot(d.dataset.slot); if (pn && s0) { const h = X.pnotHTML(s0); if (pn.outerHTML !== h) pn.outerHTML = h; } }
  }
  async function aprender(B, pubs, serv) {
    const X = I(); if (!X.envPoner || !X.envDe || X.locked || MOVIL) return;
    const L = pubs.filter(p => p.firma && !X.envDe(p.s, B) && serv.get(p.pid)).map(p => {
      const r = serv.get(p.pid);
      return { cliente: B.client, slot: p.s.id, caption: String(r.caption || '').slice(0, 2200), nombre: String(r.nombre || '').slice(0, 80), tipo: String(r.tipo || ''), fecha: X.webFecha(r.fecha),
        sinHora: !!r.sin_hora, fotos: igual(p, r) ? p.firma.fotos : null, estado: String(r.estado || ''), orden: Number.isInteger(r.orden) ? r.orden : 0, visible: !!r.visible, at: X.webFecha(r.enviada) || new Date().toISOString() };
    });
    if (L.length) await X.envPoner(L).catch(() => 0);
  }
  // What the indicator says of its web (D-372): a row for each post whose content changes (what the client will see different),
  // one «El orden del feed» if others only change their place, those no longer in the board and the rest (sessions, payments, the
  // why). The count is its rows: a move no longer counts every post it shifts
  const soloOrden = (p, r) => r && r.visible && p.fila.visible && r.version === p.version && veWeb(r.estado, r.fecha) === veWeb(p.fila.estado, p.fila.fecha) && r.visible === p.fila.visible && r.mes === p.fila.mes && r.orden !== p.fila.orden;
  // fuera (D-418): another board's post, opened in its board
  function listaDe(B, pubs, serv, sobran, fuera) {
    const X = I(), out = [], cambian = pubs.filter(p => !igual(p, serv.get(p.pid)));
    const donde = s => fuera ? ` data-key="${esc(B.key)}" data-mes="${esc((X.mesDe && X.mesDe(s, B)) || B.month)}"` : '';
    cambian.filter(p => !soloOrden(p, serv.get(p.pid))).sort((a, b) => X.ts(a.s.date) - X.ts(b.s.date)).forEach(p => { const mal = AUTO_MAL.get(p.pid + '|' + p.fila.estado); out.push({ k: p.s.id,
      html: `<li data-k="web|${esc(p.s.id)}"><button type="button" class="vnom" data-cal="av-abrir" data-slot="${esc(p.s.id)}"${donde(p.s)} title="Abrir la publicación"><b>${esc(p.fila.nombre)}</b></button> <span class="vque">· ${esc(p.s.date ? X.fmtDate(p.s.date) : 'sin fecha')} · ${esc(queCambia(p, serv.get(p.pid), X.envDe(p.s, B)))}${mal ? ` · no se envió sola: ${esc(mal)}` : ''}</span></li>` }); });
    const o = cambian.filter(p => soloOrden(p, serv.get(p.pid))).length;
    if (o) out.push({ k: 'orden', html: `<li data-k="web|orden|${esc(B.key)}"><b>El orden del feed</b> <span class="vque">· ${o === 1 ? 'una publicación cambia' : o + ' publicaciones cambian'} de sitio</span></li>` });
    (sobran || []).forEach(pid => { const r = serv.get(pid); out.push({ k: 'sobra-' + pid, html: `<li data-k="web|${esc(pid)}"><b>${esc(r ? r.nombre : 'Una publicación')}</b> <span class="vque">· ya no está en el tablero: se oculta en su web</span></li>` }); });
    return out;
  }
  // The pill of the send fills with what has really gone up, and ends in a tick (D-1112). The window is drawn again with each post: AV says what it
  // showed, and the new one goes on from there
  let AV = null, finT = 0;
  function avance(c) {
    const n = c && c.querySelector('.avprog[data-p]'), mv = I() && I().mueve; if (!n || !mv) { AV = null; return; }
    const p = +n.dataset.p, r = n.querySelector('i'), ok = n.classList.contains('ok'), ya = performance.now(); r.style.transform = `scaleX(${p})`;
    if (!AV) AV = { de: p, p, t: ya - 300, ok, tOk: ya - 300 };
    else if (AV.p !== p || AV.ok !== ok) { const q = Math.min(1, (ya - AV.t) / 300); AV = { de: AV.de + (AV.p - AV.de) * (1 - (1 - q) * (1 - q)), p, t: ya, ok, tOk: ok && !AV.ok ? ya : AV.tOk }; }
    const pon = (an, t) => { if (an && ya > t) an.currentTime = ya - t; };
    if (!mv.poco() && ya - AV.t < 300) pon(mv.anima(r, { transform: `scaleX(${AV.de})` }, { transform: `scaleX(${p})` }, 300, 'ease-out'), AV.t);
    if (ok && ya - AV.tOk < 260) { if (!mv.poco()) pon(mv.anima(n.querySelector('path'), { strokeDashoffset: 1 }, { strokeDashoffset: 0 }, 260), AV.tOk); pon(mv.anima(n.querySelector('span'), { opacity: 0 }, { opacity: 1 }, 160, 'ease-out'), AV.tOk); }
  }
  const enviado = () => { clearTimeout(finT); st.fin = Date.now(); finT = setTimeout(() => { st.fin = 0; if (I()) I().renderBar(); }, 1600); };   // the tick stays a moment: the filling's .3 s and 1.3 s more
  const abrirLista = () => { if (M.calendario && M.calendario.vencidas) M.calendario.vencidas(); };   // «Web: N cambios» had its own window until D-372
  // «Del cliente» and «Su web» in the indicator beside «Calendario» (mesa.js and calendario.js draw it; nothing on the iPhone)
  const QUE_NO = { aprobada: 'La aprobó', cambios: 'Pidió cambios', retirada: 'Retiró su decisión' };
  function avisos() {
    const X = I(), B = tablero(), c = sb(), out = { cliente: [], web: [], cab: '' };
    if (MOVIL || !X || !B || !c || X.root().classList.contains('client')) return out;
    const fila = (s, que) => `<li data-k="cliente|${esc(s.id)}|w"><button type="button" class="vnom" data-cal="av-abrir" data-slot="${esc(s.id)}" title="Abrir la publicación"><b>${esc(X.shortLabel(s.name, s.type))}</b></button> <span class="vque">· ${esc(s.date ? X.fmtDate(s.date) : 'sin fecha')} · ${que}</span></li>`;
    const C0 = actual();
    if (B.esporadico && c.usuario() && st.dueno !== false) for (const [sid, n0] of sinLeerSesiones(B.client)) {   // D-378
      const r = M.personal && M.personal._p && M.personal._p.TK ? M.personal._p.TK.get(sid) : null;
      out.cliente.push(`<li data-k="cliente|ses|${esc(sid)}|w"><button type="button" class="vnom" data-cal="av-ses" data-id="${esc(sid)}" title="Abrir la sesión"><b>${esc(r ? r.txt : 'Una sesión')}</b></button> <span class="vque">· ${n0 === 1 ? '1 comentario sin leer' : `${n0} comentarios sin leer`}</span></li>`);
    }
    if (C0 && c.usuario() && st.dueno !== false) for (const s of B.slots || []) { const pid = C0.pidDe.get(s.id), n = pid ? sinLeer(C0, pid) : 0; if (n) out.cliente.push(fila(s, n === 1 ? '1 comentario sin leer' : `${n} comentarios sin leer`)); }
    for (const x of pendientes(B.client)) { const s = (B.slots || []).find(y => y.id === x.slot); if (s) out.cliente.push(fila(s, `${QUE_NO[x.decision] || 'Decidió'} en su web, pero ya la habías movido: no la he cambiado`)); }
    const una = (k, txt, acc, etq) => out.web.push(`<li data-k="web|${k}"><span class="vque avtx">${txt}</span> <button type="button" class="btn2" data-web="${acc}">${etq}</button></li>`);
    if (!c.usuario()) { una('entrar', 'Sin sesión en su web: no se sabe qué ve el cliente', 'entrar', 'Entrar'); return out; }
    if (st.dueno === false) { una('salir', 'Has entrado con una cuenta que no es la de Kevin', 'salir', 'Salir'); return out; }
    if (st.error) { una('repasar', `No se pudo leer su web: ${esc(st.error)}`, 'repasar', 'Reintentar'); return out; }
    const E = st.enviando; out.fin = !E && !!st.fin;
    if (E) out.cab = `<span class="avprog" data-p="${E.total ? Math.round(E.hechos / E.total * 1000) / 1000 : 0}" aria-live="polite" aria-busy="true"><i style="transform:scaleX(${E.total ? Math.round(E.hechos / E.total * 1000) / 1000 : 0})"></i><span>Enviando…${E.total ? ` ${E.hechos}/${E.total}` : ''}</span></span>`;
    else if (st.fin) out.cab = `<span class="avprog ok" data-p="1" role="status"><i style="transform:scaleX(1)"></i><span><svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="M5 12.5l4.5 4.5L19 7.5"/></svg>Enviado</span></span>`;
    if (st.clave !== B.key || st.cliente !== B.client || !st.grupos) return out;   // reading: nothing yet
    // D-418: its rows by month (a page without months, or a single row, without a title); one «Enviar todo» for what has been sent before
    // a single month with something to send that is the open one needs no title (it is the month in view, as before)
    const meses = st.grupos.filter(g => !g.nunca && g.key !== '@cli'), solo = meses.length === 1 && meses[0].key === B.key;
    out.grupos = st.grupos.map(g => ({ titulo: solo && g === meses[0] ? '' : g.titulo, n: g.filas.length, nunca: !!g.nunca, html: g.filas.map(x => x.html).join('') }));
    st.grupos.forEach(g => g.filas.forEach(x => out.web.push(x.html)));
    const va = st.grupos.filter(g => !g.nunca);
    if (va.length && !st.enviando) out.cab = `<button type="button" class="btn avenv" data-web="enviar">${va.filter(g => g.key !== '@cli').length > 1 ? 'Enviar todo' : 'Enviar'}</button>`;
    return out;
  }
  // a change of the client's that couldn't be applied (Kevin had moved the post): it stays until its post is opened (D-372), in
  // this browser (before, a notice that went away)
  const pendClave = cli => 'mesa-web-pend:' + cli;
  const pendientes = cli => { try { const l = JSON.parse(lsG(pendClave(cli)) || '[]'); return Array.isArray(l) ? l.filter(x => x && typeof x.slot === 'string' && typeof x.id === 'string') : []; } catch (e) { return []; } };
  function pendPoner(cli, l) { const a = pendientes(cli), ids = new Set(a.map(x => x.id)); l.forEach(x => { if (!ids.has(x.id)) a.push(x); }); lsS(pendClave(cli), JSON.stringify(a.slice(-50))); }
  function abierta(s) {                         // its post was opened: what it waited for goes
    const B = tablero(); if (!B || MOVIL || !s || I().mira) return;   // a window that only looks writes nothing (D-556)
    const a = pendientes(B.client), b = a.filter(x => x.slot !== s.id); if (b.length !== a.length) { lsS(pendClave(B.client), JSON.stringify(b)); I().renderBar(); }
  }
  let repasoT = 0;
  const pedirRepaso = () => { clearTimeout(repasoT); repasoT = setTimeout(() => { repaso(true).catch(() => { /* lo dice st.error */ }); }, 300); };

  function barra() {
    const c = sb(), X = I();
    if (!c || !X || !tablero() || X.root().classList.contains('client')) return '';   // sin proyecto, o en «Vista cliente» (D-154)
    if (!c.usuario()) return '<button type="button" class="mchip webbtn" data-web="entrar" title="Entra con tu correo para enviar a la web lo que ve el cliente"><span>Web del cliente</span></button>';
    if (st.dueno === false) return '<button type="button" class="mchip webbtn mal" data-web="salir" title="Has entrado con una cuenta que no es la de Kevin en el servidor. Pulsa para salir"><span>Web: otra cuenta</span></button>';
    if (st.enviando) return `<span class="mchip webbtn quieto" aria-live="polite" aria-busy="true"><span><span class="w2">Enviando a la web…</span><span class="w2n">Web…</span>${st.enviando.total ? ` ${st.enviando.hechos}/${st.enviando.total}` : ''}</span></span>`;
    if (st.error) return `<button type="button" class="mchip webbtn mal" data-web="repasar" title="${esc(st.error)}. Pulsa para volver a intentarlo"><span>Web: <span class="w2">no se pudo leer</span><span class="w2n">error</span></span></button>`;
    if (st.cambios == null) return '<span class="mchip webbtn quieto" aria-busy="true"><span>Web: leyendo…</span></span>';
    // un solo indicador (decisión de Kevin del 21/11/2026, D-355): «Web al día» o «Web: N cambios»; un clic abre la lista, y en ella «Enviar»
    if (!st.cambios) return '<button type="button" class="mchip ghost webbtn" data-web="lista" title="La web del cliente enseña lo mismo que este tablero. Pulsa para ver el último envío"><span>Web al día</span></button>';
    return `<button type="button" class="mchip webbtn hay" data-web="lista" title="Lo que el cliente aún no ve. Pulsa para ver la lista y enviarlo"><span>Web: ${st.cambios}<span class="w1"> ${st.cambios === 1 ? 'cambio' : 'cambios'}</span></span></button>`;
  }

  // ---------- Lo que se pone al día solo (D-419) ----------
  // A step to Programada or Publicada that didn't come by the hour (by hand, «Ya se publicó», the iPhone, a skill), when everything
  // else the client sees of that post is what was sent: only its state, from the Mac with the turn, after reading what the client
  // decided (an unread decision of that version waits: the open board reads it first; another board, until it is opened). A
  // refusal (another client's name, the network) stays as a change to send and says why; it is never tried again by itself.
  const AUTO_MAL = new Map();   // 'pid|estado' → why it didn't go by itself (in this tab)
  const soloEstado = (p, r) => !!r && p.fila.visible && r.visible && r.version === p.version && r.mes === p.fila.mes && r.orden === p.fila.orden
    && (p.fila.estado === 'programada' || p.fila.estado === 'publicada' || (p.fila.estado === 'aprobada' && (r.estado === 'programada' || r.estado === 'publicada') && !!p.fallo))
    && veWeb(r.estado, r.fecha) !== veWeb(p.fila.estado, p.fila.fecha);   // D-473: back to «Aprobada» by Zernio's failure, also by itself
  // the client's decisions not read yet by this Mesa (after its «leído», not treated in this tab): what a send can't step on
  async function sinLeerDec(c, cli) {
    const ce = encodeURIComponent(cli), lec = await c.leer(`lecturas?select=visto_hasta&cliente_id=eq.${ce}`), v = (lec && lec[0] && lec[0].visto_hasta) || '';
    const l = await c.leer(`aprobaciones?select=id,pid,version,decision,hora&cliente_id=eq.${ce}` + (v ? `&hora=gt.${encodeURIComponent(v)}` : '') + '&order=hora.desc&limit=1000');
    const ult = new Map(); for (const a of l || []) if (!v || a.hora > v) { const o = ult.get(a.pid); if (!o || a.hora > o.hora) ult.set(a.pid, a); }   // the last of each post: the one leerConversacion treats
    return [...ult.values()].filter(a => !HECHAS.has(a.id));
  }
  // ---- inicio-mesa · lote 4 ----
  // A post approved from «Esperando al cliente» shows approved in its web at once (D-925, Kevin's 1B; the rest of the states, as D-419):
  // only that word, never its content; and its «Deshacer» or ⌘Z puts it back. One at a time, in the order asked, and only the last thing
  // asked for each goes. Whatever stands in the way leaves it as a change to send, as one approved by hand
  const QUIERE = new Map();   // 'cli|slot' → { est, at }: what the window asked for, and when its client got it to approve
  let estadoQ = Promise.resolve();
  const suEstado = (s, B) => { const e = I().vivo(s) ? estWeb(I(), s, B) : ''; return e === 'aprobada' || e === 'por_aprobar' ? e : ''; };
  // s, B: the post on its board, loaded (its version is worked out as a send does); clis: its clients, both of a collab's.
  // → '' (its web says it, or it never had it) or why it waits for the next send: 'red' · 'sesion' · 'cambios' · 'cliente'
  function estadoYa(s, B, clis) {
    const est = suEstado(s, B), ks = clis.map(c => [c, c + '|' + s.id]); if (!est) return Promise.resolve('');
    ks.forEach(([, k]) => { const v = QUIERE.get(k), e0 = I().envDe ? I().envDe(s, { client: k.split('|')[0] }) : null; QUIERE.set(k, { est, at: e0 && e0.estado === 'por_aprobar' ? e0.at : (v && v.at) || '' }); });   // at: the send it was waiting since; one from another time never comes back
    const p = estadoQ.then(async () => { const mal = []; for (const [cli, k] of ks) if ((QUIERE.get(k) || {}).est === est) mal.push(await estadoUno(s, B, cli, est, k)); return ['cliente', 'cambios', 'sesion', 'red'].find(x => mal.includes(x)) || ''; });
    estadoQ = p.then(() => {}, () => {});
    return p;
  }
  async function estadoUno(s, B, cli, est, k) {
    const X = I(), T = { ...B, client: cli }, de = () => (X.envDe ? X.envDe(s, T) : null), c = sb(), va = () => { const e = de(); return !!e && e.visible !== false && (e.estado !== est || st.enviando); }, vale = () => !X.locked && (QUIERE.get(k) || {}).est === est && suEstado(s, B) === est;
    if (MOVIL || !c || !va()) return '';   // never sent, hidden, or it says so already
    if (!c.usuario()) return 'sesion';
    try {
      for (let n = 0; st.enviando && n < 300; n++) await new Promise(z => setTimeout(z, 200));   // a send on its way: after it, and with what it wrote down
      if (!vale() || !va()) return '';
      if (!(await esDueno(c))) return 'sesion';
      const p = await fila(s, T, 0), donde = `publicaciones?cliente_id=eq.${encodeURIComponent(cli)}&pid=eq.${p.pid}`, l = await c.leer(donde + '&select=pid,version,estado,visible'), r = l && l[0];
      if (!r || !r.visible) return '';
      if (r.version !== p.version || !['por_aprobar', 'aprobada'].includes(r.estado)) return 'cambios';   // it has something else to send: all of it together
      const dec = (await sinLeerDec(c, cli)).find(a => a.pid === p.pid && a.version === p.version);
      if (dec && !(dec.decision === 'aprobada' && est === 'aprobada')) return 'cliente';   // it has just answered: that first
      if (!vale() || st.enviando) return st.enviando ? 'cambios' : '';
      if (r.estado !== est) { await c.actualizar(donde, { estado: est }); const y = await c.leer(donde + '&select=estado'); if (y && y[0] && y[0].estado !== est) return 'cliente'; }   // it answered in between: the server keeps its answer
      const v = st.cliente === cli && st.servidor && st.servidor.get(p.pid); if (v) v.estado = est;
      const e1 = de(); if (X.envPoner && e1) await X.envPoner([{ ...e1, estado: est, at: (est === 'por_aprobar' && (QUIERE.get(k) || {}).at) || new Date().toISOString() }]).catch(() => 0);
      st.firma = ''; pedirRepaso();
      return '';
    } catch (e) { return 'red'; }
  }
  // a step of ⌘Z that changed the state of a post whose web the window changed: its web with it
  function estadoZ(l) { for (const { s, B } of l) { const clis = [...QUIERE.keys()].filter(k => k.endsWith('|' + s.id)).map(k => k.slice(0, -s.id.length - 1)); if (clis.length && suEstado(s, B)) estadoYa(s, B, clis).catch(() => 0); } }
  // ---- /inicio-mesa · lote 4 ----
  let autoVa = false, autoEsp = '', autoT = 0, autoLeido = '';   // what waited for a decision of the client the last time, and when; what the open board read for
  async function autoEstados(B, Ls, serv, c) {
    const X = I(); if (autoVa || MOVIL || X.locked || st.enviando || st.dueno !== true || X.root().classList.contains('client')) return;
    const cand = []; for (const e of Ls) for (const p of e.pubs) { const r = serv.get(p.pid); if (soloEstado(p, r) && !AUTO_MAL.has(p.pid + '|' + p.fila.estado)) cand.push({ e, p, r }); }
    if (!cand.length) return;
    const k0 = cand.map(x => x.p.pid + x.p.fila.estado + x.p.version).join('|');
    if (k0 === autoEsp && Date.now() - autoT < 30000) return;   // the same ones still waiting: asked again every 30 s at most
    autoVa = true;
    try {
      const dec = new Set((await sinLeerDec(c, B.client)).map(a => a.pid + '|' + a.version)); if (tablero() !== B || X.locked || st.enviando) return;
      if (cand.some(x => x.e.B === B && dec.has(x.p.pid + '|' + x.p.version)) && autoLeido !== k0) { if (await leerConversacion()) autoLeido = k0; return; }   // what it decided first, once; the next count sends what is left
      const tareas = await X.idbAll('tareas'), esps = (tareas || []).filter(t => t.tipo === 'esporadico' && !t.pasado && t.txt && t.id !== B.client).map(t => String(t.txt));
      autoEsp = cand.some(x => dec.has(x.p.pid + '|' + x.p.version)) ? k0 : ''; autoT = Date.now();
      for (const { e, p, r } of cand) {
        if ((e.B !== B && dec.has(p.pid + '|' + p.version)) || tablero() !== B || X.locked || st.enviando) continue;   // the open board's was read just before
        if (estWeb(X, p.s, e.B) !== p.fila.estado || !X.vivo(p.s)) continue;   // changed meanwhile (a ⌘Z): the next count says it (B1)
        const k = p.pid + '|' + p.fila.estado;
        const mal = AGENCIA.includes(B.client) ? [] : await sinOtros(B.client, [[`«${p.fila.nombre}», nombre`, p.fila.nombre, { pub: p.s.id }], [`«${p.fila.nombre}», caption`, p.fila.caption, { pub: p.s.id }]], esps, null, true);
        if (tablero() !== B || X.locked || st.enviando || estWeb(X, p.s, e.B) !== p.fila.estado || !X.vivo(p.s)) continue;   // its partners were read (D-575): the board or its state may have changed (a ⌘Z)
        if (mal.length) { if (!mal.sinLeer) AUTO_MAL.set(k, 'nombra a otro cliente'); continue; }   // unread partners: the next count tries again
        try {
          await c.actualizar(`publicaciones?cliente_id=eq.${encodeURIComponent(B.client)}&pid=eq.${p.pid}`, { estado: p.fila.estado });
          r.estado = p.fila.estado;
          const e0 = X.envDe ? X.envDe(p.s, e.B) : null;
          if (e0 && X.envPoner) await X.envPoner([{ ...e0, estado: p.fila.estado, at: new Date().toISOString() }]).catch(() => 0);
        } catch (err) { AUTO_MAL.set(k, String((err && err.message) || err)); }
      }
    } catch (err) { /* its decisions couldn't be read: nothing goes by itself, it stays as a change to send */ }
    finally { autoVa = false; }
  }

  // ---------- La factura que la Mesa crea sola, a su web (D-534) ----------
  // Made by the Mesa on its day (D-533), it goes by itself to its client's web if nothing else of its part (its card, its plan,
  // its payments) was waiting to go: that part, worked out with the day of the last send (what changes by itself with the calendar:
  // the stretch of today and the next issue) and without the ones the Mesa made its web doesn't have yet, gives the print that was
  // sent. Then its card and the payment of those invoices go (no sweep of what's gone, no PDF, no months) and today's print is
  // kept; else it stays to send, as any change. Nothing is remembered: with the portal's session, the server read first, decided
  // again on the next opening. Never one already overdue, charged or with its PDF, a client never sent with its parts (4.70), on
  // the iPhone, in pause, in «Vista cliente» or while sending; if it fails, the indicator says why (SOLA_MAL, in this tab).
  const SOLAS = new Map(), SOLA_MAL = new Map();   // invoice id → when this tab looked at it (again 10 min later); client → why
  let solasVa = null, solasT = 0;
  const solasPedir = () => { if (MOVIL) return; clearTimeout(solasT); solasT = setTimeout(() => { solasWeb().catch(() => null); }, 400); };
  function solasWeb(forzar) {                   // one at a time; a forced one waits for the one going and looks again
    if (solasVa && !forzar) return solasVa;
    const p = (solasVa || Promise.resolve()).catch(() => null).then(() => solasYa(forzar));
    const yo = solasVa = p.finally(() => { if (solasVa === yo) solasVa = null; });
    return yo;
  }
  const solaPend = (X, t) => X.cob.vivos().filter(r => X.cob.esSola(r) && !(SOLAS.get(r.id) > t - 600000));
  async function solasYa(forzar) {
    const X = I(), c = sb();
    if (MOVIL || !X || !X.cob || !X.cob.esSola || !c || !c.usuario() || X.locked || st.enviando || X.root().classList.contains('client')) return [];
    const t = Date.now();
    await X.cob.leer(); if (X.cob.mal && X.cob.mal()) { X.cob.vivos().filter(r => X.cob.esSola(r)).forEach(r => SOLAS.set(r.id, t)); return []; }   // looked: again in 10 min, never every 3 s (revisión)
    const cand = forzar ? X.cob.vivos().filter(r => X.cob.esSola(r)) : solaPend(X, t);
    if (!cand.length) return [];
    cand.forEach(r => SOLAS.set(r.id, t));   // looked at now, whatever happens (a server that doesn't answer: in 10 min, not every 3 s)
    if (!(await esDueno(c))) return [];
    const url = c._url, out = [];
    const clis = [...new Set(cand.map(r => r.cliente))];
    for (let i = 0; i < clis.length; i++) {
      const cli = clis[i];
      if (st.enviando || X.locked) { const resto = new Set(clis.slice(i)); cand.filter(r => resto.has(r.cliente)).forEach(r => SOLAS.delete(r.id)); break; }   // a send by hand meanwhile takes it; the ones not tried, at the next look (second round)
      try { if (await solaCli(cli, X, c, url)) { out.push(cli); SOLA_MAL.delete(cli); } }
      catch (e) { SOLA_MAL.set(cli, String((e && e.message) || e)); }
      cand.filter(r => r.cliente === cli).forEach(r => SOLAS.set(r.id, t));
    }
    if (out.length || SOLA_MAL.size) { st.firma = ''; pedirRepaso(); }
    return out;
  }
  async function solaCli(cli, X, c, url) {
    const cob = X.cob, H = X.hoy(), rK = X.envHu ? X.envHu(cli, '@cli', url) : null;
    if (!rK || !X.CL.some(x => x.id === cli)) return false;   // its parts never sent (its first send is by hand), or not a monthly client
    const Ts = await tablerosDe(cli); if (!Ts.length) return false;
    if (Ts.some(T => { const r = recComb(T, url); return r && r.at > rK.at; })) return false;   // sent after by a tab of before (4.69): it can't be told apart
    const ya = new Set(((await c.leer(`pagos?cliente_id=eq.${encodeURIComponent(cli)}&select=id`)) || []).map(r => r && r.id));   // what its web has
    const faltan = cob.vivos(cli).filter(r => cob.esSola(r) && !ya.has(String(r.id).slice(0, 80)));
    if (!faltan.length) return false;
    if (faltan.some(r => r.pdf || !r.vence || cob.estado(r, H).k !== 'pendiente')) return false;   // overdue, charged or with its PDF: by hand
    const sin = new Set(faltan.map(r => r.id)), tareas = await X.idbAll('tareas');
    const P0 = await paquete(Ts[0], { tareas, sinPubs: true, hoy: X.madDia(rK.at), sin }), P = await paquete(Ts[0], { tareas, sinPubs: true });
    if (P0.error || P.error) throw new Error(P0.error || P.error);
    if ((await huellas(P0)).cli !== rK.huella || P.problemas.length) return false;   // something else of its part changed: it stays to send
    const ids = new Set(faltan.map(r => String(r.id).slice(0, 80))), pagos = P.pagos.filter(p => ids.has(p.id)).map(({ _pdf, ...p }) => ({ ...p, pdf: null }));
    if (pagos.length !== faltan.length) return false;
    const { _foto, ...cliente } = P.cliente;
    await c.insertar('clientes', [cliente], { upsert: true, conflicto: 'id' });   // its card, without its photo (that one stays as it is)
    await c.insertar('pagos', pagos, { upsert: true, conflicto: 'cliente_id,id' });
    if (X.envHuPoner) await X.envHuPoner(cli, url, [['@cli', (await huellas(P)).cli]], new Date().toISOString()).catch(() => 0);   // what was sent stays sent if this browser can't write it
    return true;
  }

  // ---------- El ojo (D-420) ----------
  // Opening or closing an eye that changes what travels to a client's web (a monthly or «solo contenido» client's: a session's; a
  // sporadic one's: also a part's, a task's or a note's) says «Lo verá <cliente> en su web · Deshacer» for 10 s, a notice no window
  // takes away (queda, D-127). Not undone, only what those eyes change goes (those sessions, or its tasks and notes), and only if
  // what was sent of that part is what there was before them: else it stays to send and the notice says so. On the Mac with the
  // turn, never in «Vista cliente»; a tab closed or that lost the turn before the 10 s leaves it to send; never tried again by itself.
  // A client never sent yet: nothing (its first send is by hand).
  const OJO = { A: new Map(), t: 0, g: 0 };   // id → its record before the first eye changed in these 10 s; the timer; the last change (it decides)
  const clisDe = r => I().deQuien.clientes(r);   // the core's one rule (D-834)
  const ojosAbiertos = r => !r ? 0 : r.tipo === 'sesion' ? (r.sesion && r.sesion.visible !== false ? 1 : 0) + ((r.sesion && r.sesion.apartados) || []).filter(a => a.visible !== false).length : r.visible ? 1 : 0;
  const nombreCli = cli => { const X = I(), c = X.CL.find(x => x.id === cli), TK = M.personal && M.personal._p && M.personal._p.TK, E = TK && TK.get(cli); return (c && c.name) || (E && E.txt) || cli; };
  async function tablerosDe(cli) {   // a client's boards as its web counts them (another client than the open one too)
    const X = I(), TK = M.personal && M.personal._p && M.personal._p.TK, E = TK && TK.get(cli);
    if (E && E.tipo === 'esporadico' && !E.pasado) return [pagina(cli, true)];
    const c0 = X.CL.find(x => x.id === cli); if (!c0) return [];
    if (X.servicio && X.servicio(c0) === 'contenido') return [pagina(cli, false)];
    if (X.S && X.S.client === cli && X.webTableros) { const l = await X.webTableros(); if (l && l.length) return l; }   // none on the iPhone (D-460): read below
    return ((await X.idbAll('boards')) || []).filter(b => b && b.month && (b.client || (String(b.key || '').match(/^(.+)-\d{4}-\d{2}$/) || [])[1]) === cli);
  }
  // the boards whose part changes with these eyes: [{T, P, P0, h, h0}] (P0, h0: as it was before them)
  async function efectoOjo(cli, A, conFuera) {
    const X = I(), Ts = await tablerosDe(cli); if (!Ts.length) return [];
    const tareas = (await X.idbAll('tareas')) || [], antes = tareas.map(t => (t && A.has(t.id) ? A.get(t.id) : t));
    let fuera = false; if (conFuera) for (const [id, a] of A) if (a && !tareas.some(t => t && t.id === id)) { antes.push(a); fuera = true; }   // eliminated (quitarSesion, D-460): as it was before; never for the eye
    if (fuera) antes.sort((a, b) => (String(a && a.id) < String(b && b.id) ? -1 : 1));   // in its place, as the store gives them (its print counts the order)
    const L = [], L0 = [];
    for (const T of Ts) {
      const P = await paquete(T, { tareas, sinPubs: true }), P0 = await paquete(T, { tareas: antes, sinPubs: true });
      if (P.error || P0.error) throw new Error(P.error || P0.error);
      L.push({ B: T, P }); L0.push({ B: T, P: P0 });
    }
    const out = [];
    for (let i = 0; i < L.length; i++) {
      const url = (sb() || {})._url, h = await huellas(L[i].P, cubierto(L[i], L, url)), h0 = await huellas(L0[i].P, cubierto(L0[i], L0, url));
      if (h.mes !== h0.mes) out.push({ T: L[i].B, P: L[i].P, P0: L0[i].P, h, h0, todos: Ts });
    }
    return out;
  }
  const yaEnviado = (cli, Ts, url) => !!(I().envHu && I().envHu(cli, '@cli', url)) || Ts.some(T => recComb(T, url));
  function quitarAvisoOjo() { const X = I(), t = X && X.root && X.root().querySelector('.toasts .toast[data-msg="web-ojo"]'); if (t) t.remove(); }
  async function ojo(id, antes) {
    const X = I(), c = sb();
    if (MOVIL || !X || !c || !c.usuario() || X.locked || X.root().classList.contains('client') || !antes || !M.personal || !M.personal._p) return;
    if (!(await esDueno(c).catch(() => false))) return;
    if (!OJO.A.has(id)) OJO.A.set(id, antes);
    clearTimeout(OJO.t); OJO.t = 0;
    const g = ++OJO.g, TK = M.personal._p.TK, url = c._url, van = [], no = [];
    const clis = [...new Set([...OJO.A.values()].flatMap(a => [...clisDe(a), ...clisDe(TK.get(a.id))]))];
    try {
      for (const cli of clis) {
        const ef = await efectoOjo(cli, OJO.A); if (!ef.length || !yaEnviado(cli, ef.map(x => x.T), url)) continue;
        (ef.every(x => mesAlDia(x.T, x.h0, url)) ? van : no).push(cli);
      }
    } catch (e) {   // its web can't be counted now: nothing goes by itself, these eyes stay to send (second review)
      if (g !== OJO.g) return;
      clearTimeout(OJO.t); OJO.t = 0; OJO.A.clear(); quitarAvisoOjo();
      toast('No se pudo contar su web: lo del ojo queda por enviar', { error: true }); return;
    }
    if (g !== OJO.g) return;   // another eye changed meanwhile: that one says it
    if (M.web && M.web.tocado) M.web.tocado();
    if (!van.length && !no.length) { OJO.A.clear(); quitarAvisoOjo(); return; }   // it changes nothing its web shows (or both eyes back as they were)
    const nom = l => (X.listaY ? X.listaY(l.map(nombreCli)) : l.map(nombreCli).join(', ')), abre = ojosAbiertos(TK.get(id)) > ojosAbiertos(antes), v = van.length > 1;
    const txt = van.length ? (abre ? `${v ? 'Lo verán' : 'Lo verá'} ${nom(van)} en su web` : `${v ? 'Dejarán' : 'Dejará'} de verlo ${nom(van)} en su web`)
      : `Queda por enviar: ${nom(no)} ${no.length > 1 ? 'tienen' : 'tiene'} más cambios en su web`;
    // 10 s, held while the pointer is on the notice (its «Deshacer» never goes from under it); it goes with what it sends
    toast(txt, { key: 'web-ojo', queda: true, ms: 600000, action: 'Deshacer', onAction: () => { deshacerOjo().catch(() => null); } });
    const va = ms => { clearTimeout(OJO.t); OJO.t = setTimeout(() => { OJO.t = 0; quitarAvisoOjo(); ojoVa().catch(() => null); }, ms); }, limite = Date.now() + 10000;
    const t = X.root().querySelector('.toasts .toast[data-msg="web-ojo"]');
    if (t) { t.addEventListener('pointerenter', () => { if (OJO.A.size) va(20000); }); t.addEventListener('pointerleave', () => { if (OJO.A.size) va(Math.max(3000, limite - Date.now())); }); }   // gone from under the pointer: 20 s at most
    va(10000);
  }
  // «Deshacer»: those eyes back as they were (one more change, as an eye is); nothing goes
  function copiarOjos(x, a) {
    if (x.sesion && a.sesion) {
      if (a.sesion.visible === undefined) delete x.sesion.visible; else x.sesion.visible = a.sesion.visible;
      for (const y of x.sesion.apartados || []) { const z = (a.sesion.apartados || []).find(q => q.id === y.id); if (z) { if (z.visible === undefined) delete y.visible; else y.visible = z.visible; } }
    }
    if (x.tipo === 'tarea' || x.tipo === 'nota') { if (a.visible) x.visible = true; else delete x.visible; }
    return x;
  }
  async function deshacerOjo() {
    clearTimeout(OJO.t); OJO.t = 0; OJO.g++;
    const A = new Map(OJO.A), P = M.personal && M.personal._p; OJO.A.clear(); if (!P) return;
    if (I().locked) { const m = 'Esta pestaña está en pausa: el ojo se queda como está y no se envía', X = I(); if (X.avisoTurno && X.mira) X.avisoTurno(m); else toast(m, { error: true }); return; }
    for (const [id, a] of A) await P.cambiar(id, x => copiarOjos(x, a));
    if (P.pintar) P.pintar(); if (P.pintarCard) P.pintarCard(true);
    if (M.web && M.web.tocado) M.web.tocado();
  }
  async function ojoVa() {
    const A = new Map(OJO.A); OJO.A.clear();
    const X = I(), c = sb(); if (!A.size || MOVIL || !X || !c || !c.usuario() || X.locked || st.enviando || X.root().classList.contains('client') || !M.personal || !M.personal._p) return;   // it stays to send
    const TK = M.personal._p.TK, url = c._url, mal = [];
    for (const cli of [...new Set([...A.values()].flatMap(a => [...clisDe(a), ...clisDe(TK.get(a.id))]))]) {
      try {
        const ef = await efectoOjo(cli, A); if (!ef.length || !yaEnviado(cli, ef.map(x => x.T), url)) continue;
        if (ef.every(x => mesAlDia(x.T, x.h, url))) continue;   // already in its web (sent with the rest meanwhile)
        if (!ef.every(x => mesAlDia(x.T, x.h0, url))) { mal.push(`${nombreCli(cli)} tiene más cambios en su web`); continue; }
        for (const x of ef) await enviarOjo(x, c, url);
      } catch (e) { mal.push(`${nombreCli(cli)}: ${(e && e.message) || e}`); }
    }
    if (mal.length) toast('No se envió solo: ' + mal.join('. '), { error: true, queda: true, ms: 8000 });
    pedirRepaso();
  }
  // only what those eyes change: their sessions (upserted or taken away) and, of a sporadic client, its tasks and notes; then its print
  async function enviarOjo(x, c, url) {
    const cli = x.T.client, ce = encodeURIComponent(cli), q = s => `"${String(s).replace(/"/g, '')}"`;
    const diff = (a, b) => { const m0 = new Map((b || []).map(r => [r.id, JSON.stringify(r)])), m1 = new Map((a || []).map(r => [r.id, JSON.stringify(r)])); return { sube: (a || []).filter(r => m1.get(r.id) !== m0.get(r.id)), quita: [...m0.keys()].filter(k => !m1.has(k)) }; };
    const s = diff(x.P.sesiones, x.P0.sesiones);
    if (s.sube.length) await c.insertar('sesiones', x.P.esporadico ? await sesionesWeb(s.sube, cli, subidor(c, cli)) : s.sube, { upsert: true, conflicto: 'cliente_id,id' });
    if (s.quita.length) await c.borrar(`sesiones?cliente_id=eq.${ce}&id=in.(${s.quita.map(q).join(',')})`);
    if (x.P.tareasNotas) {
      const t = diff(x.P.tareasNotas, x.P0.tareasNotas || []);
      if (t.sube.length) await c.insertar('tareas_notas', t.sube.map(conFin), { upsert: true, conflicto: 'cliente_id,id' });
      if (t.quita.length) await c.borrar(`tareas_notas?cliente_id=eq.${ce}&id=in.(${t.quita.map(q).join(',')})`);
    }
    await huellaTras(x, url);
  }
  // checked with the print of before (a 4.69 send): its web had all of it, and now has all of the new one, the client's part too
  // (only if nothing of the client's part was sent after it: its card and payments are one, another month may have sent others)
  async function huellaTras(x, url) {
    const X = I(), cli = x.T.client;
    const rM = X.envHu ? X.envHu(cli, '@mes:' + x.T.key, url) : null, rC = recComb(x.T, url), rK = X.envHu ? X.envHu(cli, '@cli', url) : null;
    const otros = (Ts => Ts.filter(T => T.key !== x.T.key).map(T => recComb(T, url)).filter(Boolean))(x.todos || []);
    const entera = !(rM && (!rC || rM.at >= rC.at)) && !!rC && !(rK && rK.at > rC.at) && !otros.some(r => r.at > rC.at), at = new Date().toISOString();
    if (X.envHuPoner) await X.envHuPoner(cli, url, [['@mes:' + x.T.key, x.h.mes], ...(entera ? [[x.T.key, x.h.comb], ['@cli', x.h.cli]] : [])], at).catch(() => 0);   // what was sent stays sent if this browser can't write it
  }

  // ---------- A session or a meeting eliminated (D-460) ----------
  // Its web loses it at once: on the iPhone in its own operation (citaEliminar, with the Mesa taken), on the Mac when its «Deshacer»
  // runs out. Only that session goes (its rows on the server, of every client that has it), nothing else of what was sent; what the
  // client commented in it stays on the server (comentarios_sesion has no key to it nor a right to delete). Its print is put up to
  // date only where its month was up to date before it: else that month stays to send, as it was. Never in «Vista cliente», never
  // without the turn; if it fails, the indicator says why (QUITA, in this tab) and it stays to send.
  const QUITA = new Map();   // session id → { clis, mes, nombre, porque }: what couldn't go
  const quitaNo = (antes, porque) => { const sid = antes.id; QUITA.set(sid, { clis: clisDe(antes), mes: String(antes.fecha || '').slice(0, 7), nombre: String(antes.txt || ''), porque }); if (!MOVIL) pedirRepaso(); return porque; };
  async function quitarSesion(antes) {
    const X = I(), c = sb(), sid = antes && antes.id;
    if (!sid || antes.tipo !== 'sesion' || !X) return null;
    const clis = clisDe(antes); if (!clis.length) return null;
    if (X.envLeer) await X.envLeer().catch(() => null);   // what was sent, as it is stored now (the cloud may have brought more)
    const url = c ? c._url : '', nom = l => (X.listaY ? X.listaY(l.map(nombreCli)) : l.map(nombreCli).join(', '));
    // the clients whose web was ever sent (from what this Mesa keeps): one never sent has nothing to lose
    const enviados = []; for (const cli of clis) { try { const Ts = await tablerosDe(cli); if (Ts.length && yaEnviado(cli, Ts, url)) enviados.push(cli); } catch (e) { enviados.push(cli); } }
    if (!enviados.length) return null;
    const no = porque => ({ ok: false, clis: enviados, porque: quitaNo(antes, porque), txt: `No se pudo quitar de la web de ${nom(enviados)}: ${porque}. Queda por enviar.` });
    if (!c || !c.usuario()) return no('no has entrado en su web');
    if (X.locked) return no(X.mira ? 'la Mesa se está usando en otra ventana' : 'la Mesa está en otro aparato');
    if (!MOVIL && X.root().classList.contains('client')) return no('estás en «Vista cliente»');
    try { if (!(await esDueno(c))) return no('has entrado con otra cuenta'); } catch (e) { return no('no se pudo comprobar la cuenta'); }
    for (let i = 0; st.enviando && i < 120; i++) await new Promise(r => setTimeout(r, 500));   // a send in flight first (it may carry it)
    let rows;
    try { rows = await c.leer(`sesiones?select=cliente_id&id=eq.${encodeURIComponent(sid)}`); } catch (e) { return no('no se pudo leer su web'); }
    const tiene = [...new Set((rows || []).map(r => r && r.cliente_id).filter(Boolean))];
    if (tiene.length) {
      try { await c.borrar(`sesiones?id=eq.${encodeURIComponent(sid)}&cliente_id=in.(${tiene.map(x => `"${String(x).replace(/"/g, '')}"`).join(',')})`); }
      catch (e) { return no(String((e && e.message) || e) || 'su web no contestó'); }
    }
    QUITA.delete(sid);
    // its prints, where its month was up to date before it (what was sent of it is now what there is)
    const A = new Map([[sid, antes]]);
    for (const cli of [...new Set([...tiene, ...clis])]) {
      try { const ef = await efectoOjo(cli, A, true); for (const x of ef) if (mesAlDia(x.T, x.h0, url)) await huellaTras(x, url); } catch (e) { /* not counted: its month stays to send */ }
    }
    if (!MOVIL) pedirRepaso();
    return tiene.length ? { ok: true, clis: tiene, txt: `Se quitó de la web de ${nom(tiene)}.` } : { ok: true, clis: [], txt: '' };
  }
  // the clients whose web has this session now (read from the server), for the iPhone's question (D-460); null, not known
  async function enSuWeb(sid) {
    const c = sb(); if (!c || !c.usuario() || !sid) return null;
    try { if (!(await esDueno(c))) return null; const r = await c.leer(`sesiones?select=cliente_id&id=eq.${encodeURIComponent(sid)}`); return [...new Set((r || []).map(x => x && x.cliente_id).filter(Boolean))]; } catch (e) { return null; }
  }

  // ---------- Enviar ----------
  async function esDueno(c) {
    if (st.dueno != null) return st.dueno;
    try { st.dueno = (await c.rpc('es_dueno')) === true; } catch (e) { throw new Error('no se pudo comprobar la cuenta: ' + e.message); }
    return st.dueno;
  }
  // the open board (the battery, a skill): as before
  const enviar = () => enviarLote(null);
  // «Enviar todo» (D-418): every board with something to send, the open one first; one never sent goes only with its own «Enviar» (key)
  const enviarTodo = () => enviarLote('todo');
  const enviarMes = key => enviarLote([key]);
  const PROTEGE = ['por_aprobar', 'aprobada', 'cambios'];   // a state the server keeps against a send of the same version (lesson 88)
  async function enviarLote(que) {
    const X = I(), B = tablero(), c = sb();
    if (!B) return { error: 'sin tablero abierto' };
    if (!c) return { error: 'sin proyecto de la web' };
    if (!c.usuario()) { entrar(); return { error: 'sin sesión' }; }
    if (st.enviando) return { error: 'ya se está enviando' };
    if (X.locked) { const m = 'Esta pestaña está en pausa: recárgala para enviar a la web'; if (X.avisoTurno && X.mira) X.avisoTurno(m); else toast(m, { error: true }); return { error: 'esta pestaña está en pausa' }; }
    const cli = B.client, uno = que === null;
    // Todo va al tablero con el que se pulsó «Enviar»: si se abre otro a mitad, se para (lo ya enviado queda bien enviado).
    // Sending every month (D-418), what was read goes on although another month of the same client is opened meanwhile (B2)
    const sigue = uno ? () => { if (tablero() !== B) throw new Error('cambiaste de tablero mientras se enviaba: vuelve a enviar este'); }
      : () => { const T = tablero(); if (!T || T.client !== cli) throw new Error('cambiaste de cliente mientras se enviaba: vuelve a enviar'); };
    clearTimeout(finT); st.fin = 0; AV = null; st.enviando = { hechos: 0, total: 0 }; X.renderBar();   // un envío a la vez desde el primer clic
    const hechos = [], fallan = [], problemas = [];
    let res0 = null;
    try {
      if (!(await esDueno(c))) throw new Error('esta cuenta no es la de Kevin en el servidor');
      await leerConversacion().catch(() => null); sigue();   // antes de enviar, lo que ha decidido el cliente (y su marca de leído)
      if (M.flush) await M.flush(); sigue();
      let Ts, incompleto = false;
      try { Ts = B.contenido || !X.webTableros ? [B] : await X.webTableros(); } catch (err) { if (!uno) throw err; Ts = [B]; incompleto = true; }   // as before 4.70 (second review)
      sigue();
      if (!Ts || Ts[0] !== B) throw new Error('cambiaste de tablero mientras se enviaba: vuelve a enviar este');
      const ajenos = incompleto ? new Set(await pidsOtros(B)) : null;   // the posts of the boards not read: never hidden
      const ctx = { tareas: await X.idbAll('tareas') }; sigue();
      const Ls = []; for (const T of Ts) { const P = await paquete(T, ctx); sigue(); Ls.push({ B: T, P, pubs: P.publicaciones || [] }); }
      if (Ls[0].P.error) throw new Error(Ls[0].P.error);
      for (const e of Ls) if (!e.P.error) { e.h = await huellas(e.P, cubierto(e, Ls, c._url)); }
      const serv = await leerServidor(cli, B, B.contenido ? null : mesesCli(Ts)); sigue();
      // which boards: the open one (alone, as before); every one with something to send, as the indicator counts it (a month never
      // sent, never); or that one. Only what isn't of a month: with the first board sent before
      let va = uno ? [Ls[0]] : Array.isArray(que) ? Ls.filter(e => que.includes(e.B.key)) : null;
      if (!va) {
        const G = gruposDe(B, Ls.filter(e => !e.P.error), serv, c._url), k = new Set(G.filter(g => !g.nunca && g.key !== '@cli').map(g => g.key));
        va = Ls.filter(e => k.has(e.B.key));
        if (!va.length && G.some(g => g.key === '@cli')) va = Ls.filter(e => !e.P.error && !nunca(e, serv, c._url)).slice(0, 1);
      }
      Ls.filter(e => e.P.error && va.includes(e)).forEach(e => fallan.push([titulo(e.B), e.P.error]));
      const ok = va.filter(e => !e.P.error);
      // its own words first (D-378): a board that names another client or is too big doesn't go; the open one alone, as before
      for (const e of ok) { if (e.P.demasiadas.length) { if (uno) throw new Error(e.P.demasiadas.join(' · ')); fallan.push([titulo(e.B), e.P.demasiadas.join(' · ')]); } else if (e.P.problemas.length) problemas.push(...e.P.problemas.map(x => (uno ? '' : titulo(e.B) + ': ') + x)); }
      if (uno && problemas.length) { dlgProblemas(problemas); return { error: 'nombra a otro cliente', problemas }; }
      const salen = ok.filter(e => !e.P.demasiadas.length && !e.P.problemas.length);
      // another board's: an unread decision of the client that this send would step on (a state the server doesn't keep) waits
      const dec = salen.some(e => e.B !== B) ? await sinLeerDec(c, cli) : [];
      const pisa = e => e.B !== B && e.pubs.some(p => !PROTEGE.includes(p.fila.estado) && serv.get(p.pid) && serv.get(p.pid).estado !== p.fila.estado && dec.some(a => a.pid === p.pid && a.version === p.version));
      salen.filter(pisa).forEach(e => fallan.push([titulo(e.B), 'el cliente decidió en su web algo que aún no has visto: ábrelo y vuelve a enviar']));
      const L = salen.filter(e => !pisa(e));
      // an invoice's PDF not here yet stops the send (D-691, as a session's photos): sent without it, its web lost the PDF and the
      // store its file, while the indicator said «al día» (D-256: what hasn't come down counts as there)
      if (L.length) for (const p of L[0].P.pagos || []) {
        if (!p._pdf) continue;
        let leido = true; const r = await X.idbGet('cfacturas', p._pdf).catch(() => { leido = false; return null; }); if (r && r.blob instanceof Blob) continue;
        // the cloud's placeholder comes down; with no record (an import without it, say) nothing will: upload it again; a failed read, again
        const rc = X.cob && X.cob.get ? X.cob.get(p.id) : null, baja = !!(r && r.blob && typeof r.blob === 'object' && typeof r.blob.__blob === 'string');
        const que = p.factura ? 'la factura ' + p.factura : 'la factura de ' + (rc && X.cob.nombreFrase ? X.cob.nombreFrase(rc) : 'un cobro');
        if (!leido) throw new Error(`no se pudo leer el PDF de ${que} en este navegador: vuelve a enviar`);
        throw new Error(`falta el PDF de ${que} en este navegador: ${baja ? 'espera a que baje y vuelve a enviar' : 'vuelve a subirlo en «Cobros» («Subir PDF») y envía otra vez'}`);
      }
      st.enviando = { hechos: 0, total: L.reduce((t, e) => t + e.pubs.filter(p => p.fila.visible && (!serv.get(p.pid) || serv.get(p.pid).version !== p.version)).length, 0) }; X.renderBar();
      const sube = subidor(c, cli), antesOk = new Map(Ls.filter(e => e.h).map(e => [e, mesAlDia(e.B, e.h, c._url)]));
      let cliHecho = false;
      for (const e of L) {
        try {
          const r = await enviarUno(e, Ls, serv, c, sube, { conCli: !cliHecho, sigue, ajenos });
          cliHecho = true; hechos.push(e); if (e === Ls[0] || uno) res0 = r;
          const at = new Date().toISOString(), l = [[e.B.key, e.h.comb], ['@mes:' + e.B.key, e.h.mes], ['@cli', e.h.cli]];
          if (X.envHuPoner) await X.envHuPoner(cli, c._url, l, at).catch(() => 0);   // in 'enviados' (D-372, D-418); what was sent stays sent if this browser can't write it
          SOLA_MAL.delete(cli);   // its part went by hand: why its invoice couldn't go by itself is old news (revisión)
        } catch (err) {
          if (uno || /^cambiaste de (tablero|cliente)/.test(String(err.message || err))) throw err;
          fallan.push([titulo(e.B), String(err.message || err)]);
        }
      }
      // a month sent for the first time takes the month before of the next one (it covers it): that one was at its web before and
      // still is, only its count changes (B5, second review): its own print, the new one
      if (hechos.length && X.envHuPoner) {
        const l = [];
        for (const e of Ls) { if (!e.h || !(hechos.includes(e) || antesOk.get(e))) continue; const h2 = await huellas(e.P, cubierto(e, Ls, c._url)); if (h2.mes !== e.h.mes) l.push(['@mes:' + e.B.key, h2.mes]); }
        if (l.length) await X.envHuPoner(cli, c._url, l).catch(() => 0);
      }
      olvidar(); st.error = ''; st.clave = B.key; st.cliente = cli;   // what was read is this client's (a count that follows doesn't read it again)
      st.servidor = await leerServidor(cli, B, B.contenido ? null : mesesCli(Ts)).catch(() => null); st.servMeses = st.servidor ? (B.contenido ? '*' : mesesCli(Ts).join(',')) : '';   // what the client sees now: the post's line can say it (D-355)
      if (uno) {
        const P = Ls[0].P, n = res0 ? res0.publicaciones : 0;
        toast(P.esporadico ? `Enviado a la web del cliente: ${res0.sesiones} ${res0.sesiones === 1 ? 'sesión' : 'sesiones'}` : P.contenido ? `Enviado a la web del cliente: ${P.entregas.length} ${P.entregas.length === 1 ? 'entrega' : 'entregas'}` : `Enviado a la web del cliente: ${n} publicaciones`);
        enviado(); return res0;
      }
      if (problemas.length) dlgProblemas(problemas);
      const nom = l => X.listaY ? X.listaY(l) : l.join(', ');
      if (fallan.length) toast((hechos.length ? `Enviado: ${nom(hechos.map(e => titulo(e.B)))}. ` : '') + fallan.map(([t, m]) => `${t}: ${m}`).join('. '), { error: true, queda: true, ms: 12000 });
      else if (hechos.length) toast(B.contenido ? 'Enviado a la web del cliente' : `Enviado a la web del cliente: ${nom(hechos.map(e => titulo(e.B)))}`);
      if (hechos.length && !fallan.length && !problemas.length) enviado();
      return { ok: !fallan.length && !problemas.length, meses: hechos.map(e => e.B.key), fallan: fallan.map(([t, m]) => t + ': ' + m), problemas };
    } catch (e) {
      const m = String(e.message || e);
      toast('No se pudo enviar a la web: ' + m, { error: true });
      return { error: m };
    } finally {
      st.enviando = null; if (I()) { I().renderBar(); pedirRepaso(); }
    }
  }
  const titulo = T => T.contenido ? 'su página' : I().rangeLabel(T.month, T.span || 1, false, T.cycleDay);
  // Foto del perfil del cliente y sus imágenes, sin repetir las que ya están (las rutas son la huella del contenido).
  function subidor(c, cli) {
    let ya = null;
    const s = { n: 0, async subir(ruta, blob) { if (!ya) ya = new Set(await c.listar('fotos', cli).catch(() => [])); const n = ruta.split('/').pop(); if (ya.has(n)) return; await c.subir('fotos', ruta, blob, 'image/jpeg'); ya.add(n); s.n++; } };
    return s;
  }
  // a sporadic client's sessions with the photos of what it sees, reduced (as a post's), and their routes for `firmar` (D-378)
  async function sesionesWeb(lista, cli, sube, sigue) {
    const X = I();
    const imgSes = async fid => {
      const k = 's|' + cli + '|' + fid;
      if (!IMG.has(k)) {
        const rec = await X.idbGet('tfotos', fid).catch(() => null); if (!rec || !(rec.blob instanceof Blob)) return null;
        const g = await lienzoA(rec.blob, null, rec.w || 1440, rec.h || 1440, 1440), m = await lienzoA(g.blob, null, g.w, g.h, 480), h = await sha(await g.blob.arrayBuffer());
        const im = { ruta: `${cli}/s-${h}.jpg`, mini: `${cli}/s-${h}-m.jpg`, an: g.w, al: g.h };
        await sube.subir(im.ruta, g.blob); await sube.subir(im.mini, m.blob); IMG.set(k, im);
      }
      return IMG.get(k);
    };
    for (const x of lista) for (const f of x._fotos || []) {   // first all there: a photo not here yet (it comes down from the cloud later) isn't left out as if sent
      const rec = IMG.has('s|' + cli + '|' + f) ? true : await X.idbGet('tfotos', f).catch(() => null);
      if (rec && rec !== true && !(rec.blob instanceof Blob)) throw new Error(`falta una foto de la sesión «${x.nombre}» en esta Mesa (aún no ha bajado de la nube): espera un momento y vuelve a enviar`);
    }
    const out = [];
    for (const { _fotos, ...x } of lista) {
      const mapa = new Map(); for (const f of _fotos || []) { const im = await imgSes(f); if (im) mapa.set(f, im); } if (sigue) sigue();
      const pon = l => (l || []).map(f => mapa.get(f)).filter(Boolean);
      const contenido = (x.contenido || []).map(a => a.tipo === 'planos' ? { ...a, pestanas: a.pestanas.map(q => ({ ...q, items: q.items.map(it => ({ ...it, fotos: pon(it.fotos) })) })) }
        : a.tipo === 'mood' ? { ...a, grupos: a.grupos.map(g => ({ ...g, fotos: pon(g.fotos) })).filter(g => g.fotos.length) } : a).filter(a => a.tipo !== 'mood' || a.grupos.length);
      out.push({ ...x, contenido, fotos: [...mapa.values()].flatMap(im => [im.ruta, im.mini]) });
    }
    return out;
  }
  // one board, as «Enviar» sent it before D-418 (in the same order); o.conCli: the client's own (its card, payments) goes with
  // the first board of a send that gets through
  async function enviarUno(e, Ls, serv, c, sube, o) {
    const X = I(), B = e.B, P = e.P, cli = B.client, ce = encodeURIComponent(cli), sigue = o.sigue || (() => {});
    const cambian = P.publicaciones.filter(p => p.fila.visible && (!serv.get(p.pid) || serv.get(p.pid).version !== p.version));
    if (o.conCli) {
      let foto = null;
      if (P.cliente._foto && M.files) {
        try {
          const blob = await X.getBlob(P.cliente._foto), f = M.files[P.cliente._foto] || {};
          const g = await lienzoA(blob, null, f.w || 400, f.h || 400, 240), h = await sha(await g.blob.arrayBuffer());
          foto = `${cli}/${h}.jpg`; await sube.subir(foto, g.blob);
        } catch (err) { foto = null; }   // sin foto de perfil, el portal pone sus iniciales
      }
      sigue();
      const { _foto, ...cliente } = P.cliente;
      await c.insertar('clientes', [{ ...cliente, foto }], { upsert: true, conflicto: 'id' });
    }
    const imgs = new Map();
    for (const p of cambian) {
      const k = p.pid + '|' + p.firmaFotos;
      if (!IMG.has(k)) {
        const l = await imagenesDe(p.s, B);
        for (const im of l) { await sube.subir(im.ruta, im._g); await sube.subir(im.mini, im._m); }
        IMG.set(k, l.map(({ ruta, mini, an, al }) => ({ ruta, mini, an, al })));
      }
      imgs.set(p.pid, IMG.get(k));
      st.enviando.hechos++; X.renderBar();
      sigue();
    }
    const filasPub = P.publicaciones.map(p => ({ ...p.fila, pid: p.pid, version: p.version,
      imagenes: imgs.get(p.pid) || (serv.get(p.pid) && serv.get(p.pid).version === p.version ? serv.get(p.pid).imagenes : []) }));
    if (filasPub.length) await c.insertar('publicaciones', filasPub, { upsert: true, conflicto: 'cliente_id,pid' });
    // Lo que ya no está en ningún tablero del cliente deja de verse (no se borra: guarda sus aprobaciones y comentarios).
    const quedan = new Set(Ls.flatMap(x => (x.pubs || []).map(p => p.pid))), propias = new Set(P.publicaciones.map(p => p.pid)), meses = new Set(mesesT(B));
    const sobran = [...serv.values()].filter(r => r.visible && !quedan.has(r.pid) && !propias.has(r.pid) && !(o.ajenos && o.ajenos.has(r.pid)) && (B.contenido || meses.has(r.mes) || (!o.ajenos && !Ls.some(x => x !== e && mesesT(x.B).includes(r.mes))))).map(r => r.pid);
    if (sobran.length) await c.actualizar(`publicaciones?cliente_id=eq.${ce}&pid=in.(${sobran.join(',')})`, { visible: false });
    // Sesiones: primero las de ahora y después se quitan las que ya no están (si algo falla a medias, no se queda sin ninguna).
    const enMeses = m => m.length ? `&mes=in.(${m.map(x => `"${x}"`).join(',')})` : '';
    const sesFilas = P.esporadico ? await sesionesWeb(P.sesiones, cli, sube, sigue) : P.sesiones;
    if (sesFilas.length) await c.insertar('sesiones', sesFilas, { upsert: true, conflicto: 'cliente_id,id' });
    if (P.mesesTablero.length || P.contenido || P.esporadico) await c.borrar(`sesiones?cliente_id=eq.${ce}${P.contenido || P.esporadico ? '' : enMeses(P.mesesTablero)}` + (P.sesiones.length ? `&id=not.in.(${P.sesiones.map(x => `"${x.id.replace(/"/g, '')}"`).join(',')})` : ''));   // de solo contenido, por cliente (D-312)
    if (P.meses.length) await c.insertar('meses', P.meses, { upsert: true, conflicto: 'cliente_id,mes' });
    if (P.mesesQuitar.length) await c.borrar(`meses?cliente_id=eq.${ce}${enMeses(P.mesesQuitar)}`);
    if (o.conCli) {
      // Las facturas en PDF (D-237), en su carpeta privada y nombradas por su huella: un PDF cambiado es otro archivo.
      const yaPdf = new Set(await c.listar('facturas', cli).catch(() => []));
      const filasPago = [], usados = new Set();
      for (const { _pdf, ...p } of P.pagos) {
        let pdf = null;
        if (_pdf) {
          const r = await X.idbGet('cfacturas', _pdf).catch(() => null);
          if (r && r.blob instanceof Blob) {   // a PDF that hasn't come down yet never gets here: the send stops before (D-691)
            const n = (await sha(await r.blob.arrayBuffer())) + '.pdf';
            if (!yaPdf.has(n)) { await c.subir('facturas', `${cli}/${n}`, r.blob, 'application/pdf'); yaPdf.add(n); }
            pdf = `${cli}/${n}`; usados.add(n);
          }
        }
        filasPago.push({ ...p, pdf });
      }
      if (filasPago.length) await c.insertar('pagos', filasPago, { upsert: true, conflicto: 'cliente_id,id' });
      const ids = filasPago.map(p => `"${p.id.replace(/"/g, '')}"`).join(',');
      await c.borrar(`pagos?cliente_id=eq.${ce}` + (ids ? `&id=not.in.(${ids})` : ''));
      const sueltos = [...yaPdf].filter(n => !usados.has(n)).map(n => `${cli}/${n}`);
      if (sueltos.length) await c.quitar('facturas', sueltos).catch(() => null);   // los que ya no son de ningún cobro
    }
    // Las entregas de un cliente de solo contenido (D-297): primero las de ahora y después se quitan las que ya no están
    if (P.contenido && !P.esporadico) {
      if (P.entregas.length) await c.insertar('entregas', P.entregas, { upsert: true, conflicto: 'cliente_id,id' });
      await c.borrar(`entregas?cliente_id=eq.${ce}` + (P.entregas.length ? `&id=not.in.(${P.entregas.map(x => `"${x.id}"`).join(',')})` : ''));
    }
    if (P.esporadico) {                       // its tasks and notes it sees (D-378): first the ones of now, then the others go
      if (P.tareasNotas.length) await c.insertar('tareas_notas', P.tareasNotas.map(conFin), { upsert: true, conflicto: 'cliente_id,id' });
      await c.borrar(`tareas_notas?cliente_id=eq.${ce}` + (P.tareasNotas.length ? `&id=not.in.(${P.tareasNotas.map(x => `"${x.id.replace(/"/g, '')}"`).join(',')})` : ''));
    }
    const ahoraIso = new Date().toISOString();   // lo enviado de cada publicación, campo a campo: la marca y la lista cuentan desde aquí (D-355)
    const tiene = X.envDe && X.espera ? P.publicaciones.filter(p => p.firma && p.fila.visible && p.fila.estado === 'por_aprobar').map(p => { const r = X.envDe(p.s, { client: cli }); return { slot: p.s.id, at: r && r.visible !== false && r.estado === 'por_aprobar' ? r.at : ahoraIso }; }) : [];   // desde cuándo la tiene por aprobar: el primer envío (D-923)
    if (X.envPoner) await X.envPoner(P.publicaciones.filter(p => p.firma).map(p => ({ cliente: cli, slot: p.s.id, ...p.firma, estado: p.fila.estado, orden: p.fila.orden, visible: p.fila.visible, at: ahoraIso }))).catch(() => 0);
    if (tiene.length) await X.espera.enviada(tiene).catch(() => 0);
    for (const [k, q] of QUITA) if (q.clis.includes(cli) && (B.contenido || B.esporadico || mesesT(B).includes(q.mes))) { q.clis = q.clis.filter(x => x !== cli); if (!q.clis.length) QUITA.delete(k); }   // it went with this send, for this client (D-460)
    return { ok: true, publicaciones: filasPub.filter(f => f.visible).length, ocultas: sobran.length, imagenes: [...imgs.values()].reduce((n, l) => n + l.length, 0), subidas: sube.n, sesiones: sesFilas.length };
  }

  // ---------- Diálogos ----------
  // Sin sesión: con la entrada de la Mesa (D-262), a su entrada (recargar: contraseña y, si toca, el código); sin ella, el código.
  function entrar() { if (M.entrada && M.entrada.modo && M.entrada.modo !== 'sin_proyecto') { location.reload(); return; } dlgEntrar(); }
  function dlgEntrar(paso, correo) {
    const X = I();
    X.showDialog('web', paso === 'codigo'
      ? `<button class="x" data-act="close" aria-label="Cerrar">×</button><h3>Mira tu correo</h3>
        <form class="form" data-webform="codigo" autocomplete="off"><p class="webp">Si ${esc(correo)} tiene acceso, te llega un código de 6 cifras. Vale 10 minutos.</p>
        <input type="hidden" name="correo" value="${esc(correo)}"><label for="web-cod">Código</label><input id="web-cod" name="codigo" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="8" required>
        <p class="ferr" hidden></p><div class="row"><button type="button" class="btn2" data-web="entrar">Usar otro correo</button><button type="submit" class="btn">Entrar</button></div></form>`
      : `<button class="x" data-act="close" aria-label="Cerrar">×</button><h3>Web del cliente</h3>
        <form class="form" data-webform="correo" autocomplete="off"><p class="webp">Entra con tu correo para enviar a la web lo que ven tus clientes y leer lo que contestan.</p>
        <label for="web-correo">Correo</label><input id="web-correo" name="correo" type="text" inputmode="email" autocomplete="email" maxlength="120" required>
        <p class="ferr" hidden></p><div class="row"><button type="submit" class="btn">Enviarme el código</button></div></form>`);
  }
  function dlgProblemas(l) {
    const corto = x => String(x).replace(/; el cliente lo ve.*$/, '');
    I().showDialog('web', `<button class="x" data-act="close" aria-label="Cerrar">×</button><h3>No se ha enviado</h3>
      <p class="webp">Hay textos que nombran a otro cliente. El cliente lo vería: dilo sin su nombre (por ejemplo, «una colaboración») y vuelve a enviar.</p>
      <ul class="webl">${l.slice(0, 12).map(x => `<li>${esc(corto(x))}</li>`).join('')}${l.length > 12 ? `<li>y ${l.length - 12} más</li>` : ''}</ul>
      <div class="form"><div class="row"><button type="button" class="btn" data-act="close">Entendido</button></div></div>`);
  }
  async function alEnviarForm(e) {
    const f = e.target.closest && e.target.closest('form[data-webform]'); if (!f) return;
    e.preventDefault(); e.stopPropagation();
    const c = sb(), err = f.querySelector('.ferr'), btn = f.querySelector('button[type=submit]');
    const mal = m => { m = String(m || 'No se pudo').trim(); m = m[0].toUpperCase() + m.slice(1); if (!/[.!?]$/.test(m)) m += '.'; err.textContent = m; err.hidden = false; btn.disabled = false; };
    if (!c) return mal('La web aún no tiene proyecto.');
    btn.disabled = true; err.hidden = true;
    try {
      if (f.dataset.webform === 'correo') {
        const correo = f.correo.value.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return mal('Ese correo no parece bien escrito.');
        await c.pedirCodigo(correo); dlgEntrar('codigo', correo);
      } else {
        await c.verificarCodigo(f.correo.value, f.codigo.value);
        I().closeDetail(); st.dueno = null;
        if (!(await esDueno(c))) toast('Has entrado, pero esta cuenta no es la de Kevin en el servidor: pídele a Claude que la marque', { error: true });
        else toast('Has entrado en la web del cliente');
        pedirRepaso();
      }
    } catch (x) { mal(x.message || String(x)); }
  }
  function alClic(e) {
    const b = e.target.closest && e.target.closest('[data-web]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const a = b.dataset.web;
    if (a === 'entrar') entrar();
    else if (a === 'enviar') enviarTodo();   // in the indicator's list its progress shows there (D-372); every month of the client (D-418)
    else if (a === 'enviar-mes') enviarMes(b.dataset.key);   // a month its web has nothing of yet, on purpose (D-418)
    else if (a === 'lista') abrirLista();
    else if (a === 'abrir') { const X = I(), id = b.dataset.slot; X.closeDetail(); if (id && X.slot && X.slot(id)) X.openDetail(id, 0); }
    else if (a === 'salir') M.web.salir();
    else if (a === 'repasar') { st.error = ''; olvidar(); I().renderBar(); pedirRepaso(); }
  }

  // ---------- Lo que el cliente verá distinto (D-355; su lista, la del indicador desde D-372) ----------
  // Del servidor, que es lo que ve el cliente; la foto o el encuadre, de lo apuntado al enviar (o, sin eso, cuando cambió la
  // publicación y nada más).
  const ESTADO_TXT = { preparando: 'en preparación', por_aprobar: 'por aprobar', aprobada: 'aprobada', cambios: 'pidió cambios', programada: 'programada', publicada: 'publicada' };
  function queCambia(p, r, e) {
    const X = I(), f = p.fila, l = [];
    if (!r) return f.visible ? 'Nueva: aún no está en su web' : 'Cancelada: se guarda oculta en su web';
    if (!f.visible) return 'Cancelada: se oculta en su web';
    if (!r.visible) l.push('vuelve a verse');
    if ((r.caption || '') !== f.caption) l.push('caption');
    const foto = e && e.fotos != null && p.firma ? e.fotos !== p.firma.fotos : null;
    if (r.nombre !== f.nombre || r.tipo !== f.tipo) l.push('nombre o tipo');
    if (X.webFecha(r.fecha) !== X.webFecha(f.fecha) || !!r.sin_hora !== !!f.sin_hora) l.push('fecha u hora');
    if (foto === true || (foto === null && r.version !== p.version && !l.some(x => x !== 'vuelve a verse'))) l.splice(l[0] === 'vuelve a verse' ? 2 : 1, 0, 'foto o encuadre');
    if (veWeb(r.estado, r.fecha) !== veWeb(f.estado, f.fecha)) l.push('estado: ' + (ESTADO_TXT[f.estado] || f.estado));   // at its time, no change (D-419)
    if (r.orden !== f.orden && r.visible) l.push('orden en el feed');
    return l.length ? 'Cambió: ' + X.listaY(l) : 'Cambió';
  }
  // ---------- Lote 4: lo que contestan los clientes (D-244) ----------
  // Las decisiones del cliente ponen el estado como lo pondría Kevin (Aprobado; No aprobado con su motivo en el servidor;
  // retirada, el de sus datos), sin ser un paso de su ⌘Z (lección 87) y solo si son de la versión de ahora. Los comentarios
  // se leen del servidor y se pintan con textContent; Kevin contesta y los marca resueltos desde la ventana de la publicación.
  const C_APR = 'id,cliente_id,pid,version,decision,motivo,diapositiva,autor_nombre,hora';
  const C_COM = 'id,cliente_id,pid,version,diapositiva,texto,autor_nombre,de_kevin,hora,resuelto';
  const conv = new Map();   // tablero → { clave, aprs, coms, visto, pidDe: Map slotId→pid, version: Map pid→versión local, slot: Map pid→publicación }
  const HECHAS = new Set();  // decisiones ya tratadas en esta pestaña: no se vuelven a aplicar si no se pudo guardar lo leído
  const ESTV = { aprobada: 'aprobado', cambios: 'noaprobado' };
  // «Del cliente» only when there is something to read (D-574): a message (its or Kevin's), a «pidió cambios», or a last
  // decision that isn't what the Mesa's state says (of an earlier version, not applied because Kevin had moved it, or taken back).
  // An approval of this version with the post approved or further on (Por programar, Programado, Publicado) is what it says.
  // The Mac's window, the iPhone (its `caja`, from here) and nothing else decide it.
  const SIGUE_APROBADA = ['aprobado', 'programado', 'publicado'];
  const hayCaja = (n, ult, version, est) => n > 0 || (!!ult && !(ult.decision === 'aprobada' && ult.version === version && SIGUE_APROBADA.includes(est)));
  const borradores = new Map(), abiertos = new Set(); let foco = null, convFallo = '';   // the board whose last reading of what it said failed
  // Los pid de los otros tableros del mismo cliente: lo nuevo de ellos se trata al abrirlos, y la marca de leído no los pasa.
  async function pidsOtros(B) {
    const out = [], cli = b => b.client || (String(b.key || '').match(/^(.+)-\d{4}-\d{2}$/) || [])[1];
    for (const b of (await I().idbAll('boards')) || []) if (b && b.key !== B.key && cli(b) === B.client) for (const s of b.slots || []) out.push(await pidDe(B.client, s.id));
    return [...new Set(out)];
  }
  async function leerConversacion(avisar = true) {
    const X = I(), B = X && X.S, c = sb(); if (MOVIL || !B || !c || !c.usuario() || X.locked) return null;   // it applies decisions and writes the Mac's «leído»: never on the iPhone (R2)
    if (!(await esDueno(c))) return null;
    const sigue = () => X.S === B && !X.locked;
    const pubs = await filas(B); if (!sigue()) return null;   // otro tablero mientras se calculaba: nada se aplica a otro
    const cli = encodeURIComponent(B.client), pids = pubs.map(p => p.pid), antes = conv.get(B.key);
    const C0 = { clave: B.key, aprs: [], coms: [], visto: null, pidDe: new Map(pubs.map(p => [p.s.id, p.pid])), version: new Map(pubs.map(p => [p.pid, p.version])), slot: new Map(pubs.map(p => [p.pid, p.s])) };
    if (pids.length) {
      // solo lo de las publicaciones de este tablero, lo más nuevo primero (el servidor da 1000 filas como mucho)
      const en = `&pid=in.(${pids.join(',')})`;
      const [aprs, coms, lec] = await Promise.all([c.leer(`aprobaciones?select=${C_APR}&cliente_id=eq.${cli}${en}&order=hora.desc&limit=1000`),
        c.leer(`comentarios?select=${C_COM}&cliente_id=eq.${cli}${en}&order=hora.desc&limit=1000`), c.leer(`lecturas?select=visto_hasta&cliente_id=eq.${cli}`)]);
      if (!sigue()) return null;
      C0.aprs = (aprs || []).reverse(); C0.coms = (coms || []).reverse(); C0.visto = (lec && lec[0] && lec[0].visto_hasta) || null;
    }
    conv.set(B.key, C0); if (convFallo === B.key) convFallo = '';
    // la decisión nueva de cada publicación: solo si es de la versión de ahora y la Mesa la tiene «En revisión» o en el
    // estado que puso la decisión anterior del cliente; si Kevin la movió después (Programado, Cancelado…), no se toca
    const porPid = new Map(); C0.aprs.forEach(a => { if (!porPid.has(a.pid)) porPid.set(a.pid, []); porPid.get(a.pid).push(a); });
    const aplicar = [], cuenta = { aprobada: 0, cambios: 0, retirada: 0 }, sinTocar = [], fallan = [];
    for (const [pid, l] of porPid) {
      const ult = l[l.length - 1], s = C0.slot.get(pid);
      if (!s || HECHAS.has(ult.id) || (C0.visto && ult.hora <= C0.visto)) continue;
      HECHAS.add(ult.id);
      if (C0.version.get(pid) !== ult.version) continue;   // de una versión anterior: sale en la ventana, no cambia nada
      const prev = l.slice(0, -1).reverse().find(a => a.version === ult.version), ePrev = prev ? ESTV[prev.decision] || '' : '';
      const v = ESTV[ult.decision] || '', est = X.estadoDe(s);
      if (v && est === v) continue;
      const puede = ult.decision === 'retirada' ? !!ePrev && est === ePrev : est === 'aprobar' || (!!ePrev && est === ePrev);
      if (puede) aplicar.push({ s, v, a: ult }); else if (!(ult.decision === 'retirada' && est === 'aprobar')) sinTocar.push({ s, a: ult });
    }
    if (aplicar.length) {
      const r = X.estadoWeb(aplicar.map(x => [x.s.id, x.v]));
      r.forEach((why, i) => { if (why) { fallan.push(aplicar[i].a); HECHAS.delete(aplicar[i].a.id); } else cuenta[aplicar[i].a.decision]++; });
    }
    // la marca de leído (por cliente) llega hasta justo antes de lo primero sin tratar: lo nuevo de otro tablero o lo que falló
    try {
      if (pids.length) {
        const otros = await pidsOtros(B); if (!sigue()) return null;
        let lim = fallan.map(a => a.hora).sort()[0] || null;
        if (otros.length) {
          const fuera = `&pid=in.(${otros.join(',')})` + (C0.visto ? `&hora=gt.${encodeURIComponent(C0.visto)}` : '');
          const [oa, oc] = await Promise.all([c.leer(`aprobaciones?select=hora&cliente_id=eq.${cli}${fuera}&order=hora.asc&limit=1`),
            c.leer(`comentarios?select=hora&cliente_id=eq.${cli}&de_kevin=is.false${fuera}&order=hora.asc&limit=1`)]);
          [oa && oa[0] && oa[0].hora, oc && oc[0] && oc[0].hora].filter(Boolean).forEach(h => { if (!lim || h < lim) lim = h; });
        }
        const max = [...C0.aprs, ...C0.coms].reduce((m, x) => ((!lim || x.hora < lim) && x.hora > m ? x.hora : m), C0.visto || '');
        if (max && max !== C0.visto) { await c.insertar('lecturas', [{ cliente_id: B.client, visto_hasta: max }], { upsert: true, conflicto: 'user_id,cliente_id' }); C0.visto = max; olvidarRespuestas(B.client); }
      }
    } catch (e) { /* se vuelve a intentar en la siguiente lectura; lo ya aplicado no se repite (HECHAS) */ }
    if (sinTocar.length) pendPoner(B.client, sinTocar.map(x => ({ id: x.a.id, slot: x.s.id, decision: x.a.decision, hora: x.a.hora })));   // in the indicator until opened (D-372)
    const n = cuenta.aprobada + cuenta.cambios + cuenta.retirada;
    if ((n || sinTocar.length) && avisar && !X.root().classList.contains('client')) {
      const nom = (X.CL.find(x => x.id === B.client) || {}).name || B.client, pl = (k, u, p) => (k === 1 ? `1 ${u}` : `${k} ${p}`);
      const hechas = [cuenta.aprobada && pl(cuenta.aprobada, 'aprobada', 'aprobadas'), cuenta.cambios && pl(cuenta.cambios, 'con cambios pedidos', 'con cambios pedidos'), cuenta.retirada && pl(cuenta.retirada, 'decisión retirada', 'decisiones retiradas')].filter(Boolean);
      const s0 = sinTocar[0] && sinTocar[0].s, que = { aprobada: 'la aprobó', cambios: 'pidió cambios', retirada: 'retiró su decisión' };
      const no = sinTocar.length === 1 ? `«${X.shortLabel(s0.name, s0.type)}»: ${que[sinTocar[0].a.decision]} en su web, pero ya la habías movido; no la he cambiado`
        : sinTocar.length ? `${sinTocar.length} decisiones de su web sobre publicaciones que ya habías movido; no las he cambiado` : '';
      toast(`${nom}: ` + [hechas.length ? hechas.join(', ') + ' desde su web' : '', no].filter(Boolean).join('. '));
    }
    if (!antes || antes.clave !== C0.clave || JSON.stringify([antes.aprs, antes.coms]) !== JSON.stringify([C0.aprs, C0.coms]) || n) {
      X.render();
      const d = X.root().querySelector('.detail');
      if (d && !d.hidden && d.dataset.slot && C0.pidDe.has(d.dataset.slot) && !d.dataset.dlg) X.refreshDetail();
    }
    return C0;
  }
  const actual = () => { const X = I(), B = X && X.S, C0 = B && conv.get(B.key); return C0 && C0.clave === B.key ? C0 : null; };
  const sinLeer = (C0, pid) => { const l = lsG('mesa-web-leido:' + pid); return C0.coms.filter(x => x.pid === pid && !x.de_kevin && !x.resuelto && x.hora > l).length; };
  // La marca de la casilla: comentarios del cliente sin leer (solo un número; el texto nunca entra en el HTML).
  function marca(s) {
    const X = I(), c = sb(); if (!X || !X.S || !c || !c.usuario() || st.dueno === false || X.root().classList.contains('client')) return '';
    const C0 = actual(), pid = C0 && C0.pidDe.get(s.id); if (!pid) return '';
    const n = sinLeer(C0, pid); if (!n) return '';
    return `<span class="webmk" title="${n === 1 ? '1 comentario del cliente sin leer' : n + ' comentarios del cliente sin leer'}">${ICO_MSG}${n}</span>`;
  }
  const ICO_MSG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>';
  function detalle(s) {
    const X = I(), c = sb(); if (s && X && X.S && !X.root().classList.contains('client')) abierta(s);   // opened: a change of the client's not applied leaves the indicator (D-372)
    if (!c || !c.usuario() || st.dueno === false || !X.S || X.root().classList.contains('client')) return '';
    return `<section class="webdel" data-web-slot="${esc(s.id)}" aria-label="Del cliente"></section>`;
  }
  // ---------- a sporadic client's sessions (D-378): its conversation, as a post's ----------
  // read from the server (the newest 1000), drawn with textContent; Kevin answers and marks them done from the session's sheet;
  // «read» is of this browser and each session, as a post's
  const C_CS = 'id,cliente_id,sesion,texto,autor_nombre,de_kevin,hora,resuelto';
  const CSES = new Map(), CSES_LEE = new Map();   // sporadic id → { coms }; a reading in flight
  function leerSes(cli) {
    if (CSES_LEE.has(cli)) return CSES_LEE.get(cli);
    const p = (async () => {
      const c = sb(), X = I(); if (MOVIL || !c || !c.usuario() || !X || X.mira) return null;   // «mira» asks the server nothing: the window with the turn reads (D-556)
      if (!(await esDueno(c))) return null;
      const l = await c.leer(`comentarios_sesion?select=${C_CS}&cliente_id=eq.${encodeURIComponent(cli)}&order=hora.desc&limit=1000`);
      const v = { coms: (l || []).reverse() }, a = CSES.get(cli); CSES.set(cli, v);
      if (!a || JSON.stringify(a.coms) !== JSON.stringify(v.coms)) { hojaSes(); if (M.calendario && M.calendario.pastillaPintar) M.calendario.pastillaPintar(); }
      return v;
    })().finally(() => CSES_LEE.delete(cli));
    CSES_LEE.set(cli, p); return p;
  }
  const leidoSes = (cli, sid) => lsG(`mesa-web-leido:s:${cli}:${sid}`) || '';
  const sinLeerSes = (cli, sid) => { const v = CSES.get(cli); return v ? v.coms.filter(x => x.sesion === sid && !x.de_kevin && !x.resuelto && x.hora > leidoSes(cli, sid)).length : 0; };
  function sinLeerSesiones(cli) { const v = CSES.get(cli), out = new Map(), T = M.personal && M.personal._p; if (!v) return out;
    for (const sid of new Set(v.coms.map(x => x.sesion))) { const r = T && T.TK ? T.TK.get(sid) : null; if (T && T.TK && !(r && T.clis(r).includes(cli))) continue;   // gone, or no longer its: nothing to open
      const n = sinLeerSes(cli, sid); if (n) out.set(sid, n); } return out; }
  function hojaSes(raiz) { const R = raiz || (I() && I().root && I().root()); if (R && R.querySelectorAll) R.querySelectorAll('[data-web-ses][data-web-cli]').forEach(pintarSes); }
  function pintarSes(sec) {
    const cli = sec.dataset.webCli, sid = sec.dataset.webSes, ro = sec.hasAttribute('data-web-ro'), c = sb(), k = 'ses|' + cli + '|' + sid;
    const tit = () => ro ? nodo('h3', { class: 'pp-hj-comt', text: 'Comentarios' }) : nodo('h4', { class: 'webh', text: 'Del cliente' });
    if (!ro) lugar(sec, '');
    if (!c || !c.usuario() || st.dueno === false) { sec.replaceChildren(...(ro ? [] : [tit(), nodo('p', { class: 'webp', text: !c ? 'Sin proyecto de la web.' : !c.usuario() ? 'Entra en su web para leer lo que comenta.' : 'Has entrado con una cuenta que no es la de Kevin.' })])); return; }
    const v = CSES.get(cli);
    // still reading (D-574): nothing yet in Kevin's sheet; as the client sees it, as before
    if (!v) { if (ro) sec.replaceChildren(tit(), nodo('p', { class: 'webp', text: 'Leyendo lo que ha comentado…' })); else lugar(sec, I().mira ? 'nada' : 'espera');
      leerSes(cli).then(x => { if (!x && st.dueno === false && sec.isConnected) pintarSes(sec); },   // another account: it says so
        () => { if (!ro) lugar(sec, ''); sec.replaceChildren(tit(), nodo('p', { class: 'webp', text: 'No se pudo leer: se vuelve a intentar en un momento.' })); }); return; }
    const coms = v.coms.filter(x => x.sesion === sid), sinL = sinLeerSes(cli, sid);
    const lista = nodo('ol', { class: 'webl' }, coms.map(x => nodo('li', { class: 'webcm' + (x.de_kevin ? ' kv' : '') + (x.resuelto && !ro ? ' res' : '') },
      nodo('span', { class: 'webq' }, nodo('b', { text: x.de_kevin ? (ro ? 'Uribe Visuals' : 'Tú') : x.autor_nombre }), ' · ' + cuando(x.hora) + (x.resuelto && !ro ? ' · resuelto' : '')),
      nodo('p', { text: x.texto }),
      !ro && !x.de_kevin && !x.resuelto ? nodo('button', { type: 'button', class: 'lnk webres', text: 'Marcar como resuelto', onclick: e => resolverSes(x, e.currentTarget, sec) }) : null)));
    if (ro) { sec.replaceChildren(tit(), coms.length ? lista : nodo('p', { class: 'webp', text: 'Aún sin comentarios.' })); return; }
    // nothing said yet (D-574): only the line «Escribir al cliente», which opens the box to write (also with a draft)
    if (!coms.length && !borradores.get(k) && !abiertos.has(k)) {
      const varios = !!sec.parentElement && sec.parentElement.querySelectorAll(':scope > [data-web-ses]').length > 1;   // two sporadics: to whom
      lugar(sec, 'linea', lineaEsc(varios ? 'Escribir a ' + nombreCli(cli) : 'Escribir al cliente', () => { abiertos.add(k); pintarSes(sec); const t = sec.querySelector('.webta'); if (t) t.focus({ preventScroll: true }); }));
      return;
    }
    lugar(sec, '');
    const vivo = sec.querySelector('.webta');
    if (vivo && document.activeElement === vivo) { const o = sec.querySelector('ol.webl'); if (o) o.replaceWith(lista); else if (coms.length) sec.querySelector('.webesc').before(lista); }   // writing: only its list
    else {
      const ta = nodo('textarea', { class: 'webta', rows: '2', placeholder: coms.length ? 'Responder al cliente…' : 'Escribe al cliente…', 'aria-label': coms.length ? 'Responder al cliente' : 'Escribir al cliente', maxlength: '2000' });
      ta.value = borradores.get(k) || '';
      const env = nodo('button', { type: 'button', class: 'btn2 webenv', text: coms.length ? 'Responder' : 'Enviar', disabled: !ta.value.trim() });
      const err = nodo('p', { class: 'ferr', role: 'alert', hidden: true });
      let enviando = false;   // while it checks and sends, writing doesn't light the button again (one message, D-623)
      ta.addEventListener('input', () => { borradores.set(k, ta.value); env.disabled = enviando || !ta.value.trim(); err.hidden = true; });
      env.addEventListener('click', async () => {
        const t = ta.value.trim(); if (!t || enviando) return; enviando = true; env.disabled = true;
        try {
          const mal = await mensajeMal(cli, t);
          if (ta.value.trim() !== t) return;   // written over while checking: what is written now rules, the next click checks it
          if (mal) { err.textContent = mal; err.hidden = false; return; }   // another client's name: not sent, what was written stays (D-623)
          err.hidden = true;
          await sb().insertar('comentarios_sesion', [{ cliente_id: cli, sesion: sid, texto: t }]);
          if (ta.value.trim() === t) { borradores.delete(k); ta.value = ''; }   // what was written meanwhile stays
          await leerSes(cli); const a = document.activeElement, n = sec.isConnected && sec.querySelector('.webta'); if (n && (!a || a === document.body || sec.contains(a))) n.focus({ preventScroll: true });
        } catch (e) { err.textContent = 'No se pudo enviar: ' + (e.message || e); err.hidden = false; }
        finally { enviando = false; env.disabled = !ta.value.trim(); }
      });
      sec.replaceChildren(...[nodo('h4', { class: 'webh' }, 'Del cliente', sinL ? nodo('span', { class: 'webn', text: sinL === 1 ? '1 nueva' : sinL + ' nuevas' }) : null),
        coms.length ? lista : null, nodo('div', { class: 'webesc' }, ta, env), err].filter(Boolean));
    }
    const ult = coms.reduce((m, x) => (x.hora > m ? x.hora : m), '');
    if (ult && ult > leidoSes(cli, sid) && !I().mira) { lsS(`mesa-web-leido:s:${cli}:${sid}`, ult); setTimeout(() => { if (M.calendario && M.calendario.pastillaPintar) M.calendario.pastillaPintar(); }, 0); }   // opened: read
  }
  async function resolverSes(x, b, sec) {
    b.disabled = true;
    try { await sb().actualizar(`comentarios_sesion?id=eq.${encodeURIComponent(x.id)}`, { resuelto: new Date().toISOString() }); await leerSes(x.cliente_id); const sig = sec.querySelector('.webres') || sec.querySelector('.webta'); if (sig) sig.focus({ preventScroll: true }); }
    catch (e) { b.disabled = false; toast('No se pudo marcar como resuelto: ' + (e.message || e), { error: true }); }
  }
  function nodo(tag, at, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(at || {})) { if (v == null || v === false) continue; if (k === 'class') el.className = v; else if (k === 'text') el.textContent = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : String(v)); }
    for (const x of kids.flat()) if (x != null && x !== false) el.append(x.nodeType ? x : document.createTextNode(String(x)));
    return el;
  }
  const cuando = iso => { const X = I(), d = X.localDay(iso), h = X.localTime(iso); return (d === X.hoy() ? 'hoy' : X.fmtDate(d)) + (h ? ' · ' + h : ''); };
  // the box's place (D-574): '' the box, 'linea' only its line «Escribir al cliente», 'espera' its line's place, unseen, while
  // reading (what comes is usually the line: nothing jumps), 'nada' nothing (hidden)
  function lugar(sec, k, ...kids) { sec.classList.toggle('weblinea', k === 'linea'); sec.classList.toggle('webespera', k === 'espera'); sec.classList.toggle('webnada', k === 'nada');
    if (k === 'espera') sec.replaceChildren(nodo('span', { class: 'lnk webabrir', 'aria-hidden': 'true', text: 'Escribir al cliente' })); else if (k) sec.replaceChildren(...kids); }
  const lineaEsc = (txt, fn) => nodo('button', { type: 'button', class: 'lnk webabrir', text: txt, onclick: fn });
  // this window will read the conversation (not on the iPhone, not while it only looks or is paused, not another account's)
  const leera = () => { const X = I(), c = sb(); return !MOVIL && !!c && !!c.usuario() && !!X && !X.locked && st.dueno !== false; };
  function pintarDetalle(d) {
    const sec = d && d.querySelector('.webdel'); if (!sec) return;
    const X = I(), B = X.S, id = sec.dataset.webSlot, C0 = actual(), pid = C0 && C0.pidDe.get(id);
    // still reading what it said: nothing yet (its line or its box comes with the reading, D-574)
    if (!C0) {
      const k0 = B && B.key, fallo = () => { lugar(sec, ''); sec.replaceChildren(nodo('h4', { class: 'webh', text: 'Del cliente' }), nodo('p', { class: 'webp', text: 'No se pudo leer lo que ha contestado: se vuelve a intentar en un momento.' })); };
      if (leera() && convFallo === k0) fallo(); else lugar(sec, leera() ? 'espera' : 'nada');   // a failed reading isn't «nothing», also when it is drawn again
      const quieto = () => sec.isConnected && sec.classList.contains('webespera') && !actual();   // still waiting for this reading
      leerConversacion().then(C => { if (!C && quieto() && !leera()) lugar(sec, 'nada'); },   // it won't read (another account…)
        () => { convFallo = k0; if (quieto()) fallo(); });
      return; }
    const vAhora = C0.version.get(pid), serv = st.servidor && st.servidor.get(pid);
    sec.toggleAttribute('data-sin-serv', !serv);   // se repinta cuando llega lo del servidor
    const aprs = C0.aprs.filter(a => a.pid === pid), coms = C0.coms.filter(x => x.pid === pid), ult = aprs[aprs.length - 1];
    const sinL = sinLeer(C0, pid);
    const items = [...coms.map(x => ({ t: x.hora, x })), ...aprs.filter(a => a.decision === 'cambios').map(a => ({ t: a.hora, a }))].sort((p, q) => p.t.localeCompare(q.t));
    const lista = nodo('ol', { class: 'webl' }, items.map(({ x, a }) => {
      const r = x || a, vieja = r.version !== vAhora, res = !!(x && x.resuelto);
      return nodo('li', { class: 'webcm' + (x && x.de_kevin ? ' kv' : '') + (vieja || res ? ' res' : '') },
        nodo('span', { class: 'webq' }, nodo('b', { text: x && x.de_kevin ? 'Tú' : r.autor_nombre }), ' · ' + cuando(r.hora) + (a ? ' · pidió cambios' : '') + (vieja ? ' · de una versión anterior' : '') + (res ? ' · resuelto' : '')),
        r.diapositiva ? nodo('span', { class: 'websl', text: 'Diapositiva ' + r.diapositiva }) : null,
        nodo('p', { text: x ? x.texto : a.motivo }),
        x && !x.de_kevin && !x.resuelto ? nodo('button', { type: 'button', class: 'lnk webres', text: 'Marcar como resuelto', onclick: e => resolver(x, e.currentTarget, d) }) : null);
    }));
    const empieza = !items.length;   // sin conversación, Kevin la empieza
    const ta = nodo('textarea', { class: 'webta', rows: '2', placeholder: empieza ? 'Escribe al cliente…' : 'Responder al cliente…', 'aria-label': empieza ? 'Escribir al cliente' : 'Responder al cliente', maxlength: '2000' });
    ta.value = borradores.get(pid) || '';
    const env = nodo('button', { type: 'button', class: 'btn2 webenv', text: empieza ? 'Enviar' : 'Responder', disabled: !ta.value.trim() });
    const err = nodo('p', { class: 'ferr', role: 'alert', hidden: true });
    let enviando = false;   // while it checks and sends, writing doesn't light the button again (one message, D-623)
    ta.addEventListener('input', () => { borradores.set(pid, ta.value); env.disabled = enviando || !ta.value.trim(); err.hidden = true; });
    ta.addEventListener('focus', () => { foco = pid; });
    ta.addEventListener('blur', e => { if (e.relatedTarget) foco = null; });
    env.addEventListener('click', async () => {
      const t = ta.value.trim(); if (!t || !serv || enviando) return; enviando = true; env.disabled = true;
      try {
        const mal = await mensajeMal(B.client, t, id);
        if (ta.value.trim() !== t) return;   // written over while checking: what is written now rules, the next click checks it
        if (mal) { err.textContent = mal; err.hidden = false; return; }   // another client's name: not sent, what was written stays (D-623)
        err.hidden = true;
        await sb().insertar('comentarios', [{ cliente_id: B.client, pid, version: serv.version, texto: t }]);
        if (ta.value.trim() === t) { borradores.delete(pid); ta.value = ''; }   // what was written meanwhile stays
        foco = pid;
        await leerConversacion(false); pintarDetalle(d);   // su respuesta a la vista enseguida, con el foco en el campo
      } catch (e) { err.textContent = 'No se pudo enviar: ' + (e.message || e); err.hidden = false; }
      finally { enviando = false; env.disabled = !ta.value.trim(); }
    });
    // la última decisión arriba, salvo «pidió cambios», que ya va en la lista con su motivo
    const estado = ult && ult.decision !== 'cambios' ? nodo('p', { class: 'webp' }, nodo('b', { text: ult.autor_nombre }), ' ' + ({ aprobada: 'la aprobó', retirada: 'retiró su decisión' }[ult.decision]) + ' · ' + cuando(ult.hora) + (ult.version !== vAhora ? ' · era una versión anterior' : '')) : null;
    // nothing to read (D-574): in the box's place only the line «Escribir al cliente», which opens the box to write (also with a
    // draft); not in its web yet, nothing
    const s = B && B.slots.find(x => x.id === id);
    if (!hayCaja(items.length, ult, vAhora, s ? X.estadoDe(s) : '') && !ta.value && !abiertos.has(pid)) {
      if (!serv) { lugar(sec, !st.servidor && !st.error && leera() ? 'espera' : 'nada'); return; }   // what its web has: still reading, its place
      lugar(sec, 'linea', lineaEsc('Escribir al cliente', () => { abiertos.add(pid); foco = pid; pintarDetalle(d); }));
      return;
    }
    lugar(sec, '');
    sec.replaceChildren(...[nodo('h4', { class: 'webh' }, 'Del cliente', sinL ? nodo('span', { class: 'webn', text: sinL === 1 ? '1 nueva' : sinL + ' nuevas' }) : null), estado,
      items.length ? lista : null,
      serv ? nodo('div', { class: 'webesc' }, ta, env) : nodo('p', { class: 'webp', text: 'Envía esta publicación a la web para poder escribir aquí.' }), err].filter(Boolean));
    if (items.length) lista.scrollTop = lista.scrollHeight;   // lo último, a la vista
    if (foco === pid) { ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); }
    const ult2 = coms.reduce((m, x) => (x.hora > m ? x.hora : m), '');
    if (ult2 && ult2 > lsG('mesa-web-leido:' + pid) && !X.mira) {   // «read» is the working window's (D-556)
      lsS('mesa-web-leido:' + pid, ult2); setTimeout(() => X.renderFeed && X.renderFeed(), 0); }
  }
  async function resolver(x, b, d) {
    b.disabled = true;
    try {
      await sb().actualizar(`comentarios?id=eq.${encodeURIComponent(x.id)}`, { resuelto: new Date().toISOString() });
      await leerConversacion(false); pintarDetalle(d);
      const sig = d.querySelector('.webres') || d.querySelector('.webta'); if (sig) sig.focus({ preventScroll: true });   // el foco no se va detrás del diálogo
    } catch (e) { b.disabled = false; toast('No se pudo marcar como resuelto: ' + (e.message || e), { error: true }); }
  }
  // ---------- «Ha contestado» en la página personal (D-244) ----------
  // Lo que los clientes han dicho desde su web y Kevin aún no ha visto (posterior a su marca de leído de ese cliente): la página
  // personal lo pone en «Esperando al cliente». Se lee cada 2 minutos; al abrir el tablero del cliente queda leído.
  const RESP = new Map();   // 'cliente|slotId' → 'aprobó' · 'pidió cambios' · 'retiró su decisión' · 'ha comentado'
  // ---- inicio-mesa · lote 4 ----
  // What the client wrote when asking for changes (D-926): of the ones still in «No aprobado», whether read or not and however old; its last
  // decision of each. In this tab's memory only. LEIDO says if the last look went well: a look that fails is not «nobody said anything» (D-927)
  // PIDIO: the ones whose last new decision is to ask for changes, whatever it said after and of whichever version. MIRADO: the ones looked at
  const MOTIVO = new Map(), PIDIO = new Set(), MIRADO = new Set(), LEIDO = { at: 0, mal: '' };   // 'cliente|slotId' → { motivo, hora }; mal: '' · 'sesion' · 'red' · 'mira'
  async function leerMotivos(X, c) {
    const por = new Map();   // cliente → Map(pid → slot)
    for (const b of (await X.idbAll('boards')) || []) {
      const cli = b && (b.client || (String(b.key || '').match(/^(.+)-\d{4}-\d{2}$/) || [])[1]); if (!cli) continue;
      for (const s of b.slots || []) if ((s.estado && s.estado.v === 'noaprobado') || PIDIO.has(cli + '|' + s.id)) { if (!por.has(cli)) por.set(cli, new Map()); por.get(cli).set(await pidDe(cli, s.id), s.id); }
    }
    const out = new Map(), vistas = [...por].flatMap(([cli, m]) => [...m.values()].map(id => cli + '|' + id));
    for (const [cli, m] of por) for (let i = 0, ps = [...m.keys()]; i < ps.length; i += 40) {   // by parts: the server gives 1.000 rows at most
      const l = await c.leer(`aprobaciones?select=pid,decision,motivo,hora&cliente_id=eq.${encodeURIComponent(cli)}&pid=in.(${ps.slice(i, i + 40).join(',')})&order=hora.desc&limit=1000`), ya = new Set();
      for (const a of [...(l || [])].sort((x, y) => (x.hora < y.hora ? 1 : -1))) { if (ya.has(a.pid)) continue; ya.add(a.pid); if (a.decision === 'cambios') out.set(cli + '|' + m.get(a.pid), { motivo: String(a.motivo || '').trim(), hora: a.hora }); }
    }
    return { out, vistas };
  }
  let leeQ = null, leyendo = false;   // leyendo: somebody asked while it was reading, and said so: painted again when it ends
  // everything the clients said, in one look; the ones who ask while it goes get the same one
  function leerRespuestas() {
    if (leeQ) return leeQ;
    const foto = () => JSON.stringify([LEIDO.mal, [...MOTIVO], [...PIDIO]]), antes = foto(); leyendo = false;
    const p = leeQ = (async () => {
      const X = I(), c = sb();
      try {
        if (!X || !c) { LEIDO.mal = ''; return; }
        if (X.locked && !MOVIL) { LEIDO.mal = 'mira'; return; }
        if (!c.usuario() || !(await esDueno(c))) { LEIDO.mal = 'sesion'; return; }
        await leerRespuestasYa();
        if (!MOVIL) { const m = await leerMotivos(X, c); MOTIVO.clear(); m.out.forEach((v, k) => MOTIVO.set(k, v)); MIRADO.clear(); m.vistas.forEach(k => MIRADO.add(k)); }
        LEIDO.at = X.ahora ? X.ahora() : Date.now(); LEIDO.mal = '';
      } catch (e) { LEIDO.mal = c && !c.usuario() ? 'sesion' : 'red'; }
    })().finally(() => {
      leeQ = null;
      if (!MOVIL && (leyendo || antes !== foto()) && M.personal && M.personal.abierta && M.personal.abierta()) M.personal.render();
    });
    return p;
  }
  const motivo = (cli, id) => MOTIVO.get(cli + '|' + id) || null, pide = (cli, id) => PIDIO.has(cli + '|' + id), mirado = (cli, id) => MIRADO.has(cli + '|' + id);
  const lectura = () => { if (leeQ) leyendo = true; return { ...LEIDO, leyendo: !!leeQ }; };
  // ---- /inicio-mesa · lote 4 ----
  function olvidarRespuestas(cli) {
    let n = 0; for (const k of [...RESP.keys()]) if (k.startsWith(cli + '|')) { RESP.delete(k); PIDIO.delete(k); n++; }
    if (n && M.personal && M.personal.abierta && M.personal.abierta()) M.personal.render();
  }
  async function leerRespuestasYa() {
    const X = I(), c = sb(); if (!X || !c || !c.usuario() || (X.locked && !MOVIL)) return;   // the iPhone reads while the Mac has the Mesa (it only reads, D-267)
    if (!(await esDueno(c))) return;
    const desde = new Date(Date.now() - 60 * 864e5).toISOString();
    const [aprs, coms, lec] = await Promise.all([c.leer(`aprobaciones?select=cliente_id,pid,version,decision,hora&hora=gt.${desde}&order=hora.asc`),
      c.leer(`comentarios?select=cliente_id,pid,hora&de_kevin=is.false&resuelto=is.null&hora=gt.${desde}&order=hora.asc`), c.leer('lecturas?select=cliente_id,visto_hasta')]);
    const visto = new Map((lec || []).map(r => [r.cliente_id, r.visto_hasta]));
    const nuevo = new Map();   // 'cli|pid' → la última cosa nueva
    for (const a of aprs || []) if (!visto.get(a.cliente_id) || a.hora > visto.get(a.cliente_id)) nuevo.set(a.cliente_id + '|' + a.pid, { ...a, dec: true });
    for (const x of coms || []) { const k = x.cliente_id + '|' + x.pid, o = nuevo.get(k); if ((!visto.get(x.cliente_id) || x.hora > visto.get(x.cliente_id)) && (!o || x.hora > o.hora)) nuevo.set(k, x); }
    const dec = new Map(), pid = new Set(); for (const x of aprs || []) { const k = x.cliente_id + '|' + x.pid, o = dec.get(k); if (nuevo.has(k) && (!visto.get(x.cliente_id) || x.hora > visto.get(x.cliente_id)) && (!o || x.hora > o.hora)) dec.set(k, x); }   // its last new decision, whatever it wrote after
    const clis = new Set([...nuevo.values()].map(x => x.cliente_id)), out = new Map();
    if (clis.size) {
      for (const b of (await X.idbAll('boards')) || []) {
        const cli = b && (b.client || (String(b.key || '').match(/^(.+)-\d{4}-\d{2}$/) || [])[1]); if (!clis.has(cli)) continue;
        for (const s of b.slots || []) {
          const kp = cli + '|' + await pidDe(cli, s.id), x = nuevo.get(kp); if (!x) continue;
          if ((dec.get(kp) || {}).decision === 'cambios') pid.add(cli + '|' + s.id);
          let t = 'ha comentado';
          if (x.dec) { const v = (await fila(s, b, 0).catch(() => null) || {}).version; t = v === x.version ? { aprobada: 'aprobó', cambios: 'pidió cambios', retirada: 'retiró su decisión' }[x.decision] : 'ha contestado'; }
          out.set(cli + '|' + s.id, t);
        }
      }
    }
    PIDIO.clear(); pid.forEach(k => PIDIO.add(k));
    if (JSON.stringify([...out]) === JSON.stringify([...RESP])) return;
    RESP.clear(); out.forEach((v, k) => RESP.set(k, v));
    if (M.personal && M.personal.abierta && M.personal.abierta()) M.personal.render();
  }
  const contestado = (cli, id) => RESP.get(cli + '|' + id) || '';
  // ---------- the iPhone (D-267): read and reply, nothing else ----------
  // A board's decisions and comments as they are on the server, for the phone: never estadoWeb (the Mac applies them, D-244)
  // nor `lecturas` (the Mac's «leído»: with it the Mac would skip decisions). The phone's own «leído», in its localStorage.
  async function conversacion(B) {
    const c = sb(); if (!B || !c || !c.usuario()) return null;
    if (!(await esDueno(c))) return null;
    const X = I(), pubs = await filas(B), cli = encodeURIComponent(B.client), porSlot = {};
    if (!pubs.length) return { porSlot };
    const en = `&pid=in.(${pubs.map(p => p.pid).join(',')})`;
    const [aprs, coms, serv] = await Promise.all([c.leer(`aprobaciones?select=${C_APR}&cliente_id=eq.${cli}${en}&order=hora.desc&limit=1000`),
      c.leer(`comentarios?select=${C_COM}&cliente_id=eq.${cli}${en}&order=hora.desc&limit=1000`), leerServidor(B.client, B)]);
    const A = (aprs || []).slice().reverse(), C = (coms || []).slice().reverse();
    for (const p of pubs) {
      const a = A.filter(x => x.pid === p.pid), cs = C.filter(x => x.pid === p.pid), ult = a[a.length - 1], sv = serv && serv.get(p.pid), leido = lsG('mesa-web-leido:' + p.pid);
      const items = [...cs.map(x => ({ t: x.hora, x })), ...a.filter(z => z.decision === 'cambios').map(z => ({ t: z.hora, a: z }))].sort((u, v) => u.t.localeCompare(v.t))
        .map(({ x, a: z }) => { const r = x || z; return { id: r.id, de: x && x.de_kevin ? 'tu' : 'cliente', autor: x && x.de_kevin ? 'Tú' : r.autor_nombre || '', hora: r.hora, texto: x ? x.texto : z.motivo || '', diapositiva: r.diapositiva || null, vieja: r.version !== p.version, resuelto: !!(x && x.resuelto), pidioCambios: !x }; });
      porSlot[p.s.id] = { pid: p.pid, version: p.version, decision: ult ? { tipo: ult.decision, autor: ult.autor_nombre || '', hora: ult.hora, motivo: ult.motivo || '', vieja: ult.version !== p.version } : null,
        items, sinLeer: cs.filter(x => !x.de_kevin && !x.resuelto && x.hora > leido).length, ultima: cs.reduce((m, x) => (x.hora > m ? x.hora : m), ''), puedeEscribir: !!sv,
        caja: hayCaja(items.length, ult, p.version, X.estadoDe(p.s, B)) };   // its box or only the line (D-574)
    }
    return { porSlot };
  }
  async function contestar(B, slotId, texto, sigue) {   // to the client's web, with Kevin's session; the Mesa isn't taken (D-267). sigue(): false if it was written over while checking: nothing goes ({ cambiado }, D-623)
    const c = sb(), t = String(texto || '').trim();
    if (!t) return { error: 'Escribe algo para el cliente.' };
    if (t.length > 2000) return { error: 'Como mucho 2.000 caracteres.' };
    if (!B || !c || !c.usuario()) return { error: 'Sin sesión: entra otra vez.' };
    if (!(await esDueno(c))) return { error: 'Esta cuenta no es la de la Mesa.' };
    if (!B.slots.some(x => x.id === slotId)) return { error: 'Esa publicación ya no está.' };
    const mal = await mensajeMal(B.client, t, slotId);
    if (sigue && !sigue()) return { cambiado: true };   // written over while checking: what is written now rules, the next tap checks it
    if (mal) return { error: mal };   // another client's name (D-623)
    try {
      const pid = await pidDe(B.client, slotId), sv = ((await leerServidor(B.client, B)) || new Map()).get(pid);
      if (!sv) return { error: 'Envía esta publicación a la web desde el escritorio para poder escribir aquí.' };
      await c.insertar('comentarios', [{ cliente_id: B.client, pid, version: sv.version, texto: t }]);
      return { ok: true };
    } catch (e) { return { error: 'No se pudo enviar: ' + ((e && e.message) || e) }; }
  }
  const leido = (pid, hora) => { if (pid && hora && hora > lsG('mesa-web-leido:' + pid)) lsS('mesa-web-leido:' + pid, hora); };
  // What the client and Kevin said about a post, for its window in the vista cliente (D-295): only what was already read for
  // this board (leerConversacion), never a reading of its own nor «leído» (lesson 140); null if nothing was read.
  function hilo(B, slotId) {
    const C0 = B && conv.get(B.key), pid = C0 && C0.pidDe && C0.pidDe.get(slotId); if (!pid) return null;
    const ver = C0.version && C0.version.get(pid);
    return [...(C0.coms || []).filter(c => c.pid === pid).map(c => ({ t: c.hora, autor: c.autor_nombre || (c.de_kevin ? 'Kevin' : ''), kv: !!c.de_kevin, texto: c.texto || '', diapositiva: c.diapositiva || null, vieja: !!ver && c.version !== ver })),
      ...(C0.aprs || []).filter(a => a.pid === pid && a.decision === 'cambios').map(a => ({ t: a.hora, autor: a.autor_nombre || '', kv: false, cambios: true, texto: a.motivo || '', diapositiva: a.diapositiva || null, vieja: !!ver && a.version !== ver }))]
      .sort((a, b) => String(a.t).localeCompare(String(b.t)));
  }
  let listoP = null;
  const listo = () => listoP || (listoP = new Promise((res, rej) => {
    const t0 = Date.now(), t = setInterval(() => {
      if (window.Supa && I() && I().estilo && I().capFinal && I().mesOtros && I().estadoWeb && I().cob) { clearInterval(t); res(); }
      else if (Date.now() - t0 > 30000) { clearInterval(t); rej(new Error('mesa.js o supa.js sin cargar')); }
    }, 50);
  }));
  let tic = 0, tic2 = 0;
  M.web = {
    version: VERSION, barra, enviar, paquete, listo, marca, detalle, pintarDetalle, leer: leerConversacion, contestado, leerRespuestas, motivo, pide, mirado, lectura, estadoYa, estadoZ, conversacion, contestar, leido, hilo,
    estado: () => { const c = sb(); return { proyecto: !!c, sesion: !!(c && c.usuario()), cambios: st.cambios, enviando: !!st.enviando, error: st.error, grupos: (st.grupos || []).map(g => ({ key: g.key, titulo: g.titulo, n: g.filas.length, nunca: !!g.nunca })) }; },
    enviarTodo: () => enviarTodo(), enviarMes: k => enviarMes(k),   // D-418
    sabe: B => !!(B && st.servidor && st.cliente === B.client),   // the server read with every month of the client (D-418)   // ya leyó del servidor lo de este tablero: la ventana puede decir «Aún no está en la web» (D-355)
    lista: () => abrirLista(),   // the indicator's list (D-372)
    _que: queCambia,   // la batería (NF8)
    entrar: () => entrar(),
    salir: async () => { const c = sb(); if (c) await c.salir(); st.servidor = null; st.cambios = null; st.dueno = null; if (I()) I().renderBar(); },
    repasar: () => { olvidar(); return repaso(true); },
    // tocado: a session or a delivery moved in a calendar, what isn't a post is read again (D-373)
    hojaSes, leerSes, sinLeerSes, coms: cli => (CSES.get(cli) || { coms: [] }).coms.slice(),   // a sporadic client's conversation (D-378)
    ojoYa: async () => { if (!OJO.t) return; clearTimeout(OJO.t); OJO.t = 0; quitarAvisoOjo(); await ojoVa(); },   // the eye's change waiting for its 10 s, sent now (a window that loses the turn, lot 4)
    // is this account Kevin's? true or false, as the server says; null, not known yet (no session, no network), which is not «no» (D-816)
    dueno: async () => { const c = sb(), u = c && c.usuario(); if (!u) return null; let r = null; try { r = await esDueno(c); } catch (e) { return null; } const v = sb() === c && c.usuario(); return v && v.id === u.id ? r : null; },
    _sb: () => sb(), avisos, avance, abierta, tocado: () => { st.extraT = 0; pedirRepaso(); }, _test: { olvidar: () => olvidar(), fila: (s, B, orden = 0) => fila(s, B, orden), AUTO_MAL, ojoYa: async () => { clearTimeout(OJO.t); OJO.t = 0; await ojoVa(); }, QUITA, SOLAS, SOLA_MAL, sinDueno: () => { st.dueno = null; }, sinConv: () => conv.clear() },
    ojo: (id, antes) => ojo(id, antes),   // an eye opened or closed (sesiones.js, personal.js; D-420)
    quitarSesion: antes => quitarSesion(antes), enSuWeb: sid => enSuWeb(sid),   // a session eliminated goes from its web (D-460)
    solas: forzar => { solasPedir(); return forzar ? solasWeb(true) : null; },   // the Mesa made an invoice alone (D-533): to its web if nothing else changed (D-534)
    _off: () => { OFF.splice(0).forEach(f => f()); clearInterval(tic); clearInterval(tic2); clearTimeout(repasoT); clearTimeout(OJO.t); clearTimeout(solasT); },
  };
  if (!document.documentElement.hasAttribute('data-movil')) listo().then(() => {   // the iPhone (D-267): no start of its own; it only reads and replies
    on(document, 'click', alClic, true);
    on(document, 'submit', alEnviarForm, true);
    on(document, 'visibilitychange', () => { if (!document.hidden) { st.servidor = null; st.servMeses = ''; st.extraOk = false; st.firma = ''; TAB.clear(); pedirRepaso(); leerConversacion().catch(() => null); leerRespuestas().catch(() => null); } });
    I().estilo('mesa-web-css', ESTILO);
    // Cada 3 s con la pestaña a la vista: si el tablero cambió, se vuelve a contar (solo huellas, sin imágenes).
    tic = setInterval(() => { if (!document.hidden && sb() && tablero()) repaso().catch(() => { /* st.error */ }); if (!document.hidden && sb() && sb().usuario() && I().cob && I().cob.esSola && solaPend(I(), Date.now()).length) solasWeb().catch(() => null); }, 3000);   // an invoice the Mesa made alone, not looked at in this tab yet (D-534): also on the next opening
    tic2 = setInterval(() => { if (document.hidden || !sb()) return; const B0 = tablero(); if (B0 && B0.esporadico) leerSes(B0.client).catch(() => { /* el siguiente */ }); if (I().S) leerConversacion().catch(() => { /* el siguiente */ }); leerRespuestas().catch(() => { /* el siguiente */ }); }, 120000);
    I().renderBar(); pedirRepaso(); leerRespuestas().catch(() => null);
  }).catch(() => { (window.MESA_CARGA = window.MESA_CARGA || {}).web = 'fallo'; });
  const ESTILO = `#mesa .webbtn{white-space:nowrap;border-color:var(--line);color:var(--ink);font-weight:600}
#mesa.client .webbtn,#mesa.client .webmk,#mesa.client .webdel{display:none}
#mesa .avprog{position:relative;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:204px;max-width:100%;min-height:32px;padding:0 15px;border-radius:var(--r-pill);overflow:hidden;color:var(--ink);font-size:13px;font-weight:600;font-variant-numeric:tabular-nums;box-shadow:inset 0 0 0 1px var(--line)}
#mesa .avprog i{position:absolute;inset:0;background:color-mix(in srgb,var(--acc-soft),var(--acc) 22%);transform:scaleX(0);transform-origin:0 50%}#mesa .avprog.ok{color:var(--ok-ink,var(--ok));box-shadow:none}#mesa .avprog.ok i{background:color-mix(in srgb,var(--ok) 16%,var(--panel))}
#mesa .avprog>span{position:relative;display:inline-flex;align-items:center;gap:6px}#mesa .avprog svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2.8;stroke-linecap:round;stroke-linejoin:round}#mesa .avprog path{stroke-dasharray:1}
#mesa .webenv{display:flex;justify-content:flex-end;margin:16px 0 0}
#mesa .mchip.webbtn.hay{background:var(--acc-soft);color:var(--acc-ink);border-color:transparent}
#mesa .mchip.webbtn.hay:hover{background:color-mix(in srgb,var(--acc-soft),var(--acc) 12%);border-color:transparent;color:var(--acc-ink)}
#mesa .mchip.webbtn.mal,#mesa .mchip.webbtn.mal:hover{color:var(--red)}
#mesa .mchip.webbtn.ghost{border-color:transparent;color:var(--ink-2);font-weight:400}
#mesa span.webbtn.quieto{pointer-events:none;border-color:transparent;background:var(--bg-2);color:var(--ink-2);font-weight:400;font-variant-numeric:tabular-nums}
#mesa .webbtn .w2n{display:none}
@media (max-width:1180px){#mesa .webbtn .w1{display:none}}
@media (max-width:1000px){#mesa .webbtn .w2{display:none}#mesa .webbtn .w2n{display:inline}}
#mesa .cell:has(.webmk) .lab{padding-right:44px}
#mesa .detail[data-dlg="web"]{align-items:flex-start;padding-top:clamp(16px,10vh,96px)}
#mesa #web-cod{max-width:14ch;font-variant-numeric:tabular-nums;letter-spacing:.2em}
#mesa .webp{margin:0 0 12px;color:var(--mute);font-size:13px;line-height:1.5}
#mesa .dlg .webl{margin:0 0 12px;padding-left:18px;font-size:13px;line-height:1.45;color:var(--ink-2)}
#mesa .webdel{margin:0 0 14px;padding:12px 14px;border-radius:12px;background:var(--bg);display:flex;flex-direction:column;gap:10px}
/* nothing to read (D-574): only its line, in the box's place; not in its web yet, nothing */
#mesa .webdel.weblinea,#mesa .webdel.webespera{background:none;padding:0;border-radius:0;flex-direction:row}
#mesa .webdel.webnada{display:none}
#mesa .webdel .ferr{margin:0}
#mesa .webdel .webabrir{white-space:nowrap;font-size:13px;font-weight:400;min-height:32px;padding:4px 6px;margin:-4px -6px}
#mesa .webdel.webespera{visibility:hidden}
#mesa .pp-hj-del .webabrir{white-space:normal;text-align:left;padding:4px 8px;margin:-4px -8px;border-radius:var(--r-pill);transition:background var(--d1) var(--ease)}#mesa .pp-hj-del .webabrir:hover{text-decoration:none;background:var(--acc-soft)}
#mesa .webh{margin:0;font-size:13px;font-weight:800;display:flex;align-items:center;gap:8px;letter-spacing:-.02em}
#mesa .webn{font-size:11px;font-weight:600;background:var(--acc);color:var(--on-acc);border-radius:999px;padding:1px 7px}
#mesa .webdel .webp{margin:0}#mesa .webdel .webp b{color:var(--ink)}
#mesa .webdel .webl{list-style:none;margin:0;padding:0 4px 0 0;display:flex;flex-direction:column;gap:10px;max-height:260px;overflow:auto;overscroll-behavior:contain}
#mesa .webcm{display:flex;flex-direction:column;gap:2px}
#mesa .webcm.kv{padding-left:10px;border-left:2px solid var(--line-strong)}
#mesa .webcm.res p{color:var(--mute)}
#mesa .webq{font-size:12px;color:var(--mute)}#mesa .webq b{color:var(--ink);font-weight:400}
#mesa .webcm p{margin:0;font-size:13px;line-height:1.45;color:var(--ink);white-space:pre-wrap;overflow-wrap:anywhere}
#mesa .websl{align-self:flex-start;font-size:11px;background:var(--bg-2);border-radius:999px;padding:1px 8px;color:var(--ink-2)}
#mesa .webres{align-self:flex-start;font-size:12px;padding:4px 0}
#mesa .webesc{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;align-items:flex-end}
#mesa .webta{flex:1 1 220px;min-height:52px;resize:vertical;border:1px solid var(--line);border-radius:var(--r-md);background:var(--panel-2);color:var(--ink);padding:8px 10px;font:inherit;font-size:13px;line-height:1.4}
#mesa .webta:focus{outline:0;border-color:var(--ink);box-shadow:0 0 0 3px var(--ring)}
#mesa .webmk{position:absolute;right:6px;bottom:6px;z-index:2;display:inline-flex;align-items:center;gap:3px;height:22px;padding:0 7px 0 5px;border-radius:999px;background:var(--acc);color:var(--on-acc);font-size:12px;font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,.3)}
#mesa .webmk svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}`;
  (window.MESA_CARGA = window.MESA_CARGA || {}).web = 'ok';
})();
