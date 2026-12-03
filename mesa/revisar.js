// Revisión — Mesa de trabajo · v1.1
// The review lists, by post and slide, what to look at in the open board before uploading or scheduling it; a click opens
// that point (the editor on its slide, or the post's view). Since D-572 (Mesa 7.0) there is no button «Revisar» in the
// board's bar: the review is asked by the skills (M.revisar(); its list, M.revisar.ver()) and runs by itself (mesa.js
// calls auto) when the skill uploads to Notion («sube», M.startUpload) or schedules with Zernio («programa»,
// M.startZernio), on the posts sent, and after «⇅ Exportar» (with the empty holes of the other boards, D-037). Only an
// empty photo hole stops a post (the mesa refuses it itself, D-035); the rest only warns (D-040). With the editor, a post or a
// window open, its notice brings «Ver» (verLuego, D-572):
//   hueco      an empty photo hole in what is published
//   numeración a numbered text (D-038), or one written by hand like «02 / 11», that is not its slide's place and total
//   resolución a photo with fewer than 1080 px across the slide's width (its reframe, or as drawn in the slide)
//   margen     a text whose ink goes outside the margin of the client's kit (lienzo.margen)
//   formato    a Foto or Carrusel outside what Instagram takes by API (4:5 to 1.91:1: 3:4 does not go)
// The weight (8 MB, JPEG only) and the widest side (1440 px) are not listed: «programa» always sends a JPEG under 8 MB and
// Instagram scales a wider one down. It reads the board only through the mesa's bridge (M._in, mesa ≥ 3.43), and texts
// and photos as libre.js draws them (M.libre.rev, libre ≥ 1.18); without libre (or the kit) those checks are left out.
//   M.revisar({slots?, ver?, historias?, mes?}) -> Promise<{ok (nothing blocks), bloquean, avisos, puntos: [{slotId, post, diapositiva
//     (1…, null: the whole post), tipo, bloquea, texto, donde ('editor'|'post')}]}>; ver: shown in the mesa
//   historias (D-058): none, the feed only, as «sube», «programa» and the skill's own call need it; true, the feed and the
//     board's stories (the «Revisar» button); 'solo', only the stories. A story's point: {historiaId, slotId: null, post (its
//     name), diapositiva: null, tipo, bloquea, texto, donde: 'historia'}, tipo as hProblemas in mesa.js gives it, or
//     'zona segura' (a text or logo under Instagram's bars) and 'resolución' (a photo with fewer than 1080 px), which warn.
//   mes (1.5, D-119, mesa ≥ 3.91): one cycle of the board ('YYYY-MM'): only its posts and its stories, as the step bar of
//     that month needs.
// With the editor or a post open its list is never put over them: a notice says what there is, with «Ver» (D-572), which
// shows it in its place (a post's window, as the button did) or, with the editor open, when the editor closes.
// If this file doesn't load, the mesa works as before (no review; uploads still refuse empty holes).
(function revisarBoot() {
  'use strict';
  const M = window.MESA = window.MESA || {};
  const I = () => M._in;                       // read on every use: a reloaded mesa replaces the bridge
  const VERSION = '1.14';   // 1.14: no «Revisar» in the bar; the notice with the editor or a post open brings «Ver» (D-572). 1.13: the unused title of the review before «sube» is gone (D-367). 1.12: the page of a «Solo contenido» client: «sinFeed» (D-312). 1.11: a client of «Solo contenido» has no feed: nothing to review, «sinFeed» (D-289). 1.10: a photo that is only a working copy here (lot 4 of the traspaso) is measured at its real pixels (D-259). 1.8: nothing to review, a light notice; no «Entendido» nor «<cliente>, <mes>:» (D-155, D-156, D-162)
  const MIN_PX = 1080, IG_MIN = 4 / 5, IG_MAX = 1.91, TOL = 0.005;
  const ORDEN = { hueco: 0, numeración: 1, resolución: 2, margen: 3, formato: 4 };
  const corto = t => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > 28 ? t.slice(0, 27) + '…' : t; };
  const listar = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1] : a[0] || '';
  const nDe = (n, a, b) => `${n} ${n === 1 ? a : b}`;

  // libre.js and diseno.js load on their own (async): wait for them a little
  const listos = () => I().esperar(() => M.libre && M.libre.rev, 'libre');
  async function margenDe(cid) {               // the kit's margin, a fraction of the width (0: no kit, or none in it)
    await I().esperar(() => M.diseno, 'diseno');
    if (!(M.diseno && M.diseno.kit) || !cid) return 0;
    try { const k = await M.diseno.kit(cid); return k && k.lienzo && +k.lienzo.margen > 0 ? +k.lienzo.margen / (+k.lienzo.ancho || 1080) : 0; } catch (e) { return 0; }
  }
  // a story's points: what the mesa knows at once (M._in.hProblemas), then what takes its fonts and photos
  const ZONA = { t: 250 / 1920, b: 340 / 1920, l: 65 / 1080 };
  async function puntosHistorias(B, mes) {
    const X = I(), R = M.libre && M.libre.rev, out = [];
    for (const h of X.hsDe(B).slice()) {
      if (mes && X.mesDe && X.mesDe(h, B) !== mes) continue;
      const add = (tipo, texto, bloquea = false) => out.push({ historiaId: h.id, slotId: null, post: h.name || '', diapositiva: null, tipo, bloquea, texto, donde: 'historia' });
      X.hProblemas(h).forEach(p => add(p.tipo, p.texto, p.bloquea));
      const f0 = (h.photos || [])[0], comp = f0 && h.libre && h.libre.slides && h.libre.slides[f0];
      if (h.cancelada || !comp || !R) continue;
      const f = M.files[f0] || {}, W = f.w || 1440, H = f.h || 2560, tol = 2 * W / 1080, x0 = ZONA.l * W, x1 = W - x0, y0 = ZONA.t * H, y1 = H - ZONA.b * H, fuera = [];
      let px = Infinity, logos = 0;
      for (const e of comp.els || []) {
        if (!e || e.oculto) continue;
        if (e.t === 'foto' && e.src) { const r = await R.medida(e, W, H); if (r) px = Math.min(px, r.px); }
        else if (e.t === 'texto' && String(e.txt ?? '').trim()) { const b = await R.medida(e, W, H); if (b && (b.x0 < x0 - tol || b.x1 > x1 + tol || b.y0 < y0 - tol || b.y1 > y1 + tol)) fuera.push(`«${corto(e.txt)}»`); }
        else if (e.t === 'logo' && (e.x * W < x0 - tol || (e.x + e.w) * W > x1 + tol || e.y * H < y0 - tol || (e.y + e.h) * H > y1 + tol)) logos++;
      }
      if (fuera.length) add('zona segura', `${fuera.length === 1 ? 'texto' : fuera.length + ' textos'} bajo la interfaz de Instagram: ${listar(fuera)}`);
      if (logos) add('zona segura', logos === 1 ? 'un logo bajo la interfaz de Instagram' : `${logos} logos bajo la interfaz de Instagram`);
      if (Math.round(px) < MIN_PX) add('resolución', `foto de menos de 1080 px: equivale a ${Math.round(px)} px de ancho`);
    }
    return out;
  }
  const fmtDe = r => Math.abs(r - 3 / 4) < 0.01 ? '3:4' : Math.abs(r - 9 / 16) < 0.01 ? '9:16' : Math.abs(r - 2 / 3) < 0.01 ? '2:3' : String(Math.round(r * 100) / 100).replace('.', ',') + ':1';

  async function revisar(opts = {}) {
    const B = I() && I().S, nada = { ok: true, bloquean: 0, avisos: 0, puntos: [], key: B ? B.key : null };
    if (!B && I() && I().contCli && I().contCli()) return { ...nada, sinFeed: true };   // the page of a client of «Solo contenido» (D-312)
    if (!B || (opts.slots && !opts.slots.length)) return nada;
    if (I().esContenido && I().esContenido(B.client)) return { ...nada, sinFeed: true };   // a client of «Solo contenido»: no feed (D-289)
    await listos();
    const X = I(), R = M.libre && M.libre.rev;
    let mg = null;                               // the kit is read only when there is a text to measure
    const solo = opts.slots ? new Set(opts.slots) : null, puntos = [];
    for (const s of opts.historias === 'solo' ? [] : B.slots.slice()) {
      if (!X.vivo(s) || (solo && !solo.has(s.id)) || (opts.mes && X.mesDe && X.mesDe(s, B) !== opts.mes)) continue;
      const pub = X.publishList(s), n = pub.length; if (!n) continue;
      const add = (i, tipo, texto, o = {}) => puntos.push({ slotId: s.id, post: s.name || '', diapositiva: i == null ? null : i + 1, tipo, bloquea: !!o.bloquea, texto, donde: o.donde || (i == null ? 'post' : 'editor') });
      const hv = new Set(X.huecosVacios(s, B.slots)), formato = [];
      for (let i = 0; i < n; i++) {
        const fid = pub[i], f = M.files[fid] || {}, comp = X.lComp(s, fid, B.slots);
        if (hv.has(i + 1)) add(i, 'hueco', 'hueco de foto vacío: no se sube ni se programa hasta llenarlo', { bloquea: true });
        if (comp && R) {                         // drawn in the editor: what «Aplicar» drew, on its own size
          const W = f.w || 1440, H = f.h || Math.round(W * 5 / 4), tol = 2 * W / 1080, fuera = [];
          let px = Infinity;
          for (const e of comp.els || []) {
            if (!e || e.oculto) continue;
            if (e.t === 'foto' && e.src) { const r = await R.medida(e, W, H); if (r) px = Math.min(px, r.px); continue; }
            if (e.t !== 'texto') continue;
            const txt = String(e.txt ?? '');
            if (e.num) { const t = R.numTxt(e, i, n); if (txt !== t) add(i, 'numeración', `la numeración dice «${txt}» y le toca «${t}»`); }
            else if (R.numAMano(txt)) { const k = R.NUM_RE.exec(txt); if (+k[1] !== i + 1 || +k[2] !== n) add(i, 'numeración', `«${txt.trim()}» no cuadra: es la ${i + 1} de ${n}`); }
            if (txt.trim() && mg == null) mg = await margenDe(B.client);
            const m = mg * W;
            if (m && txt.trim()) { const b = await R.medida(e, W, H); if (b && (b.x0 < m - tol || b.x1 > W - m + tol || b.y0 < m - tol || b.y1 > H - m + tol)) fuera.push(`«${corto(txt)}»`); }
          }
          if (Math.round(px) < MIN_PX) add(i, 'resolución', `foto de menos de 1080 px: equivale a ${Math.round(px)} px de ancho`);
          if (fuera.length) add(i, 'margen', `${fuera.length === 1 ? 'texto fuera' : fuera.length + ' textos fuera'} del margen del kit: ${listar(fuera)}`);
          if (f.w && f.h) formato.push(f.w / f.h);
        } else if (!f.w || !f.h) continue;       // a photo not loaded in the mesa: nothing to measure
        else if (!f.design) {                    // a photo with the mesa's reframe
          const r = X.postRect(fid, s), rw = r.w * (f.copia && f.copia.w ? f.copia.w / f.w : 1);   // a working copy only here (lot 4): its real pixels
          if (Math.round(rw) < MIN_PX) add(i, 'resolución', `foto de menos de 1080 px: ${Math.round(rw)} px de ancho tal como está encuadrada${f.copia ? ' (aquí solo está su copia de 2560 px; el original, en otro ordenador)' : ''}`, { donde: 'post' });
          formato.push(r.w / r.h);
        } else if (f.w && f.h) formato.push(f.w / f.h);   // drawn by «Diseñar» (1080 wide): only its format
      }
      if (s.design && X.nombreDistinto) { const f = X.nombreDistinto(s.design); if (f.length) add(null, 'nombre', X.nombreAviso(s.design, f).replace(/^El/, 'el').replace(/\.$/, ''), { donde: 'post' }); }   // the name in the footer and the cover (D-129)
      const malo = formato.find(r => r < IG_MIN - TOL || r > IG_MAX + TOL);
      if (X.isCarousel(s.type) && malo != null) add(null, 'formato', `formato ${fmtDe(malo)}: Instagram, por API, solo admite de 4:5 a 1,91:1`);
    }
    const pos = new Map(B.slots.map((s, i) => [s.id, [s.date ? I().ts(s.date) : -Infinity, i]]));   // by publication date, as the calendar (the instant: Notion's dates carry +01:00, the mesa's Z)
    const antes = (a, b) => { const x = pos.get(a.slotId), y = pos.get(b.slotId); return x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] - y[1]; };
    puntos.sort((a, b) => antes(a, b) || (a.diapositiva ?? 0) - (b.diapositiva ?? 0) || ORDEN[a.tipo] - ORDEN[b.tipo]);
    if (opts.historias) puntos.push(...await puntosHistorias(B, opts.mes));   // after the feed's, by date
    if (!I().S || I().S.key !== B.key) return nada;   // another board opened meanwhile: this one is not the one in view
    const bloquean = puntos.filter(p => p.bloquea).length, res = { ok: !bloquean, bloquean, avisos: puntos.length - bloquean, puntos, key: B.key };
    if (opts.ver) { if (puntos.length) ver(res, 'revisar'); else I().toast('Todo en orden: nada que revisar.', { key: 'revisar' }); }   // nothing: a light notice, no dialog (D-162)
    return res;
  }

  // ---------- the list, in the mesa's dialog ----------
  const TITULO = { revisar: 'Revisión antes de subir o programar', programa: 'Revisión antes de programar', exportar: 'Mesa exportada' };
  const cuenta = res => [res.bloquean ? nDe(res.bloquean, 'punto bloquea', 'puntos bloquean') : '', res.avisos ? nDe(res.avisos, 'aviso', 'avisos') : ''].filter(Boolean).join(' y ');
  function resumen(res) {
    if (!res.puntos.length) return 'Todo en orden: nada que revisar.';
    return cuenta(res) + '.' + (res.bloquean ? ' Lo que bloquea no se sube ni se programa; los avisos, sí.' : ' Los avisos no impiden subir ni programar.');   // no «Pulsa uno para abrirlo»: they are buttons (D-156)
  }
  function ver(res, motivo, o = {}) {
    PEND = null;                               // what the notices had to show is seen now
    const X = I(), B = X.S, esc = X.esc;
    const grupos = [];
    for (const p of res.puntos) { const g = grupos[grupos.length - 1], id = p.historiaId || p.slotId; if (g && g.id === id) g.ps.push(p); else grupos.push({ id, post: p.post, ps: [p] }); }
    const otros = o.otros || [];
    const lista = grupos.length ? `<ul class="rv">${grupos.map(g => `<li><b>${esc(g.post)}</b><ul>${g.ps.map(p => `<li><button type="button" class="rv-i${p.bloquea ? ' rv-b' : ''}" ${p.historiaId ? `data-hv="ir" data-id="${esc(p.historiaId)}"` : `data-act="rv-ir" data-slot="${esc(p.slotId)}" data-k="${p.diapositiva ? p.diapositiva - 1 : 0}"${p.donde === 'editor' ? ' data-ed="1"' : ''}`}>${p.diapositiva ? `Diapositiva ${p.diapositiva}: ` : ''}${esc(p.texto)}${p.bloquea ? ' <i>(bloquea)</i>' : ''}</button></li>`).join('')}</ul></li>`).join('')}</ul>` : '';
    const fuera = otros.length ? `<p>${otros.length === 1 ? 'Y un hueco de foto vacío en otro mes' : `Y huecos de foto vacíos en ${otros.length} publicaciones de otros meses`} (la copia los lleva tal cual):</p>`
      + `<ul class="xsum">${otros.map(h => `<li><b>${esc(h.post)}</b>: ${h.diapositivas.length === 1 ? 'diapositiva' : 'diapositivas'} ${h.diapositivas.join(', ')} <span>· ${esc(h.cliente)}, ${esc(h.mes)}</span></li>`).join('')}</ul>` : '';
    const msg = o.msg ? `${esc(o.msg)}. ` : '';
    X.showDialog('revisar', `<button class="x" data-act="close" aria-label="Cerrar">×</button><h3>${TITULO[motivo] || TITULO.revisar}</h3>`
      + `<p>${msg}${B ? esc(resumen(res)) : ''}</p>${lista}${fuera}`);   // no «<cliente>, <mes>:» (the bar behind says it, D-156) nor «Entendido» (D-155)
    const b = X.root().querySelector('.detail .card > .x'); if (b) b.focus();   // the ×, never the first point (Enter would open it)
  }

  // ---------- by itself: «sube», «programa» and «⇅ Exportar» ----------
  // The skill sends a post's photos in one call or several in a row: those of the next 1.5 s join the same review.
  // Each review belongs to the board it was asked on: if another board is open by then, it is dropped.
  let AUTO = null, ULT = null;                 // ULT: the last review shown; while its dialog is open, the next batch joins it
  function auto(motivo, ids, o = {}) {
    const key = I() && I().S ? I().S.key : null;
    if (motivo === 'exportar') return (revisar.ultima = mostrar(motivo, null, key, o));
    if (AUTO && AUTO.motivo === motivo && AUTO.key === key) clearTimeout(AUTO.t);
    else {
      AUTO = { motivo, key, ids: new Set() };
      const r = I() && I().root && I().root(), abierta = r && r.querySelector('.detail:not([hidden])[data-dlg="revisar"]');
      if (abierta && ULT && ULT.motivo === motivo && ULT.key === key) ULT.ids.forEach(id => AUTO.ids.add(id));   // batches in a row: one review (D-040)
    }
    (ids || []).forEach(id => AUTO.ids.add(id));
    const a = AUTO;
    a.t = setTimeout(() => { if (AUTO === a) AUTO = null; ULT = a; revisar.ultima = mostrar(motivo, [...a.ids], key); }, 1500);
    return null;
  }
  async function mostrar(motivo, ids, key, o = {}) {
    try {
      const X = I(); if (!X) throw new Error('sin mesa');
      const res = X.S && X.S.key === key ? await revisar(ids ? { slots: ids } : {}) : { ok: true, bloquean: 0, avisos: 0, puntos: [], key };
      const B = X.S; if (!B || B.key !== key || res.key !== key) res.puntos = [];
      const otros = (o.huecos || []).filter(h => `${h.client}-${h.month}` !== key);
      if (!res.puntos.length && !otros.length) { if (o.msg) X.toast(o.msg, { ms: 7000 }); return res; }
      const cliente = X.root().classList.contains('client');   // «Vista cliente»: nothing of this in front of the client
      if (cliente && motivo !== 'exportar') return res;
      // the editor, or a post or dialog in use: never closed under the person; a note says where to look
      const d = X.root().querySelector('.detail'), ocupado = (M.libre && M.libre.abierto && M.libre.abierto()) || (d && !d.hidden && d.dataset.dlg !== 'revisar');
      if (ocupado && motivo !== 'exportar') {
        // its «Ver» shows what is still to see of this board since the last list, not only this batch (the button reviewed the month)
        if (!PEND || PEND.key !== key || PEND.motivo !== motivo) PEND = { key, motivo, ids: new Set() };
        (ids || []).forEach(id => PEND.ids.add(id));
        const todos = [...PEND.ids], r2 = todos.length > (ids || []).length ? await revisar({ slots: todos }) : res;
        if (!X.S || X.S.key !== key || r2.key !== key) return res;
        X.toast(`${TITULO[motivo]}: ${cuenta(r2)}.`, { ms: 9000, action: 'Ver', ver: true, onAction: () => verLuego(motivo, todos, key) }); return res;
      }
      ver(res, motivo, { msg: o.msg, otros });
      return res;
    } catch (e) {                              // the export's notice is never lost (D-037): mesa.js shows it as before
      console.warn('revisión:', e);
      if (o.fallo) o.fallo();
      return null;
    }
  }

  // «Ver» of that notice (D-572): the list in its place, as the button «Revisar» did. A post or a photo only being looked at closes as
  // with its × (closeDetail: nothing left behind); with the editor or another window open (a copy running, a client being edited…)
  // nothing is closed under the person: it says so and the list comes out when that closes, unless the month changed meanwhile. It
  // reviews those posts again: what there is now, not what there was when the notice came out (revisiones del lote 1)
  let LUEGO = 0, PEND = null;                  // PEND: what the notices of a board are still to show, since its last list
  const MIRA = ['ig', 'historia', 'trayview'];
  function estorba(X) {
    if (M.libre && M.libre.abierto && M.libre.abierto()) return 'editor';
    const d = X.root().querySelector('.detail'); if (!d || d.hidden || d.dataset.dlg === 'revisar') return '';
    return d.dataset.slot || d.dataset.prev || d.dataset.file || MIRA.includes(d.dataset.dlg) ? 'mira' : 'ventana';
  }
  const firma = d => !d || d.hidden ? '' : [d.dataset.slot, d.dataset.prev, d.dataset.file, d.dataset.dlg].join('|');
  function verLuego(motivo, ids, key) {
    clearInterval(LUEGO); LUEGO = 0;
    const X0 = I(); if (!X0) return;
    const ya = async () => {
      const X = I(); if (!X) return;
      if (!X.S || X.S.key !== key) { X.toast('Esa revisión era de otro mes.'); return; }
      if (X.root().classList.contains('client')) return;   // «Vista cliente»: nothing of this in front of the client
      const res = await revisar(ids ? { slots: ids } : {});
      if (!X.S || X.S.key !== key || res.key !== key || X.root().classList.contains('client')) return;
      if (!res.puntos.length) { X.toast('Todo en orden: nada que revisar.', { key: 'revisar' }); return; }   // nothing closed for nothing
      const e = estorba(X);
      if (e === 'editor' || e === 'ventana') { verLuego(motivo, ids, key); return; }   // opened meanwhile: wait for it too
      if (e === 'mira') X.closeDetail();
      ver(res, motivo);
    };
    const e0 = estorba(X0);
    if (e0 !== 'editor' && e0 !== 'ventana') { ya(); return; }
    X0.toast(e0 === 'editor' ? 'La lista sale al cerrar el editor.' : 'La lista sale al cerrar esta ventana.', { key: 'revisar' });
    const bajo = firma(X0.root().querySelector('.detail'));   // what was open under the editor (a post): the list takes its place
    LUEGO = setInterval(() => {
      const X = I(); if (!X || !X.S || X.S.key !== key) { clearInterval(LUEGO); LUEGO = 0; return; }   // another month by then: dropped
      const e = estorba(X);
      if (e === 'editor' || e === 'ventana' || (e === 'mira' && firma(X.root().querySelector('.detail')) !== bajo)) return;   // a post opened since then: never closed under the person
      clearInterval(LUEGO); LUEGO = 0; ya();
    }, 300);
  }

  const CSS = `#mesa .rv{list-style:none;margin:10px 0 0;padding:0;max-height:min(52vh,460px);overflow:auto}
#mesa .rv>li{margin:0 0 14px}#mesa .rv>li>b{font-size:14px;font-weight:600;letter-spacing:-.005em}#mesa .rv ul{list-style:none;margin:5px 0 0;padding:0}
#mesa .rv-i{display:block;width:100%;box-sizing:border-box;padding:6px 10px;border:0;border-radius:var(--r-sm);background:none;color:var(--ink);font:inherit;font-size:13px;line-height:1.4;text-align:left;cursor:pointer;transition:background var(--d1) ease-out}
#mesa .rv-i:hover{background:var(--bg-2)}#mesa .rv-i:focus-visible{background:var(--bg-2);outline:2px solid var(--focus);outline-offset:-2px}#mesa .rv-i.rv-b{color:var(--red)}#mesa .rv-i i{font-style:normal;font-weight:600}`;
  I().estilo('mesa-rv-css', CSS);

  revisar.version = VERSION; revisar.auto = auto; revisar.ultima = null;
  revisar.ver = (opts = {}) => revisar({ historias: true, ...opts, ver: true });   // the month's feed and stories, in its dialog (it was the button «Revisar», D-572)
  revisar._reset = () => { if (AUTO) clearTimeout(AUTO.t); AUTO = null; ULT = null; clearInterval(LUEGO); LUEGO = 0; PEND = null; };   // tests: a pending review never reaches the next one
  M.revisar = revisar;
  (window.MESA_CARGA = window.MESA_CARGA || {}).revisar = 'ok';   // it ran to the end: a module that throws while loading is told apart (D-115)
})();
