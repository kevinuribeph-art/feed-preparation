// Historias — Mesa de trabajo · v1.4
// The month's Instagram stories, beside the grid, never in it (D-054). A switch in the board's bar shows, instead of the
// grid, one rail per day: that day's post, if any, and its stories in order, 9:16. From there a story is added, duplicated,
// dragged to another place or day, timed, linked to the post it supports, cancelled, deleted or opened in the free editor
// («Editar historia», libre.js as a reel's cover: one 9:16 page, D-055). The tray beside it is the client's (D-041), and a
// photo dropped on a story opens that story's editor with it, asking first if it has one to replace (D-078). A story's dialog: its state and post, its image as big as the
// window allows, day and time; ⌘E opens the editor, ⌘D duplicates, the arrows and ← → go through the month (D-080). In «Vista cliente» the
// view stays, read only: the designed stories with their date and time (D-064).
// A story lives in the board's b.historias, apart from S.slots, so nothing of the feed sees it; mesa.js keeps what can't
// depend on this file: ⌘Z, the files they use, export, a post's stories following it (D-057) and the rule of not showing a
// photo before its post (D-056). Stories are read and changed only through the mesa's bridge (M._in, mesa ≥ 3.53). If this
// file doesn't load, the mesa works as before (no switch) and the stories stay saved.
//   M.hs: barra() the switch · render() · ver(on) · activo() · lista() · estado(h) · anadir(day, {time?, slotId?, note?, fondo?})
//   duplicar(id) · mover(id, day, idx) · setFecha(id, day, time) · enlazar(id, slotId | null) · cancelar(id) · reactivar(id)
//   borrar(id) · setNota(id, text) · editar(id, {foto?}) · soltar(id, fileId) · tras(id)
// The skill diseno-historias works with these (D-059):
//   M.historias(ids?) (one id, a list or none = the open board's) -> [{id, date (UTC), dateMadrid ('YYYY-MM-DD HH:MM'), order (1… in its
//     day; null if cancelled), slotId | null, state ('por diseñar' | 'diseñada' | 'programada' | 'cancelada'), note, files: [fileId],
//     zernioId | null, changed (a programmed one that changed here since), cambios: ['fecha' | 'imagen' | 'cancelada'],
//     problems: [{tipo, bloquea, texto}] (without measuring: the safe zone and the px only in M.revisar({historias: 'solo'}))}]
//   await M.cargarHistorias([{date (with Z or its offset), order (1… in its day), slotId?, note, fondo? (a colour of the kit's
//     backgrounds)}], {replace?}) -> [{id, date, order, result: 'creada' | 'sustituida' | 'ya diseñada' | 'programada'} | {error}], in
//     the order given. The same day and order is the same story: one still to design is rewritten; a designed one only with
//     replace (its image goes), and a programmed one never. Without fondo it finishes at once, before its promise resolves.
//   M.marcarHistoriasProgramadas([{id, zernioId}]) -> [{id, state} | {id, error}]: refuses one with a point that stops it. Again
//     after updating it in Zernio: it stops being changed. zernioId null: it is no longer in Zernio.
// Scheduling: tools/zernio.mjs presign -> M.startZernio([{fileId (of files), slotId (the story's id), url, publicUrl}]), which refuses
// one with a point that stops it -> M.waitZernio -> tools/zernio.mjs schedule, one post per story at its date.
// Designing from outside (D-062, D-063; the photos are dragged to the client's tray, D-061):
//   M.plantillasHistoria() -> [{id, nombre, campos}], the open client's: the templates of its kit (kit «historias») on c.libre.plantillas.
//   await M.disenarHistoria(id, {plantilla, foto? (fileId), titular?, etiqueta?, texto?, dato?, serie?: {n, total}}, {replace?}) -> {id, state,
//     problems: [{tipo, bloquea, texto}]}, and error if it was refused and nothing changed: a programmed or cancelled one never,
//     a designed one only with replace, a photo of a later post never (D-056), a field its template doesn't have.
(function historiasBoot() {
  'use strict';
  const M = window.MESA = window.MESA || {};
  const I = () => M._in;                       // read on every use: a reloaded mesa replaces the bridge
  const VERSION = '1.27';   // 1.27: «Feed · Historias», its mark slides (D-1113). 1.26: placed and measured inside the Mesa's own width (D-813, D-814). 1.24: the bar's anchor without «Revisar» (D-572). 1.23: «La mesa está abierta en otra pestaña» goes to the one notice of a window that looks, «Esta ventana solo mira…» with «Usar aquí» (X.avisoTurno; varias ventanas, lot 4, D-559). 1.22: a story's day and hour with its aviso (D-475). 1.21: the page of a «Solo contenido» client: no stories (D-312). 1.20: a client of «Solo contenido» has no stories: cargarHistorias refuses them (D-289). 1.19: without the notes' icon of the bar (D-282), the switch goes back next to «Descargar», «Revisar» or «Vista cliente». 1.18: the story's photo big through getBlob: in another computer it comes down if it hasn't yet (lot 4 of the traspaso, D-259). 1.17: in the vista cliente, no «Feed / Historias» in a month without a story it sees, and back to «Feed» (D-228). 1.16: the posts' hours without tabular figures (D-175). 1.14: no «N historias en este mes» when there are some (D-156)
  if (M.hs && M.hs._off) { try { M.hs._off(); } catch (e) { /* */ } }   // a previous copy on this page
  const { esc, cssq, utc } = M._in;   // the mesa's own helpers
  const DOW = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const dayAt = t => new Date(t).toISOString().slice(0, 10);
  let cruzo = null;                            // the day the arrows just crossed to (D-080)
  let ON = false, abierta = null, enUso = null;   // the view is on; the story whose dialog is open; the field of it in use

  const puede = () => { const X = I(); if (!X || !X.S) return false; if (X.locked) { const m = 'La mesa está abierta en otra pestaña: pulsa «Usar aquí».'; if (X.avisoTurno) X.avisoTurno(m); else X.toast(m); return false; } return true; };
  const lista = () => { const X = I(); return X && X.S ? X.hsDe(X.S) : []; };
  const porId = id => lista().find(h => h.id === id) || null;
  const estado = h => (h.cancelada ? 'cancelada' : h.zernio ? 'programada' : (h.photos || []).length ? 'diseñada' : 'por diseñar');
  const delDia = (day, sin) => { const X = I(); return lista().filter(h => !h.cancelada && h !== sin && X.localDay(h.date) === day).sort((a, b) => X.ts(a.date) - X.ts(b.date)); };
  const hecho = () => { const X = I(); X.hNorm(X.S); X.changed(); };
  const cliente = () => { const X = I(); return !!(X && X.root() && X.root().classList.contains('client')); };   // «Vista cliente»
  const paraCliente = h => !h.cancelada && (h.photos || []).length > 0;   // what it sees (D-064)
  // what changed in a programmed story since it was marked: derived, so undoing a change takes it off
  const cambiosDe = h => { const X = I(), z = h.zernio; return !z ? [] : [...(h.cancelada ? ['cancelada'] : []), ...(X.sameDate(h.date, z.date) ? [] : ['fecha']), ...((h.photos || [])[0] === z.file ? [] : ['imagen'])]; };

  // ---------- what can be done with a story ----------
  // a time that «+1 min» took past midnight stays on its day: the last free minute before 23:59
  const enDia = (X, day, iso, sin) => {
    if (X.localDay(iso) === day) return iso;
    let t = X.ts(X.madridISO(day, '23:59'));
    while (delDia(day, sin).some(x => Math.abs(X.ts(x.date) - t) < 6e4)) t -= 6e4;
    return X.isoDe(t);
  };
  function anadir(day, o = {}) {
    if (!puede()) return null;
    const X = I(), S = X.S, ultima = delDia(day).pop(), post = S.slots.filter(X.vivo).find(s => X.localDay(s.date) === day && !X.dOnly(s.date));
    let date = o.time ? X.madridISO(day, o.time) : ultima ? X.isoDe(X.ts(ultima.date) + 6e4) : post ? X.isoDe(X.ts(post.date) + 30 * 6e4) : X.madridISO(day, '12:00');   // behind the day's last, or half an hour after its post
    for (const x of delDia(day)) if (Math.abs(X.ts(x.date) - X.ts(date)) < 6e4) date = X.isoDe(X.ts(x.date) + 6e4);   // at the same time as others: behind them, in the order they are added
    date = enDia(X, day, date);
    const h = { id: 'h-' + X.newId(), type: 'Historia', name: '', date, slotId: null, note: o.note || '', photos: [] };
    if (o.fondo) h.fondo = o.fondo;
    if (o.slotId) { const s = S.slots.find(x => x.id === o.slotId); if (s) { h.slotId = s.id; h.postDate = s.date; } }
    S.historias = [...X.hsDe(S), h];
    hecho();
    return h.id;
  }
  function duplicar(id) {
    const h = porId(id); if (!h || !puede()) return null;
    const X = I(), c = JSON.parse(JSON.stringify(h));
    c.id = 'h-' + X.newId(); c.date = enDia(X, X.localDay(h.date), X.isoDe(X.ts(h.date) + 6e4));
    delete c.zernio; delete c.cancelada; delete c.porPost;   // a copy of a programmed or cancelled one starts free
    const arr = X.hsDe(X.S).slice(); arr.splice(arr.indexOf(h) + 1, 0, c); X.S.historias = arr;   // right behind its original: at the same minute as the next, it goes first
    hecho();
    return c.id;
  }
  // to place idx among that day's stories. Within a day they swap times, so the day's moments stay; to another day it goes
  // beside its neighbours, or keeps its time on an empty day
  function mover(id, day, idx) {
    const h = porId(id); if (!h || h.cancelada || !puede()) return;
    const X = I(), resto = delDia(day, h), i = Math.max(0, Math.min(idx, resto.length));
    if (X.localDay(h.date) === day) {
      const horas = [...resto, h].map(x => x.date).sort((a, b) => X.ts(a) - X.ts(b)), orden = [...resto.slice(0, i), h, ...resto.slice(i)];
      if (orden.every((x, k) => x.date === horas[k])) return;
      orden.forEach((x, k) => { x.date = horas[k]; });
    } else {
      const a = resto[i - 1], b = resto[i];
      h.date = enDia(X, day, a ? X.isoDe(X.ts(a.date) + 6e4) : b ? X.isoDe(X.ts(b.date) - 6e4) : X.madridISO(day, X.localTime(h.date) || '12:00'), h);
      if (b) { const arr = X.hsDe(X.S).filter(x => x !== h); arr.splice(arr.indexOf(b), 0, h); X.S.historias = arr; }   // in front of b: at the same minute, it stays where it was dropped
    }
    hecho();
  }
  function setFecha(id, day, time) {
    const h = porId(id); if (!h || !puede()) return;
    const X = I(); if (!/^\d{4}-\d{2}-\d{2}$/.test(day || '') || !/^\d\d:\d\d$/.test(time || '')) return;
    h.date = X.madridISO(day, time);
    X.S.historias = [...X.hsDe(X.S).filter(x => x !== h), h];   // the one being set goes last: at the same minute as another, it is the one that moves
    hecho();
  }
  function enlazar(id, slotId) {
    const h = porId(id); if (!h || !puede()) return;
    const X = I(), s = slotId ? X.S.slots.find(x => x.id === slotId) : null;
    if (slotId && !s) return;
    if (s) { h.slotId = s.id; h.postDate = s.date; } else { h.slotId = null; delete h.postDate; }
    if (h.porPost) { delete h.porPost; delete h.cancelada; }   // it was cancelled only by the post it no longer follows
    hecho();
  }
  function cancelar(id) { const h = porId(id); if (!h || h.cancelada || !puede()) return; h.cancelada = true; delete h.porPost; hecho(); }
  function reactivar(id) {
    const h = porId(id); if (!h || !h.cancelada || !puede()) return;
    const X = I(), s = h.slotId && X.S.slots.find(x => x.id === h.slotId);
    if (h.slotId && (!s || !X.vivo(s))) { X.toast('Su publicación está cancelada: reactívala o desenlaza la historia.'); return; }
    delete h.cancelada; delete h.porPost; hecho();
  }
  function borrar(id) {                        // only one not in Zernio; the ⌘Z brings it back
    const h = porId(id); if (!h || h.zernio || !puede()) return;
    const X = I(); X.S.historias = X.hsDe(X.S).filter(x => x !== h);
    if (!X.S.historias.length) delete X.S.historias;
    X.changed();
    X.toast('Historia borrada. ⌘Z la devuelve.');
  }
  function setNota(id, txt) { const h = porId(id); if (!h || (h.note || '') === txt || !puede()) return; h.note = txt; I().changed(); }
  async function editar(id, o = {}) {
    const h = porId(id); if (!h) return { error: 'no existe' };
    const X = I();
    if (h.cancelada) { X.toast('Está cancelada: reactívala para editarla.'); return { error: 'cancelada' }; }
    if (!(M.libre && M.libre.abrir)) { X.toast((window.MESA_CARGA || {}).libre === 'fallo' ? 'No se pudo cargar el editor (libre.js): recarga la página.' : 'Cargando el editor…'); return { error: 'sin editor' }; }
    cerrarDlg();
    return M.libre.abrir(id, 0, o);
  }
  function soltar(id, fileId) {                // on one with a photo, first the question: its editor opens only with an answer (D-078)
    if (cliente()) return null;
    const h = porId(id);
    if (h && !h.cancelada && M.libre && M.libre.fotosHistoria && M.libre.fotosHistoria(id)) { I().askModoHistoria(modo => editar(id, { foto: fileId, modo })); return null; }
    return editar(id, { foto: fileId });
  }
  const tras = () => { ver(true); };           // back from the editor: the view, as it is now

  // ---------- what the skill uses ----------
  function historias(ids) {
    const X = I(); if (!X || !X.S) return [];
    const solo = ids == null ? null : new Set([].concat(ids));
    return lista().filter(h => !solo || solo.has(h.id)).map(h => {
      const c = cambiosDe(h), dia = X.localDay(h.date);
      return { id: h.id, date: h.date, dateMadrid: `${dia} ${X.localTime(h.date)}`, order: h.cancelada ? null : delDia(dia).indexOf(h) + 1, slotId: h.slotId || null, state: estado(h), note: h.note || '', files: (h.photos || []).slice(), zernioId: h.zernio ? h.zernio.id : null, changed: c.length > 0, cambios: c, problems: X.hProblemas(h) };
    });
  }
  async function cargarHistorias(items, opts = {}) {
    let X = I(); if (X && !X.S && X.contCli && X.contCli()) return { error: 'sin feed: es un cliente de solo contenido, no tiene historias (D-289, D-312)' };
    if (!X || !X.S) return { error: 'no hay mesa abierta' };
    if (X.locked) return { error: 'locked: la mesa está abierta en otra pestaña; no se ha guardado nada' };
    if (X.esContenido && X.esContenido(X.S.client)) return { error: 'sin feed: es un cliente de solo contenido, no tiene historias (D-289)' };
    const S = X.S, list = [].concat(items ?? []);
    let fondos = null;
    if (list.some(it => it && it.fondo)) {
      await X.esperar(() => M.libre && M.libre.fondosKit, 'libre');
      fondos = M.libre && M.libre.fondosKit ? await M.libre.fondosKit(S.client) : null;
      X = I(); if (!X || X.S !== S) return { error: 'la mesa cambió mientras se cargaban: vuelve a intentarlo' };
    }
    const res = list.map(() => null), dias = new Map();
    // a date with no zone is Madrid's time (D-109), read the same in any browser; one with Z or its offset, as it says
    const sinZona = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(:\d{2}(\.\d+)?)?$/, fechaDe = d => { const m = sinZona.exec(String(d ?? '').trim()); return m ? X.madridISO(m[1], m[2]) : d; };
    list.forEach((it, i) => {
      const date = it ? fechaDe(it.date) : null;
      const t = it && !X.dOnly(date) ? X.ts(date) : 0, day = t ? X.localDay(date) : null, s = it && it.slotId ? S.slots.find(x => x.id === it.slotId) : null;
      const fondo = it && it.fondo ? String(it.fondo).toLowerCase() : null;
      const mal = !it ? 'historia vacía' : !t ? 'fecha no válida: tiene que llevar hora (sin zona, hora de Madrid; o con Z o su diferencia)' : it.slotId && !s ? 'esa publicación no está en este tablero' : !s && !X.inBoard(day) ? 'fuera de la mesa' : fondo && !/^#[0-9a-f]{6}$/.test(fondo) ? 'fondo no válido' : fondo && fondos && !fondos.includes(fondo) ? 'ese fondo no es del kit del cliente' : '';
      if (mal) { res[i] = { error: mal, ...(it && it.date ? { date: it.date } : {}) }; return; }
      if (!dias.has(day)) dias.set(day, []);
      dias.get(day).push({ it, i, t, s, fondo });
    });
    const quedan = new Map(), hechas = [];
    for (const [day, a] of dias) {
      const antes = delDia(day);                 // the day as it was: the same order is the same story
      a.sort((x, y) => (+x.it.order || 1e9) - (+y.it.order || 1e9) || x.t - y.t);
      let ult = -Infinity;
      for (const { it, i, t, s, fondo } of a) {
        const e = +it.order > 0 ? antes[+it.order - 1] : null;
        if (e && e.zernio) { res[i] = { id: e.id, result: 'programada' }; quedan.set(i, e); continue; }
        if (e && (e.photos || []).length && !opts.replace) { res[i] = { id: e.id, result: 'ya diseñada' }; quedan.set(i, e); continue; }
        const h = e || { id: 'h-' + X.newId(), type: 'Historia', name: '', photos: [] };
        if (e) { h.photos = []; delete h.libre; delete h.guias; delete h.fondo; }
        const v = Math.max(t, ult + 6e4); ult = v;   // the same time: one behind another, in their order
        h.date = X.isoDe(v); h.note = String(it.note ?? ''); h.slotId = s ? s.id : null;
        if (s) h.postDate = s.date; else delete h.postDate;
        if (fondo) h.fondo = fondo;
        if (!e) S.historias = [...X.hsDe(S), h];
        res[i] = { id: h.id, result: e ? 'sustituida' : 'creada' }; quedan.set(i, h); hechas.push(h);
      }
    }
    if (hechas.length) hecho();
    quedan.forEach((h, i) => { res[i].date = h.date; res[i].order = h.cancelada ? null : delDia(X.localDay(h.date)).indexOf(h) + 1; });
    return res;
  }
  function marcarHistoriasProgramadas(list) {
    const X = I(); if (!X || !X.S) return { error: 'no hay mesa abierta' };
    if (X.locked) return { error: 'locked: la mesa está abierta en otra pestaña; no se ha guardado nada' };
    let n = 0;
    const out = [].concat(list ?? []).map(it => {
      const id = it && it.id, h = porId(id); if (!h) return { id, error: 'no existe' };
      if (it.zernioId == null || it.zernioId === '') { if (h.zernio) { delete h.zernio; n++; } return { id, state: estado(h) }; }
      if (h.cancelada) return { id, error: 'está cancelada' };
      const b = X.hProblemas(h).find(p => p.bloquea); if (b) return { id, error: b.texto };
      h.zernio = { id: String(it.zernioId), date: h.date, file: h.photos[0] }; n++;
      return { id, state: estado(h) };
    });
    if (n) X.changed();
    return out;
  }

  // ---------- story templates of the client's kit, and designing a story from outside (D-062, D-063) ----------
  const HW = 1440, HH = 2560, AS = HW / HH;    // as «Aplicar» draws a story; AS turns a fraction of the width into one of the height
  const r4 = v => Math.round(v * 1e4) / 1e4, low = c => String(c).toLowerCase(), pad2 = n => String(n).padStart(2, '0');
  const elBase = { rot: 0, op: 1, lock: false, sh: 0 };
  const MUESTRA = { titular: 'Titular de la historia', etiqueta: 'Etiqueta', texto: 'Texto de la historia.', dato: '85 %' };
  const camposDe = p => [...(p.foto ? ['foto'] : []), ...(p.bloque || []).map(b => b.campo), ...(p.fila ? ['serie'] : [])];
  const cargaLibre = async () => { await I().esperar(() => M.libre && M.libre.hist && M.libre.rev && M.diseno, 'libre'); return !!(M.libre && M.libre.hist && M.libre.rev); };

  // t = the kit's «historias» with its fonts resolved and one template in t.p; d = the fields. {comp, avisos}
  async function componer(t, d, logo) {
    const { altoDe } = M.libre.hist, { medida } = M.libre.rev, p = t.p, avisos = [], eid = () => 'e' + I().newId();
    const alto = el => altoDe(el, HW, HH);
    const texto = (st, txt, color, x, w, o = {}) => ({ id: eid(), t: 'texto', txt, x, y: 0, w, h: 0.1, ...elBase, font: { ...st.font }, peso: st.font.w, size: st.size, color: low(color), al: 'izq', lh: st.lh || 1.2, ls: st.ls || 0, may: !!st.may, ...o });
    const forma = (forma, x, y, w, h, color, o = {}) => ({ id: eid(), t: 'forma', forma, x: r4(x), y: r4(y), w: r4(w), h: r4(h), ...elBase, color: low(color), r: 0, b: 0, bc: '#000000', ...o });
    const centrar = async (el, yc) => {        // by its ink, not its box
      await alto(el); el.y = r4(yc - el.h / 2);
      const b = await medida(el, HW, HH); if (b) el.y = r4(el.y + (yc * HH - (b.y0 + b.y1) / 2) / HH);
    };
    const c = { bg: low(p.bg || '#ffffff'), velo: p.velo ? { tipo: 'grad', color: low(p.velo.color), op: p.velo.op, dir: 'abajo', alc: p.velo.alc } : null, els: [] };
    let tope = 0;
    if (p.foto) {
      const [x, y, w, h] = p.foto;
      c.els.push({ id: eid(), t: 'foto', src: d.foto || null, x, y, w, h, cx: 0.5, cy: 0.5, z: 1, ...elBase, fx: false, fy: false, b: 0, bc: '#ffffff', r: 0 });
      if (y + h < 1) tope = y + h;
    }
    if (p.cabecera) {
      const k = t.cabecera, o = p.cabecera, m = t.margen, lado = k.lado * AS, yc = k.y + lado / 2;
      if (logo) c.els.push({ id: eid(), t: 'logo', src: logo.id, x: m, y: r4(yc - k.lado * AS * (logo.h / logo.w) / 2), w: k.lado, h: r4(k.lado * AS * (logo.h / logo.w)), ...elBase, fx: false, fy: false });
      else {
        const g = 'g' + I().newId();
        c.els.push(forma('rect', m, k.y, k.lado, lado, o.cuadrado, { g }));
        const u = texto({ font: k.font, size: k.letra_size, lh: 1 }, k.letra, o.letra, m, k.lado, { al: 'cen', g });
        await centrar(u, yc); c.els.push(u);
      }
      const ma = texto({ font: k.font, size: k.marca_size, lh: 1, ls: k.marca_ls }, k.marca, o.marca, k.marca_x, 0.5);
      await centrar(ma, yc); c.els.push(ma);
      tope = Math.max(tope, k.y + lado);
    }
    const blq = [];
    for (const b of p.bloque || []) {
      const txt = String(d[b.campo] ?? '').trim(); if (!txt) continue;
      const st = t.estilos[b.estilo || b.campo], w = st.w || t.ancho, el = texto(st, txt, b.color, t.margen, w);
      const n = await alto(el);
      if (b.si_no_cabe && n > b.max_lineas) { const s2 = t.estilos[b.si_no_cabe]; Object.assign(el, { size: s2.size, lh: s2.lh, ls: s2.ls || 0, font: { ...s2.font }, peso: s2.font.w }); await alto(el); }   // too many lines: the smaller headline
      if (b.max_palabras) { const nw = txt.split(/\s+/).length; if (nw > b.max_palabras) avisos.push({ tipo: 'no cabe', bloquea: false, texto: `el texto lleva ${nw} palabras: unas ${b.max_palabras} como máximo` }); }
      blq.push({ el, sep: (b.sep ?? t.separacion) * AS });
    }
    let y = p.base || 0;                         // anchored by its foot, as a text only grows downwards in the editor
    for (let i = blq.length - 1; i >= 0; i--) { y -= blq[i].el.h; blq[i].el.y = r4(y); if (i) y -= blq[i].sep; }
    blq.forEach(b => c.els.push(b.el));
    if (blq.length && tope && y < tope) avisos.push({ tipo: 'no cabe', bloquea: false, texto: 'el texto no cabe: se monta sobre lo que tiene encima' });
    if (p.fila && d.serie) {
      const f = t.fila, st = t.estilos.etiqueta, { n, total } = d.serie;
      const num = texto(st, `${pad2(n)} / ${pad2(total)}`, p.fila.numero, t.margen, 0.4);
      await centrar(num, f.y); c.els.push(num);
      if (n < total) {
        const g = 'g' + I().newId(), lado = f.diametro * AS, h = 4 * f.flecha_trazo * AS;   // an arrow's box is 4 strokes high (TRAZO in libre.js)
        c.els.push(forma('elipse', f.borde - f.diametro, f.y - lado / 2, f.diametro, lado, f.circulo, { g }));
        c.els.push(forma('flecha', f.borde - f.diametro / 2 - f.flecha_w / 2, f.y - h / 2, f.flecha_w, h, f.flecha, { g, puntas: 'der' }));
      } else {
        const fin = texto(st, f.final, f.final_color, r4(f.borde - 0.5 + (st.ls || 0) * st.size), 0.5, { al: 'der' });   // the spacing after its last letter stays out of the edge
        await centrar(fin, f.y); c.els.push(fin);
      }
    }
    return { comp: c, avisos };
  }

  // The kit's templates onto the client's own (c.libre.plantillas), once: one Kevin deletes doesn't come back (c.libre.historiasKit).
  // libreAt stays: this isn't a change that should win over another Mac's newer templates in an import (D-042).
  const SIN_KIT = new Set(), SEMBRANDO = new Map();
  const logoPorNombre = async (c, nombre) => {
    const X = I(), want = low(nombre);
    for (const id of (c.libre && c.libre.logos) || []) { const r = await X.idbGet('files', id).catch(() => null); if (r && low(r.name) === want && r.w) return { id, w: r.w, h: r.h }; }
    return null;
  };
  async function plantillaDe(H, kit, p, c) {
    const fnt = k => { const f = kit.fuentes[k]; return { n: f.familia, file: f.archivo, w: f.peso }; };
    const estilos = {}; for (const [k, e] of Object.entries(H.estilos)) estilos[k] = { ...e, font: fnt(e.fuente) };
    const def = { margen: H.margen, ancho: H.ancho, separacion: H.separacion, cabecera: { ...H.cabecera, font: fnt(H.cabecera.fuente) }, estilos, fila: H.fila, p };
    const logo = p.cabecera && p.cabecera.logo ? await logoPorNombre(c, p.cabecera.logo) : null;
    const { comp } = await componer(def, p.fila && p.fila.siempre ? { ...MUESTRA, serie: { n: 1, total: 3 } } : MUESTRA, logo);
    return { id: 'historia-' + p.id, nombre: p.nombre, comp, fmt: '9:16', rat: r4(AS), at: new Date().toISOString(), historia: { v: H.v, campos: camposDe(p), def, logo: !!logo } };
  }
  async function sembrar(cid) {
    if (!cid || !await cargaLibre()) return;
    const X = I(); if (!X || X.locked) return;
    let kit = null; try { kit = await M.diseno.kit(cid); } catch (e) { /* no kit */ }
    const H = kit && kit.historias;
    if (!H || !Array.isArray(H.plantillas)) { SIN_KIT.add(cid); return; }
    SIN_KIT.delete(cid);
    const c = await X.idbGet('clients', cid); if (!c) return;
    // the ids ever seeded (c.libre.historiasKitIds, D-107): with a new version of the kit only those never seeded come in and
    // those still there are drawn again; a deleted one stays deleted (D-062). A client seeded before 3.85 gets the list at
    // its next opening: with the same version, all of that version's were seeded; with another, those it has now.
    const lib0 = c.libre || {}, nuevas = new Map(), todos = H.plantillas.map(p => 'historia-' + p.id), hay = new Set((lib0.plantillas || []).map(t => t.id));
    const sembradas = new Set(!lib0.historiasKit ? [] : lib0.historiasKitIds || (lib0.historiasKit === H.v ? todos : (lib0.plantillas || []).filter(t => t.historia).map(t => t.id)));
    if (lib0.historiasKit !== H.v) { for (const p of H.plantillas) { const id = 'historia-' + p.id; if (!sembradas.has(id) || hay.has(id)) nuevas.set(id, await plantillaDe(H, kit, p, c)); } }
    else for (const t of lib0.plantillas || []) if (t.historia && !t.historia.logo && t.historia.def.p.cabecera && t.historia.def.p.cabecera.logo && await logoPorNombre(c, t.historia.def.p.cabecera.logo)) nuevas.set(t.id, await plantillaDe(H, kit, t.historia.def.p, c));   // its logo has arrived
    if ((!nuevas.size && lib0.historiasKitIds) || I().locked) return;
    const c2 = await X.editarCliente(cid, c2 => {   // what changed meanwhile stays: one transaction (D-106)
      const lib = c2.libre || {}, ps = lib.plantillas || [], ya = new Set(lib.historiasKit ? lib.historiasKitIds || [...sembradas] : []);
      const entran = [...nuevas.values()].filter(t => !ps.some(q => q.id === t.id) && !ya.has(t.id));   // deleted meanwhile: stays deleted
      c2.libre = { ...lib, historiasKit: H.v, historiasKitIds: [...new Set([...ya, ...entran.map(t => t.id), ...ps.filter(t => t.historia).map(t => t.id)])], plantillas: [...ps.map(t => nuevas.get(t.id) || t), ...entran] };
      return c2;
    });
    if (c2) await X.loadClients();
  }
  const asegurar = cid => {                    // one at a time per client
    if (!SEMBRANDO.has(cid)) SEMBRANDO.set(cid, sembrar(cid).finally(() => SEMBRANDO.delete(cid)));
    return SEMBRANDO.get(cid);
  };
  // the templates a story can be designed from: right after a client's first opening they may take a moment to be there
  function plantillasHistoria() {
    const X = I(); if (!X || !X.S) return [];
    const c = (X.CL || []).find(x => x.id === X.S.client), ps = (c && c.libre && c.libre.plantillas) || [];
    return ps.filter(t => t.historia).map(t => ({ id: t.id, nombre: t.nombre, campos: t.historia.campos.slice() }));
  }
  const CAMPOS = ['foto', 'titular', 'etiqueta', 'texto', 'dato', 'serie'];
  async function disenar(id, d, o) {
    let X = I(); if (!X || !X.S) return { id, error: 'no hay mesa abierta' };
    const S = X.S, h = porId(id); if (!h) return { id, error: 'esa historia no está en este tablero' };
    const no = error => ({ id, state: estado(h), problems: X.hProblemas(h), error });
    if (X.locked) return no('locked: la mesa está abierta en otra pestaña; no se ha guardado nada');
    if (h.zernio) return no('está programada: no se toca');
    if (h.cancelada) return no('está cancelada');
    if ((h.photos || []).length && !o.replace) return no('ya está diseñada: usa replace para sustituirla');
    if (!await cargaLibre()) return no('no se pudo cargar el editor (libre.js)');
    await asegurar(S.client).catch(() => {});
    X = I(); if (X.S !== S) return no('la mesa cambió: vuelve a intentarlo');
    const c = (X.CL || []).find(x => x.id === S.client), t = ((c && c.libre && c.libre.plantillas) || []).find(q => q.id === d.plantilla && q.historia);
    if (!t) return no(`no existe la plantilla «${d.plantilla}» en este cliente`);
    const campos = t.historia.campos, def = t.historia.def, p = def.p, lleva = k => d[k] != null && d[k] !== '';
    const sobran = CAMPOS.filter(k => lleva(k) && !campos.includes(k));
    if (sobran.length) return no(`«${t.nombre}» no lleva ${sobran.join(', ')}: lleva ${campos.join(', ')}`);
    if (!campos.some(lleva)) return no('sin nada que poner en la plantilla');
    if (lleva('serie')) { const { n, total } = d.serie; if (!Number.isInteger(n) || !Number.isInteger(total) || n < 1 || n > total) return no('serie no válida: {n, total}, con n de 1 a total'); }
    else if (p.fila && p.fila.siempre) return no(`«${t.nombre}» necesita serie: {n, total}`);
    if (lleva('foto')) {
      await X.loadThumbs([d.foto]);
      const f = M.files[d.foto]; if (!f || f.design || String(d.foto).startsWith('kit-')) return no('esa foto no está en la mesa');
      const u = await X.usoHistoria(f.name, f.size, h); if (u) return no(u.txt);   // D-056: no one to ask here, so it doesn't go in
    }
    const logo = p.cabecera && p.cabecera.logo ? await logoPorNombre(c, p.cabecera.logo) : null;
    const { comp, avisos } = await componer(def, d, logo);
    const r = await M.libre.hist.pintar(id, comp); if (r.error) return no(r.error);
    const foto = comp.els.find(e => e.t === 'foto' && e.src), m = foto && await M.libre.rev.medida(foto, HW, HH);
    if (m && m.px < HW && Math.round(m.px) >= 1080) avisos.push({ tipo: 'resolución', bloquea: false, texto: `la foto se amplía: equivale a ${Math.round(m.px)} px de ancho y la historia sale a ${HW}` });   // under 1080, «Revisar» says it
    const rv = M.revisar ? (await M.revisar({ historias: 'solo' })).puntos.filter(q => q.historiaId === id).map(q => ({ tipo: q.tipo, bloquea: q.bloquea, texto: q.texto })) : I().hProblemas(h);
    return { id, state: estado(h), problems: [...rv, ...avisos] };
  }
  let colaD = Promise.resolve();
  const disenarHistoria = (id, datos, opts) => { const pr = colaD.then(() => disenar(id, datos || {}, opts || {})); colaD = pr.catch(() => {}); return pr; };

  // ---------- the view ----------
  // in the vista cliente, a month without a story it can see has no «Feed / Historias»; seeing «Historias», back to «Feed» (D-228)
  const barra = () => { if (!I() || !I().S) return ''; const cl = cliente(),   // no board (the page of a client of «Solo contenido», D-312): no switch
     n = lista().filter(cl ? paraCliente : h => !h.cancelada).length; if (cl && !n) { if (ON) { ON = false; queueMicrotask(render); } return ''; } return `<div class="hvsw" role="group" aria-label="Qué se ve"><button type="button" data-hv="ver" data-v="0" aria-pressed="${!ON}"${ON ? '' : ' class="on"'}>Feed</button><button type="button" data-hv="ver" data-v="1" aria-pressed="${ON}"${ON ? ' class="on"' : ''}>Historias${n ? ` <i>${n}</i>` : ''}</button></div>`; };
  function ver(on) {
    const X = I(), on0 = X && X.root() && X.root().querySelector('.bar .hvsw button.on'), de = on0 && X.mueve && X.mueve.si() && !X.mueve.poco() && !X.mueve.tecla() ? on0.getBoundingClientRect() : null;
    ON = !!on; if (!X) return; render(); X.renderBar();
    // the mark slides to the one chosen, with the mouse (D-1113): the bar has been drawn again, it comes from where it was
    const n = de && X.root().querySelector('.bar .hvsw button.on'), a = n && n.getBoundingClientRect(); if (!a || !a.width || Math.abs(a.left - de.left) < 1) return;
    n.animate([{ left: `${de.left - a.left}px`, right: `${a.right - de.right}px` }, { left: '0px', right: '0px' }], { duration: 220, easing: X.mueve.EM, pseudoElement: '::before' });
  }
  function dias() {                            // the board's days, and any a story has moved beyond them (with its post)
    const X = I(), ms = X.boardMonths(), cd = X.curCd(), lo = X.cycleStart(ms[0], cd), hi = X.cycleEnd(ms[ms.length - 1], cd), out = new Set();
    for (let t = utc(lo); t <= utc(hi); t += 864e5) out.add(dayAt(t));
    lista().forEach(h => out.add(X.localDay(h.date)));
    return [...out].sort();
  }
  const diaTxt = d => { const X = I(), [, m, x] = d.split('-'); return `<b>${+x}</b> ${X.MONTHS[+m - 1].slice(0, 3)}<span>${DOW[new Date(utc(d)).getUTCDay()]}</span>`; };
  function postHTML(s) {
    const X = I(), f = M.files[(s.photos || [])[0]], t = X.tipoPost(s);
    return `<button type="button" class="hv-post" data-slot="${esc(s.id)}" title="${esc(t.txt)} · ${esc(s.name)}" aria-label="Ver ${esc(s.name)} (${esc(t.txt)})"><span class="hv-pim">${f && f.thumbUrl ? `<img src="${f.thumbUrl}" alt="" draggable="false">` : '<span class="hv-nof"></span>'}<span class="hv-pt" aria-hidden="true">${t.ico}</span></span><span>${esc(X.localTime(s.date) || 'sin hora')}</span></button>`;
  }
  function cardHTML(h) {
    if (cliente()) { const X = I(), g = M.files[(h.photos || [])[0]]; return `<div class="hv-card" data-h="${esc(h.id)}" role="button" tabindex="0"><div class="hv-img">${g && g.thumbUrl ? `<img src="${g.thumbUrl}" alt="" draggable="false">` : ''}</div><div class="hv-pie"><b>${esc(X.localTime(h.date))}</b></div></div>`; }
    const X = I(), e = estado(h), f = M.files[(h.photos || [])[0]], s = h.slotId && X.S.slots.find(x => x.id === h.slotId), mal = X.adelantos(h).length;
    return `<div class="hv-card e-${e.replace(' ', '-')}${mal ? ' mal' : ''}" data-h="${esc(h.id)}" role="button" tabindex="0" title="${esc(h.name)}${s ? ` · apoya a ${esc(s.name)}` : ''}${mal ? ' · enseña una foto antes de su post' : ''}">`
      + `<div class="hv-img">${f && f.thumbUrl ? `<img src="${f.thumbUrl}" alt="" draggable="false">` : `<p>${esc(h.note || 'Sin diseñar')}</p>`}</div>`
      + `<div class="hv-pie"><b>${esc(X.localTime(h.date))}</b>${s ? '<span class="hv-lk" aria-label="Enlazada">↪</span>' : ''}</div><div class="hv-est">${e}${cambiosDe(h).length ? ' · cambió' : ''}</div></div>`;
  }
  function render() {
    const X = I(); if (!X || !X.shellReady()) return;
    if (X.S && X.S.client && !SIN_KIT.has(X.S.client) && !(((X.CL || []).find(c => c.id === X.S.client) || { libre: {} }).libre || {}).historiasKitIds) asegurar(X.S.client).catch(() => {});   // the kit's story templates, once (D-062)
    const root = X.root(), box = root.querySelector('.main > section.hv');   // the panel, not the cells' .dot.hv (D-035)
    root.classList.toggle('hv-on', ON && !!X.S);
    if (!box) return;
    box.hidden = !(ON && X.S);
    if (box.hidden) { if (abierta) cerrarDlg(); return; }
    const top = box.scrollTop, S = X.S, cl = cliente(), todas = lista().filter(cl ? paraCliente : h => !h.cancelada), vivas = todas.length;
    const ds = cl ? [...new Set(todas.map(h => X.localDay(h.date)))].sort() : dias(), canc = cl ? [] : lista().filter(h => h.cancelada), hoy = X.hoy();
    // with some, no «N historias en este mes»: the switch «Historias N» of the month bar has the same count (D-156)
    box.innerHTML = (vivas ? '' : `<p class="hv-res">${cl ? 'Aún no hay historias en este mes.' : 'Aún no hay historias en este mes: pulsa + en un día.'}</p>`)
      + ds.map(d => {
        const posts = cl ? [] : S.slots.filter(s => X.vivo(s) && X.localDay(s.date) === d), hs = delDia(d).filter(cl ? paraCliente : () => true);
        return `<div class="hv-rail${d === hoy ? ' hoy' : ''}${posts.length || hs.length ? '' : ' vacio'}" data-day="${d}"><div class="hv-dia">${diaTxt(d)}</div><div class="hv-posts">${posts.map(postHTML).join('')}</div>`
          + `<div class="hv-cards">${hs.map(cardHTML).join('')}${cl ? '' : `<button type="button" class="hv-add" data-hv="add" data-day="${d}" title="Añadir una historia a este día" aria-label="Añadir una historia al ${+d.slice(8)}">+</button>`}</div></div>`;
      }).join('')
      + (canc.length ? `<div class="hv-rail hv-canc"><div class="hv-dia">Canceladas</div><div class="hv-posts"></div><div class="hv-cards">${canc.map(cardHTML).join('')}</div></div>` : '');
    box.scrollTop = top;
    if (abierta) { const h = porId(abierta); if (h && dlgAbierto()) refrescaDlg(h); else if (!h) cerrarDlg(); }
  }
  // ---------- one story's dialog ----------
  const CHEV = { l: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5.5 8.5 12l6.5 6.5"/></svg>', r: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5.5l6.5 6.5L9 18.5"/></svg>' };
  const PAPELERA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/></svg>';
  const dlgAbierto = () => { const X = I(), d = X && X.root() && X.root().querySelector('.detail'); return !!(abierta && d && !d.hidden && d.dataset.dlg === 'historia'); };
  const recorrido = h => { const X = I(); return h.cancelada ? [] : lista().filter(cliente() ? paraCliente : x => !x.cancelada).sort((a, b) => X.ts(a.date) - X.ts(b.date)); };   // the month, by date and time (D-080)
  const delMismoDia = h => { const d = delDia(I().localDay(h.date)); return cliente() ? d.filter(paraCliente) : d; };
  const diaCorto = d => { const [, m, x] = d.split('-'), w = DOW[new Date(utc(d)).getUTCDay()]; return `${w[0].toUpperCase()}${w.slice(1, 3)} ${+x} ${I().MONTHS[+m - 1].slice(0, 3)}`; };
  // the day it is and its place in it, always in sight; the accent says the arrows just crossed to this day (D-080)
  function rotuloHTML(h) {
    const X = I(), dia = X.localDay(h.date), d = delMismoDia(h);
    return `<p class="hv-dn${dia === cruzo ? ' cruce' : ''}">${esc(diaCorto(dia))} · ${h.cancelada ? 'cancelada' : `${d.indexOf(h) + 1} de ${d.length}`}</p>`;
  }
  // the original, not the thumbnail, which isn't sharp at this size: the last few, kept so going back doesn't blink
  const GRANDES = new Map();
  async function cargaGrande() {
    const X = I(), hueco = () => X.root().querySelector('.detail[data-dlg="historia"] .hv-big img'), im = hueco(); if (!im) return;
    const fid = im.dataset.f;
    if (GRANDES.has(fid)) { const u = GRANDES.get(fid); GRANDES.delete(fid); GRANDES.set(fid, u); return; }
    const b = await X.getBlob(fid).catch(() => null); if (!b || GRANDES.has(fid)) return;   // with the cloud, it comes down if it isn't here yet (lot 4)
    GRANDES.set(fid, URL.createObjectURL(b));
    if (GRANDES.size > 6) { const [k, u] = GRANDES.entries().next().value; URL.revokeObjectURL(u); GRANDES.delete(k); }
    const i2 = hueco(); if (i2 && i2.dataset.f === fid) i2.src = GRANDES.get(fid);
  }
  function visHTML(h) {
    const X = I(), fid = (h.photos || [])[0], f = M.files[fid], v = recorrido(h), i = v.indexOf(h), dia = X.localDay(h.date);
    const flecha = (d, c, svg, txt) => {
      const t = v[i + d], otro = t && X.localDay(t.date) !== dia, sale = otro ? diaCorto(X.localDay(t.date)) : '', tit = otro ? `Día ${txt}: ${sale}` : `Historia ${txt}`;
      return `<button type="button" class="nav ${c}${otro ? ' otro' : ''}" data-hv="nav" data-d="${d}" aria-label="${esc(tit)}" title="${esc(tit)}"${t ? '' : ' disabled'}>${svg}${otro ? `<span class="hv-nd" aria-hidden="true">${esc(sale.split(' ').slice(0, 2).join(' '))}</span>` : ''}</button>`;
    };
    return `<div class="hv-vis">${v.length > 1 && i >= 0 ? flecha(-1, 'prev', CHEV.l, 'anterior') + flecha(1, 'next', CHEV.r, 'siguiente') : ''}`
      + `<div class="hv-img hv-big">${f && f.thumbUrl ? `<img src="${GRANDES.get(fid) || f.thumbUrl}" data-f="${esc(fid)}" alt="">` : '<p>Sin diseñar</p>'}</div></div>`;
  }
  // one block per child of .hv-story: refrescaDlg changes only those that changed, and never a field being used
  function dlgHTML(h) {
    const X = I(), x = '<button class="x" data-act="close" aria-label="Cerrar">×</button>';
    if (cliente()) return `${x}<div class="hv-story" role="group" aria-label="${esc(h.name)}">${rotuloHTML(h)}${visHTML(h)}<p class="hv-cf">${esc(X.hFecha(h.date))}</p></div>`;
    const e = estado(h), posts = X.S.slots.filter(X.vivo), mal = X.adelantos(h), off = h.cancelada ? ' disabled' : '';
    return `${x}<div class="hv-story form hv-form" role="group" aria-label="${esc(h.name)}">`
      + `<div class="hv-av">${mal.length ? `<p class="hv-mal">${mal.map(a => `Enseña una foto antes de que salga en el feed: ${esc(a.post)}, ${esc(X.hFecha(a.date))}.`).join('<br>')}</p>` : ''}`
      + `<p class="hv-e">Estado: ${e}${h.porPost ? ', porque su publicación lo está' : ''}${cambiosDe(h).length ? `. Cambió aquí después de programarla (${cambiosDe(h).join(', ')}): falta actualizar Zernio` : ''}</p></div>`
      + `<label class="hv-lin">Publicación que apoya<select data-hv-c="post"><option value="">Ninguna</option>${posts.map(s => `<option value="${esc(s.id)}"${s.id === h.slotId ? ' selected' : ''}>${esc(s.name)} · ${esc(X.hFecha(s.date))}</option>`).join('')}</select></label>`
      + rotuloHTML(h) + visHTML(h)
      + `<label class="hv-lin">Día y hora (Madrid)<span class="hv-fh"><input type="date" data-hv-c="dia" value="${X.localDay(h.date)}"${off}><input type="time" data-hv-c="hora" value="${esc(X.localTime(h.date))}"${off}></span></label>`
      + (M.avisosUI && !h.cancelada && h.date && X.S ? M.avisosUI.fila(`his|${X.S.key}|${h.id}`, 'his', h.date, { cls: 'hv-avf' }) : '')   // D-475: its aviso, under its day and hour
      + `<div class="hv-acc">${h.cancelada ? '<button type="button" data-hv="reactivar">Reactivar</button>' : '<button type="button" data-hv="cancelar">Cancelar</button>'}${h.zernio ? '' : `<button type="button" class="hv-tr" data-hv="borrar" aria-label="Borrar" title="Borrar">${PAPELERA}</button>`}</div></div>`;
  }
  function abrirDlg(id, dia = null) { const h = porId(id), X = I(); if (!h || !X) return; abierta = id; enUso = null; cruzo = dia; X.showDialog('historia', dlgHTML(h)); cargaGrande(); }
  function cerrarDlg() { const X = I(); abierta = null; const d = X && X.root() && X.root().querySelector('.detail'); if (d && !d.hidden && d.dataset.dlg === 'historia') X.closeDetail(); }
  // the dialog after a change: typing a time changes the story at every step, so a field in use stays where it is
  function refrescaDlg(h) {
    const X = I(), d = X.root().querySelector('.detail'), a = d.querySelector('.hv-story'), t = document.createElement('div'), ac = enUso || document.activeElement;   // going from a time's hours to its minutes, the page says body
    t.innerHTML = dlgHTML(h);
    const b = t.querySelector('.hv-story');
    if (!a || a.children.length !== b.children.length) d.querySelector('.card').innerHTML = t.innerHTML;
    else [...a.children].forEach((o, i) => { const n = b.children[i]; if (!o.isEqualNode(n) && !(ac && ac.matches('input,select,.mx-sel') && o.contains(ac))) o.replaceWith(n.cloneNode(true)); });
    const di = d.querySelector('[data-hv-c="dia"]'), ho = d.querySelector('[data-hv-c="hora"]');
    if (di && di !== ac) di.value = X.localDay(h.date);
    if (ho && ho !== ac) ho.value = X.localTime(h.date);
    cargaGrande();
  }
  function irA(d) {
    const h = porId(abierta); if (!h) return;
    const X = I(), v = recorrido(h), t = v[v.indexOf(h) + d]; if (!t) return;
    const dia = X.localDay(t.date), otro = dia !== X.localDay(h.date);
    abrirDlg(t.id, otro ? dia : null);
    const b = X.root().querySelector(`.detail [data-hv="nav"][data-d="${d}"]`); if (b && !b.disabled) b.focus();   // so the keyboard can go on
    const big = otro && X.root().querySelector('.detail .hv-big');
    if (big) {                                 // another day: its name over the image for a moment (D-080)
      const n = delMismoDia(t).length, c = document.createElement('div'), w = DOW[new Date(utc(dia)).getUTCDay()];
      c.className = 'hv-cruce'; c.innerHTML = `<b>${esc(w[0].toUpperCase() + w.slice(1))} ${esc(diaCorto(dia).split(' ').slice(1).join(' '))}</b><span>${n} ${n === 1 ? 'historia' : 'historias'}</span>`;
      setTimeout(() => c.remove(), 1100);      // by the clock: an animation stops in a tab or pane out of sight
      big.append(c);
    }
  }

  // ---------- clicks, fields and dragging a story ----------
  function onClick(e) {
    const X = I(); if (!X || !X.root() || !X.root().contains(e.target)) return;
    if (noClick) { noClick = false; return; }
    const b = e.target.closest('[data-hv]');
    if (b) {
      const a = b.dataset.hv, id = abierta;
      if (a === 'ver') ver(b.dataset.v === '1');
      else if (a === 'ir') { ver(true); abrirDlg(b.dataset.id); }   // a point of «Revisar»
      else if (a === 'add') { const nid = anadir(b.dataset.day); if (nid) abrirDlg(nid); }
      else if (a === 'nav') irA(+b.dataset.d);
      else if (a === 'cancelar') cancelar(id);
      else if (a === 'reactivar') reactivar(id);
      else if (a === 'borrar') { borrar(id); cerrarDlg(); }
      return;
    }
    const p = e.target.closest('.hv-post[data-slot]');
    if (p) { X.openIG(p.dataset.slot, 0, true); return; }   // only to look at it: it never enters the stories' way through (D-079)
    const c = e.target.closest('.hv-card[data-h]');
    if (c) { const f = cliente() ? null : X.pick(); if (f) { X.pickOff(); soltar(c.dataset.h, f); } else abrirDlg(c.dataset.h); }   // a photo picked in the tray, then the story
  }
  function onChange(e) {
    const t = e.target, c = t.dataset && t.dataset.hvC;
    if (t.matches && t.matches('.clientToggle')) {   // the mesa only changes its class: the switch goes out or comes back in its place
      const bar = I().root().querySelector('.bar'), sw = bar && bar.querySelector('.hvsw'), h = barra();
      if (sw) sw.outerHTML = h; else if (h && bar) { const ref = bar.querySelector('.dlbtn, label.sw'); if (ref) ref.insertAdjacentHTML('beforebegin', h); }
      render(); return;
    }
    if (!c || !abierta) return;
    const h = porId(abierta); if (!h) return;
    const X = I(), box = t.closest('.hv-form');
    if (c === 'post') enlazar(abierta, t.value || null);
    else setFecha(abierta, box.querySelector('[data-hv-c="dia"]').value || X.localDay(h.date), box.querySelector('[data-hv-c="hora"]').value || X.localTime(h.date));
  }
  function onKey(e) {
    const k = String(e.key).toLowerCase();
    if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && (k === 'e' || k === 'd')) {   // only with a story open (D-065); with the editor open, its own ⌘D
      if (!dlgAbierto() || cliente()) return;
      e.preventDefault(); if (e.repeat) return;
      const h = porId(abierta); if (!h) return;
      if (k === 'd') { const nid = duplicar(h.id); if (nid) abrirDlg(nid); } else if (!h.cancelada) editar(h.id);
      return;
    }
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey && dlgAbierto() && !(e.target.matches && e.target.matches('input,textarea,select,[contenteditable],.mx-sel'))) { e.preventDefault(); irA(e.key === 'ArrowLeft' ? -1 : 1); return; }   // only with a story open, never in a field (D-080)
    const c = e.target.closest && e.target.closest('.hv-card[data-h]'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); abrirDlg(c.dataset.h); }
  }
  function onFocoIn(e) { const t = e.target; enUso = t.matches && t.matches('.detail [data-hv-c]') ? t : null; }
  function onFoco(e) {                         // out of a date or time: what the story ended up with (one minute from another, an empty field)
    if (e.target === enUso) enUso = null;
    const c = e.target.dataset && e.target.dataset.hvC; if (c !== 'dia' && c !== 'hora') return;
    setTimeout(() => { const h = dlgAbierto() && porId(abierta); if (h) refrescaDlg(h); }, 0);
  }
  let mv = null, noClick = false;
  function onDown(e) {
    if (e.button || !(e.target.closest)) return;
    const c = e.target.closest('#mesa .main > section.hv .hv-card[data-h]'); if (!c || c.closest('.hv-canc') || cliente()) return;
    mv = { id: c.dataset.h, el: c, x: e.clientX, y: e.clientY, pid: e.pointerId, on: false };
  }
  // where the pointer would put it: {day, idx}, and the mark
  function destino(x, y) {
    const t = document.elementFromPoint(x, y), rail = t && t.closest && t.closest('#mesa .main > section.hv .hv-rail[data-day]'); if (!rail) return null;
    const cards = [...rail.querySelectorAll('.hv-card[data-h]')].filter(c => c !== mv.el);
    let idx = cards.length;
    for (let i = 0; i < cards.length; i++) { const r = cards[i].getBoundingClientRect(); if (y < r.bottom && x < r.left + r.width / 2) { idx = i; break; } }
    return { day: rail.dataset.day, idx, rail, antes: cards[idx] || rail.querySelector('.hv-add') };
  }
  function limpiaMarca() { document.querySelectorAll('#mesa .hv-mark').forEach(n => n.classList.remove('hv-mark')); }
  function onMove(e) {
    if (!mv || e.pointerId !== mv.pid) return;
    if (!mv.on) {
      if (Math.hypot(e.clientX - mv.x, e.clientY - mv.y) < 6) return;
      mv.on = true;
      const r = mv.el.getBoundingClientRect(), g = mv.el.cloneNode(true);
      g.classList.add('hv-ghost'); g.style.width = r.width + 'px'; g.removeAttribute('data-h');
      mv.ghost = g; I().root().append(g); mv.el.classList.add('hv-src');
    }
    mv.ghost.style.transform = `translate(${e.clientX + 6}px,${e.clientY + 6}px)`;
    limpiaMarca();
    const d = destino(e.clientX, e.clientY); if (d && d.antes) d.antes.classList.add('hv-mark');
  }
  function fin(e, soltado) {
    if (!mv || (e && e.pointerId !== mv.pid)) return;
    const m = mv, d = soltado && m.on ? destino(e.clientX, e.clientY) : null;
    mv = null;
    if (m.ghost) m.ghost.remove();
    m.el.classList.remove('hv-src'); limpiaMarca();
    if (m.on) { noClick = true; setTimeout(() => { noClick = false; }, 0); }
    if (d) mover(m.id, d.day, d.idx);
  }
  const onUp = e => fin(e, true), onCancel = e => fin(e, false);

  const CSS = `#mesa.hv-on .feed{display:none}#mesa.client .hv-card{cursor:pointer;touch-action:auto}
#mesa .main > section.hv{flex:1 1 0;min-width:0;overflow-y:auto;background:var(--bg-2);border-radius:var(--r-lg);padding:14px 18px 24px;box-sizing:border-box}
#mesa.hv-on .side{flex:0 0 min(420px,(100vw - var(--md-barra, 0px)) * .38)}#mesa.hv-on .tcount{white-space:nowrap}
#mesa .hvsw{display:inline-flex;flex:none;gap:2px;padding:2px;border-radius:999px;background:var(--bg-2,transparent)}
#mesa .hvsw button{position:relative;isolation:isolate;border:0;background:none;border-radius:999px;color:var(--mute);font:inherit;font-size:12.5px;min-height:28px;padding:0 12px;cursor:pointer;transition:background .12s ease-out,color .12s ease-out}#mesa .hvsw button:hover{color:var(--ink)}#mesa .hvsw button.on{color:var(--ink);font-weight:var(--w-on)}#mesa .hvsw button.on::before{content:'';position:absolute;inset:0;z-index:-1;border-radius:inherit;background:var(--panel-2,var(--panel));box-shadow:var(--shadow-sm,none)}
#mesa .hvsw i{font-style:normal;font-weight:600;margin-left:4px;font-variant-numeric:tabular-nums}
#mesa .hv-res{margin:2px 0 12px;color:var(--mute);font-size:13px}
#mesa .hv-rail{display:grid;grid-template-columns:62px auto 1fr;gap:12px;padding:12px 0;border-top:1px solid var(--line);align-items:start}
#mesa .hv-rail.vacio{padding:4px 0;align-items:center}#mesa .hv-rail.hoy .hv-dia b{color:var(--acc)}
#mesa .hv-dia{font-size:12px;color:var(--mute);line-height:1.25}#mesa .hv-dia b{font-variant-numeric:tabular-nums;font-size:20px;font-weight:800;letter-spacing:-.04em;color:var(--dato)}#mesa .hv-dia span{display:block}
#mesa .hv-rail.vacio .hv-dia span{display:none}
#mesa .hv-posts{display:flex;gap:6px}#mesa .hv-post{display:block;width:60px;padding:0;border:0;background:none;font:inherit;font-size:11.5px;color:var(--mute);text-align:center;cursor:pointer;border-radius:var(--r-xs)}
#mesa .hv-post:focus-visible{outline:2px solid var(--focus);outline-offset:2px}#mesa .hv-pim{position:relative;display:block;margin-bottom:3px}
#mesa .hv-post img,#mesa .hv-nof{display:block;width:60px;height:75px;object-fit:cover;border-radius:var(--r-xs);background:var(--cell-ph)}
#mesa .hv-pt{position:absolute;top:3px;left:3px;width:17px;height:17px;border-radius:50%;background:var(--photo-btn);color:var(--on-photo);display:flex;align-items:center;justify-content:center}#mesa .hv-pt svg{width:11px;height:11px}
#mesa .hv-cards{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start;min-width:0}
#mesa .hv-card{width:88px;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;border-radius:var(--r-sm);outline-offset:2px}
#mesa .hv-img{aspect-ratio:9/16;border-radius:var(--r-sm);overflow:hidden;background:var(--panel-2);border:1px solid var(--line2);box-sizing:border-box;transition:box-shadow var(--d1) ease-out}
#mesa .hv-card:hover .hv-img{box-shadow:var(--shadow-md)}
#mesa .hv-img img{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none}
#mesa .hv-img p{margin:0;padding:6px;font-size:10.5px;line-height:1.3;color:var(--mute);height:100%;overflow:hidden;box-sizing:border-box;overflow-wrap:anywhere}
#mesa .hv-pie{display:flex;justify-content:space-between;font-size:12px;margin-top:4px}#mesa .hv-lk{color:var(--acc-ink);font-weight:400}
#mesa .hv-est{font-size:11px;color:var(--mute)}#mesa .hv-card.e-programada .hv-est{color:var(--ok)}
#mesa .hv-card.mal .hv-img{border:2px solid var(--red)}#mesa .hv-card.mal .hv-est{color:var(--red)}
#mesa .hv-card.e-cancelada{opacity:.55}#mesa .hv-src{opacity:.35}
#mesa .hv-ghost{position:fixed;left:0;top:0;z-index:40;pointer-events:none;opacity:.9;box-shadow:var(--shadow-ghost)}
#mesa .hv-mark{box-shadow:-5px 0 0 -2px var(--acc)}
#mesa .hv-add{position:relative;width:34px;height:34px;border:1px dashed transparent;border-radius:50%;background:none;color:var(--mute);font:inherit;font-size:0;line-height:1;cursor:pointer;align-self:center;transition:border-color var(--d1) ease-out,color var(--d1) ease-out,background var(--d1) ease-out}
#mesa .hv-add:hover{background:var(--bg-3);color:var(--ink)}#mesa .hv-add:focus-visible{border-color:var(--ink);color:var(--ink);background:var(--panel-2);outline:0}
#mesa .hv-add::before{content:'';position:absolute;inset:0;margin:auto;width:16px;height:16px;background:currentColor;-webkit-mask:var(--i-plus) center/contain no-repeat;mask:var(--i-plus) center/contain no-repeat}
#mesa .hv-rail.vacio .hv-add{width:26px;height:26px}#mesa .hv-rail.vacio .hv-add::before{width:13px;height:13px}
#mesa .detail[data-dlg="historia"]{container-type:size}
#mesa .detail[data-dlg="historia"] .card{display:flex;flex-direction:column;box-sizing:border-box;height:100%;max-width:none;width:min(100%,max(440px,calc((100cqh - 150px) * 9 / 16 + 112px)));overflow:hidden;padding:16px 18px}
#mesa.client .detail[data-dlg="historia"] .card{width:min(100%,max(440px,calc((100cqh - 60px) * 9 / 16 + 112px)))}
#mesa .hv-story{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px}
#mesa .hv-av{padding-right:22px}#mesa .hv-av p:last-child{margin-bottom:0}
#mesa .hv-vis{flex:1;min-height:0;position:relative;container-type:size;display:flex;align-items:center;justify-content:center}
#mesa .hv-big{flex:none;width:min(calc(100cqw - 84px),calc(100cqh * 9 / 16))}
#mesa .hv-big img{object-fit:contain}#mesa .hv-big p{display:flex;align-items:center;justify-content:center;font-size:13px}
#mesa .hv-vis .nav{width:34px;height:34px;display:flex;align-items:center;justify-content:center;line-height:0;background:var(--panel-2);color:var(--ink);border:1px solid var(--line);box-shadow:var(--shadow-xs);cursor:pointer;transition:border-color var(--d1) ease-out,background var(--d1) ease-out}
#mesa .hv-vis .nav:hover:not(:disabled):not(.otro){border-color:var(--line-strong);background:var(--bg)}
#mesa .hv-vis .nav.prev{left:0}#mesa .hv-vis .nav.next{right:0}#mesa .hv-vis .nav svg{width:16px;height:16px}#mesa .hv-vis .nav:disabled{opacity:.4;cursor:default}
#mesa .hv-form label.hv-lin{display:flex;align-items:center;gap:8px;margin:0;white-space:nowrap}
#mesa .hv-lin select,#mesa .hv-lin .hv-fh{flex:1;min-width:0}
#mesa .hv-form input,#mesa .hv-form select{display:block;width:100%;box-sizing:border-box;margin:0;font:inherit;font-size:13px;color:var(--ink);min-height:32px;padding:0 10px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--panel-2);transition:border-color var(--d1) ease-out,box-shadow var(--d1) ease-out}
#mesa .hv-form select{-webkit-appearance:none;appearance:none;padding-right:30px;background:var(--panel-2) var(--chev) no-repeat right 9px center/14px 14px;cursor:pointer}
#mesa .hv-form input:hover,#mesa .hv-form select:hover{border-color:var(--line-strong)}
#mesa .hv-form input:focus,#mesa .hv-form select:focus-visible{outline:0;border-color:var(--ink);box-shadow:0 0 0 3px var(--ring)}
#mesa .hv-fh{display:flex;gap:6px}#mesa .hv-fh input{flex:1;min-width:0}
#mesa .hv-acc{display:flex;align-items:center;justify-content:center;gap:6px}
#mesa .hv-acc button{border:0;background:none;color:var(--mute);font:inherit;font-size:12px;padding:3px 8px;border-radius:var(--r-pill);cursor:pointer;line-height:1.3;transition:background var(--d1) ease-out,color var(--d1) ease-out}
#mesa .hv-acc button:hover{color:var(--ink);background:var(--bg-2)}#mesa .hv-tr{display:inline-flex}#mesa .hv-tr svg{width:15px;height:15px}
#mesa .hv-cf{margin:0;text-align:center;font-size:13px}
#mesa .hv-dn{flex:none;align-self:center;margin:0;padding:3px 12px;border-radius:var(--r-pill);font-size:13px;font-weight:400;color:var(--ink);background:var(--bg-2)}#mesa .hv-dn.cruce{background:var(--acc);color:var(--on-acc)}
#mesa .hv-vis .nav.otro{background:var(--ink);color:var(--on-ink);border-color:var(--ink);overflow:visible}#mesa .hv-nd{position:absolute;top:100%;left:50%;transform:translateX(-50%);margin-top:4px;font-size:11px;font-weight:400;line-height:1.2;color:var(--ink);white-space:nowrap}#mesa .hv-vis .nav.prev .hv-nd{left:0;transform:none}#mesa .hv-vis .nav.next .hv-nd{left:auto;right:0;transform:none}
#mesa .hv-big{position:relative}#mesa .hv-cruce{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;background:var(--cruce-veil);color:var(--on-photo);pointer-events:none;animation:hvCruce 1.1s ease-in forwards}#mesa .hv-cruce b{font-size:26px;font-weight:800;letter-spacing:-.03em}#mesa .hv-cruce span{font-size:14px}
@keyframes hvCruce{0%,70%{opacity:1}100%{opacity:0}}@media (prefers-reduced-motion:reduce){#mesa .hv-cruce{display:none}}
#mesa .hv-e{margin:0 0 9px;font-size:13px}#mesa .hv-mal{margin:0 0 9px;font-size:13px;color:var(--red)}
@media (max-width:720px){#mesa.hv-on .side{flex:none}#mesa .main > section.hv{flex:1}}`;
  I().estilo('mesa-hv-css', CSS);

  const EV = [['click', onClick, false], ['change', onChange, false], ['keydown', onKey, false], ['focusin', onFocoIn, false], ['focusout', onFoco, false], ['pointerdown', onDown, true], ['pointermove', onMove, true], ['pointerup', onUp, true], ['pointercancel', onCancel, true]];
  EV.forEach(([t, f, c]) => document.addEventListener(t, f, c));
  M.historias = historias; M.cargarHistorias = cargarHistorias; M.marcarHistoriasProgramadas = marcarHistoriasProgramadas;
  M.plantillasHistoria = plantillasHistoria; M.disenarHistoria = disenarHistoria;
  M.hs = {
    version: VERSION, barra, render, ver, activo: () => ON, lista, estado, anadir, duplicar, mover, setFecha, enlazar, cancelar, reactivar, borrar, setNota, editar, soltar, tras, asegurar,
    _off: () => { EV.forEach(([t, f, c]) => document.removeEventListener(t, f, c)); if (mv) { if (mv.ghost) mv.ghost.remove(); mv = null; } }
  };
  if (I() && I().shellReady && I().shellReady()) { render(); I().renderBar(); }   // the mesa may have drawn its board before this file arrived
  (window.MESA_CARGA = window.MESA_CARGA || {}).historias = 'ok';   // it ran to the end: a module that throws while loading is told apart (D-115)
})();
