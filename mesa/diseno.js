// Diseñador de carruseles y portadas de reel — Mesa de trabajo · v1.5 (a Foto of several pages is designed as a carousel, with its own label)
// Turns a carousel's (or a reel's) photos and the texts approved in the chat into the finished images, with the
// client's design kit (kits/<cliente>.json, drawn by kits/motor.js → window.DisenoMotor).
// The design lives on the slot and is saved with the board (and shared with linked copies of the publication):
//   s.design = {v:1, kit:'<clientId>', fmt:'v45'|'v34'|'h'|'r916', serie, slides:[{tipo, titulo, texto, entradilla,
//               contacto, src:fileId|null, ov:{lugar, alinear, dx, dy, escala, color, velo}}], out:[fileIds]|null,
//               sig (signature of what was applied), at, outAt}
//   since 1.24 (D-193), a slide retouched in the editor's layers may also carry libres: {abajo:[el], arriba:[el]} (free
//   layers of the editor between its photo and the design, and over it) and suelta: {comp} (let go from the kit: an editor
//   composition; its texts and ov stay for «Volver al diseño»). Without them its image is drawn exactly as always.
// «Aplicar a la casilla» renders every slide at full size and puts the images in the slot (files flagged design:true:
// uploaded to Notion exactly as rendered); the original photos then live only in slides[].src. A 'final' slide always
// uses the client's fixed final photo (kit override final.foto = protected file 'kit-<clientId>-final').
// Claude drives it through M.diseno (cargar / estado / abrir / aplicar / ver / kit / ajustarKit / fijarFinal);
// Kevin no longer opens it by hand (1.7, D-089): «Editar …» in the post view applies a design with changes first. Uses the mesa's bridge M._in (mesa.js ≥ 3.18).
(function disenoBoot() {
  'use strict';
  const M = window.MESA = window.MESA || {};
  const I = () => M._in;                       // read on every use: a reloaded mesa replaces the bridge
  const ENG = () => window.DisenoMotor;
  const VERSION = '1.34';   // 1.34: what is applied comes out with the original, though only the copy is here (D-1097). 1.33: a final photo dropped here goes up whole too (D-1063). 1.31: its items can't be selected in Safari either (-webkit-user-select, D-456). 1.30: a Publicada is not loaded, applied, opened, reformatted, applied again nor retyped (D-370); the images it makes are given with whose they are (D-369). 1.29: the notice of a changed type no longer speaks of Notion (D-367). 1.28: «Espera a que termine la subida a Zernio» (Notion is off, D-361). 1.27: a photo that is only a working copy of 2560 px here (lot 4 of the traspaso) is decoded at its real size, never enlarged, and the small-photo warning counts its real pixels; the final photo fixed from it is what it is, without the mark (D-259). 1.26: an open section with a double click folds 0.2 s after a mouse click (D-200). 1.25: the «Diseño» panel's titles without a datum, a double click on a title puts it back (D-197); <br> as line breaks in its fields (D-198); a section's inside never wider than the panel (D-195). 1.24: the editor's «Diseño» layer (D-193): a slide's free layers and one let go from the kit, drawn here; the panel shared with the editor; a design is no longer opened by «Editar …» to add a photo.   // 1.23: the panel folds as the editor's, one section open at a time and the last one remembered, with no grey explanations (D-177). 1.21: without _sustituir, which nothing used (D-167). 1.20: «+ Diapositiva» on one line at every width (D-166). 1.19: the panel's double clicks, without «Auto» and «Centrar»; the post view's reference after an apply (D-159, D-164, D-165)
  const FMTS = { v45: '4:5', v34: '3:4', h: 'Horizontal' };
  const TIPOS_CAR = ['portada', 'ficha', 'final'];
  const TIPO_LABEL = { portada: 'Portada', ficha: 'Ficha', final: 'Final', reel: 'Portada de reel' };
  const ESC_MIN = 0.6, ESC_MAX = 1.6, ESC_STEP = 0.05;
  const MAX_SLIDES = 20;                       // Instagram's limit for a carousel
  const MAX_MSG = 'Un carrusel admite como máximo 20 diapositivas (límite de Instagram).';
  const FINAL_MSG = 'La diapositiva final va la última, y solo puede haber una.', FINAL_VA = 'La diapositiva final va siempre la última.';   // D-128
  const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const str = v => v == null ? '' : String(v);
  const clone = o => o == null ? o : JSON.parse(JSON.stringify(o));
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const pad2 = n => String(n).padStart(2, '0');
  const nowISO = () => new Date().toISOString();
  const { esc } = M._in;   // the mesa's own

  // ---------- errors: every public call returns a plain object; {error:'…'} in Spanish ----------
  class DzError extends Error { constructor(m, slide) { super(m); if (slide != null) this.slide = slide; } }   // slide: index of the slide at fault
  const need = (ok, msg, slide) => { if (!ok) throw new DzError(msg, slide); };
  const LOCKED = 'La mesa está abierta en otra pestaña: pulsa «Usar aquí» antes de diseñar.';
  // a Publicada: its photo, its frame and its format don't change by any way, nor through the designer (D-339, D-370)
  const publicada = s => !!(s && I() && I().estadoDe && I().estadoDe(s) === 'publicado');
  const PUB = () => (I() && I().PUB_AVISO) || 'Ya está publicada: no se cambia su foto, su encuadre ni su formato.';
  // a post with images drawn by the free editor (libre.js) is designed there, not here (v1.4)
  const LIBRE = 'Este carrusel tiene diapositivas del editor: quítales la edición en «Editar diapositivas» antes de cargarle un diseño.';
  const libreEn = s => !s.design && (s.photos || []).some(f => (M.files[f] || {}).design && I().S.slots.some(x => x.libre && x.libre.slides && x.libre.slides[f]));
  const NO_ENGINE = 'El motor de diseño no está cargado (kits/motor.js): recarga la página.';
  const NO_DESIGN = 'Esta publicación aún no tiene diseño: carga los textos con cargar().';
  const NO_FINAL = 'Falta la foto final del cliente: pídele a Claude que la fije.';
  const api = fn => async (...a) => {
    try { return await fn(...a); }
    catch (e) { if (e instanceof DzError) return { error: e.message, ...(e.slide != null ? { diapositiva: e.slide + 1 } : {}), ...(e.faltan ? { faltan: e.faltan.map(i => i + 1) } : {}) }; console.warn('diseño:', e); return { error: 'Error del diseñador: ' + String((e && e.message) || e) }; }
  };

  // ---------- slot helpers ----------
  function board() { need(I(), 'La mesa no tiene el puente del diseñador: actualiza mesa.js (3.18 o posterior).'); const S = I().S; need(S, 'No hay ninguna mesa abierta.'); return S; }
  function slotOf(id) {
    const S = board(), s = S.slots.find(x => x.id === id);
    need(s, 'No existe esa publicación en la mesa abierta.');
    need(I().isCarousel(s.type) || I().isReel(s.type), 'Solo se diseñan carruseles y reels.');
    return s;
  }
  const isReelS = s => I().isReel(s.type);
  const outsOf = s => (s.design && s.design.out) || [];
  const isOut = (s, f) => outsOf(s).includes(f) || !!(M.files[f] && M.files[f].design);
  const rawPhotos = s => s.photos.filter(f => !isOut(s, f));                       // photos Kevin placed (not rendered ones)
  const srcsOf = s => s.design ? s.design.slides.map(x => x.src).filter(Boolean) : [];
  const isApplied = s => { const o = outsOf(s); return !!o.length && I().same(s.photos, o); };
  const nameOf = f => (M.files[f] || {}).name || f;
  const blankSlide = (tipo, src) => ({ tipo, titulo: '', texto: '', entradilla: '', contacto: null, src: src || null, ov: {} });
  const remember = s => { s.design.known = rawPhotos(s); };   // the post's photos the design has seen (newer ones are absorbed on open)
  // photos dropped from a design go back to the tray when nothing else uses them (never lose a photo)
  function rescue(ids) {
    const S = I().S, refs = I().refsOf(S);
    const back = I().aBandeja([...new Set(ids)].filter(f => f && !refs.has(f)));
    if (back.length) { S.tray.unshift(...back); I().renderTray(); }
    return back;
  }
  // photos no slide uses any more leave the post (when Kevin had put them there) and go back to the tray
  function release(s, ids) {
    const used = new Set([...srcsOf(s), ...capasSrc(s.design || { slides: [] })]), gone = [...new Set(ids)].filter(f => f && !used.has(f) && s.photos.includes(f) && !isOut(s, f));   // a free layer's photo is in use too (D-193)
    if (gone.length) s.photos = s.photos.filter(f => !gone.includes(f));
    return { gone, back: rescue(ids) };
  }
  // one format per carousel: the design's (rendered images keep the one they were made with until applied again)
  const syncFmt = s => { if (s.design && I().isCarousel(s.type) && FMTS[s.design.fmt] && !s.photos.some(f => isOut(s, f))) s.fmt = s.design.fmt; };

  // the post's type changed in Notion (called by the mesa while it loads the board, before it is open): a carousel design
  // becomes a reel cover with the cover's title, a reel design a carousel cover with the reel's title; the post gets its
  // source photos back and the rendered images are left for deletion. Pending «Aplicar». The design it had is kept
  // whole in design.stash (its photos stay referenced, out of the tray) and comes back when the type does.
  const kindOf = d => d && Array.isArray(d.slides) && d.slides.length ? (d.slides[0].tipo === 'reel' ? 'r' : 'c') : null;
  function retipo(s, to) {
    const d = s.design; if (!kindOf(d)) return null;
    const dk = kindOf(d), tk = I().isReel(to) ? 'r' : I().isCarousel(to) ? 'c' : 'f';
    if (dk === tk) return null;
    const outs = (d.out || []).filter(Boolean), srcs = d.slides.filter(x => x.tipo !== 'final').map(x => x.src).filter(Boolean);
    const extra = (s.photos || []).filter(f => !outs.includes(f) && !srcs.includes(f) && !(M.files[f] && M.files[f].design));
    const at = nowISO(), all = [...new Set([...srcs, ...extra])];
    if (tk === 'f') { s.photos = all; s.design = { ...d, out: null, sig: null, at }; return { tray: [], dead: outs }; }   // dormant, whole
    const { stash, ...cur } = d, keep = JSON.parse(JSON.stringify({ ...cur, out: null, sig: null }));
    const back = kindOf(stash) === tk ? JSON.parse(JSON.stringify(stash)) : null;
    let nd, photos, tray = [];
    if (tk === 'r') {
      const cover = d.slides.find(x => x.tipo === 'portada') || d.slides.find(x => x.tipo !== 'final') || d.slides[0], src = cover.src || all[0] || null;
      nd = back || { v: 1, kit: d.kit, fmt: 'r916', serie: '', slides: [blankSlide('reel', src)] };
      const old = nd.slides[0].src; nd.slides[0].titulo = str(cover.titulo); if (src) nd.slides[0].src = src;
      if (!back && libresDe(cover)) nd.slides[0].libres = clone(cover.libres);   // its free layers go with the cover (D-193)
      if (old && old !== nd.slides[0].src && !srcs.includes(old)) tray.push(old);
      photos = nd.slides[0].src ? [nd.slides[0].src] : [];
      tray.push(...extra.filter(f => f !== nd.slides[0].src));      // the carousel's own photos stay with the kept design
    } else {
      const r0 = d.slides[0], src = r0.src || all[0] || null;
      nd = back || { v: 1, kit: d.kit, fmt: 'v45', serie: '', slides: [blankSlide('portada', src)] };
      const cov = nd.slides.find(x => x.tipo === 'portada') || nd.slides.find(x => x.tipo !== 'final') || nd.slides[0], old = cov.src;
      cov.titulo = str(r0.titulo); if (src) cov.src = src;
      if (!back && libresDe(r0)) cov.libres = clone(r0.libres);
      const used = nd.slides.filter(x => x.tipo !== 'final').map(x => x.src).filter(Boolean);
      if (old && !used.includes(old)) tray.push(old);
      photos = [...new Set([...used, ...all])];
      s.fmt = FMTS[nd.fmt] ? nd.fmt : 'v45';
    }
    s.design = { ...nd, kit: nd.kit || d.kit, out: null, sig: null, at, known: photos.slice(), stash: keep };
    s.photos = photos;
    return { tray: [...new Set(tray)].filter(f => !photos.includes(f)), dead: outs };
  }

  // ---------- the post's cover outside the editor (mesa: swaps, «Cambiar portada», a new photo on a designed reel) ----------
  // The texts and the design belong to the post: only the cover slide's photo changes. A design that was applied is drawn
  // again on its own (reaplicar); while a slide lacks its photo the post shows its photos, not the applied images.
  const portadaDe = s => (s.design && s.design.slides.find(x => x.tipo !== 'final')) || null;
  function completo(s) { return s.design.slides.every(x => x.tipo === 'final' || sueltaDe(x) || (x.src && M.files[x.src])); }   // one let go from the kit draws its own composition (D-193)
  function ponerPortada(s, fid) {             // returns the photo the cover had (the caller decides where it goes)
    const d = s.design, sl = portadaDe(s); if (!sl) return null;
    const old = sl.src || null;
    if (old === (fid || null)) return old;
    sl.src = fid || null; d.at = nowISO();
    const sc = sueltaDe(sl); if (sc && old && fid) sc.els.forEach(e => { if (e && e.t === 'foto' && e.src === old) Object.assign(e, { src: fid, cx: 0.5, cy: 0.5, z: 1 }); });   // let go from the kit: its photo too (D-193)
    const raw = s.photos.filter(f => !isOut(s, f));
    if (raw.length || !d.out || !completo(s)) {      // the post shows its own photos: the new cover first, the old one out
      const rest = raw.filter(f => f !== old && f !== fid);
      s.photos = [...(fid ? [fid] : []), ...rest];
      if (!s.photos.length && !fid) s.photos = srcsOf(s).filter(f => f !== old);
      s.photos = [...new Set(s.photos)];
    }
    remember(s);
    return old;
  }
  // an applied design drawn again after its photos changed outside the editor; repeated requests are coalesced
  const REAP = {};
  function reaplicar(slotId) {
    { const S0 = I() && I().S, s0 = S0 && S0.slots.find(x => x.id === slotId); if (publicada(s0)) return Promise.resolve({ ok: false }); }   // a Publicada's images stay (D-370)
    if (REAP[slotId]) { REAP[slotId].again = true; return REAP[slotId].p; }
    const job = REAP[slotId] = { again: true };
    job.p = (async () => {
      try {
        for (let k = 0; k < 4 && job.again; k++) {
          job.again = false;
          const S = I() && I().S, s = S && S.slots.find(x => x.id === slotId);
          if (!s || !s.design || !s.design.out || !(I().isCarousel(s.type) || I().isReel(s.type)) || !completo(s)) return { ok: false };
          if (estadoDe(s) === 'ok') return { ok: true };         // already up to date (an undo brought it back, say)
          if (I().setBusy) I().setBusy('dz', `Actualizando el diseño de ${s.name}…`);
          try {
            const r = await aplicar(slotId, { silencioso: true });
            if (r && r.notas && r.notas.length) I().toast(r.notas.join(' '), { ms: 7000 });   // e.g. photos of the post the design doesn't use, back in the tray
          } catch (e) {
            if (e && e.cambio) { job.again = true; continue; }     // superseded while saving: look again
            I().toast(e instanceof DzError ? e.message : 'No se pudo actualizar el diseño: ' + String((e && e.message) || e)); return { error: true };
          }
        }
        return { ok: true };
      } finally { delete REAP[slotId]; if (I() && I().setBusy) I().setBusy('dz', null); }
    })();
    return job.p;
  }

  // ---------- the post view: a designed slide reframed without opening the editor (B4) ----------
  // The post view shows the applied image; once the photo is dragged, zoomed or centred there, the slide is drawn live
  // (photo and texts, as «Aplicar» will draw it) on a canvas over it, and on letting go the mesa applies it again.
  const VI = { n: 0, cv: null, slotId: null, i: -1, src: null, sz: null, kit: null, fin: null, bmp: null, ready: false, raf: 0 };
  function vistaLibre() { if (VI.raf) cancelAnimationFrame(VI.raf); if (VI.bmp) VI.bmp.close(); Object.assign(VI, { cv: null, slotId: null, i: -1, src: null, bmp: null, ready: false, raf: 0, arrastre: false, dec: null, gesto: false }); }
  // the photo slide i draws (synchronous: the client's final photo from the kit as known)
  function srcVista(s, i) {
    const sl = s && s.design && s.design.slides[i]; if (!sl) return null;
    return sl.tipo === 'final' ? finalIdOf(rawSync(s.design.kit).raw) : sl.src || null;
  }
  // prepares the live view of slide i of a post on canvas cv (kit, fonts and the photo decoded once); true when ready
  async function vista(cv, slotId, i) {
    if (VI.cv === cv && VI.slotId === slotId && VI.i === i && VI.ready) return true;
    if (VI.ready && VI.bmp && VI.slotId === slotId && VI.i === i) {   // the window drawn again: the same photo, a new canvas (E11)
      const S = I().S, s = S && S.slots.find(x => x.id === slotId), sl = s && s.design && s.design.slides[i];
      if (sl && effSrc(sl, VI.fin) === VI.src) {
        VI.cv = cv;
        // drawn again after an apply: what is applied now is what a later reframe compares with (with the old one, centring after a
        // zoom put back a frame that was no longer there, F7 of the clean-up analysis); never in the middle of a gesture
        if (!VI.gesto) { VI.base = marcoVista(); const c0 = (S.crops || {})[VI.src]; VI.crop0 = c0 ? { ...c0 } : null; }
        return true;
      }
    }
    const n = ++VI.n; vistaLibre(); VI.n = n; Object.assign(VI, { cv, slotId, i });
    try {
      const S = I().S, s = S && S.slots.find(x => x.id === slotId); if (!s || !s.design || !s.design.slides[i]) return false;
      if (libresDe(s.design.slides[i]) || sueltaDe(s.design.slides[i])) return false;   // retouched in layers (D-193): reframed in EDITAR
      const { kit, raw } = await engineKit(s.design.kit || S.client);
      const fin = await finalReady(raw), src = effSrc(s.design.slides[i], fin);
      if (n !== VI.n || !src || !M.files[src]) return false;
      const f = M.files[src], rl = real(f), sc = Math.min(1, 2400 / Math.max(rl.w, rl.h)), blob = await I().getBlob(src);
      const bmp = await createImageBitmap(blob, sc < 1 ? { imageOrientation: 'from-image', resizeWidth: Math.max(1, Math.round(rl.w * sc)), resizeHeight: Math.max(1, Math.round(rl.h * sc)), resizeQuality: 'high' } : { imageOrientation: 'from-image' });
      if (n !== VI.n) { bmp.close(); return false; }
      Object.assign(VI, { kit, fin, src, bmp, sz: sizeOf(kit, s.design, fin), ready: true });
      const c0 = (I().S.crops || {})[src]; VI.base = marcoVista(); VI.crop0 = c0 ? { ...c0 } : null;
      return true;
    } catch (e) { return false; }
  }
  const pedirVista = () => { if (!VI.raf) VI.raf = requestAnimationFrame(pintarVista); };
  function pintarVista() {
    VI.raf = 0;
    const S = I() && I().S, s = S && S.slots.find(x => x.id === VI.slotId);
    if (!VI.ready || !s || !s.design || !VI.cv || !VI.cv.isConnected) return;
    const d = s.design, sl = d.slides[VI.i], f = M.files[VI.src]; if (!sl || !f) return;
    try {
      const { W, H } = VI.sz, r = rectOf(VI.src, W, H), k = VI.bmp.width / f.w;
      const capa = ENG().capaFoto(VI.bmp, { x: r.x * k, y: r.y * k, w: r.w * k, h: r.h * k }, W, H);
      if (VI.cv.width !== W || VI.cv.height !== H) { VI.cv.width = W; VI.cv.height = H; }
      const ctx = VI.cv.getContext('2d'), opts = { W, H, factor: VI.sz.factor, pagina: pageOf(s, VI.i), serie: str(d.serie), pos: posOf(d) }, slide0 = slideAt(sl, VI.sz);
      // while the photo is dragged, what the first frame decided (place, alignment, colour, veil) stays, so a frame doesn't
      // search them again (E4: ~65 ms a frame on a card); letting go draws it all again as always. Its own choices win.
      const slide = VI.arrastre && VI.dec ? { ...slide0, ov: { ...VI.dec, ...(slide0.ov || {}) } } : slide0;
      const res = ENG().dibujar(ctx, VI.kit, capa, slide, opts), adj = clampOv(sl, slide.ov, res, VI.sz);
      if (VI.arrastre && !VI.dec && res.decision) { const x = res.decision; VI.dec = Object.fromEntries(Object.entries({ lugar: x.lugar, alinear: x.alinear, color: x.color, velo: x.velo }).filter(([, v]) => v != null)); }
      if (adj) ENG().dibujar(ctx, VI.kit, capa, { ...slide, ov: adj }, opts);
      capa.canvas.width = capa.canvas.height = 0;
      VI.cv.hidden = false;
    } catch (e) { console.warn('diseño:', e); }
  }
  // drag: g = vistaEmpezar() when it starts, then vistaMover(g, fx, fy) with the move as a fraction of the view's size
  function vistaEmpezar() {
    if (!VI.ready || !M.files[VI.src]) return null;
    const f = M.files[VI.src], r0 = rectOf(VI.src, VI.sz.W, VI.sz.H);
    VI.arrastre = true; VI.dec = null;
    return { cx: (r0.x + r0.w / 2) / f.w, cy: (r0.y + r0.h / 2) / f.h, fw: r0.w / f.w, fh: r0.h / f.h };
  }
  function vistaMover(g, fx, fy) { if (!VI.ready) return; VI.gesto = true; recorte(VI.src, { cx: g.cx - fx * g.fw, cy: g.cy - fy * g.fh }, VI.sz); pedirVista(); }
  function vistaZoom(z) { if (!VI.ready) return false; VI.gesto = true; recorte(VI.src, { z }, VI.sz); pedirVista(); return true; }
  function vistaCentrar() { if (!VI.ready) return false; recorte(VI.src, { cx: 0.5, cy: 0.5, z: 1 }, VI.sz); pedirVista(); return true; }
  // on letting go: true when the photo's frame really changed (then the mesa applies it again); otherwise its stored reframe
  // goes back exactly as it was, so a click, a drag with no room to move or «Centrar» on a centred photo leave the post as is
  function marcoVista() { const r = rectOf(VI.src, VI.sz.W, VI.sz.H); return [r.x, r.y, r.w, r.h].map(v => Math.round(v * 10) / 10).join(','); }
  function vistaSoltar() {
    if (VI.arrastre) { VI.arrastre = false; VI.dec = null; pedirVista(); }   // let go: decided again, as always (E4)
    VI.gesto = false;
    if (!VI.ready) return false;
    if (marcoVista() !== VI.base) return true;
    const S = I().S; S.crops = S.crops || {};
    if (VI.crop0) S.crops[VI.src] = { ...VI.crop0 }; else delete S.crops[VI.src];
    return false;
  }
  // a designed carousel's format changed from the post view (its text offsets keep their place, as in the editor)
  function formato(slotId, fmt) {
    const S = I().S, s = S && S.slots.find(x => x.id === slotId); if (!s || !s.design || isReelS(s) || !FMTS[fmt] || s.design.fmt === fmt || publicada(s)) return false;
    const d = s.design, H = VI.slotId === slotId && VI.sz ? VI.sz.H : EXT_H[d.fmt];
    stampOffsets(d, H); d.fmt = fmt; d.at = nowISO(); syncFmt(s); remember(s);
    if (VI.slotId === slotId) vistaLibre();
    return true;
  }

  // ---------- kit: kits/<clientId>.json + the client's override (client record field `kit`) ----------
  const BASE = {};                             // clientId -> Promise<{kit} | {missing} | {bad: where}>
  const kitUrl = cid => new URL('kits/' + encodeURIComponent(cid) + '.json', location.href).href;
  const BASEV = {};                            // clientId -> base kit once read (null = none or broken), for the synchronous checks
  function jsonWhere(e, t) {                   // «línea 61, columna 5» from the parser's message
    const m = String((e && e.message) || ''), lc = m.match(/line (\d+) column (\d+)/i), pos = m.match(/position (\d+)/i);
    if (lc) return `línea ${lc[1]}, columna ${lc[2]}`;
    if (pos) { const before = t.slice(0, +pos[1]).split('\n'); return `línea ${before.length}, columna ${before[before.length - 1].length + 1}`; }
    return 'no es un JSON válido';
  }
  // fresh: read the file again (cache 'reload': a kit edited or restored on disk counts without reloading the page, whatever its date)
  const KIT_VA = {};                           // a kit being read: a second call meanwhile shares it (E5)
  async function baseKit(cid, fresh) {
    if ((fresh && !KIT_VA[cid]) || !BASE[cid]) KIT_VA[cid] = BASE[cid] = fetch(kitUrl(cid), { cache: 'reload' }).then(async r => {
      if (r.status === 404) return { missing: true };
      if (!r.ok) return { offline: true };     // the server failed: not the same as having no kit
      const t = await r.text();
      try { return { kit: JSON.parse(t) }; } catch (e) { return { bad: jsonWhere(e, t) }; }
    }).catch(() => ({ offline: true })).finally(() => { delete KIT_VA[cid]; });       // no connection
    const k = await BASE[cid];
    if (!k.kit) delete BASE[cid];
    if (k.offline) { need(BASEV[cid], `No se pudo leer el kit kits/${cid}.json (sin conexión): vuelve a intentarlo.`); return BASEV[cid]; }   // the kit already read stays
    BASEV[cid] = k.kit || null;
    need(!k.bad, `El kit kits/${cid}.json tiene un error de formato (${k.bad}).`);
    return k.kit || null;
  }
  // objects merge key by key; arrays and values replace; null removes the key (back to the kit's value)
  function deepMerge(base, patch) {
    const out = isObj(base) ? { ...base } : {};
    for (const [k, v] of Object.entries(patch || {})) {
      if (v === null) delete out[k];
      else if (isObj(v)) out[k] = deepMerge(isObj(out[k]) ? out[k] : {}, v);
      else out[k] = clone(v);
    }
    return out;
  }
  async function rawKit(cid, fresh) {
    const base = await baseKit(cid, fresh);
    need(base, `Este cliente aún no tiene kit de diseño (kits/${cid}.json).`);
    const c = await I().idbGet('clients', cid);
    const ov = (c && c.kit) || {};
    return { raw: deepMerge(base, ov), ov, base, c };
  }
  const ENGK = {};                             // clientId -> {key, kit: Promise} (fonts loaded once per kit)
  // the engine loads on its own (async script): wait for it a little before saying it isn't there
  async function motor() {
    if ((window.MESA_CARGA || {}).motor !== 'fallo' && I() && I().toast) I().toast('Cargando el motor de diseño…');
    await I().esperar(() => ENG() && ENG().usarKit, 'motor', 15000);
    return ENG();
  }
  async function engineKit(cid, fresh) {
    const E0 = ENG() && ENG().usarKit ? ENG() : await motor(); need(E0 && E0.usarKit && E0.dibujar, NO_ENGINE);
    const r = await rawKit(cid, fresh), key = JSON.stringify(r.raw);
    if (!ENGK[cid] || ENGK[cid].key !== key) ENGK[cid] = { key, kit: E0.usarKit(clone(r.raw), new URL('kits/', location.href).href) };
    try { return { kit: await ENGK[cid].kit, raw: r.raw, ov: r.ov }; }
    catch (e) { delete ENGK[cid]; throw new DzError('No se pudo preparar el kit de diseño: ' + String((e && e.message) || e)); }
  }
  const finalIdOf = raw => { const f = raw && raw.final && raw.final.foto; return typeof f === 'string' && f ? f : null; };
  async function finalReady(raw) {             // the client's final photo, loaded in the mesa (null = none)
    const id = finalIdOf(raw); if (!id) return null;
    await I().loadThumbs([id]);
    return M.files[id] ? id : null;
  }
  const effSrc = (sl, fin) => sl.tipo === 'final' ? fin : sl.src;
  // what the applied images depend on, in two parts: the post's own (texts, adjustments, photos and their reframe, format,
  // name) and the kit's (only what the engine reads for these slides). A change after applying = «cambios sin aplicar».
  function hash(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); }
  // the kit's positions of marca, número and pie when they are not the usual ones (the canvas margins): a kit without
  // «posiciones», or with the usual ones, keeps the signature its designs were applied with
  function posKit(k) {
    const L = Object.assign({ margen: 72, barra_top: 64, pie: 64 }, k.lienzo || {}), p = k.posiciones;
    if (!isObj(p)) return null;
    const def = { marca: ['izquierda', 'arriba', L.margen, L.barra_top], pagina: ['derecha', 'arriba', L.margen, L.barra_top], pie: ['centro', 'abajo', 0, L.pie] };
    const n = Object.fromEntries(Object.entries(def).map(([e, x]) => { const v = isObj(p[e]) ? p[e] : {}; return [e, [v.ancla || x[0], v.desde || x[1], typeof v.x === 'number' ? v.x : x[2], typeof v.y === 'number' ? v.y : x[3]]]; }));
    return JSON.stringify(n) === JSON.stringify(def) ? null : n;
  }
  const posOf = d => (d.pos && Object.keys(d.pos).length ? d.pos : null);   // this post's own positions (Diseñar)
  // a slide's free layers of the editor and a slide let go from the kit (D-193): null when it has none
  const libresDe = sl => { const c = sl && sl.libres; return c && ((c.abajo || []).length || (c.arriba || []).length) ? { abajo: c.abajo || [], arriba: c.arriba || [] } : null; };
  const sueltaDe = sl => (sl && sl.suelta && sl.suelta.comp) || null;
  const capasDe = d => d.slides.some(sl => libresDe(sl) || sueltaDe(sl)) ? d.slides.map(sl => [libresDe(sl), sueltaDe(sl)]) : null;
  const capasSrc = d => (d.slides || []).flatMap(sl => { const l = libresDe(sl), c = sueltaDe(sl); return [...(l ? [...l.abajo, ...l.arriba] : []), ...(c ? c.els || [] : [])].map(e => e && e.src); }).filter(Boolean);
  function sigOf(s, raw) {
    const d = s.design, crops = I().S.crops || {}, k = raw || {}, fin = finalIdOf(k), fz = k.final || {};
    const tipos = [...new Set(d.slides.map(x => x.tipo))];
    const own = [d.fmt, str(d.serie), d.slides.map(sl => { const src = effSrc(sl, fin); return [sl.tipo, str(sl.titulo), str(sl.texto), str(sl.entradilla), sl.contacto ?? null, sl.ov || {}, src || null, src ? crops[src] || null : null]; })];
    if (posOf(d)) own.push(posOf(d));
    if (capasDe(d)) own.push(capasDe(d));                  // free layers and slides let go from the kit (D-193): only when there are
    const piezas = Object.fromEntries(tipos.map(t => [t, (k.piezas || {})[t] || null]));
    const cols = new Set(['blanco', 'carbon', ...tipos.map(t => piezas[t] && piezas[t].color), ...d.slides.map(x => x.ov && x.ov.color)].filter(Boolean));
    const kitPart = [k.fuentes, k.escala, k.lienzo, k.formatos, k.velo, k.variacion, piezas, k.marca, k.cliente, [...cols].sort().map(c => [c, (k.colores || {})[c] || null]),
      d.slides.some(x => x.tipo === 'final' && x.contacto == null) ? fz.contacto ?? null : null, tipos.includes('final') ? [fin, fz.fotoAt || null] : null];
    if (posKit(k)) kitPart.push(posKit(k));
    return hash(JSON.stringify(own)) + '.' + hash(JSON.stringify(kitPart));
  }
  // The accent of the cards' footer and the final's contact (D-021) is a part of its own (D-111), kept in the design when it
  // is applied (d.acc): only designs that show it (a card with the series' name, a final) have it, and one applied before
  // 3.86 has none and stays as it was until its next «Aplicar». Null: nothing of the design takes the accent.
  const usaAcento = (d, sl) => sl.tipo === 'final' || (sl.tipo === 'ficha' && !!str(d.serie));
  function accOf(s, k) {
    const d = s.design; k = k || {};
    if (!d.slides.some(sl => usaAcento(d, sl))) return null;
    return hash(JSON.stringify(((k.colores_texto || {}).acentos || []).map(c => [c, (k.colores || {})[c] || null])));
  }
  const accAlDia = (s, k) => s.design.acc == null || s.design.acc === accOf(s, k);
  // what one slide's applied image depends on: the design's common part (kit, format, size, name, positions) and its own
  function firmaSlide(s, raw, fin, sz, i) {
    const d = s.design, sl = d.slides[i], src = effSrc(sl, fin), crops = I().S.crops || {};
    const comun = sigOf(s, raw).split('.')[1] + '|' + hash(JSON.stringify([d.fmt, str(d.serie), posOf(d), sz.W, sz.H]));
    const acc = usaAcento(d, sl) ? accOf(s, raw) : null;
    const cap = libresDe(sl) || sueltaDe(sl) ? '|' + hash(JSON.stringify([libresDe(sl), sueltaDe(sl)])) : '';   // D-193: only when there are
    return comun + '|' + hash(JSON.stringify([sl.tipo, str(sl.titulo), str(sl.texto), str(sl.entradilla), sl.contacto ?? null, sl.ov || {}, src || null, src ? crops[src] || null : null, pageOf(s, i)])) + (acc ? '|' + acc : '') + cap;
  }
  // synchronous state for the mesa (post view, upload plan): 'ok' = applied and up to date, 'chg' = not, null = no design.
  // Until the client's kit file has been read once, only the post's own part is compared.
  function rawSync(cid) {
    const c = ((I() && I().CL) || []).find(x => x.id === cid), ov = (c && c.kit) || {};
    if (BASEV[cid] === undefined && !BASE[cid]) baseKit(cid).catch(() => {});
    return BASEV[cid] ? { raw: deepMerge(BASEV[cid], ov), partial: false } : { raw: deepMerge({}, ov), partial: true };
  }
  // the base kits of the board's designs, read again before M.init resolves: plan() right after a load must already
  // know whether a design is out of date (its kit changed since it was applied). Boards without designs: nothing.
  async function prepararKits(S) {
    const ids = [...new Set(((S && S.slots) || []).filter(s => s.design).map(s => s.design.kit || S.client))];
    if (!ids.length) return;
    await Promise.race([Promise.all(ids.map(cid => baseKit(cid, true).catch(() => {}))), new Promise(r => setTimeout(r, 5000))]);
  }
  function estadoDe(s) {
    if (!s || !s.design || !I()) return null;
    if (!isApplied(s)) return 'chg';
    const r = rawSync(s.design.kit), a = String(s.design.sig || ''), b = sigOf(s, r.raw);
    return (r.partial ? a.split('.')[0] === b.split('.')[0] : a === b && accAlDia(s, r.raw)) ? 'ok' : 'chg';
  }
  // canvas size of every slide of a design: the first photo decides a horizontal one (an Instagram carousel has one ratio)
  function sizeOf(kit, d, fin) {
    const first = d.slides.map(sl => effSrc(sl, fin)).find(f => f && M.files[f]);
    const f = first ? M.files[first] : { w: 1080, h: 1350 };
    return { ...ENG().tamano(kit, d.fmt, f.w, f.h), sw: f.w, sh: f.h };
  }
  const rectOf = (src, W, H) => { const f = M.files[src]; return I().rectFor(f.w, f.h, W / H, I().baseCrop(src, I().S)); };   // the mesa's reframe of that photo
  const slideFor = sl => ({ tipo: sl.tipo, titulo: str(sl.titulo), texto: str(sl.texto), entradilla: str(sl.entradilla), contacto: sl.contacto == null ? null : String(sl.contacto), ov: clone(sl.ov || {}) });   // contacto null = the kit's
  const pageOf = (s, i) => isReelS(s) ? null : i + 1;
  const AV = {};                               // 'slotId:i' -> {key, avisos, decision}: valid only for the inputs it was drawn from
  function avKey(s, i, rawHash, sz, fin) {
    const d = s.design, sl = d.slides[i], src = effSrc(sl, fin), crops = I().S.crops || {}, f = src && M.files[src];
    return hash(JSON.stringify([d.fmt, str(d.serie), slideFor(sl), src || null, src ? crops[src] || null : null, f ? [f.w, f.h] : null, pageOf(s, i), rawHash, sz ? [sz.W, sz.H] : null, posOf(d)]));
  }
  const avGet = (s, i, key) => { const c = AV[s.id + ':' + i]; return c && c.key === key ? c : null; };
  const kitHash = raw => hash(JSON.stringify(raw || {}));
  // A manual offset (ov.dx/dy) is stored in px of the canvas it was set on (ov.h = that canvas' height) and never
  // rewritten by a format change: each drawing scales it to the current canvas and keeps the block on it (whole and
  // within the kit's margin on another canvas; at least 25 % on its own). Back to the first format = exactly where it was.
  const EXT_H = { v45: 1350, v34: 1440, h: 608, r916: 1920 };   // offsets saved before ov.h existed: the format's usual height
  function stampOffsets(d, H) { d.slides.forEach(sl => { if (sl.ov && (sl.ov.dx || sl.ov.dy) && !sl.ov.h && H) sl.ov.h = H; }); }
  function ovAt(ov0, sz) {
    const ov = clone(ov0 || {}); delete ov.h;
    if (ov0 && ov0.h && ov0.h !== sz.H && ov.dy) ov.dy = Math.round(ov.dy * sz.H / ov0.h);
    return ov;
  }
  const slideAt = (sl, sz) => ({ ...slideFor(sl), ov: ovAt(sl.ov, sz) });
  function clampOv(sl, ov, res, sz) {
    const b = res && res.bloque; if (!b || (!ov.dx && !ov.dy)) return null;
    const fit = !!(sl.ov && sl.ov.h && sl.ov.h !== sz.H), m0 = Math.round(72 * (sz.factor || 1));
    const box = (v, pos, size, max) => {
      if (!fit || size > max) return lim(v, pos, size, max);
      const m = size + 2 * m0 <= max ? m0 : (max - size) / 2;
      return Math.max(m - pos, Math.min(max - m - size - pos, v));
    };
    const dx = ov.dx || 0, dy = ov.dy || 0, nx = Math.round(box(dx, b.x - dx, b.w, sz.W)), ny = Math.round(box(dy, b.y - dy, b.h, sz.H));
    if (nx === dx && ny === dy) return null;
    const o = { ...ov }; if (nx) o.dx = nx; else delete o.dx; if (ny) o.dy = ny; else delete o.dy;
    return o;
  }

  // a slide with free layers (D-193): the photo, the layers between it and the design, the engine without painting the photo
  // (motor 1.7: it reads it all the same, so colour, veil and place don't change) and the layers on top. foto: {bmp, rc} or
  // an engine photo layer (capaFoto) already made
  const LB = () => M.libre && M.libre._capas;
  const fondoKit = kit => (ENG()._interno.conf(kit).colores || {}).fondo || '#FFFFFF';
  function capaPlana(kit, sz) {               // no photo yet: the kit's background, analysed as a photo
    const c = document.createElement('canvas'); c.width = c.height = 8;
    const x = c.getContext('2d'); x.fillStyle = fondoKit(kit); x.fillRect(0, 0, 8, 8);
    const capa = ENG().capaFoto(c, { x: 0, y: 0, w: 8, h: 8 }, sz.W, sz.H); c.width = c.height = 0;
    return capa;
  }
  async function componer(kit, slide, foto, o, lib, sz) {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const { W, H } = sz, propia = !!(foto && foto.bmp), capa = propia ? ENG().capaFoto(foto.bmp, foto.rc, W, H) : foto;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = fondoKit(kit); ctx.fillRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (capa && capa.canvas) ctx.drawImage(capa.canvas, 0, 0, W, H);
    const op = o.mide ? { copia: () => true } : undefined;   // only to measure: no original is brought for it (D-1097)
    if (lib && lib.abajo.length) await LB().pintarEls(ctx, lib.abajo, W, H, op);
    const r = ENG().dibujar(ctx, kit, capa, slide, { W, H, factor: sz.factor, pagina: o.pagina, serie: o.serie, pos: o.pos, sinFoto: true });
    if (lib && lib.arriba.length) await LB().pintarEls(ctx, lib.arriba, W, H, op);
    if (propia && capa.canvas) capa.canvas.width = capa.canvas.height = 0;
    return { canvas: cv, decision: r.decision, bloque: r.bloque, avisos: r.avisos, items: r.items };
  }
  // full-size render of slide i (aplicar, ver; noBlob: only its warnings, for estado; huecos: a missing photo is drawn as the kit's background, D-193)
  async function renderFull(s, i, kit, fin, sz, rawHash, noBlob, huecos) {
    const d = s.design, sl = d.slides[i], src = effSrc(sl, fin), f = M.files[src], k0 = rawHash != null ? avKey(s, i, rawHash, sz, fin) : null;
    const suelta = sueltaDe(sl);
    if (suelta) {                                // let go from the kit (D-193): its composition, drawn as the editor draws it
      need(LB() && LB().dibujarComp, 'El editor no está cargado: recarga la página para aplicar este diseño.');
      const blob = noBlob ? null : await LB().dibujarComp(suelta, sz.W, sz.H);
      return { blob, thumb: null, w: sz.W, h: sz.H, decision: null, bloque: null, avisos: [] };
    }
    const lib = libresDe(sl);
    need(!lib || (LB() && LB().pintarEls), 'El editor no está cargado: recarga la página para aplicar este diseño.');
    if (huecos && sl.tipo !== 'final' && !(src && M.files[src])) {   // applied from the editor with its photo still missing (D-035): over the kit's background
      const o = { pagina: pageOf(s, i), serie: str(d.serie), pos: posOf(d), ...(noBlob ? { mide: true } : {}) }, slide = slideAt(sl, sz), capa = capaPlana(kit, sz);
      let res = await componer(kit, slide, capa, o, lib, sz);
      const adj = clampOv(sl, slide.ov, res, sz);
      if (adj) { res.canvas.width = res.canvas.height = 0; res = await componer(kit, { ...slide, ov: adj }, capa, o, lib, sz); }
      capa.canvas.width = capa.canvas.height = 0;
      const blob = noBlob ? null : await ENG().aBlob(res.canvas, 0.92);
      const out = { blob, thumb: null, w: res.canvas.width, h: res.canvas.height, decision: res.decision, bloque: res.bloque, avisos: res.avisos || [] };
      res.canvas.width = res.canvas.height = 0;
      return out;
    }
    // the photo decoded at the px the slide uses, never more than the original (D-116): the same image, less memory. Only its copy
    // here and the slide asks for more: its original is brought (D-1097); to measure (noBlob), the copy is enough
    const noEsta = () => (sl.tipo === 'final' ? new DzError(NO_FINAL, i) : faltaError(s, [i])); if (!f) throw noEsta();
    const r = rectOf(src, sz.W, sz.H), usa = Math.min(1, Math.max(sz.W / r.w, sz.H / r.h)), oo = { imageOrientation: 'from-image' }, L = Math.max(f.w, f.h);
    let foto; try { foto = await I().fotoPara(src, noBlob ? 0 : usa * L); } catch (e) { throw noEsta(); }
    if (noBlob && foto.largo < L) { const m = Math.min(1, usa); oo.resizeQuality = 'high'; oo.resizeWidth = Math.max(1, Math.round(f.w * m)); oo.resizeHeight = Math.max(1, Math.round(f.h * m)); }   // to measure, as the original it will come out with (D-1098)
    else if (usa < 1 && L * usa < foto.largo) { oo.resizeQuality = 'high'; if (f.w >= f.h) oo.resizeWidth = Math.max(1, Math.round(f.w * usa)); else oo.resizeHeight = Math.max(1, Math.round(f.h * usa)); }   // a working copy is never enlarged (lot 4)
    const bmp = await createImageBitmap(foto.blob, oo);
    try {
      const k = bmp.width / f.w, rc = { x: r.x * k, y: r.y * k, w: r.w * k, h: r.h * k };
      const o = { fmt: d.fmt, pagina: pageOf(s, i), serie: str(d.serie), srcW: sz.sw, srcH: sz.sh, pos: posOf(d), ...(noBlob ? { mide: true } : {}) }, slide = slideAt(sl, sz);
      const pinta = sl2 => lib ? componer(kit, sl2, { bmp, rc }, o, lib, sz) : ENG().render(kit, sl2, bmp, rc, o);   // without free layers, the engine alone: the image of always
      let res = await pinta(slide);
      const adj = clampOv(sl, slide.ov, res, sz);
      if (adj) { res.canvas.width = res.canvas.height = 0; res = await pinta({ ...slide, ov: adj }); }
      const blob = noBlob ? null : await ENG().aBlob(res.canvas, 0.92);
      const thumb = blob && I().thumbFromBitmap ? await I().thumbFromBitmap(res.canvas, res.canvas.width, res.canvas.height) : null;   // not decoding the JPEG just made (E13)
      const out = { blob, thumb, w: res.canvas.width, h: res.canvas.height, decision: res.decision, bloque: res.bloque, avisos: res.avisos || [] };
      res.canvas.width = res.canvas.height = 0;
      if (k0) AV[s.id + ':' + i] = { key: k0, avisos: out.avisos, decision: out.decision };
      return out;
    } finally { bmp.close(); }
  }
  // slides whose photo is missing: none chosen, or the one chosen is no longer in the mesa (the final uses the client's)
  const sinFoto = s => s.design.slides.reduce((a, sl, i) => sl.tipo !== 'final' && !sueltaDe(sl) && !(sl.src && M.files[sl.src]) ? [...a, i] : a, []);
  const listaY = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1] : String(a[0]);
  // Kevin adds a missing photo himself, here: «Editar …» opens the designer on it (D-123)
  function faltaMsg(s, faltan) {
    const borrada = faltan.length === 1 && s.design.slides[faltan[0]].src ? ' (la que tenía ya no está en la mesa)' : '';
    if (isReelS(s)) return `Falta la foto de la portada${borrada}: añádela y pulsa «Aplicar a la casilla».`;
    return faltan.length === 1 ? `Falta la foto de la diapositiva ${faltan[0] + 1}${borrada}: añádela y pulsa «Aplicar a la casilla».`
      : `Faltan las fotos de las diapositivas ${listaY(faltan.map(i => i + 1))}: añádelas y pulsa «Aplicar a la casilla».`;
  }
  function faltaError(s, faltan) { const e = new DzError(faltaMsg(s, faltan), faltan[0]); e.faltan = faltan; return e; }
  function checkPhotos(s, fin) {
    const faltan = sinFoto(s);
    if (faltan.length) throw faltaError(s, faltan);       // all of them at once, the first selected
    s.design.slides.forEach((sl, i) => { if (sl.tipo === 'final') need(fin, NO_FINAL, i); });
  }

  // ---------- API ----------
  // Texts approved in the chat. Carousel: tipo by default 'portada' first, then 'ficha' ('final' only when given);
  // reel: one 'reel' slide, 9:16. Reloading keeps each slide's photo and adjustments (by position).
  async function cargar(slotId, opts = {}) {
    const s = slotOf(slotId), S = I().S;
    need(!I().locked, LOCKED);
    need(!publicada(s), PUB());
    need(!libreEn(s), LIBRE);
    opts = opts || {};
    const reel = isReelS(s), list = Array.isArray(opts.slides) ? opts.slides : [];
    need(list.length, 'Faltan las diapositivas: slides:[{tipo?, titulo, texto?, entradilla?, contacto?}].');
    need(list.every(isObj), 'Cada diapositiva es un objeto {tipo?, titulo, texto?, entradilla?, contacto?}.');
    need(reel || list.length <= MAX_SLIDES, MAX_MSG);
    const cid = (s.design && s.design.kit) || S.client;
    await rawKit(cid);
    let fmt = 'r916';
    if (!reel) {
      fmt = opts.fmt != null ? String(opts.fmt) : (s.design && FMTS[s.design.fmt] ? s.design.fmt : FMTS[s.fmt] ? s.fmt : 'v45');
      need(FMTS[fmt], `Formato de carrusel no válido: «${opts.fmt}» (usa v45, v34 o h).`);
    }
    const avisos = [];
    if (reel && list.length > 1) avisos.push('Un reel lleva una sola portada: se usa solo el primer texto.');
    const old = s.design ? s.design.slides : [];
    await I().loadThumbs(old.map(x => x.src).filter(Boolean));
    // each new slide takes the photo and adjustments (ov) of the old one in its place among its kind: the final the old
    // final's, the others the others' in order. Adding or removing slides never gives the final's to a card (D-128)
    const oldFin = old.filter(x => x.tipo === 'final'), oldRest = old.filter(x => x.tipo !== 'final');
    let jf = 0, jr = 0;
    const slides = (reel ? list.slice(0, 1) : list).map((x, i) => {
      let tipo = reel ? 'reel' : x.tipo;
      if (!reel && !TIPOS_CAR.includes(tipo)) { need(tipo == null || tipo === '', `Tipo de diapositiva no válido: «${tipo}» (portada, ficha o final).`); tipo = i === 0 ? 'portada' : 'ficha'; }
      const o = (tipo === 'final' ? oldFin[jf++] : oldRest[jr++]) || {};
      return { tipo, titulo: str(x.titulo), texto: str(x.texto), entradilla: str(x.entradilla),
        contacto: x.contacto != null ? str(x.contacto) : null, src: o.src || null, ov: isObj(o.ov) ? clone(o.ov) : {},   // contacto only when given: else the kit's
        ...(libresDe(o) ? { libres: clone(o.libres) } : {}), ...(sueltaDe(o) ? { suelta: clone(o.suelta) } : {}) };   // its free layers, and let go if it was (D-193)
    });
    const nf = slides.filter(x => x.tipo === 'final').length;
    need(!nf || (nf === 1 && slides[slides.length - 1].tipo === 'final'), FINAL_MSG);
    // slides still without a photo take the slot's photos not used yet, in order (a final uses the client's)
    const used = new Set(slides.map(x => x.src).filter(Boolean)), free = rawPhotos(s).filter(f => !used.has(f));
    for (const sl of slides) if (!sl.src && sl.tipo !== 'final' && free.length) sl.src = free.shift();
    const d0 = s.design;
    s.design = { v: 1, kit: cid, fmt, serie: opts.serie != null ? str(opts.serie) : d0 ? str(d0.serie) : '', slides, out: d0 ? d0.out || null : null, sig: d0 ? d0.sig || null : null, at: nowISO() };
    if (d0 && d0.outAt) s.design.outAt = d0.outAt;
    if (d0 && d0.stash) s.design.stash = d0.stash;          // the design kept from its other type (Notion) stays
    if (d0 && d0.pos) s.design.pos = d0.pos;                // and the post's own positions of marca, número and pie
    if (d0 && d0.fmt !== fmt) stampOffsets(s.design, EXT_H[d0.fmt]);
    { const gone = [...oldRest.slice(jr), ...oldFin.slice(jf)]; release(s, [...gone.map(x => x.src), ...capasSrc({ slides: gone })]); }   // the old slides no new one took (their free layers' photos too, D-193)
    { const su = slides.reduce((a, x, i) => sueltaDe(x) ? [...a, i + 1] : a, []); if (su.length) avisos.push(`${su.length === 1 ? `La diapositiva ${su[0]} está soltada del kit` : `Las diapositivas ${listaY(su)} están soltadas del kit`}: sus textos nuevos se ven cuando Kevin pulse «Volver al diseño» en el editor.`); }   // D-193
    { const f = I().nombreDistinto ? I().nombreDistinto(s.design) : []; if (f.length) avisos.push(I().nombreAviso(s.design, f) + (opts.serie == null ? ' Si cambió, pásalo en `serie`.' : '')); }   // the name in the footer and the cover (D-129)
    remember(s); syncFmt(s);
    I().changed();
    if (E && E.slotId === slotId) edReload();
    const st = await estado(slotId);
    if (avisos.length) st.avisos = avisos;
    return st;
  }

  async function estado(slotId) {
    const s = slotOf(slotId), d = s.design;
    if (!d) return { slot: s.id, nombre: s.name, tipo: s.type, diseno: false, fotos: rawPhotos(s).map(f => ({ fileId: f, name: nameOf(f) })) };
    let raw = null; try { raw = (await rawKit(d.kit)).raw; } catch (e) { /* kit gone: still report */ }
    const fin = raw ? await finalReady(raw) : null;
    await I().loadThumbs(srcsOf(s));
    const aplicado = isApplied(s), used = new Set(srcsOf(s)), cur = await avisosActuales(s, raw, fin);
    return {
      slot: s.id, nombre: s.name, tipo: s.type, kit: d.kit, fmt: d.fmt, serie: d.serie,
      aplicado, desactualizado: aplicado && !!raw && (d.sig !== sigOf(s, raw) || !accAlDia(s, raw)),
      fotoFinal: fin ? nameOf(fin) : null,
      slides: d.slides.map((sl, i) => {
        const src = effSrc(sl, fin);
        const av = [...slideAvisos(sl, src), ...(cur[i] || [])];
        return { n: i + 1, tipo: sl.tipo, titulo: sl.titulo, texto: sl.texto, entradilla: sl.entradilla, contacto: sl.contacto ?? null,
          ...(sl.tipo === 'final' ? { contactoUsado: sl.contacto ?? (raw && raw.final ? raw.final.contacto ?? null : null) } : {}), src: src || null, foto: src ? nameOf(src) : null, ov: clone(sl.ov || {}), avisos: av, ...(cur[i] ? {} : { avisosPendientes: true }),
          ...(sueltaDe(sl) ? { suelta: true } : {}), ...(libresDe(sl) && !sueltaDe(sl) ? { capasLibres: libresDe(sl).abajo.length + libresDe(sl).arriba.length } : {}) };   // a slide let go keeps its free layers only for «Volver al diseño»: not drawn   // retouched in the editor (D-193)
      }),
      fotosSinUsar: rawPhotos(s).filter(f => !used.has(f)).map(f => ({ fileId: f, name: nameOf(f) })),
      archivos: outsOf(s).map(f => ({ fileId: f, name: s.photos.includes(f) ? I().dName(s, f) : nameOf(f), enCasilla: s.photos.includes(f) })),
      ...(d.avisos && d.avisos.length && aplicado ? { avisosAplicados: d.avisos.slice() } : {})
    };
  }
  // what a slide lacks (the engine's warnings come after), the same words in estado() and in the editor
  const slideAvisos = (sl, src) => [...(!src || !M.files[src] ? [sl.tipo === 'final' ? 'Falta la foto final del cliente' : 'Falta la foto'] : []), ...(!str(sl.titulo).trim() ? ['Sin título'] : [])];
  // the engine's warnings for each slide as it is now (from the latest drawing of exactly that, or drawn now); null = pending
  async function avisosActuales(s, raw, fin) {
    const d = s.design, rh = kitHash(raw);
    let eng = null; if (raw && ENG() && ENG().usarKit) { try { eng = await engineKit(d.kit); } catch (e) { /* no engine or fonts: pending */ } }
    const sz = eng ? sizeOf(eng.kit, d, fin) : null;
    const out = [];
    for (let i = 0; i < d.slides.length; i++) {
      const c = sz && avGet(s, i, avKey(s, i, rh, sz, fin)), src = effSrc(d.slides[i], fin);
      if (c) { out.push(c.avisos); continue; }
      if (eng && src && M.files[src]) { try { out.push((await renderFull(s, i, eng.kit, fin, sz, rh, true)).avisos); continue; } catch (e) { /* pending */ } }
      out.push(null);
    }
    return out;
  }

  // Renders every slide at full size into new design files and puts them in the slot (reel: the cover).
  let APL = 0;                                 // «Aplicar» running (the mesa's sweep of unused rendered images waits)
  async function aplicar(slotId, opts) {
    APL++;
    try { return await aplicarNow(slotId, opts || {}); } finally { APL--; }
  }
  async function aplicarNow(slotId, opts) {
    const s = slotOf(slotId), S = I().S;
    need(!I().locked, LOCKED);
    need(!publicada(s), PUB());
    need(!I().uploadsBusy(), 'Espera a que termine la subida a Zernio.');
    need(s.design && s.design.slides.length, NO_DESIGN);
    const d = s.design, reel = isReelS(s);
    need(reel || d.slides.length <= MAX_SLIDES, MAX_MSG);
    const { kit, raw } = await engineKit(d.kit, true);
    const fin = await finalReady(raw);
    await I().loadThumbs(srcsOf(s));
    if (opts.huecos) s.design.slides.forEach((sl, i) => { if (sl.tipo === 'final') need(fin, NO_FINAL, i); });   // from the editor: a missing photo is an empty hole (D-035, D-193)
    else checkPhotos(s, fin);
    const sz = sizeOf(kit, d, fin), sig = sigOf(s, raw), rh = kitHash(raw), done = [], notas = [];   // sig first: an edit made while rendering stays «sin aplicar»
    const pre = i => reel ? '' : `Diapositiva ${i + 1}: `;
    // an automatic re-render (after a swap, a new cover or a reframe) draws only the slides whose inputs changed since
    // the last «Aplicar»; the others keep their image (firmas: one per slide, kept with the design)
    const per = d.slides.map((sl, i) => firmaSlide(s, raw, fin, sz, i)), prevOut = d.out || [];
    const parcial = !!(opts.silencioso || opts.parcial) && isApplied(s) && Array.isArray(d.sigs) && d.sigs.length === per.length && prevOut.length === per.length
      && Array.isArray(d.avisosPor) && d.avisosPor.length === per.length && prevOut.every(f => M.files[f]);
    const avPor = parcial ? d.avisosPor.map(a => a.slice()) : per.map(() => []);
    for (let i = 0; i < d.slides.length; i++) {
      if (parcial && per[i] === d.sigs[i]) continue;
      const r = await renderFull(s, i, kit, fin, sz, rh, false, !!opts.huecos);
      done[i] = r;
      avPor[i] = [...(!str(d.slides[i].titulo).trim() ? [reel ? 'Sin título' : pre(i) + 'sin título'] : []), ...r.avisos.map(a => pre(i) + a)];
    }
    const avisos = avPor.flat();
    if (!(I().S === S && S.slots.includes(s) && s.design === d)) { const err = new DzError('La mesa cambió mientras se aplicaba el diseño: vuelve a intentarlo.'); err.cambio = true; throw err; }   // an automatic re-render looks again in silence
    const outs = [];
    for (let i = 0; i < d.slides.length; i++) {
      if (!done[i]) { outs.push(prevOut[i]); continue; }   // not drawn again: its image stays
      const r = done[i], name = reel ? `${s.name} portada.jpg` : `${s.name} ${pad2(i + 1)}.jpg`;
      const { w, h, thumb } = r.thumb ? r : await I().makeThumb(r.blob);
      const id = I().newId();
      await I().idbPut('files', id, { name, size: r.blob.size, type: 'image/jpeg', w, h, lastModified: Date.now(), blob: r.blob, thumb, design: true });
      M.files[id] = { name, size: r.blob.size, type: 'image/jpeg', w, h, thumbUrl: I().apuntarUrl(URL.createObjectURL(thumb), id, 'mini'), design: true };
      M.thumbBlobs[id] = thumb;
      outs.push(id);
    }
    if (!(I().S === S && S.slots.includes(s) && s.design === d && sigOf(s, raw) === sig)) {   // changed while the images were saved (⌘Z, another change): not used
      for (const f of outs) if (!prevOut.includes(f)) { try { await I().deleteIfUnused(f); } catch (e) { /* the sweep takes it */ } }
      const err = new DzError('La mesa cambió mientras se aplicaba el diseño: vuelve a intentarlo.'); err.cambio = true; throw err;
    }
    const old = outsOf(s).filter(f => !outs.includes(f)), used = new Set([...srcsOf(s), ...capasSrc(d)]);   // a free layer's photo is in use too (D-193)
    const unused = rawPhotos(s).filter(f => !used.has(f));
    if (unused.length) { S.tray.unshift(...unused.filter(f => !S.tray.includes(f))); notas.push(`${unused.length === 1 ? 'Una foto de la casilla no se usa en el diseño: vuelve' : `${unused.length} fotos de la casilla no se usan en el diseño: vuelven`} a la bandeja.`); }
    s.photos = outs.slice();
    if (!reel) s.fmt = d.fmt;
    d.out = outs; d.sig = sig; d.acc = accOf(s, raw); d.outAt = nowISO(); d.avisos = avisos.slice(); d.sigs = per; d.avisosPor = avPor; remember(s);
    if (opts.silencioso && I().histAmend) I().histAmend(s.id);   // an automatic re-render is part of the change that caused it (⌘Z undoes both)
    I().changed(); if (!(E && E.slotId === slotId)) I().refreshDetail();   // with the editor open, closing it refreshes the post (once: no image load cut short)
    for (const f of old) { try { await I().deleteIfUnused(f); } catch (e) { /* kept */ } }
    if (E && E.slotId === slotId) edHead();
    return { ok: true, archivos: outs.map(f => ({ fileId: f, name: I().dName(s, f), w: M.files[f].w, h: M.files[f].h, kb: Math.round(M.files[f].size / 1024) })), avisos, ...(notas.length ? { notas } : {}) };
  }

  // Renders slide n (1-based) into M.out.diseno (a JPEG Blob) so Claude can look at it.
  async function ver(slotId, n) {
    const s = slotOf(slotId); need(s.design && s.design.slides.length, NO_DESIGN);
    const d = s.design, i = (+n || 1) - 1;
    need(i >= 0 && i < d.slides.length, `No existe la diapositiva ${n} (hay ${d.slides.length}).`);
    const { kit, raw } = await engineKit(d.kit);
    const fin = await finalReady(raw);
    await I().loadThumbs(srcsOf(s));
    const sl = d.slides[i], src = effSrc(sl, fin);
    if (sl.tipo === 'final') need(fin, NO_FINAL); else if (!(src && M.files[src])) throw faltaError(s, [i]);
    const r = await renderFull(s, i, kit, fin, sizeOf(kit, d, fin), kitHash(raw));
    M.out.diseno = r.blob;
    return { n: i + 1, w: r.w, h: r.h, kb: Math.round(r.blob.size / 1024), decision: r.decision, bloque: r.bloque, avisos: r.avisos };
  }

  async function kit(clientId) { need(I(), 'La mesa no tiene el puente del diseñador: actualiza mesa.js (3.18 o posterior).'); const S = I().S; const cid = clientId || (S && S.client); need(cid, 'Indica el cliente.'); return clone((await rawKit(cid, true)).raw); }

  // Per-client override of the kit (sizes, colours, rules…), stored on the client record: travels with export/import.
  // patch keys set to null go back to the kit's value; patch === null clears every override but the final photo.
  async function ajustarKit(clientId, patch) {
    need(!I().locked, LOCKED);   // a paused tab writes nothing, as cargar and aplicar
    need(patch === null || isObj(patch), 'ajustarKit espera un objeto con los cambios (null en una clave la devuelve al valor del kit).');
    const { base } = await rawKit(clientId);
    const c = await I().editarCliente(clientId, c => {   // one transaction (D-106)
      const ov0 = c.kit || {};
      c.kit = patch === null ? (ov0.final && ov0.final.foto ? { final: { foto: ov0.final.foto, fotoAt: ov0.final.fotoAt } } : {}) : deepMerge(ov0, patch);
      c.kitAt = nowISO();
      return c;
    });
    need(c, 'No existe ese cliente.');
    await I().loadClients();
    delete ENGK[clientId];
    if (E && E.cid === clientId) edKitChanged();
    return { ok: true, override: clone(c.kit), kit: deepMerge(base, c.kit) };
  }

  // the size of the pixels this computer has of a photo: its working copy's (lot 4, D-259) or the original's
  const real = f => (f && f.copia && f.copia.w ? { w: f.copia.w, h: f.copia.h } : { w: (f && f.w) || 1, h: (f && f.h) || 1 });
  // The client's fixed final photo: a copy of that mesa photo in the protected file 'kit-<clientId>-final'.
  async function fijarFinal(clientId, fileId) {
    await rawKit(clientId);
    const c = await I().idbGet('clients', clientId); need(c, 'No existe ese cliente.');
    let rec = await I().idbGet('files', fileId); need(rec && rec.blob, 'Esa foto no está en la mesa.');
    if (I().esRefNube && (I().esRefNube(rec.blob) || I().esRefNube(rec.thumb))) { await I().getBlob(fileId); rec = await I().idbGet('files', fileId); need(rec && rec.blob && !I().esRefNube(rec.blob) && !I().esRefNube(rec.thumb), 'Esa foto aún no ha llegado a este ordenador.'); }   // lot 4: brought first
    // a working copy (lot 4) is what it is: the final photo keeps its own size and never the mark
    const cp = rec.copia && rec.copia.w ? rec.copia : null;
    const id = await putFinal(clientId, cp ? { name: String(rec.name || 'foto').replace(/\.[^.]+$/, '') + '.jpg', size: rec.blob.size, type: rec.blob.type || 'image/jpeg', w: cp.w, h: cp.h, lastModified: rec.lastModified || 0, blob: rec.blob, thumb: rec.thumb }
      : { name: rec.name, size: rec.size, type: rec.type, w: rec.w, h: rec.h, lastModified: rec.lastModified || 0, blob: rec.blob, thumb: rec.thumb, ...(rec.reduced ? { reduced: true } : {}) });
    return { ok: true, fileId: id, name: nameOf(id) };
  }
  async function fijarFinalArchivo(clientId, file) {   // a photo dropped on the editor (not added to the tray)
    need(file && OK_TYPES.includes(file.type), 'La foto final tiene que ser JPG o PNG.');
    const { w, h, thumb } = await I().makeThumb(file);
    return putFinal(clientId, { name: file.name, size: file.size, type: file.type, w, h, lastModified: file.lastModified || 0, blob: file, thumb }, true);
  }
  async function putFinal(cid, rec, entra) {   // entra: a file that comes in now, its original goes up whole too (D-1063); one that was here already doesn't
    need(!I().locked, LOCKED);   // a paused tab writes nothing (fijarFinal, fijarFinalArchivo)
    const id = `kit-${cid}-final`, at = nowISO();
    rec.name = 'Foto final · ' + String(rec.name || 'foto.jpg').replace(/^Foto final · /, '');
    await I()[entra ? 'idbEntra' : 'idbPut']('files', id, rec);
    I().soltarArchivo(id);   // the previous final photo: all that pointed at it goes (D-071)
    await I().loadThumbs([id]);
    await I().editarCliente(cid, c => { c.kit = deepMerge(c.kit || {}, { final: { foto: id, fotoAt: at } }); c.kitAt = at; return c; });   // one transaction (D-106)
    await I().loadClients();
    delete ENGK[cid];
    if (E && E.cid === cid) edKitChanged(true);
    return id;
  }

  // ---------- editor ----------
  const CSS = `
#mesa .dz{position:absolute;inset:0;z-index:8;display:flex;flex-direction:column;background:var(--bg);outline:0}
#mesa .dz-head{flex:none;display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;padding:10px 16px;background:var(--panel);border-bottom:1px solid var(--line2)}
#mesa .dz-ttl{flex:1 1 170px;min-width:0}
#mesa .dz-ttl h3{margin:0;font-size:20px;font-weight:800;letter-spacing:-.025em;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#mesa .dz-ttl p{margin:2px 0 0;color:var(--mute);font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#mesa .dz-serie{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--mute);white-space:nowrap}
#mesa .dz-in{display:block;width:100%;border:1px solid var(--line);border-radius:var(--r-sm);padding:7px 10px;min-height:34px;font-family:inherit;font-size:13px;line-height:1.4;color:var(--ink);background:var(--panel-2);transition:border-color var(--d1) ease-out,box-shadow var(--d1) ease-out}
#mesa .dz-in:hover{border-color:var(--line-strong)}
#mesa .dz-serie .dz-in{width:190px}
#mesa .dz-in:focus{outline:0;border-color:var(--ink);box-shadow:0 0 0 3px var(--ring)}
#mesa textarea.dz-in{resize:vertical;min-height:60px}
#mesa .dz-state{font-size:11.5px;font-weight:400;border-radius:var(--r-pill);padding:3px 10px;background:var(--bg-2);color:var(--mute);white-space:nowrap}
#mesa .dz-state.chg{background:var(--chg-soft);color:var(--chg)}#mesa .dz-state.ok{background:var(--ok-soft);color:var(--ok)}
#mesa .dz-head .btn:disabled{opacity:.4;cursor:default}
#mesa .dz .seg button{padding:0 10px}
#mesa .dz-body{flex:1;min-height:0;display:grid;grid-template-columns:136px minmax(0,1fr) 316px}
#mesa .dz-list{overflow-y:auto;padding:14px 12px 16px;background:var(--panel);border-right:1px solid var(--line2)}
#mesa .dz-it{margin:0 0 12px;cursor:pointer;user-select:none;-webkit-user-select:none}
#mesa .dz-it canvas{display:block;width:100%;height:auto;border-radius:var(--r-xs);background:var(--cell-ph);box-shadow:0 0 0 1px var(--line2);outline:2px solid transparent;outline-offset:3px;transition:outline-color var(--d1) ease-out}
#mesa .dz-it.on canvas{outline-color:var(--acc)}
#mesa .dz-it:hover:not(.on) canvas{outline-color:var(--line-strong)}
#mesa .dz-n{display:flex;align-items:center;gap:5px;margin-top:5px;font-size:11.5px;color:var(--mute);white-space:nowrap}
#mesa .dz-n b{color:var(--ink);font-weight:600;font-variant-numeric:tabular-nums}
#mesa .dz-mv{margin-left:auto;display:flex}
#mesa .dz-mv button{position:relative;border:0;background:none;width:20px;height:22px;border-radius:var(--r-xs);font-size:0;line-height:22px;padding:0;color:var(--mute)}#mesa .dz-mv button::before{content:'';position:absolute;inset:0;margin:auto;width:14px;height:14px;background:currentColor;-webkit-mask:var(--i-chev-u) center/contain no-repeat;mask:var(--i-chev-u) center/contain no-repeat}#mesa .dz-mv button[data-dz="down"]::before{-webkit-mask-image:var(--i-chev);mask-image:var(--i-chev)}#mesa .dz-mv button[data-dz="del"]::before{width:13px;height:13px;-webkit-mask-image:var(--i-x);mask-image:var(--i-x)}
#mesa .dz-mv button:hover:not(:disabled){background:var(--bg-2);color:var(--ink)}
#mesa .dz-mv button:disabled{color:var(--faint);cursor:default}
#mesa .dz-add{width:100%;font-size:12.5px;padding:6px 4px;white-space:nowrap}
#mesa .dz-mid{min-width:0;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:20px;overflow:hidden}
#mesa .dz-cv{display:block;flex:none;background:var(--cell-ph);box-shadow:var(--shadow-stage);touch-action:none}
#mesa .dz-cvw{position:relative;flex:none;line-height:0}#mesa .dz-cvw.reframe .thirds{opacity:1}
#mesa .dz-foot{flex:none;max-width:100%;text-align:center}
#mesa .dz-av{list-style:none;margin:0 0 4px;padding:0;font-size:12.5px;color:var(--chg)}
#mesa .dz-av li{margin:2px 0}
#mesa .dz-hint{margin:0;color:var(--mute);font-size:12px}
#mesa .dz-panel{overflow-y:auto;padding:0 18px 24px;background:var(--panel);border-left:1px solid var(--line2)}
#mesa .dz-sec{padding:14px 0 16px;border-bottom:1px solid var(--line2)}#mesa .dz-sec:last-child{border-bottom:0}
#mesa .dz-l span{font-weight:400;color:var(--mute);font-size:12px}
#mesa .dz-l{display:block;font-size:12.5px;font-weight:400;margin:12px 0 5px}#mesa .dz-acc-c>.dz-l:first-child{margin-top:0}
#mesa .dz-sec.dz-acc{padding:0}#mesa .dz-acc-t{margin:0}
#mesa .dz-acc-h{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;margin:0;padding:14px 2px 14px 0;border:0;border-radius:var(--r-sm);background:none;color:var(--ink);font:800 21px/1.2 var(--font);letter-spacing:-.02em;text-align:left;cursor:pointer}
#mesa .dz-acc-n{flex:none;transition:color var(--d1) ease-out}
#mesa .dz-acc-h .dz-acc-s{flex:1;min-width:0;font-weight:400;font-size:12.5px;letter-spacing:0;color:var(--mute);text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#mesa .dz-acc-h::after{content:'';flex:none;width:16px;height:16px;margin-left:auto;background:var(--mute);-webkit-mask:var(--i-chev) center/contain no-repeat;mask:var(--i-chev) center/contain no-repeat;transition:transform var(--d-m) var(--ease-m),background-color var(--d1) ease-out}
#mesa .dz-acc.on>.dz-acc-t>.dz-acc-h::after{transform:rotate(180deg)}
#mesa .dz-acc-h:hover::after{background:var(--ink)}#mesa .dz-acc-h:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
#mesa .dz-acc-b{display:grid;grid-template-rows:0fr;visibility:hidden;transition:grid-template-rows var(--d-m) var(--ease-m),visibility 0s linear var(--d-m)}
#mesa .dz-acc.on>.dz-acc-b{grid-template-rows:1fr;visibility:visible;transition:grid-template-rows var(--d-m) var(--ease-m),visibility 0s}
#mesa .dz-acc-i{min-height:0;min-width:0;overflow:hidden;opacity:0;transform:translateY(-4px);transition:opacity .16s ease-out,transform var(--d-m) var(--ease-m)}
#mesa .dz-acc.on>.dz-acc-b>.dz-acc-i{opacity:1;transform:none;transition:opacity .24s ease-out .05s,transform var(--d-m) var(--ease-m)}
#mesa .dz-acc.on.fin>.dz-acc-b>.dz-acc-i{overflow:visible}#mesa .dz-acc.zz>.dz-acc-b>.dz-acc-i{content-visibility:hidden}
#mesa .dz-acc-c{padding:0 0 18px}#mesa .dz-sec.dz-reset{padding:16px 0 0}
@media (prefers-reduced-motion:reduce){#mesa .dz-acc-b:not(#mx),#mesa .dz-acc.on>.dz-acc-b:not(#mx){transition:none !important}#mesa .dz-acc-i:not(#mx){transform:none !important;transition:opacity .15s linear !important}#mesa .dz-acc-h::after{transition:none !important}}
#mesa .dz-p{margin:0;font-size:13px}
#mesa .dz-row{display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap;margin-top:8px}
#mesa .dz-photos{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
#mesa .dz-ph{position:relative;aspect-ratio:3/4;border:0;padding:0;border-radius:var(--r-sm);overflow:hidden;background:var(--cell-ph)}
#mesa .dz-ph::before{content:'';position:absolute;inset:0;z-index:1;border-radius:inherit;pointer-events:none;box-shadow:inset 0 0 0 1px var(--photo-ring);transition:box-shadow var(--d1) ease-out}
#mesa .dz-ph:hover::before{box-shadow:inset 0 0 0 2px var(--line-strong)}
#mesa .dz-ph.on::before{box-shadow:inset 0 0 0 2px var(--acc),inset 0 0 0 4px var(--panel)}
#mesa .dz-ph img{width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}
#mesa .dz-ph i{position:absolute;z-index:2;top:5px;left:5px;font-style:normal;font-size:9.5px;font-weight:800;color:var(--on-photo);background:var(--photo-chip);border-radius:var(--r-xs);padding:0 5px;line-height:15px;pointer-events:none}
#mesa .dz-fin{display:flex;gap:10px;align-items:center;margin-bottom:6px}
#mesa .dz-fin img{flex:none;width:54px;height:68px;object-fit:cover;border-radius:var(--r-sm);display:block;background:var(--cell-ph)}
#mesa .dz-fin b{display:block;font-size:12.5px;font-weight:400}#mesa .dz-fin span{display:block;font-size:11.5px;color:var(--mute);overflow-wrap:anywhere}
#mesa .dz-drop{border:1.5px dashed var(--line-strong);border-radius:var(--r-md);padding:14px 10px;text-align:center;color:var(--mute);font-size:12.5px;background:var(--bg);cursor:pointer;margin-top:8px;transition:border-color var(--d1) ease-out,background var(--d1) ease-out}
#mesa .dz-drop:hover{border-color:var(--mute)}
#mesa .dz-drop.over{border-color:var(--acc);background:var(--acc-soft);color:var(--ink)}
#mesa .dz-size{display:inline-flex;align-items:center;gap:8px}
#mesa .dz-size .btn2{position:relative;min-width:47px;font-weight:600;font-size:0}#mesa .dz-size .btn2::before{content:'';position:absolute;inset:0;margin:auto;width:17px;height:17px;background:currentColor;-webkit-mask:var(--i-a-down) center/contain no-repeat;mask:var(--i-a-down) center/contain no-repeat}#mesa .dz-size .btn2[data-v="1"]::before{-webkit-mask-image:var(--i-a-up);mask-image:var(--i-a-up)}#mesa .dz-size .btn2:disabled{opacity:.4;cursor:default}
#mesa .dz-size output{min-width:3.6em;text-align:center;font-variant-numeric:tabular-nums;font-size:12.5px}
#mesa .dz-dbl>span,#mesa output.dz-dbl,#mesa .dz-dbl>output{-webkit-user-select:none;user-select:none}
#mesa .dz-sws{display:flex;flex-wrap:wrap;gap:9px;align-items:center}
#mesa .dz-sw{width:26px;height:26px;border-radius:50%;border:1px solid var(--swatch-ring);padding:0;transition:box-shadow var(--d1) ease-out}
#mesa .dz-sw:hover{box-shadow:0 0 0 2px var(--panel),0 0 0 3px var(--line-strong)}
#mesa .dz-sw.on{box-shadow:0 0 0 2px var(--panel),0 0 0 4px var(--acc)}
#mesa .dz-posr{display:flex;align-items:center;gap:8px;margin:6px 0}#mesa .dz-posn{flex:1;min-width:0;font-size:12.5px;font-weight:400}#mesa .dz-posn i{display:block;font-style:normal;font-weight:400;font-size:11px;color:var(--mute)}
#mesa .dz-posr label{display:flex;align-items:center;gap:4px;font-size:12px;color:var(--mute)}#mesa .dz-posr .dz-pos{width:66px;padding:5px 6px;min-height:30px}
#mesa .dz-it.over canvas{outline-color:var(--acc)}#mesa .dz-cvw.over{outline:3px solid var(--acc);outline-offset:2px}#mesa .dz-sec.over{background:var(--acc-soft)}
#mesa .dz-ask{position:absolute;inset:0;z-index:30;background:var(--scrim);display:flex;align-items:center;justify-content:center;padding:16px}
#mesa .dz-more{position:relative;width:26px;height:26px;border-radius:50%;border:1px dashed transparent;background:var(--panel-2);color:var(--mute);font-size:0;line-height:1;padding:0}#mesa .dz-more::before{content:'';position:absolute;inset:0;margin:auto;width:14px;height:14px;background:currentColor;-webkit-mask:var(--i-plus) center/contain no-repeat;mask:var(--i-plus) center/contain no-repeat}#mesa .dz-more[aria-expanded="true"]::before{-webkit-mask-image:var(--i-minus);mask-image:var(--i-minus)}#mesa .dz-more:hover{background:var(--bg-3);color:var(--ink)}
#mesa .dz-auto{border:1px solid var(--line);border-radius:var(--r-pill);background:var(--panel-2);color:var(--ink);font-size:12px;font-weight:400;padding:4px 12px;min-height:28px;transition:background var(--d1) ease-out,border-color var(--d1) ease-out}
#mesa .dz-auto:hover{border-color:var(--line-strong);background:var(--bg)}
#mesa .dz-auto.on{background:var(--ink);border-color:var(--ink);color:var(--on-ink)}
#mesa .dz-velo{display:flex;align-items:center;gap:10px}#mesa .dz-velo input{flex:1;min-width:0}#mesa .dz-in.dz-serin{height:32px;min-height:0;padding-top:0;padding-bottom:0;box-sizing:border-box}
#mesa .dz-velo output{min-width:2.6em;text-align:right;font-variant-numeric:tabular-nums;font-size:12.5px;color:var(--mute)}
#mesa .dz-dec{font-weight:400;color:var(--mute);font-size:12px}
#mesa .dz-max{margin:6px 2px 0;font-size:11px;line-height:1.35}
@media (max-width:900px){#mesa .dz-body{grid-template-columns:112px minmax(0,1fr);grid-template-rows:minmax(220px,52%) minmax(0,1fr)}#mesa .dz-panel{grid-column:1/-1;border-left:0;border-top:1px solid var(--line2)}#mesa .dz-mid{padding:10px}#mesa .dz-list{grid-row:1;padding:10px 8px}#mesa .dz-add{font-size:11.5px;padding:5px 2px;white-space:nowrap}#mesa .dz-serie .dz-in{width:140px}#mesa .dz-n{flex-wrap:wrap}#mesa .dz-mv{margin-left:-4px;width:100%}}`;
  function injectCSS() { if (document.getElementById('dz-css')) return; const st = document.createElement('style'); st.id = 'dz-css'; st.textContent = CSS; document.head.append(st); }

  let E = null;     // the open editor: {slotId, board, cid, kit, raw, rawHash, fin, sel, sz, el, cv, ctx, off, need, last, thumbs, bm, capas, raf, saveT, drag, …}
  const curSlot = () => { if (!E) return null; const S = I() && I().S, s = S && S === E.board ? S.slots.find(x => x.id === E.slotId) : null; return s && s.design && (I().isCarousel(s.type) || I().isReel(s.type)) ? s : null; };
  const D = () => curSlot().design;
  // at least 25 % of a moved text block (and 80 px each way) stays on the canvas: never out of reach
  const lim = (v, pos, size, max) => { const keep = Math.min(size, Math.max(size * 0.25, 80)); return Math.max(keep - size - pos, Math.min(max - keep - pos, v)); };
  // a new design from the slot's photos (the designer opened without texts from Claude)
  function newDesign(s, cid) {
    const reel = isReelS(s), raw = rawPhotos(s);
    const slides = reel ? [blankSlide('reel', raw[0])] : (raw.length ? raw.slice(0, MAX_SLIDES) : [null]).map((f, i) => blankSlide(i === 0 ? 'portada' : 'ficha', f));
    return { v: 1, kit: cid, fmt: reel ? 'r916' : FMTS[s.fmt] ? s.fmt : 'v45', serie: '', slides, out: null, sig: null, at: nowISO(), known: raw };
  }
  // photos put in the post since the design last saw it: they fill slides without a photo, then become new fichas
  // (before a final, up to 20 slides); returns the message for Kevin (null = nothing new)
  function absorb(s) {
    const d = s.design, used = new Set(srcsOf(s)), known = new Set(d.known || []);
    const extra = rawPhotos(s).filter(f => !used.has(f) && !known.has(f));
    if (!extra.length) return null;
    if (isReelS(s)) { const old = d.slides[0].src; d.slides[0].src = extra[0]; release(s, [old]); return 'La portada del reel usa la foto nueva de la casilla.'; }
    let filled = 0;
    for (const sl of d.slides) if (!sl.src && sl.tipo !== 'final' && extra.length) { sl.src = extra.shift(); filled++; }
    const room = Math.max(0, MAX_SLIDES - d.slides.length), add = extra.slice(0, room), left = extra.length - add.length;
    const k = d.slides.length && d.slides[d.slides.length - 1].tipo === 'final' ? d.slides.length - 1 : d.slides.length;
    d.slides.splice(k, 0, ...add.map(f => blankSlide('ficha', f)));
    const n = add.length;
    return [n && `Añadida${n === 1 ? '' : 's'} ${n} diapositiva${n === 1 ? '' : 's'} con fotos nuevas de la casilla.`,
      filled && `${filled === 1 ? 'Una foto nueva de la casilla va en una diapositiva' : `${filled} fotos nuevas de la casilla van en diapositivas`} que no tenía${filled === 1 ? '' : 'n'} foto.`,
      left && `${left === 1 ? 'Una foto nueva no cabe' : `${left} fotos nuevas no caben`}: un carrusel admite como máximo 20 diapositivas (Instagram).`].filter(Boolean).join(' ');
  }

  // opts.faltaFoto: opened by «Editar …» because a photo is missing (D-123): on the first one, with the notice
  async function abrir(slotId, opts) {
    try {
      const s = slotOf(slotId), S = I().S;
      need(!I().locked, LOCKED);
      need(!publicada(s), PUB());
      need(!libreEn(s), LIBRE);
      if (E) cerrar();
      const cid = (s.design && s.design.kit) || S.client;
      const { kit, raw } = await engineKit(cid, true);   // the kit file is read again: edited on disk counts
      const fin = await finalReady(raw);
      await I().loadThumbs(srcsOf(s));
      need(I().S === S && S.slots.includes(s) && (I().isCarousel(s.type) || I().isReel(s.type)) && !(I().switching && I().switching()), 'La mesa cambió: vuelve a abrir el diseñador.');
      if (E) cerrar();
      const entrada = instantanea(s, fin);                 // «No guardar» goes back to this (before the editor touched anything)
      const marca = I().histMarca ? I().histMarca() : null;   // the whole session will be one step of the mesa's ⌘Z
      let changedNow = false, msg = null;
      if (!s.design) { s.design = newDesign(s, cid); changedNow = true; }
      else if ((msg = absorb(s))) { remember(s); changedNow = true; }
      const f0 = s.fmt; syncFmt(s); if (s.fmt !== f0) changedNow = true;
      injectCSS();
      E = { slotId, board: S, cid, kit, raw, rawHash: kitHash(raw), fin, sel: 0, need: new Set(), last: [], thumbs: new WeakMap(), bm: new Map(), q: [], dec: 0, tick: 0, capas: new Map(), raf: 0, saveT: 0, pickFinal: false, busy: false, drag: null, secAb: secLeer() };
      E.sz = sizeOf(kit, s.design, fin);
      build(s);
      if (changedNow) { s.design.at = nowISO(); I().save(); }
      E.entrada = entrada; E.marca = marca;
      const st0 = instantanea(s, fin); E.hist = { undo: [], redo: [], cur: st0, curJ: firma(st0), tag: null, t: 0 }; E.abiertoJ = E.hist.curJ;
      let faltan = null;
      if (opts && opts.faltaFoto) {                         // the photos new in the cell may have filled them (absorb)
        const f = sinFoto(s); if (f.length) { faltan = f.map(i => i + 1); E.secAb = 'foto'; if (f[0] === E.sel) edPanel(true); else select(f[0]); }   // with «Foto» open, where it goes (D-177); on the slide already chosen, its panel is drawn again
        I().toast([msg, f.length ? faltaMsg(s, f) : 'Pulsa «Aplicar a la casilla» para aplicar el diseño.'].filter(Boolean).join(' '), { ms: 15000 });
      } else if (msg) I().toast(msg);
      return { ok: true, slot: s.id, diapositivas: s.design.slides.length, ...(faltan ? { faltan } : {}), ...(msg ? { aviso: msg } : {}) };
    } catch (e) {
      const m = e instanceof DzError ? e.message : 'No se pudo abrir el diseñador: ' + String((e && e.message) || e);
      if (!(e instanceof DzError)) console.warn('diseño:', e);
      if (I() && I().toast) I().toast(m);
      return { error: m };
    }
  }

  function build(s) {
    const root = I().root(), reel = isReelS(s), d = s.design;
    const el = document.createElement('div');
    el.className = 'dz'; el.tabIndex = -1;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Diseñar ' + s.name);
    el.innerHTML = `<header class="dz-head"><div class="dz-ttl"><h3>${esc(s.name)}</h3></div>`
      + (reel ? '' : `<div class="seg dz-fmt" role="group" aria-label="Formato del carrusel">${Object.entries(FMTS).map(([k, l]) => `<button type="button" data-dz="fmt" data-v="${k}">${l}</button>`).join('')}</div>`
        + `<label class="dz-serie">Nombre del carrusel <input type="text" class="dz-in dz-serin" placeholder="Ej.: POR QUÉ FILIPINAS" value="${esc(str(d.serie).replace(/<br\s*\/?>/gi, ' '))}"></label>`)
      + '<span class="dz-state" aria-live="polite"></span><button type="button" class="btn2" data-dz="cerrar">Cerrar</button><button type="button" class="btn" data-dz="aplicar">Aplicar a la casilla</button></header>'
      + '<div class="dz-body"><nav class="dz-list" aria-label="Diapositivas"></nav>'
      + '<section class="dz-mid"><div class="dz-cvw"><canvas class="dz-cv" aria-label="Vista previa"></canvas><div class="thirds" aria-hidden="true"><i></i><i></i><i></i><i></i></div></div><div class="dz-foot"><ul class="dz-av"></ul></div></section>'
      + '<aside class="dz-panel"></aside></div><input type="file" class="dz-file" accept="image/jpeg,image/png,image/webp" hidden><input type="file" class="dz-addin" accept="image/jpeg,image/png,image/webp" multiple hidden>';
    root.append(el);
    // the mesa behind can't be reached with Tab while the editor is open (toasts stay usable: «Deshacer»)
    E.inert = [...root.children].filter(c => c !== el && !c.matches('.toasts, .lock, style') && !c.hasAttribute('inert'));
    E.inert.forEach(c => c.setAttribute('inert', ''));
    E.el = el; E.cv = el.querySelector('.dz-cv'); E.ctx = E.cv.getContext('2d');
    E.off = document.createElement('canvas'); E.offCtx = E.off.getContext('2d');
    const ae = document.activeElement; if (ae && ae.blur && root.contains(ae)) ae.blur();
    el.focus({ preventScroll: true });
    wireEditor(el);
    window.addEventListener('keydown', onKey, true);
    E.ro = typeof ResizeObserver === 'function' ? new ResizeObserver(fitCanvas) : null;
    if (E.ro) E.ro.observe(el.querySelector('.dz-mid'));
    edAll();
  }
  // everything again (open, format change, reload from Claude)
  // keep: the panel is updated in place (a kit or final-photo change: the field being edited keeps its native undo)
  function edAll(keep) {
    if (!E) return;
    const d = D(); E.sel = Math.max(0, Math.min(d.slides.length - 1, E.sel));
    E.cv.width = E.sz.W; E.cv.height = E.sz.H;
    if (!keep) E.capas.clear();       // a kit change keeps the photo layers (they don't depend on it)
    E.last = [];
    edHead(); edList(); edPanel(!keep); fitCanvas();
    dirty('all');
  }
  function edReload() {        // the design was replaced from outside (cargar)
    if (!E) return; const s = curSlot(); if (!s) { cerrar(); return; }
    I().loadThumbs(srcsOf(s)).then(() => { if (!E || !curSlot()) return; E.sz = sizeOf(E.kit, s.design, E.fin); edAll(); });
  }
  async function edKitChanged(finalToo) {
    if (!E) return;
    const e0 = E;
    try {
      const { kit, raw } = await engineKit(E.cid);
      if (E !== e0 || !curSlot()) return;
      E.kit = kit; E.raw = raw; E.rawHash = kitHash(raw);
      if (finalToo) { const old = E.fin; E.fin = await finalReady(raw); if (E !== e0) return; dropBitmap(old); dropBitmap(E.fin); E.pickFinal = false; }
      E.sz = sizeOf(E.kit, D(), E.fin); edAll(true);
    } catch (e) { I().toast(e instanceof DzError ? e.message : String(e)); }
  }

  function edHead() {
    if (!E) return; const s = curSlot(); if (!s) return;
    const d = s.design;
    E.el.querySelectorAll('.dz-fmt button').forEach(b => { const on = b.dataset.v === d.fmt; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const st = E.el.querySelector('.dz-state'), ap = isApplied(s);
    const chg = ap && d.sig !== sigOf(s, E.raw);
    st.className = 'dz-state' + (ap ? (chg ? ' chg' : ' ok') : '');
    st.textContent = !ap ? (d.out ? 'Sin aplicar en la casilla' : 'Sin aplicar') : chg ? 'Cambios sin aplicar' : 'Aplicado';
  }

  // the element a rebuilt part of the editor should give the focus back to
  const cssv = M._in.cssq;   // the mesa's own
  function focusKey(el) {
    if (!el || !el.dataset) return null;
    if (el.dataset.dz) return `[data-dz="${cssv(el.dataset.dz)}"]` + (el.dataset.v != null ? `[data-v="${cssv(el.dataset.v)}"]` : '') + (el.dataset.f != null ? `[data-f="${cssv(el.dataset.f)}"]` : '') + (el.dataset.i != null ? `[data-i="${cssv(el.dataset.i)}"]` : '');
    if (el.id) return '#' + cssv(el.id);
    return el.classList && el.classList.length ? '.' + [...el.classList].map(cssv).join('.') : null;
  }
  function refocus(box, key) {
    if (!key) return;
    const n = box.querySelector(key);
    if (n && !n.disabled) n.focus({ preventScroll: true });
    else if (n) { const alt = [...(n.parentElement || box).querySelectorAll('button:not([disabled])')][0]; if (alt) alt.focus({ preventScroll: true }); }
  }

  // left: one live thumbnail per slide
  function thumbOf(sl) {
    let c = E.thumbs.get(sl);
    const tw = 216, th = Math.round(tw * E.sz.H / E.sz.W);
    if (!c || c.width !== tw || c.height !== th) { c = document.createElement('canvas'); c.width = tw; c.height = th; E.thumbs.set(sl, c); }
    return c;
  }
  function edList(focusSel) {
    const d = D(), reel = isReelS(curSlot()), n = d.slides.length, list = E.el.querySelector('.dz-list');
    const ae = document.activeElement, key = focusSel || (ae && list.contains(ae) ? focusKey(ae) : null);
    list.innerHTML = d.slides.map((sl, i) => `<div class="dz-it${i === E.sel ? ' on' : ''}" data-dz="sel" data-i="${i}" role="button" tabindex="0" aria-label="Diapositiva ${i + 1}: ${TIPO_LABEL[sl.tipo] || sl.tipo}"><span class="dz-cvs"></span>`
      + `<div class="dz-n"><b>${pad2(i + 1)}</b>${esc(TIPO_LABEL[sl.tipo] || sl.tipo)}${reel ? '' : `<span class="dz-mv"><button type="button" data-dz="up" data-i="${i}" title="Subir" aria-label="Subir la diapositiva ${i + 1}" ${i === 0 ? 'disabled' : ''}>▲</button><button type="button" data-dz="down" data-i="${i}" title="Bajar" aria-label="Bajar la diapositiva ${i + 1}" ${i === n - 1 ? 'disabled' : ''}>▼</button><button type="button" data-dz="del" data-i="${i}" title="Quitar" aria-label="Quitar la diapositiva ${i + 1}" ${n < 2 ? 'disabled' : ''}>×</button></span>`}</div></div>`).join('')
      + (reel ? '' : `<button type="button" class="btn2 dz-add" data-dz="add" ${n >= MAX_SLIDES ? `disabled title="${esc(MAX_MSG)}"` : ''}><span class="i-mas">+</span> Diapositiva</button>${n >= MAX_SLIDES ? '<p class="dz-hint dz-max">Máximo 20 diapositivas (límite de Instagram).</p>' : ''}`);
    list.querySelectorAll('.dz-cvs').forEach((sp, i) => sp.replaceWith(thumbOf(d.slides[i])));
    refocus(list, key);
  }

  // right: the selected slide's controls. The panel is updated section by section, and the text fields stay while the
  // same slide (and type) is shown: the caret, the focus and the field's own ⌘Z survive every other adjustment
  function segHTML(act, opts, cur, label) {
    return `<div class="seg" role="group" aria-label="${esc(label)}">${opts.map(([v, l]) => `<button type="button" data-dz="${act}" data-v="${v}" class="${cur === v ? 'on' : ''}" aria-pressed="${cur === v}">${l}</button>`).join('')}</div>`;
  }
  function availPhotos(s) {     // this design's photos, the slot's and the tray's
    const S = I().S;
    return [...new Set([...srcsOf(s), ...rawPhotos(s), ...(I().trayDeVista ? I().trayDeVista() : S.tray)])].filter(f => M.files[f] && !M.files[f].design && !String(f).startsWith('kit-'));
  }
  function photosHTML(s, cur, act) {
    const list = availPhotos(s);
    if (!list.length) return '<p class="muted" style="margin:0">No hay fotos: añádelas a la casilla o a la bandeja.</p>';
    const uses = {};
    s.design.slides.forEach((x, k) => { if (x.tipo !== 'final' && x.src) (uses[x.src] = uses[x.src] || []).push(pad2(k + 1)); });
    return `<div class="dz-photos">${list.map(f => `<button type="button" class="dz-ph${f === cur ? ' on' : ''}" data-dz="${act}" data-f="${esc(f)}" title="${esc(M.files[f].name)}" aria-pressed="${f === cur}"><img src="${M.files[f].thumbUrl}" alt="" draggable="false">${uses[f] ? `<i>${uses[f].join(' · ')}</i>` : ''}</button>`).join('')}</div>`;
  }
  function zoomHTML(src) {
    const c = I().baseCrop(src, I().S);
    return `<div class="dz-row"><label class="zoom dz-dbl" data-dbl="centrar" title="Zoom · doble clic: centrada, al 1×"><span>Zoom</span> <input type="range" class="dz-zoomr" min="1" max="3" step="0.01" value="${c.z || 1}"></label></div>`;
  }
  function fotoHTML(s, sl) {
    if (sl.tipo === 'final') {
      const f = E.fin && M.files[E.fin];
      let h = f ? `<div class="dz-fin" title="La misma en todos sus carruseles"><img src="${f.thumbUrl}" alt="" draggable="false"><div><b>Foto final del cliente</b><span>${esc(f.name.replace(/^Foto final · /, ''))}</span></div></div>${zoomHTML(E.fin)}`
        : '<p class="dz-p">Este cliente aún no tiene foto final.</p>';
      if (f) h += `<button type="button" class="lnk" data-dz="otrafinal" style="padding-left:0">Usar otra foto como final del cliente</button>`;
      if (!f || E.pickFinal) h += `<div style="margin-top:8px">${photosHTML(s, null, 'setfinal')}</div><div class="dz-drop" data-dz="pickfile">Suelta aquí la foto final (JPG o PNG) o pulsa para elegirla</div>`;
      return h;
    }
    return photosHTML(s, sl.src, 'src') + (sl.src && M.files[sl.src] ? zoomHTML(sl.src) : '')
      + '<div class="dz-row"><button type="button" class="btn2" data-dz="addfotos" title="O suéltalas aquí (van a la bandeja) o sobre una diapositiva">Añadir fotos…</button></div>';
  }
  const hasCrop = src => !!(src && I().S.crops && I().S.crops[src]);
  // text colours: the kit's 2 main and 2 accent colours (colores_texto) and «+» for the rest of the palette (a kit without
  // colores_texto shows the whole palette, as before); a colour chosen from the rest stays in view
  function coloresTexto(raw) {
    const pal = Object.keys(raw.colores || {}), ct = raw.colores_texto || {};
    const pri = [...(ct.principales || []), ...(ct.acentos || [])].filter((k, i, a) => pal.includes(k) && a.indexOf(k) === i);
    return pri.length ? { pri, mas: pal.filter(k => !pri.includes(k)) } : { pri: pal, mas: [] };
  }
  function coloresHTML(cur, raw = E.raw, masCol = E.masCol) {
    const { pri, mas } = coloresTexto(raw), cols = raw.colores || {}, nom = k => esc(k.replace(/_/g, ' '));
    const sw = k => `<button type="button" class="dz-sw${cur === k ? ' on' : ''}" data-dz="color" data-v="${esc(k)}" style="background:${esc(cols[k])}" title="${nom(k)}" aria-label="${nom(k)}" aria-pressed="${cur === k}"></button>`;
    const extra = masCol ? mas : mas.filter(k => k === cur);
    return [...pri, ...extra].map(sw).join('') + (mas.length ? `<button type="button" class="dz-more" data-dz="mascolores" aria-expanded="${!!masCol}" title="${masCol ? 'Ver solo los colores principales' : 'Elegir otro color de la paleta'}" aria-label="${masCol ? 'Menos colores' : 'Más colores de la paleta'}">${masCol ? '−' : '+'}</button>` : '');
  }
  const LS_SEC = 'mesa-dz-seccion';
  const secLeer = () => { try { const v = localStorage.getItem(LS_SEC); return v == null ? 'texto' : v; } catch (e) { return 'texto'; } };
  // a section of the panel, folding as the editor's (D-137, D-141, D-149): its title, what it has on the right, its inside; dbl:
  // what a double click on its title puts back (D-197)
  const accSec = (k, titulo, resumen, html, tt, dbl) => { const on = E.secAb === k; return `<div class="dz-sec dz-acc${on ? ' on fin' : ' zz'}" data-sec="${k}"><h4 class="dz-acc-t"><button type="button" class="dz-acc-h${dbl ? ' dz-dbl' : ''}" id="dz-acch-${k}" aria-expanded="${on}" aria-controls="dz-accb-${k}"${dbl ? ` data-dbl="${dbl}"` : ''}${tt ? ` title="${esc(tt)}"` : ''}><span class="dz-acc-n">${titulo}</span><span class="dz-acc-s">${resumen || ''}</span></button></h4><div class="dz-acc-b" id="dz-accb-${k}" role="region" aria-labelledby="dz-acch-${k}"><div class="dz-acc-i"><div class="dz-acc-c">${html}</div></div></div></div>`; };
  function abrirAcc(sec, on, anim) {   // as the editor's abrirSec: animated only by a click; closed, its inside isn't laid out
    if (on) sec.classList.remove('zz');
    sec.classList.toggle('on', on); if (!on || anim) sec.classList.remove('fin'); else sec.classList.add('fin');
    const h = sec.querySelector(':scope > .dz-acc-t > .dz-acc-h'); if (h) h.setAttribute('aria-expanded', String(on));
    if (!anim) { if (!on) sec.classList.add('zz'); return; }
    const b = sec.querySelector(':scope > .dz-acc-b'), fin = e => { if (e && (e.target !== b || e.propertyName !== 'grid-template-rows')) return; b.removeEventListener('transitionend', fin); clearTimeout(t); const o = sec.classList.contains('on'); if (o === on) sec.classList.add(o ? 'fin' : 'zz'); };
    const t = setTimeout(fin, 700); b.addEventListener('transitionend', fin);
  }
  // a click on a title that has a double click (D-197): an open section folds PLEGAR_MS later, and a second click in that time
  // keeps it open, so a double click never shows it folding and unfolding (D-200); opening and a key (detail 0) act at once
  const PLEGAR_MS = 200;
  function clicTitulo(e, b) {
    if (!b.dataset.dbl || !e.detail) { plegar(b); return; }
    clearTimeout(clicTitulo.t); clicTitulo.t = 0;
    const abierta = b.closest('.dz-acc').classList.contains('on');
    if (e.detail > 1 || !abierta) { if (!abierta) plegar(b); return; }
    const E0 = E, k = b.dataset.dbl;
    clicTitulo.t = setTimeout(() => {
      clicTitulo.t = 0; if (E !== E0 || !E) return;
      const h = b.isConnected ? b : E.el.querySelector(`.dz-panel .dz-acc-h[data-dbl="${k}"]`);
      if (h && h.closest('.dz-acc').classList.contains('on')) plegar(h);
    }, PLEGAR_MS);
  }
  function plegar(btn) {   // one open at a time; a click on the open one closes it
    const sec = btn.closest('.dz-acc'); if (!sec || !E) return;
    const on = !sec.classList.contains('on');
    if (on) sec.parentNode.querySelectorAll(':scope > .dz-acc.on').forEach(o => { if (o !== sec) abrirAcc(o, false, true); });
    abrirAcc(sec, on, true); E.secAb = on ? sec.dataset.sec : '-';
    try { localStorage.setItem(LS_SEC, E.secAb); } catch (e) { /* private window: it is not remembered */ }
    if (on) {   // its title stays in sight while the one above closes
      const p = sec.closest('.dz-panel'), y0 = sec.getBoundingClientRect().top - p.getBoundingClientRect().top;
      if (y0 < 0) p.scrollTo({ top: p.scrollTop + y0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  }
  // The panel's sections (D-177), shared with the editor's «Diseño» layer (D-193): x = {reel, i, sl (the slide's data), d (the
  // post's: serie, pos, slides' tipos), dec (what «Auto» decided last), raw, fin, masCol, sec (a section: key, title, datum,
  // inside, title attr → markup), abierta (the one open), editor (only Texto to «Marca, número y pie», with the carousel's
  // name), crop (the slide's photo has its own reframe), foto (the designer's «Foto» section)}. Returns [[key, markup]].
  function seccionesDz(x) {
    const { sl, d, raw } = x, reel = x.reel, et = etiquetasHTML(d, reel, raw, x.editor), i = x.i, ov = sl.ov || {}, e = ov.escala || 1, va = ov.velo == null, dec0 = x.dec || null;
    const sec = (k, t, r, h, tt, dbl) => [k, x.sec(k, t, r, h, tt, dbl)], decAl = `<span class="dz-dec" data-dec="alinear">${esc(decTxt(ov, dec0))}</span>`;   // «Alineación · auto: …», set again after each render
    const vv = va ? (dec0 ? +dec0.velo || 0 : 0) : ov.velo;
    const contacto = esc((raw.final || {}).contacto || '');
    return [
      ...(x.editor ? [] : [sec('diseno', 'Diseño', '', reel ? '<p class="dz-p" title="9:16; en el perfil se ve el centro 3:4">Portada de reel</p>' : segHTML('tipo', [['portada', 'Portada'], ['ficha', 'Ficha'], ['final', 'Final']], sl.tipo, 'Diseño de la diapositiva')),
        sec('foto', 'Foto', sl.tipo !== 'final' && !(sl.src && M.files[sl.src]) ? 'sin foto' : '', x.foto())]),
      sec('texto', 'Texto', '', `<label class="dz-l" for="dz-f-titulo" title="Intro = salto de línea">Título</label><textarea id="dz-f-titulo" class="dz-in" data-f="titulo" rows="2" title="Intro = salto de línea"></textarea>`
        + (sl.tipo === 'ficha' ? '<label class="dz-l" for="dz-f-texto">Texto</label><textarea id="dz-f-texto" class="dz-in" data-f="texto" rows="3"></textarea>' : '')
        + (sl.tipo === 'final' ? `<label class="dz-l" for="dz-f-entr">Entradilla</label><textarea id="dz-f-entr" class="dz-in" data-f="entradilla" rows="2"></textarea><label class="dz-l" for="dz-f-cont" title="Vacío = el del kit">Contacto</label><textarea id="dz-f-cont" class="dz-in" data-f="contacto" rows="2" title="Vacío = el del kit" placeholder="${contacto}"></textarea>` : '')),
      sec('tam', 'Tamaño del texto', '', `<div class="dz-size"><button type="button" class="btn2" data-dz="esc" data-v="-1" aria-label="Texto más pequeño" ${e <= ESC_MIN + 1e-6 ? 'disabled' : ''}>A−</button><output class="dz-dbl" data-dbl="esc1" title="Tamaño del texto · doble clic: 100 %">${Math.round(e * 100)} %</output><button type="button" class="btn2" data-dz="esc" data-v="1" aria-label="Texto más grande" ${e >= ESC_MAX - 1e-6 ? 'disabled' : ''}>A+</button></div>`, 'Tamaño del texto · doble clic: 100 %', 'esc1'),
      sec('pos', 'Posición', '', `${segHTML('lugar', [['', 'Auto'], ['arriba', 'Arriba'], ['abajo', 'Abajo'], ['centro', 'Centro']], ov.lugar || '', 'Posición del texto')}`
        + `<label class="dz-l">Alineación ${decAl}</label>${segHTML('alinear', [['', 'Auto'], ['izquierda', 'Izquierda'], ['centro', 'Centro'], ['derecha', 'Derecha']], ov.alinear || '', 'Alineación del texto')}`, 'Posición · doble clic: Auto', 'posauto'),
      sec('color', 'Color del texto', '', `<div class="dz-sws"><button type="button" class="dz-auto${ov.color ? '' : ' on'}" data-dz="color" data-v="" aria-pressed="${!ov.color}">Auto</button>`
        + coloresHTML(ov.color, raw, x.masCol) + '</div>', 'Color del texto · doble clic: Auto', 'colorauto'),
      sec('velo', 'Velo', '', `<div class="dz-velo dz-dbl" data-dbl="veloauto" title="Velo · doble clic: Auto, el que decide el kit"><input type="range" class="dz-velor" min="0" max="${reel ? 1 : 0.9}" step="0.01" value="${vv}" aria-label="Opacidad del velo"><output class="dz-velov">${Math.round(vv * 100)} %</output></div>`, 'Velo · doble clic: Auto', 'veloauto'),
      ...(et ? [sec('etiquetas', 'Marca, número y pie', '', et, 'En px, en todo el carrusel')] : []),
      ...(x.extra || []),
      ['reset', `<div class="dz-sec dz-reset" data-sec="reset"><button type="button" class="btn2" data-dz="reset" ${Object.keys(ov).length || x.crop ? '' : 'disabled'}>Restablecer ajustes</button></div>`]   // the slide's settings, under the sections
    ];
  }
  function panelSecs(s, sl) {
    const et = !!etiquetasHTML(s.design, isReelS(s), E.raw);
    if (E.secAb !== '-' && !['diseno', 'foto', 'texto', 'tam', 'pos', 'color', 'velo', ...(et ? ['etiquetas'] : [])].includes(E.secAb)) E.secAb = 'texto';   // the remembered one is not in this post: «Texto», as the first time
    const last = E.last[E.sel];
    return seccionesDz({ reel: isReelS(s), i: E.sel, sl, d: s.design, dec: last && last.decision, raw: E.raw, fin: E.fin, masCol: E.masCol, sec: accSec, crop: hasCrop(effSrc(sl, E.fin)), foto: () => fotoHTML(s, sl) });
  }
  const etiquetasSec = s => accSec('etiquetas', 'Marca, número y pie', '', etiquetasHTML(s.design, isReelS(s), E.raw), 'En px, en todo el carrusel');
  // marca, número and pie of this post (all its slides): exact positions in px, the kit's by default; in the editor (D-193)
  // also the carousel's name, the footer of its cards and final
  function etiquetasHTML(d, reel, raw, conSerie) {
    if (reel || !ENG() || !ENG().posiciones) return null;
    const P = ENG()._interno.conf(raw).piezas, tipos = [...new Set(d.slides.map(x => x.tipo))];
    const conPie = tipos.some(t => P[t] && P[t].pie);
    const ks = ['marca', 'pagina', 'pie'].filter(k => tipos.some(t => P[t] && P[t][k]) && (k !== 'pie' || str(d.serie).trim()));
    const serie = conSerie && conPie ? `<label class="dz-l" for="dz-serie-ed">Nombre del carrusel</label><input id="dz-serie-ed" class="dz-in dz-serin" type="text" value="${esc(str(d.serie).replace(/<br\s*\/?>/gi, ' '))}" title="El pie de sus fichas y de la final, en todo el carrusel">` : '';
    if (!ks.length && !serie) return null;
    const kit = ENG().posiciones(raw), cur = ENG().posiciones(raw, posOf(d));
    const NOM = { marca: 'Marca', pagina: 'Número', pie: 'Pie' }, LADO = { izquierda: 'desde la izquierda', derecha: 'desde la derecha', centro: 'desde el centro' };
    const inp = (k, c, t) => `<input type="number" id="dz-pos-${k}-${c}" class="dz-in dz-pos" data-e="${k}" data-c="${c}" step="1" value="${cur[k][c]}" title="${esc(t)} · kit: ${kit[k][c]} px" aria-label="${NOM[k]}: ${c.toUpperCase()} en px, ${esc(t)}">`;
    return serie + ks.map(k => `<div class="dz-posr"><span class="dz-posn" title="${LADO[kit[k].ancla]} · desde ${kit[k].desde === 'abajo' ? 'abajo' : 'arriba'}">${NOM[k]}</span><label>X ${inp(k, 'x', LADO[kit[k].ancla])}</label><label>Y ${inp(k, 'y', 'desde ' + (kit[k].desde === 'abajo' ? 'abajo' : 'arriba'))}</label></div>`).join('')
      + (ks.length ? `<div class="dz-row"><button type="button" class="btn2" data-dz="posreset" ${posOf(d) ? '' : 'disabled'}>Volver a las del kit</button></div>` : '');
  }
  // where «Auto» aligned the text, after «Alineación» (D-177); the sections' titles go without a datum (D-197)
  const decTxt = (ov, dec) => !ov.alinear && dec && dec.alinear ? '· auto: ' + dec.alinear : '';
  function ponerDecision(root, ov, dec) {   // after each render: «Alineación · auto: …» and the veil's bar in «Auto»
    { const x = root.querySelector('.dz-dec[data-dec="alinear"]'); if (x) { const t = decTxt(ov, dec); if (x.textContent !== t) x.textContent = t; } }
    if (ov.velo == null && dec) { const rg = root.querySelector('.dz-velor'), o = root.querySelector('.dz-velov'); if (rg && document.activeElement !== rg) rg.value = +dec.velo || 0; if (o) o.textContent = Math.round((+dec.velo || 0) * 100) + ' %'; }
  }
  // what a control of the panel does (shared by the designer and the editor's «Diseño» layer, D-193): on the slide's data
  // (sl) or the post's (d: serie, pos). 'sl' / 'post' when it changed something, else null
  function accionDz(act, v, sl, d) {
    sl.ov = sl.ov || {};
    if (act === 'esc') { const n = Math.round(Math.max(ESC_MIN, Math.min(ESC_MAX, (sl.ov.escala || 1) + (+v) * ESC_STEP)) * 100) / 100; if (n === (sl.ov.escala || 1)) return null; if (n === 1) delete sl.ov.escala; else sl.ov.escala = n; return 'sl'; }
    if (act === 'lugar' || act === 'alinear') { if (v) sl.ov[act] = v; else delete sl.ov[act]; delete sl.ov.dx; delete sl.ov.dy; delete sl.ov.h; return 'sl'; }   // a new position starts from its own place
    if (act === 'color') { if (v) sl.ov.color = v; else delete sl.ov.color; return 'sl'; }
    if (act === 'veloauto') { if (sl.ov.velo == null) return null; delete sl.ov.velo; return 'sl'; }
    if (act === 'posauto') { const ks = ['lugar', 'alinear', 'dx', 'dy', 'h']; if (ks.every(k => sl.ov[k] == null)) return null; ks.forEach(k => delete sl.ov[k]); return 'sl'; }   // where the kit puts it
    if (act === 'colorauto') { if (sl.ov.color == null) return null; delete sl.ov.color; return 'sl'; }
    if (act === 'esc1') { if (sl.ov.escala == null) return null; delete sl.ov.escala; return 'sl'; }
    if (act === 'posreset') { if (!posOf(d)) return null; delete d.pos; return 'post'; }
    return null;
  }
  // a text with «<br>» (as Claude and the skills send it to cargar) is seen in its field with its line breaks, and what is typed
  // there is kept in the form it came in: with «<br>» if it had them, else with line breaks (Intro). The engine reads both alike,
  // so nothing that goes out changes (D-198)
  function campoDz(t, v) { v = str(v); t.dataset.br = /<br\s*\/?>/i.test(v) ? '1' : ''; const x = v.replace(/<br\s*\/?>/gi, '\n'); if (t.value !== x) t.value = x; }
  const deCampo = t => t.dataset.br === '1' ? t.value.replace(/\r?\n/g, '<br>') : t.value;
  function entradaDz(t, sl, d, raw) {   // a field of the panel being typed in or a bar being moved
    if (t.matches('[data-f]')) { sl[t.dataset.f] = t.dataset.f === 'contacto' && t.value === '' ? null : deCampo(t); return 'sl'; }
    if (t.matches('.dz-serin')) { d.serie = t.value; return 'post'; }
    if (t.matches('.dz-pos')) {                      // exact position of marca / número / pie (empty = the kit's)
      const k = t.dataset.e, c = t.dataset.c, kv = ENG().posiciones(raw)[k][c], v = t.value.trim() === '' ? null : Math.round(+t.value);
      const o = { ...((d.pos || {})[k] || {}) };
      if (v == null || !isFinite(v) || v === kv) delete o[c]; else o[c] = Math.max(-2000, Math.min(2000, v));
      d.pos = { ...(d.pos || {}) }; if (Object.keys(o).length) d.pos[k] = o; else delete d.pos[k];
      if (!Object.keys(d.pos).length) delete d.pos;
      return 'post';
    }
    if (t.matches('.dz-velor')) { sl.ov = sl.ov || {}; sl.ov.velo = Math.round(+t.value * 100) / 100; return 'sl'; }
    return null;
  }
  function edPanel(force) {
    const s = curSlot(), sl = s.design.slides[E.sel], p = E.el.querySelector('.dz-panel'), top = p.scrollTop;
    const secs = panelSecs(s, sl), ae = document.activeElement, key = ae && p.contains(ae) ? focusKey(ae) : null;
    const same = !force && E.pSlide === sl && E.pTipo === sl.tipo && E.pHtml && p.children.length === secs.length;
    if (!same) {
      p.innerHTML = secs.map(x => x[1]).join('');
      p.querySelectorAll('[data-f]').forEach(t => campoDz(t, sl[t.dataset.f]));   // by value: a leading line break survives; «<br>» as line breaks (D-198)
    } else {
      secs.forEach(([k, h], j) => {
        if (k === 'texto' || E.pHtml[k] === h) return;
        const tpl = document.createElement('div'); tpl.innerHTML = h; p.children[j].replaceWith(tpl.firstElementChild);
      });
      const ct = p.querySelector('#dz-f-cont'); if (ct) ct.placeholder = str((E.raw.final || {}).contacto);   // the kit's contact, in place
    }
    E.pSlide = sl; E.pTipo = sl.tipo; E.pHtml = Object.fromEntries(secs);
    p.scrollTop = top;
    if (key && !(ae && ae.isConnected)) refocus(p, key);
    edDecision();
  }
  // what «Auto» decided for the selected slide (after each render)
  function edDecision() {
    if (!E) return; const sl = D().slides[E.sel], ov = sl.ov || {}, r = E.last[E.sel], dec = r && r.decision;
    ponerDecision(E.el, ov, dec);   // «Alineación · auto: …» (D-177)
    const ul = E.el.querySelector('.dz-av'), src = effSrc(sl, E.fin);
    const off = avGet(curSlot(), E.sel, avKey(curSlot(), E.sel, E.rawHash, E.sz, E.fin));   // the ones estado()/aplicar() give
    const av = [...slideAvisos(sl, src), ...(src && M.files[src] ? (off ? off.avisos : r && r.avisos) || [] : [])];   // the same list as estado()
    const html = av.map(a => `<li>${esc(a)}</li>`).join('');
    if (ul.innerHTML !== html) { ul.innerHTML = html; fitCanvas(); }
  }

  // ---------- drawing (rAF; photo layer cached; only dibujar on edits) ----------
  function dirty(what) {
    if (!E) return;
    const n = D().slides.length;
    if (what === 'all') for (let i = 0; i < n; i++) E.need.add(i);
    else if (what === 'sel' || what == null) E.need.add(E.sel);
    else [].concat(what).forEach(i => { if (Number.isInteger(i) && i >= 0 && i < n) E.need.add(i); });
    if (!E.raf) E.raf = requestAnimationFrame(frame);
  }
  function dirtySrc(src) { const d = D(); d.slides.forEach((sl, i) => { if (effSrc(sl, E.fin) === src) E.need.add(i); }); if (!E.raf) E.raf = requestAnimationFrame(frame); }
  // Photos are decoded at the size the preview needs (the crop drawn at W×H, rounded up to a step of √2, never above the
  // original), two at a time, and only a few are kept: the drawn photo layers (capas, W×H) are what the redraws use, so a
  // carousel of 20 photos of 24–33 MP no longer holds gigabytes of bitmaps. «Aplicar» still decodes each photo whole.
  const BM_KEEP = 4;              // decoded photos kept besides the selected slide's and the ones still to draw
  const needScale = (r, W) => { const n = Math.min(1, W / Math.max(1, r.w)); return n >= 1 ? 1 : Math.min(1, Math.pow(Math.SQRT2, Math.ceil(Math.log(n) / Math.log(Math.SQRT2) - 1e-9))); };
  function dropBitmap(src) { if (!E || !src) return; const b = E.bm.get(src); if (b && b.bmp) b.bmp.close(); E.bm.delete(src); for (const k of [...E.capas.keys()]) if (k.startsWith(src + '|')) E.capas.delete(k); }
  // the decoded photo for src at scale ≥ s if there is one; else a blurrier one meanwhile (or null), and it is asked for
  function bitmapNow(src, s, urgent) {
    let ent = E.bm.get(src);
    if (!ent) { ent = { t: 0, s: 0, want: 0 }; E.bm.set(src, ent); }
    ent.t = ++E.tick;
    if (ent.err) return false;
    if (ent.bmp && ent.s >= s - 1e-6) return ent.bmp;
    if (ent.want < s - 1e-6 || urgent) {
      ent.want = Math.max(ent.want, s);
      E.q = E.q.filter(x => x !== src); if (urgent) E.q.unshift(src); else E.q.push(src);
      pump();
    }
    return ent.bmp || null;
  }
  function pump() {
    const e0 = E;
    while (E && E.dec < 2 && E.q.length) {
      const src = E.q.shift(), ent = E.bm.get(src), f = M.files[src];
      if (!ent || ent.busy || !f || (ent.bmp && ent.s >= ent.want - 1e-6)) continue;
      const s = ent.want, o = s >= 1 || f.w * s >= real(f).w ? { imageOrientation: 'from-image' }   // a working copy is never enlarged (lot 4)
        : { imageOrientation: 'from-image', resizeWidth: Math.max(1, Math.round(f.w * s)), resizeHeight: Math.max(1, Math.round(f.h * s)), resizeQuality: 'high' };
      ent.busy = true; E.dec++;
      I().getBlob(src).then(b => createImageBitmap(b, o))
        .then(b => {
          if (E !== e0 || E.bm.get(src) !== ent) { b.close(); return; }
          if (ent.bmp) ent.bmp.close();
          ent.bmp = b; ent.s = Math.min(1, s); ent.t = ++E.tick;   // the scale asked for (its pixel size is rounded: never compare that)
          trimBitmaps(); if (curSlot()) dirtySrc(src);
        })
        .catch(() => { if (E === e0 && E.bm.get(src) === ent && !ent.bmp) { ent.err = true; if (curSlot()) dirtySrc(src); } })
        .finally(() => {
          ent.busy = false; if (E !== e0) return;
          E.dec--;
          if (E.bm.get(src) === ent && !ent.err && ent.want > ent.s + 1e-6 && !E.q.includes(src)) E.q.push(src);
          pump();
        });
    }
  }
  // close the decoded photos nobody needs now (the selected slide's and the ones still to draw stay)
  function trimBitmaps() {
    if (!E || !curSlot()) return;
    const d = D(), keep = new Set([effSrc(d.slides[E.sel] || {}, E.fin)]);
    for (const i of E.need) if (d.slides[i]) keep.add(effSrc(d.slides[i], E.fin));
    const live = [...E.bm.entries()].filter(([, v]) => v.bmp);
    let n = live.length;
    for (const [k, v] of live.filter(([k, v]) => !v.busy && !keep.has(k)).sort((a, b) => a[1].t - b[1].t)) {
      if (n <= BM_KEEP) break;
      v.bmp.close(); E.bm.delete(k); n--;
    }
  }
  let PH = null;
  function placeholder() { if (!PH) { PH = document.createElement('canvas'); PH.width = 540; PH.height = 540; const x = PH.getContext('2d'); x.fillStyle = '#b9b4ab'; x.fillRect(0, 0, 540, 540); } return PH; }
  // draws slide i into ctx; null = its photo is still loading
  function drawSlide(i, ctx) {
    const s = curSlot(), d = s.design, sl = d.slides[i], src = effSrc(sl, E.fin), { W, H } = E.sz;
    let capa = null, key;
    if (src && M.files[src]) {
      const f = M.files[src], r = rectOf(src, W, H), sn = needScale(r, W);
      key = [src, W, H, r.x.toFixed(1), r.y.toFixed(1), r.w.toFixed(1), r.h.toFixed(1)].join('|');
      capa = E.capas.get(key);
      const bmp = !capa || capa.s < sn - 1e-6 || i === E.sel ? bitmapNow(src, sn, i === E.sel) : null;   // the selected slide's photo stays at hand (pan, zoom)
      if (bmp === false) { capa = null; key = null; }
      else if (bmp && (!capa || capa.s < Math.min(sn, E.bm.get(src).s) - 1e-6)) {        // first layer, or a sharper one
        const k = bmp.width / f.w;
        capa = ENG().capaFoto(bmp, { x: r.x * k, y: r.y * k, w: r.w * k, h: r.h * k }, W, H);
        capa.s = E.bm.get(src).s; capa.origen = { w: r.w, h: r.h, bw: f.w, bh: f.h };   // the original's own pixels, whatever the decoded size: it is brought when it is applied (D-1098)
      }
      else if (!capa) return null;
    }
    if (!key) { key = ['-', W, H].join('|'); capa = E.capas.get(key); if (!capa) { const ph = placeholder(); capa = ENG().capaFoto(ph, { x: 0, y: 0, w: ph.width, h: ph.height }, W, H); capa.s = 1; } }
    E.capas.delete(key); E.capas.set(key, capa);
    while (E.capas.size > d.slides.length + 3) E.capas.delete(E.capas.keys().next().value);
    if (ctx.canvas.width !== W || ctx.canvas.height !== H) { ctx.canvas.width = W; ctx.canvas.height = H; }
    const opts = { W, H, factor: E.sz.factor, pagina: pageOf(s, i), serie: str(d.serie), pos: posOf(d) };
    const slide = slideAt(sl, E.sz);
    let res = ENG().dibujar(ctx, E.kit, capa, slide, opts);
    const adj = clampOv(sl, slide.ov, res, E.sz);
    if (adj) res = ENG().dibujar(ctx, E.kit, capa, { ...slide, ov: adj }, opts);
    res.ov = adj || slide.ov;          // where the block is drawn: a drag starts from there
    E.last[i] = res;
    return res;
  }
  // the warnings listed are the ones «Aplicar» will give: once the edit settles, the selected slide is checked with its
  // photo at full size (the preview draws a reduced copy, whose contrast can differ by hundredths)
  async function checkAvisos() {
    if (!E) return; const e0 = E, s = curSlot(); if (!s) return;
    const i = E.sel, sl = s.design.slides[i], src = effSrc(sl, E.fin);
    if (!src || !M.files[src] || avGet(s, i, avKey(s, i, E.rawHash, E.sz, E.fin))) return;
    try { await renderFull(s, i, E.kit, E.fin, E.sz, E.rawHash, true); } catch (e) { return; }
    if (E === e0 && curSlot() === s && E.sel === i) edDecision();
  }
  function toThumb(i, from) { const sl = D().slides[i], c = thumbOf(sl), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(from, 0, 0, c.width, c.height); }
  function frame() {
    if (!E) return;
    E.raf = 0;
    if (!curSlot()) { cerrar(); return; }
    const n = D().slides.length;
    for (const i of [...E.need]) if (!(Number.isInteger(i) && i >= 0 && i < n)) E.need.delete(i);
    let more = false;
    try {
      if (E.need.has(E.sel) && drawSlide(E.sel, E.ctx)) { E.need.delete(E.sel); toThumb(E.sel, E.cv); edDecision(); clearTimeout(E.avT); E.avT = setTimeout(checkAvisos, 600); }
      for (const j of [...E.need]) {                    // one other thumbnail per frame (the first whose photo is ready)
        if (j === E.sel || !drawSlide(j, E.offCtx)) continue;
        E.need.delete(j); toThumb(j, E.off); more = [...E.need].some(k => k !== E.sel); break;
      }
    } catch (e) { console.warn('diseño:', e); }
    trimBitmaps();
    if (more && !E.raf) E.raf = requestAnimationFrame(frame);
  }
  function fitCanvas() {
    if (!E) return;
    const mid = E.el.querySelector('.dz-mid'), foot = E.el.querySelector('.dz-foot');
    const aw = Math.max(120, mid.clientWidth - 32), ah = Math.max(120, mid.clientHeight - 32 - (foot ? foot.offsetHeight + 10 : 0));
    const k = Math.min(aw / E.sz.W, ah / E.sz.H);
    E.cv.style.width = Math.round(E.sz.W * k) + 'px'; E.cv.style.height = Math.round(E.sz.H * k) + 'px';
  }

  // ---------- editing ----------
  function touch(all) {         // the design changed: saved (debounced) through the mesa, header updated, a step of ⌘Z
    const s = curSlot(); if (!s) return;
    s.design.at = nowISO(); remember(s);
    clearTimeout(E.saveT); E.saveT = setTimeout(() => { if (E) E.saveT = 0; I().save(); }, 300);
    edHead();
    registrar();
    if (all) dirty('all');
  }

  // ---------- history of the editor and leaving it (B6) ----------
  // ⌘Z / ⇧⌘Z undo and redo the editor's actions (inside a text field they undo its text, as always). A state is the
  // post's design, photos and format, the tray and the reframes of the photos in play; bursts on one thing (typing in
  // one field, one slider, one photo's zoom) within 2 s are one step. Undoing never loses a photo: one in play that the
  // restored state doesn't hold goes back to the tray.
  const enJuego = (s, fin) => [...new Set([...srcsOf(s), ...rawPhotos(s), ...(fin ? [fin] : [])])];
  function instantanea(s, fin) {
    const S = I().S, keys = enJuego(s, fin), crops = {};
    for (const f of keys) if (S.crops && S.crops[f]) crops[f] = { ...S.crops[f] };
    return { design: s.design ? clone(s.design) : null, photos: s.photos.slice(), fmt: s.fmt || null, tray: S.tray.slice(), keys, crops };
  }
  const firma = st => JSON.stringify(st, (k, v) => (k === 'at' || k === 'outAt' || k === 'known' || k === 'keys') ? undefined : v);
  function etiqueta(a, b) {     // what changed a → b when it is one thing (to merge a burst): null otherwise
    const J = x => JSON.stringify(x, (k, v) => (k === 'at' || k === 'known') ? undefined : v);
    if (J(a.photos) !== J(b.photos) || J(a.tray) !== J(b.tray) || a.fmt !== b.fmt || !a.design || !b.design) return null;
    const da = a.design, db = b.design; if (da.slides.length !== db.slides.length || da.fmt !== db.fmt) return null;
    const ck = [...new Set([...Object.keys(a.crops), ...Object.keys(b.crops)])].filter(f => J(a.crops[f]) !== J(b.crops[f]));
    const ds = da.slides.map((x, i) => (J(x) !== J(db.slides[i]) ? i : -1)).filter(i => i >= 0);
    const resto = d => J({ ...d, slides: null, serie: null, pos: null });
    if (resto(da) !== resto(db)) return null;
    const top = [da.serie !== db.serie ? 'serie' : null, J(da.pos) !== J(db.pos) ? 'pos' : null].filter(Boolean);
    if (ck.length) return !ds.length && !top.length && ck.length === 1 ? 'crop:' + ck[0] : null;
    if (top.length) return !ds.length && top.length === 1 ? top[0] : null;
    if (ds.length !== 1) return null;
    const x = da.slides[ds[0]], y = db.slides[ds[0]], ks = [...new Set([...Object.keys(x), ...Object.keys(y)])].filter(k => J(x[k]) !== J(y[k]));
    if (ks.length !== 1) return null;
    if (ks[0] !== 'ov') return 'f:' + ds[0] + ':' + ks[0];
    const ok = [...new Set([...Object.keys(x.ov || {}), ...Object.keys(y.ov || {})])].filter(k => J((x.ov || {})[k]) !== J((y.ov || {})[k]));
    return ok.length === 1 ? 'ov:' + ds[0] + ':' + ok[0] : null;
  }
  function registrar() {
    if (!E || !E.hist) return; const s = curSlot(); if (!s) return;
    const st = instantanea(s, E.fin), j = firma(st), H = E.hist;
    if (j === H.curJ) return;
    if (st.tray.some(f => !H.cur.tray.includes(f)) && firma({ ...st, tray: st.tray.filter(f => H.cur.tray.includes(f)) }) === H.curJ) { H.cur = st; H.curJ = j; H.tag = null; return; }   // photos only added to the tray: nothing to undo
    H.k = (H.k || 0) + 1;         // a step pushed or a burst grown (a double click knows whether it touched the history)
    const now = Date.now(), tag = etiqueta(H.cur, st);
    if (!(tag && tag === H.tag && now - H.t < 2000)) { H.undo.push(H.cur); if (H.undo.length > 100) H.undo.shift(); H.redo = []; }
    H.cur = st; H.curJ = j; H.tag = tag; H.t = now;
  }
  function restaurar(st) {
    const S = I().S, s = S.slots.find(x => x.id === E.slotId); if (!s) return;
    const had = new Set([...enJuego(s, E.fin), ...S.tray]);
    if (st.design) s.design = clone(st.design); else delete s.design;
    s.photos = st.photos.filter(f => M.files[f]);
    if (st.fmt) s.fmt = st.fmt; else delete s.fmt;
    S.tray = st.tray.filter(f => M.files[f]);
    S.crops = S.crops || {};
    for (const f of new Set([...st.keys, ...had])) { if (st.crops[f]) S.crops[f] = { ...st.crops[f] }; else if (st.keys.includes(f)) delete S.crops[f]; }
    const refs = I().refsOf(S), lost = [...had].filter(f => M.files[f] && !M.files[f].design && !String(f).startsWith('kit-') && !refs.has(f));
    if (lost.length) S.tray.unshift(...lost);
    if (E.saveT) { clearTimeout(E.saveT); E.saveT = 0; }
    I().save(); I().renderTray();
  }
  function deshacer(back) {
    if (!E || !E.hist || E.busy) return;
    if (E.drag) endDrag();
    registrar();
    const H = E.hist, from = back ? H.undo : H.redo, to = back ? H.redo : H.undo;
    if (!from.length) { I().toast(back ? 'Nada que deshacer en el diseño.' : 'Nada que rehacer en el diseño.', { ms: 1800 }); return; }
    to.push(H.cur);
    restaurar(from.pop());
    const s = curSlot(); if (!s) { cerrar(); return; }
    H.cur = instantanea(s, E.fin); H.curJ = firma(H.cur); H.tag = null;
    E.sz = sizeOf(E.kit, s.design, E.fin); edAll();
  }
  // leaving with changes not applied to the post: Guardar (= «Aplicar a la casilla») / No guardar (all as it was before
  // opening); without changes since it opened, or with the post up to date, it just closes
  function hayCambios() { const s = curSlot(); return !!(E && E.hist && s && firma(instantanea(s, E.fin)) !== E.abiertoJ && estadoDe(s) !== 'ok'); }
  function pedirCerrar() {
    if (!E) return;
    if (E.drag) endDrag();
    if (!hayCambios()) { cerrar(); return; }
    if (E.el.querySelector('.dz-ask')) return;
    const o = document.createElement('div'); o.className = 'dz-ask';
    o.innerHTML = '<div class="card dlg" role="alertdialog" aria-modal="true" aria-labelledby="dz-ask-t"><h3 id="dz-ask-t">Hay cambios sin aplicar</h3><p>¿Los guardas en la casilla antes de salir?</p><div class="form"><div class="row"><button type="button" class="btn2" data-dz="noguardar">No guardar</button><button type="button" class="btn" data-dz="guardar">Guardar</button></div></div></div>';
    E.el.append(o); E.ask = o;
    o.querySelector('[data-dz="guardar"]').focus({ preventScroll: true });
  }
  function cerrarPregunta() { if (E && E.ask) { E.ask.remove(); E.ask = null; } }
  // a drag in progress ends where it is (Escape, ↑/↓, closing, leaving the page): what is seen is what is saved
  // rule-of-thirds lines over the preview: only while the photo is being reframed (panning, and a moment after zoom or «Centrar»)
  function tercios(on) { const w = E && E.el.querySelector('.dz-cvw'); if (w) w.classList.toggle('reframe', !!on); }
  function flashTercios() {
    if (!E) return;
    tercios(true); clearTimeout(E.tercT);
    E.tercT = setTimeout(() => { if (E && !(E.drag && E.drag.mode === 'pan')) tercios(false); }, 1000);
  }
  function endDrag() {
    if (!E || !E.drag) return;
    if (E.drag.mode === 'pan') tercios(false);
    E.drag = null; E.cv.style.cursor = '';
    if (curSlot()) { touch(); edPanel(); }
  }
  function select(i) {
    if (E.drag) endDrag();
    const n = D().slides.length; i = Math.max(0, Math.min(n - 1, i));
    if (i === E.sel) return;
    E.sel = i; E.pickFinal = false;
    E.el.querySelectorAll('.dz-it').forEach((it, k) => it.classList.toggle('on', k === i));
    edPanel(); dirty('sel');
    const it = E.el.querySelectorAll('.dz-it')[i]; if (it && it.scrollIntoView) it.scrollIntoView({ block: 'nearest' });
  }
  function resizeIfNeeded() {   // a horizontal carousel follows its first photo
    const sz = sizeOf(E.kit, D(), E.fin);
    if (sz.W !== E.sz.W || sz.H !== E.sz.H) { E.sz = sz; edAll(); return true; }
    E.sz = sz; return false;
  }
  function setSrc(i, f) {
    const s = curSlot(), S = I().S, d = s.design, sl = d.slides[i], old = sl.src;
    if (old === f) return;
    const before = s.photos.slice(), fromTray = S.tray.includes(f);
    sl.src = f;
    if (fromTray) S.tray = S.tray.filter(x => x !== f);
    const { back } = release(s, [old]);                   // the replaced photo leaves the post when no slide uses it
    I().renderTray();
    touch();
    if (!resizeIfNeeded()) { edPanel(); dirty([i]); }
    if (!back.length) return;
    const after = s.photos.slice();
    I().toast('La foto anterior vuelve a la bandeja.', { action: 'Deshacer', ms: 6000, onAction: () => {
      // only while nothing else changed: the slide is still there with that photo (an old «Deshacer» never loses a photo)
      if (curSlot() !== s || I().S !== S || s.design !== d || !d.slides.includes(sl) || sl.src !== f || !I().same(s.photos, after) || !back.every(x => S.tray.includes(x))) { I().toast('No se puede deshacer: el diseño ha cambiado.'); return; }
      sl.src = old; S.tray = S.tray.filter(x => !back.includes(x)); if (fromTray && !S.tray.includes(f)) S.tray.unshift(f); s.photos = before;
      rescue([f, old]); I().renderTray(); touch();
      if (!resizeIfNeeded()) { edPanel(); dirty([d.slides.indexOf(sl)]); }
    } });
  }
  function recorte(src, patch, sz) {   // the mesa's reframe of that photo (S.crops), clamped for a design's canvas sz
    const S = I().S, f = M.files[src]; if (!f) return;
    const st = I().baseCrop(src, S);
    const next = { fmt: st.fmt, cx: patch.cx ?? st.cx, cy: patch.cy ?? st.cy, z: Math.max(1, Math.min(3, patch.z ?? st.z ?? 1)) };
    const r = I().rectFor(f.w, f.h, sz.W / sz.H, next);
    next.cx = +((r.x + r.w / 2) / f.w).toFixed(4); next.cy = +((r.y + r.h / 2) / f.h).toFixed(4);
    S.crops = S.crops || {}; S.crops[src] = next;
  }
  function setCropFor(src, patch) { recorte(src, patch, E.sz); dirtySrc(src); }
  // the order the slides had, removed ones included (in their places): «Deshacer» puts a slide back where it was even
  // after other removals and their undos, in any order
  function refOrder() { const d = D(); if (!E.ref || E.refD !== d) { E.ref = d.slides.slice(); E.refD = d; } return E.ref; }
  function moveSlide(i, dir) {
    const d = D(), j = i + dir; if (j < 0 || j >= d.slides.length) return;
    if (d.slides[i].tipo === 'final' || d.slides[j].tipo === 'final') { I().toast(FINAL_VA, { key: 'dz-final' }); return; }   // the final stays the last (D-128)
    [d.slides[i], d.slides[j]] = [d.slides[j], d.slides[i]];
    { const r = refOrder(), cur = d.slides.filter(x => r.includes(x)); let n = 0; E.ref = r.map(x => d.slides.includes(x) ? cur[n++] : x); }
    if (E.sel === i) E.sel = j; else if (E.sel === j) E.sel = i;
    const btn = dir < 0 ? 'up' : 'down', canAgain = dir < 0 ? j > 0 : j < d.slides.length - 1;   // the focus follows the slide
    touch(); if (!resizeIfNeeded()) { edList(`[data-dz="${canAgain ? btn : dir < 0 ? 'down' : 'up'}"][data-i="${j}"]`); edPanel(); edHead(); dirty('all'); }
  }
  function addSlide() {          // a new ficha after the selected slide (before it when it is the final)
    const d = D(); if (d.slides.length >= MAX_SLIDES) { I().toast(MAX_MSG); return; }
    const k = d.slides[E.sel].tipo === 'final' ? E.sel : E.sel + 1, r = refOrder(), nw = blankSlide('ficha', null), before = d.slides[k];
    d.slides.splice(k, 0, nw);
    r.splice(before ? r.indexOf(before) : r.length, 0, nw);
    E.sel = k;
    touch(); edList(d.slides.length >= MAX_SLIDES ? `.dz-it[data-i="${k}"]` : '[data-dz="add"]'); edPanel(); edHead(); dirty('all');
  }
  let DELN = 0;                  // each removal its own toast (two alike never merge: each keeps its «Deshacer»)
  function delSlide(i) {
    const s = curSlot(), d = s.design; if (d.slides.length < 2) return;
    const prevSl = d.slides[i - 1] || null, nextSl = d.slides[i + 1] || null;
    refOrder();
    const before = s.photos.slice(), [gone] = d.slides.splice(i, 1), srcAt = gone.src;
    if (E.sel >= d.slides.length) E.sel = d.slides.length - 1; else if (E.sel > i) E.sel--;
    const { back, gone: left } = release(s, [gone.src]), after = s.photos.slice(), m = d.slides.length;
    touch(); if (!resizeIfNeeded()) { edList(m > 1 ? `[data-dz="del"][data-i="${Math.min(i, m - 1)}"]` : `.dz-it[data-i="0"]`); edPanel(); edHead(); dirty('all'); }
    const slotId = s.id, B = I().S;
    const t0 = str(gone.titulo).trim().split('\n')[0], tt = t0 ? ` («${t0.length > 28 ? t0.slice(0, 27) + '…' : t0}»)` : '';
    I().toast(`Diapositiva ${i + 1}${tt} quitada${back.length ? '; su foto vuelve a la bandeja' : ''}.`, { key: 'dz-del-' + (++DELN), action: 'Deshacer', ms: 6000, onAction: () => {
      const s2 = curSlot();
      if (!s2 || s2.id !== slotId || I().S !== B || s2.design !== d || d.slides.includes(gone) || gone.src !== srcAt || d.slides.length >= MAX_SLIDES) { I().toast('No se puede deshacer: el diseño ha cambiado.'); return; }
      if (back.length) { B.tray = B.tray.filter(x => !back.includes(x)); I().renderTray(); }
      if (I().same(s2.photos, after)) s2.photos = before;
      else left.forEach(f => { if (!s2.photos.includes(f)) s2.photos.splice(Math.min(Math.max(0, before.indexOf(f)), s2.photos.length), 0, f); });
      const r = E.refD === d ? E.ref : null, at = r ? r.indexOf(gone) : -1;   // before the first slide that followed it, else after the last that preceded it
      let k = -1;
      if (at >= 0) { for (const y of r.slice(at + 1)) { const q = d.slides.indexOf(y); if (q >= 0) { k = q; break; } } if (k < 0) for (const y of r.slice(0, at).reverse()) { const q = d.slides.indexOf(y); if (q >= 0) { k = q + 1; break; } } }
      if (k < 0) { const pi = prevSl ? d.slides.indexOf(prevSl) : -1, ni = nextSl ? d.slides.indexOf(nextSl) : -1; k = pi >= 0 ? pi + 1 : ni >= 0 ? ni : Math.min(i, d.slides.length); }
      { const fi = d.slides.findIndex(x => x.tipo === 'final'); if (gone.tipo === 'final') k = d.slides.length; else if (fi >= 0 && k > fi) k = fi; }   // the final goes back the last, and nothing after it (D-128)
      d.slides.splice(k, 0, gone); E.sel = k;
      rescue([...back, srcAt]);
      touch(); if (!resizeIfNeeded()) { edList(); edPanel(); edHead(); dirty('all'); }
    } });
  }

  function appliedMsg(r) {
    const n = r.archivos.length, k = r.avisos.length;
    return `Diseño aplicado: ${n === 1 ? 'la portada está' : `las ${n} imágenes están`} en la casilla.`
      + (k ? ` ${k === 1 ? 'Un aviso' : `${k} avisos`}: «${r.avisos[0]}»${k > 1 ? ' (todos, en la publicación)' : ''}.` : '') + (r.notas ? ' ' + r.notas.join(' ') : '');
  }
  async function edAplicar(btn) {
    if (!E || E.busy) return;
    const e0 = E;
    if (E.drag) endDrag();
    E.busy = true; btn.disabled = true; btn.textContent = 'Aplicando…';
    if (E.saveT) { clearTimeout(E.saveT); E.saveT = 0; I().save(); }
    let changedKit = false;
    try { const { raw } = await rawKit(E.cid, true); changedKit = E === e0 && kitHash(raw) !== E.rawHash; } catch (e) { /* aplicar() reports it */ }
    if (changedKit) {        // the kit file changed since the preview: show it first, never apply what Kevin has not seen
      btn.disabled = false; btn.textContent = 'Aplicar a la casilla';
      await edKitChanged(true);
      if (E === e0) E.busy = false;
      I().toast('El kit ha cambiado: revisa la vista previa y vuelve a aplicar.', { ms: 9000 });
      return;
    }
    let r = null, err = null;
    try { r = await aplicar(e0.slotId); } catch (e) { err = e; }
    btn.disabled = false; btn.textContent = 'Aplicar a la casilla';
    const msg = err ? (err instanceof DzError ? err.message : 'No se pudo aplicar el diseño: ' + String((err && err.message) || err)) : appliedMsg(r);
    if (err && !(err instanceof DzError)) console.warn('diseño:', err);
    if (E !== e0) { I().toast(msg, { ms: 9000 }); return; }   // closed meanwhile: aplicar() already refreshed the post view
    E.busy = false;
    if (err) { I().toast(msg); if (err.slide != null && curSlot()) select(err.slide); return; }
    cerrar();
    I().toast(msg, { ms: r.avisos.length ? 9000 : 4200 });
  }

  // One step of ⌘Z with the click before it (it already moved the bar); none if nothing changed in the end. «Zoom»: centred at
  // 1× (a photo with no reframe saved before stays without one: the same thing). The veil: «Auto», what the engine decides with
  // the kit («· auto: N %» says it). The text's size: 100 %, the kit's.
  const firmaSin = st => JSON.stringify(st, (k, v) => (k === 'at' || k === 'outAt' || k === 'known' || k === 'keys') ? undefined : k === 'ov' && v && typeof v === 'object' && !Object.keys(v).length ? undefined : v);
  function volver(k) {
    const a = document.activeElement; if (a && a.matches && a.matches('.dz-zoomr, .dz-velor')) a.blur();
    volverYa(k);
    // the bars show the value they have now, also when it was already there and the click before had moved the bar
    const s = curSlot(), sl = s && s.design.slides[E.sel]; if (!sl) return;
    const zr = E.el.querySelector('.dz-zoomr'), src = effSrc(sl, E.fin); if (zr && src && M.files[src]) zr.value = I().baseCrop(src, I().S).z || 1;
    const vr = E.el.querySelector('.dz-velor'), vo = E.el.querySelector('.dz-velov'); if (vr && sl.ov && sl.ov.velo != null) { vr.value = sl.ov.velo; if (vo) vo.textContent = Math.round(sl.ov.velo * 100) + ' %'; }
    edDecision();
  }
  function volverYa(k) {
    const s = curSlot(), sl = s && s.design.slides[E.sel], H = E.hist; if (!sl || !H) return;
    if (E.drag) endDrag();
    registrar();
    const k0 = H.k, n0 = H.undo.length, r0 = H.redo;
    sl.ov = sl.ov || {};
    if (k === 'veloauto' || k === 'esc1' || k === 'posauto' || k === 'colorauto') { if (!accionDz(k, null, sl, D())) return; touch(); edPanel(); dirty('sel'); }
    else if (k === 'centrar') {
      const src = effSrc(sl, E.fin); if (!src || !M.files[src]) return;
      const ant = H.tag === 'crop:' + src && Date.now() - H.t < 2000 && H.undo.length ? H.undo[H.undo.length - 1] : H.cur;   // before the click that moved the bar
      flashTercios(); setCropFor(src, { cx: 0.5, cy: 0.5, z: 1 });
      if (ant && !(ant.crops && ant.crops[src]) && I().S.crops) delete I().S.crops[src];
      touch(); edPanel();
    } else return;
    if (H.k !== k0 && H.undo.length && firmaSin(H.undo[H.undo.length - 1]) === firmaSin(H.cur)) { H.undo.pop(); if (H.undo.length === n0) H.redo = r0; }
    H.tag = null;
  }
  function wireEditor(el) {
    // the mesa's own handlers (on its root) never see what happens in the editor
    ['click', 'input', 'change', 'pointerdown', 'dblclick', 'dragstart', 'wheel'].forEach(t => el.addEventListener(t, e => e.stopPropagation()));
    el.addEventListener('click', e => {
      if (E && !curSlot()) { cerrar(); return; }
      if (e.target.classList && e.target.classList.contains('dz-ask')) { cerrarPregunta(); return; }   // outside the question: keep editing
      const ah = e.target.closest('.dz-acc-h'); if (ah && E) { clicTitulo(e, ah); return; }   // a section's title (D-177, D-197, D-200)
      const a = e.target.closest('[data-dz]'); if (!a || !E || a.disabled) return;
      if (E.drag) endDrag();
      const act = a.dataset.dz, s = curSlot(), d = s.design, i = E.sel, sl = d.slides[i];
      sl.ov = sl.ov || {};
      if (act === 'cerrar') pedirCerrar();
      else if (act === 'guardar') { cerrarPregunta(); const b = el.querySelector('[data-dz="aplicar"]'); if (b) edAplicar(b); }
      else if (act === 'noguardar') { cerrarPregunta(); restaurar(E.entrada); cerrar(); }
      else if (act === 'aplicar') edAplicar(a);
      else if (act === 'sel') { if (!e.target.closest('.dz-mv')) select(+a.dataset.i); }
      else if (act === 'up' || act === 'down') moveSlide(+a.dataset.i, act === 'up' ? -1 : 1);
      else if (act === 'del') delSlide(+a.dataset.i);
      else if (act === 'add') addSlide();
      else if (act === 'fmt') {
        if (d.fmt !== a.dataset.v && FMTS[a.dataset.v]) { stampOffsets(d, E.sz.H); d.fmt = a.dataset.v; syncFmt(s); touch(); E.sz = sizeOf(E.kit, d, E.fin); edAll(); }
      }
      else if (act === 'tipo') {
        const v = a.dataset.v; if (v === sl.tipo) return;
        sl.tipo = v;
        touch(); E.pickFinal = false;
        if (!resizeIfNeeded()) { edList(); edPanel(); dirty('sel'); }
      }
      else if (act === 'src') setSrc(i, a.dataset.f);
      else if (act === 'centrar') { const src = effSrc(sl, E.fin); if (src) { flashTercios(); setCropFor(src, { cx: 0.5, cy: 0.5, z: 1 }); touch(); edPanel(); } }
      else if (act === 'otrafinal') { E.pickFinal = !E.pickFinal; edPanel(); }
      else if (act === 'setfinal') { const f = a.dataset.f; M.diseno.fijarFinal(E.cid, f).then(r => { if (r && r.error) I().toast(r.error); else I().toast('Foto final del cliente cambiada: se usa en todos sus carruseles.'); }); }
      else if (act === 'pickfile') { const inp = el.querySelector('.dz-file'); if (inp) inp.click(); }
      else if (act === 'addfotos') { const inp = el.querySelector('.dz-addin'); if (inp) inp.click(); }
      else if (['esc', 'lugar', 'alinear', 'color', 'posreset', 'veloauto'].includes(act)) {   // shared with the editor's «Diseño» layer (D-193)
        const r = accionDz(act, a.dataset.v, sl, d);
        if (act === 'esc' && !r) { touch(); edPanel(); dirty('sel'); }   // at its limit: as before, a step all the same
        else if (r === 'post') { touch(true); edPanel(); }
        else if (r) { touch(); edPanel(); dirty('sel'); }
      }
      else if (act === 'mascolores') { E.masCol = !E.masCol; edPanel(); }
      else if (act === 'reset') {                            // everything back to automatic, the photo's reframe included
        sl.ov = {};
        const src = effSrc(sl, E.fin); if (hasCrop(src)) { delete I().S.crops[src]; dirtySrc(src); }
        touch(); edPanel(); dirty('sel');
      }
    });
    // a double click on «Zoom», on the veil's bar or on «100 %» puts it back (what «Centrar» and «Auto» did; the kit's size)
    el.addEventListener('dblclick', e => { const b = e.target.closest && e.target.closest('.dz-dbl'); if (b && E && curSlot() && !E.busy && !E.ask) volver(b.dataset.dbl); });
    el.addEventListener('mousedown', e => { if (e.detail > 1 && e.target.closest && e.target.closest('.dz-dbl') && e.target.tagName !== 'INPUT') e.preventDefault(); });   // its words and figures never get selected
    el.addEventListener('input', e => {
      if (!E || !curSlot()) return;
      const t = e.target, d = D(), sl = d.slides[E.sel];
      if (t.matches('[data-f]')) { entradaDz(t, sl, d, E.raw); touch(); dirty('sel'); }   // shared with the editor's «Diseño» layer (D-193)
      else if (t.matches('.dz-serin')) { entradaDz(t, sl, d, E.raw); touch(true); }
      else if (t.matches('.dz-pos')) {                      // exact position of marca / número / pie (empty = the kit's)
        entradaDz(t, sl, d, E.raw);
        touch(true); const rs = el.querySelector('[data-dz="posreset"]'); if (rs) rs.disabled = !posOf(d);
        if (E.pHtml) E.pHtml.etiquetas = etiquetasSec(curSlot());   // what the field shows now (a later redraw of the section compares with it)
      }
      else if (t.matches('.dz-zoomr')) { const src = effSrc(sl, E.fin); if (src) { flashTercios(); setCropFor(src, { z: +t.value }); touch(); const rs = el.querySelector('[data-dz="reset"]'); if (rs) rs.disabled = false; } }
      else if (t.matches('.dz-velor')) {
        entradaDz(t, sl, d, E.raw);
        const o = el.querySelector('.dz-velov'); if (o) o.textContent = Math.round(sl.ov.velo * 100) + ' %';
        const rs = el.querySelector('[data-dz="reset"]'); if (rs) rs.disabled = false;
        touch(); dirty('sel');
      }
    });
    el.addEventListener('change', e => {
      const t = e.target;
      if (t.matches('.dz-file')) { const f = t.files && t.files[0]; t.value = ''; if (f && E) setFinalFile(f); }
      else if (t.matches('.dz-addin')) { const fl = [...(t.files || [])]; t.value = ''; if (fl.length && E) addFotos(fl, null); }
    });
    // photos from the computer (B5): on the final photo's box, the client's final photo; on a slide or the preview, that
    // slide's photo (the others go to the tray); on «Foto», to the tray
    const dropZona = t => {
      if (!t || !t.closest || !E) return null;
      const z = t.closest('.dz-drop'); if (z) return { el: z, final: true };
      const it = t.closest('.dz-it[data-i]'); if (it) return { el: it, i: +it.dataset.i };
      if (t.closest('.dz-mid')) return { el: el.querySelector('.dz-cvw'), i: E.sel };
      const fo = t.closest('.dz-sec[data-sec="foto"]'); if (fo) return { el: fo, tray: true };
      return null;
    };
    const quitarOver = keep => el.querySelectorAll('.over').forEach(x => { if (x !== keep) x.classList.remove('over'); });
    el.addEventListener('dragover', e => {
      if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
      e.preventDefault(); e.stopPropagation();
      const z = dropZona(e.target); quitarOver(z && z.el);
      if (z && z.el) { z.el.classList.add('over'); e.dataTransfer.dropEffect = 'copy'; } else e.dataTransfer.dropEffect = 'none';
    });
    el.addEventListener('dragleave', e => { if (!e.relatedTarget || !el.contains(e.relatedTarget)) quitarOver(null); });
    el.addEventListener('drop', e => {
      if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
      e.preventDefault(); e.stopPropagation(); quitarOver(null);
      const z = dropZona(e.target), files = [...(e.dataTransfer.files || [])];
      if (!files.length) return;
      if (!z) { I().toast('Suelta las fotos sobre una diapositiva, la vista previa o «Foto».'); return; }
      if (z.final) { setFinalFile(files[0]); return; }
      addFotos(files, z.tray ? null : z.i);
    });
    // preview: drag the text block to move it, the photo to reframe it
    const cv = el.querySelector('.dz-cv');
    const at = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * E.sz.W / r.width, y: (e.clientY - r.top) * E.sz.H / r.height, k: E.sz.W / r.width }; };
    const inBlock = p => { const r = E.last[E.sel], b = r && r.bloque, pad = 18; return !!b && p.x >= b.x - pad && p.x <= b.x + b.w + pad && p.y >= b.y - pad && p.y <= b.y + b.h + pad; };
    const canPan = src => { if (!src || !M.files[src]) return false; const f = M.files[src], r = rectOf(src, E.sz.W, E.sz.H); return r.w < f.w - 1 || r.h < f.h - 1; };
    cv.addEventListener('pointermove', e => {
      if (!E || E.drag || !curSlot()) return;
      const src = effSrc(D().slides[E.sel], E.fin);
      cv.style.cursor = inBlock(at(e)) ? 'move' : canPan(src) ? 'grab' : 'default';
    });
    cv.addEventListener('pointerdown', e => {
      if (!E || e.button !== 0) return;
      if (!curSlot()) { cerrar(); return; }
      const p0 = at(e), sl = D().slides[E.sel], src = effSrc(sl, E.fin);
      let g;
      if (inBlock(p0)) { sl.ov = sl.ov || {}; const L = E.last[E.sel], b = L.bloque, dx = (L.ov && L.ov.dx) || 0, dy = (L.ov && L.ov.dy) || 0; g = { mode: 'text', sl, dx, dy, bx: b.x - dx, by: b.y - dy, bw: b.w, bh: b.h }; }
      else if (src && M.files[src]) { const f = M.files[src], r0 = rectOf(src, E.sz.W, E.sz.H); g = { mode: 'pan', sl, src, cx: (r0.x + r0.w / 2) / f.w, cy: (r0.y + r0.h / 2) / f.h, fw: r0.w / f.w, fh: r0.h / f.h }; }
      else return;
      e.preventDefault();
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* */ }
      E.drag = g; cv.style.cursor = g.mode === 'text' ? 'move' : 'grabbing';
      if (g.mode === 'pan') { clearTimeout(E.tercT); tercios(true); }
      const mv = ev => {
        if (!E || E.drag !== g) return;
        const p = at(ev);
        if (g.mode === 'text') {
          const v = sl.ov; v.dx = Math.round(lim(g.dx + p.x - p0.x, g.bx, g.bw, E.sz.W)); v.dy = Math.round(lim(g.dy + p.y - p0.y, g.by, g.bh, E.sz.H)); v.h = E.sz.H;
          if (!v.dx) delete v.dx; if (!v.dy) delete v.dy; if (!v.dx && !v.dy) delete v.h; dirty('sel');
        }
        else setCropFor(g.src, { cx: g.cx - (p.x - p0.x) / E.sz.W * g.fw, cy: g.cy - (p.y - p0.y) / E.sz.H * g.fh });
      };
      const up = () => {
        cv.removeEventListener('pointermove', mv); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up);
        if (E && E.drag === g) endDrag();
      };
      cv.addEventListener('pointermove', mv); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    });
  }
  // B5: photos added from the computer without leaving the editor: into the tray (new ones first) and, when dropped on a
  // slide, the first one becomes its photo (its old one goes back to the tray if nothing else uses it)
  async function addFotos(files, i) {
    if (!E) return;
    const e0 = E, s0 = curSlot();
    const got = (await M.addFiles(files, null)) || [];
    if (E !== e0 || curSlot() !== s0 || !got.length) return;
    const sl = i != null ? s0.design.slides[i] : null, toSlide = !!(sl && sl.tipo !== 'final');
    if (toSlide && got[0] !== sl.src) { E.sel = i; setSrc(i, got[0]); edList(); }
    const rest = got.length - (toSlide ? 1 : 0);
    if (!toSlide || rest) I().toast(toSlide ? `La foto va en la diapositiva ${i + 1}; ${rest === 1 ? 'la otra está' : `las otras ${rest} están`} en la bandeja.` : sl && sl.tipo === 'final' ? 'La diapositiva final usa la foto final del cliente: las fotos están en la bandeja.' : `${got.length === 1 ? 'Foto añadida' : `${got.length} fotos añadidas`} a la bandeja: elígela${got.length === 1 ? '' : 's'} en «Foto».`);
    if (!toSlide && got.length && !(sl && sl.tipo === 'final')) { const h = E.el.querySelector('.dz-panel > .dz-acc[data-sec="foto"]:not(.on) > .dz-acc-t > .dz-acc-h'); if (h) plegar(h); }   // «elígela en «Foto»»: open (D-177)
    edPanel(); dirty('sel');
  }
  async function setFinalFile(f) {
    if (!E) return;
    try { await fijarFinalArchivo(E.cid, f); I().toast('Foto final del cliente cambiada: se usa en todos sus carruseles.'); }
    catch (e) { I().toast(e instanceof DzError ? e.message : 'No se pudo leer esa foto.'); }
  }

  // keyboard: captured while the editor is open, so the mesa's Escape / arrows / ⌘Z don't fire under it
  function onKey(e) {
    if (!E) { window.removeEventListener('keydown', onKey, true); return; }
    if (!E.el.isConnected || !curSlot()) { cerrar(); return; }
    e.stopImmediatePropagation();
    if (E.ask) { if (e.key === 'Escape') { e.preventDefault(); cerrarPregunta(); } return; }   // the question: Esc keeps editing
    if (e.key === 'Escape') { e.preventDefault(); pedirCerrar(); return; }
    const t = e.target, typing = t && (t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || (t.tagName === 'INPUT' && t.type !== 'button'));
    if ((e.metaKey || e.ctrlKey) && !e.altKey && String(e.key).toLowerCase() === 'z') {
      const writing = t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && !['range', 'button', 'checkbox', 'radio'].includes(t.type)));
      if (!writing) { e.preventDefault(); deshacer(!e.shiftKey); }   // in a text field its own undo works, as always
      return;
    }
    if (!typing && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && !(t && t.closest && t.closest('.seg'))) { e.preventDefault(); select(E.sel + (e.key === 'ArrowUp' ? -1 : 1)); }
    else if (!typing && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey && !(t && t.closest && t.closest('.seg'))) { e.preventDefault(); select(E.sel + (e.key === 'ArrowLeft' ? -1 : 1)); }   // ← → as ↑ ↓, without modifiers (D-125)
    else if (!typing && t && t.classList && t.classList.contains('dz-it') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(+t.dataset.i); }   // ▲ ▼ × inside work as buttons
  }

  function cerrar() {
    if (!E) return { ok: true };
    if (E.drag && curSlot()) endDrag();
    const e = E; E = null;
    window.removeEventListener('keydown', onKey, true);
    if (e.raf) cancelAnimationFrame(e.raf);
    clearTimeout(e.avT); clearTimeout(e.tercT);
    if (e.ro) e.ro.disconnect();
    const S = I() && I().S;
    if (e.saveT) { clearTimeout(e.saveT); if (S === e.board) I().save(); }
    if (I() && S === e.board && I().histJuntar) I().histJuntar(e.marca);   // the session: one step of the mesa's ⌘Z
    for (const b of e.bm.values()) if (b.bmp) b.bmp.close();
    for (const c of e.capas.values()) if (c && c.canvas) c.canvas.width = c.canvas.height = 0;
    e.bm.clear(); e.capas.clear(); e.q = [];
    e.off.width = e.off.height = 0;
    // every canvas freed and the editor's tree cut: whichever way it closed («Cerrar», Esc, Claude), nothing of it stays
    // reachable from a node the browser still holds (the pressed button, the last focus)
    if (e.el) {
      const all = [...e.el.querySelectorAll('*')];
      all.forEach(n => { if (n.tagName === 'CANVAS') n.width = n.height = 0; });
      e.el.remove(); all.forEach(n => n.remove());               // each node on its own: one still held (a handle, DevTools) keeps nothing else
    }
    (e.inert || []).forEach(c => c.removeAttribute('inert'));
    if (I() && S === e.board) {
      I().refreshDetail(); I().renderFeed();
      const b = I().root() && I().root().querySelector('.detail [data-act="editar"]'); if (b) b.focus({ preventScroll: true });   // back on the post's design button (D-089: «Editar …»)
    }
    return { ok: true };
  }
  // the page is being hidden or left: the edit in flight is saved now (the mesa then writes it synchronously)
  function volcar() {
    if (!E) return;
    if (E.drag && curSlot()) endDrag();
    if (E.saveT) { clearTimeout(E.saveT); E.saveT = 0; if (I().S === E.board) I().save(); }
  }

  // called by the mesa on every render: an editor whose board or post is gone closes; the kits of the board's designs
  // are read once so the post view and the upload plan can tell an up-to-date design synchronously
  // A type changed in Notion while the designer hadn't arrived (M.init converts only when it's here, D-108): the designs
  // whose slides don't match their post's type are converted when it arrives and on every render, as M.init would have
  function retipoPendientes() {
    const X = I(), S = X && X.S; if (!S || X.locked) return;
    const hechos = [];
    for (const s of S.slots) {
      const d = s.design, dk = kindOf(d); if (!dk || publicada(s)) continue;   // never a Publicada's (D-370)
      const tk = X.isReel(s.type) ? 'r' : X.isCarousel(s.type) ? 'c' : 'f';
      if (dk === tk || (tk === 'f' && !(d.out && d.out.length))) continue;   // another type: dormant once converted
      const x = retipo(s, s.type); if (!x) continue;
      S.tray.unshift(...x.tray.filter(f => M.files[f] && !S.tray.includes(f)));
      if (x.dead.length) X.delList(l => [...new Set([...l, ...x.dead])]);
      hechos.push(s.name);
    }
    if (!hechos.length) return;
    X.changed();
    X.toast(`Cambió el tipo de ${hechos.join(', ')}: su diseño se ha convertido y se aplica en su «Editar …».`, { ms: 9000 });
  }
  function sync() {
    if (E && (!E.el.isConnected || !curSlot())) cerrar();
    const S = I() && I().S; if (!S) return;
    retipoPendientes();
    for (const s of S.slots) {
      const cid = s.design && s.design.kit;
      if (cid && BASEV[cid] === undefined && !BASE[cid]) baseKit(cid).then(k => { if (k && I()) I().refreshDetail(); }).catch(() => {});
    }
  }


  // ---------- «Diseño», a layer of the free editor (libre.js 1.62, D-193) ----------
  // EDITAR opens a designed carousel or reel cover in layers. The editor keeps its own copy of each slide's data (its
  // «Diseño» layer: tipo, texts, ov; its «Foto»: the photo and its reframe; its free layers; a slide let go from the kit)
  // and of the post's (serie, pos), and draws the layer with the very engine call «Aplicar» makes (enPintar, as renderFull
  // and the editor's apply). The panel is the designer's (seccionesDz, accionDz, entradaDz). «Aplicar a la casilla» writes it
  // into the design and applies it here (enGuardar): only the slides that changed are drawn again. Nothing here is Claude's:
  // M.diseno's names and answers don't change.
  async function enPreparar(slotId) {
    const s = slotOf(slotId), d = s.design; need(d && d.slides.length, NO_DESIGN);
    const { kit, raw } = await engineKit(d.kit);   // the kit already read (the board read it again when it opened); «Aplicar» reads it fresh
    const fin = await finalReady(raw);
    await I().loadThumbs(srcsOf(s));
    return { kit, raw, fin, fondo: fondoKit(kit), sz: sizeOf(kit, d, fin), contacto: str((raw.final || {}).contacto) };
  }
  // the canvas' size for the editor's copy (a horizontal carousel: its first photo decides it, as sizeOf)
  function enTamano(kit, fmt, srcs) { const f0 = srcs.find(f => f && M.files[f]), f = f0 ? M.files[f0] : { w: 1080, h: 1350 }; return { ...ENG().tamano(kit, fmt, f.w, f.h), sw: f.w, sh: f.h }; }
  // the slide's photo as «Aplicar» decodes it (D-116) and reframed (crop: {cx, cy, z}), as an engine photo layer; no photo:
  // the kit's background. The caller lets go of its canvas
  async function enFoto(kit, src, crop, sz) {
    const f = src && M.files[src]; if (!f) return capaPlana(kit, sz);
    const r = I().rectFor(f.w, f.h, sz.W / sz.H, crop || {}), usa = Math.min(1, Math.max(sz.W / r.w, sz.H / r.h)), oo = { imageOrientation: 'from-image' };
    if (usa < 1 && f.w * usa < real(f).w) { oo.resizeQuality = 'high'; if (f.w >= f.h) oo.resizeWidth = Math.max(1, Math.round(f.w * usa)); else oo.resizeHeight = Math.max(1, Math.round(f.h * usa)); }
    const bmp = await createImageBitmap(await I().getBlob(src), oo);
    try { const k = bmp.width / f.w; return ENG().capaFoto(bmp, { x: r.x * k, y: r.y * k, w: r.w * k, h: r.h * k }, sz.W, sz.H); } finally { bmp.close(); }
  }
  // draws a slide on ctx (W×H of sz), synchronously: datos {tipo, titulo, texto, entradilla, contacto, ov}, post {serie, pos},
  // its page number (null in a reel), the photo layer; sinFoto: velos and texts only, over what ctx has (the editor's
  // photo and the layers between). The same call and the same correction of an offset as renderFull
  function enPintar(ctx, kit, sz, datos, post, pagina, capa, sinFoto, piezas) {   // piezas: what was drawn, piece by piece («Soltar del kit»)
    const slide = slideAt(datos, sz), opts = { W: sz.W, H: sz.H, factor: sz.factor, pagina, serie: str(post.serie), pos: posOf(post), sinFoto: !!sinFoto, piezas: !!piezas };
    let res = ENG().dibujar(ctx, kit, capa, slide, opts);
    const adj = clampOv(datos, slide.ov, res, sz);
    if (adj) { if (sinFoto) ctx.clearRect(0, 0, sz.W, sz.H); res = ENG().dibujar(ctx, kit, capa, { ...slide, ov: adj }, opts); }
    return res;
  }
  // the text block moved or scaled in the editor (its frame b0 → b1, px of sz): the slide's offset and size, kept on the
  // canvas as the designer keeps them (lim); the place and alignment stay «Auto» or as chosen
  function enMover(datos, b0, b1, sz) {
    const ov = datos.ov = { ...(datos.ov || {}) };
    if (b1.w > 0 && b0.w > 0 && Math.abs(b1.w / b0.w - 1) > 0.002) {
      const e = Math.round(Math.max(ESC_MIN, Math.min(ESC_MAX, (ov.escala || 1) * b1.w / b0.w)) * 100) / 100;
      if (e === 1) delete ov.escala; else ov.escala = e;
      return;
    }
    const dx0 = ov.dx || 0, dy0 = ovAt(ov, sz).dy || 0;   // as drawn on this canvas
    const dx = Math.round(lim(dx0 + b1.x - b0.x, b0.x - dx0, b0.w, sz.W)), dy = Math.round(lim(dy0 + b1.y - b0.y, b0.y - dy0, b0.h, sz.H));
    if (dx) ov.dx = dx; else delete ov.dx;
    if (dy) ov.dy = dy; else delete ov.dy;
    if (ov.dx || ov.dy) ov.h = sz.H; else delete ov.h;
  }
  // «Aplicar a la casilla» of the editor: c = {serie, pos, slides: [{titulo, texto, entradilla, contacto, ov, src, crop
  // ({cx, cy, z} of its photo, the final's too), libres, suelta}]}, in the design's order. Photos the design no longer
  // uses go back to the tray, the new ones leave it; then the design is applied (a missing photo: an empty hole, D-035)
  async function enGuardar(slotId, c) {
    const s = slotOf(slotId), S = I().S, d = s.design;
    need(!I().locked, LOCKED);
    need(d && c && Array.isArray(c.slides) && c.slides.length === d.slides.length, 'La publicación cambió mientras editabas: cierra el editor y vuelve a abrirlo.');
    const antes = { d: clone(d), crops: clone(S.crops || {}), tray: S.tray.slice(), photos: s.photos.slice() };
    const usa0 = new Set([...srcsOf(s), ...capasSrc(d)]), fin = finalIdOf(rawSync(d.kit).raw);
    try {
      d.slides.forEach((sl, i) => {
        const x = c.slides[i];
        for (const k of ['titulo', 'texto', 'entradilla']) sl[k] = str(x[k]);
        sl.contacto = x.contacto == null ? null : String(x.contacto);
        sl.ov = isObj(x.ov) ? clone(x.ov) : {};
        if (sl.tipo !== 'final') sl.src = x.src || null;
        const src = sl.tipo === 'final' ? fin : sl.src;
        if (src && M.files[src] && x.crop) {          // only a reframe that changed is written (an untouched slide keeps its signature)
          const b = I().baseCrop(src, S), n = { cx: x.crop.cx ?? 0.5, cy: x.crop.cy ?? 0.5, z: x.crop.z || 1 };
          if (['cx', 'cy', 'z'].some(k => Math.abs((b[k] ?? (k === 'z' ? 1 : 0.5)) - n[k]) > 1e-6)) { S.crops = S.crops || {}; S.crops[src] = { ...b, ...n }; }
        }
        const lib = x.libres && ((x.libres.abajo || []).length || (x.libres.arriba || []).length) ? { abajo: clone(x.libres.abajo || []), arriba: clone(x.libres.arriba || []) } : null;
        if (lib) sl.libres = lib; else delete sl.libres;
        if (x.suelta) sl.suelta = { comp: clone(x.suelta) }; else delete sl.suelta;
      });
      d.serie = str(c.serie);
      if (c.pos && Object.keys(c.pos).length) d.pos = clone(c.pos); else delete d.pos;
      d.at = nowISO();
      const usa = new Set([...srcsOf(s), ...capasSrc(d)]);
      S.tray = S.tray.filter(f => !usa.has(f));       // in the design now: out of the tray
      rescue([...usa0].filter(f => !usa.has(f)));     // no longer in it: back to the tray (never a logo nor a drawn image)
      remember(s);
      return await aplicarNow(slotId, { huecos: true, parcial: true });
    } catch (e) {                                     // nothing applied: the design, the reframes and the tray as they were
      for (const k of Object.keys(d)) delete d[k];
      Object.assign(d, antes.d); S.crops = antes.crops; S.tray = antes.tray; s.photos = antes.photos;
      try { I().renderTray(); } catch (er) { /* drawn on the next change */ }
      throw e;
    }
  }
  const enCapas = {
    preparar: enPreparar, tamano: enTamano, foto: enFoto, pintar: enPintar, mover: enMover,
    guardar: (id, c) => { APL++; return enGuardar(id, c).finally(() => { APL--; }); },
    secciones: seccionesDz, accion: accionDz, entrada: entradaDz, campo: campoDz, decision: ponerDecision, css: () => injectCSS(),
    libres: libresDe, suelta: sueltaDe, ESC_MIN, ESC_MAX
  };
  M.diseno = {
    version: VERSION,
    cargar: api(cargar), estado: api(estado), aplicar: api(aplicar), ver: api(ver),
    kit: api(kit), ajustarKit: api(ajustarKit), fijarFinal: api(fijarFinal),
    abrir, cerrar, estadoDe, prepararKits, sync, volcar, aplicando: () => APL > 0, _retipo: retipo,
    _portada: s => { const sl = portadaDe(s); return sl ? sl.src || null : null; }, _ponerPortada: ponerPortada, reaplicar,
    vista, vistaEmpezar, vistaMover, vistaZoom, vistaCentrar, vistaSoltar, vistaLibre, formato, _srcVista: srcVista, _tienePortada: s => !!portadaDe(s),
    _hist: () => E && E.hist ? { undo: E.hist.undo.length, redo: E.hist.redo.length } : null,   // for the tests: the designer's ⌘Z steps
    _enCapas: enCapas,   // the editor's «Diseño» layer (libre.js, D-193)
    abierto: () => E ? { slot: E.slotId, diapositiva: E.sel + 1, W: E.sz.W, H: E.sz.H, bloque: (E.last[E.sel] || {}).bloque || null, decision: (E.last[E.sel] || {}).decision || null } : null
  };
  // loaded after the mesa opened a board (async script): its designs are checked now and the views say so
  { const S = I() && I().S; if (S) retipoPendientes(); if (S && S.slots.some(s => s.design)) prepararKits(S).then(() => { if (I() && I().S === S) { I().render(); I().refreshDetail(); } }).catch(() => {}); }
  (window.MESA_CARGA = window.MESA_CARGA || {}).diseno = 'ok';   // it ran to the end: a module that throws while loading is told apart (D-115)
})();
