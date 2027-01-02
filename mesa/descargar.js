// Descargar — Mesa de trabajo · v1.9
// The photos of posts of the open board, to take away without asking Claude (D-083). ⌘+click on a cell of the month
// chooses it or takes it away (Ctrl+click elsewhere), as in the tray (D-077); a click without ⌘ in the feed, Esc or
// another board empty the choice. With something chosen, «Descargar (n)» in the month bar opens one dialog: the chosen
// posts by date, the nearest to today first, each with its pieces in small (a carousel's slides, a Foto's pages, a reel's
// cover), all ticked, to untick what isn't wanted. In the same dialog, «Con textos / Solo la foto» (the piece without its
// texts and logos) and the width: Original (the most its photo gives without enlarging it, up to 36 MP) · 1440 · 1080 px,
// in JPEG. One piece is saved as a JPG; several, in one ZIP «cliente-AAAA-MM» made here, without any library (stored, not
// compressed: a JPEG doesn't shrink). Each file is named «AAAA-MM-DD_post_nn.jpg». One piece at a time, with a bar and
// «Cancelar», so 24 MP photos don't hang the page. Never another client's photos nor the whole mesa: only the posts chosen
// in the open board. Reads the board only through the mesa's bridge (M._in, mesa ≥ 3.67) and draws the editor's slides with
// M.libre.pieza (libre ≥ 1.35). If this file doesn't load, the mesa works as before (⌘+click on a cell opens it).
// Also the photos chosen with ⌘+click in the mesa's tray, and its chosen folders (D-281): «Descargar N» in its header and at the
// top of its right click; as they are, one photo its own file, two or more a ZIP «cliente-bandeja-AAAA-MM-DD» with the folders inside.
(function descargarBoot() {
  'use strict';
  const M = window.MESA = window.MESA || {};
  const I = () => M._in;                       // read on every use: a reloaded mesa replaces the bridge
  const VERSION = '1.17';   // 1.17: the drawing of a menu just confirmed is no menu (D-1203). 1.16: «Original» and the tray bring the original from the cloud (D-1095). 1.15: placed and measured inside the Mesa's own width (D-813, D-814). 1.13: the weight of what is downloaded with pesoTxt, base 1 000 000 (D-617). 1.12: ⌘+click chooses in a window that only looks too (varias ventanas, lote 3, D-553). 1.11: its choices can't be selected in Safari either (-webkit-user-select, D-456). 1.10: what is chosen with ⌘+click belongs to the client, kept across the months of the feed continuo; each photo cut with its own board (D-318). 1.9: the photos chosen with ⌘+click in the mesa's tray (and the chosen folders' with their subfolders') go out as they are: one, its own file; two or more, a ZIP with the folders inside; a working copy of 2560 asks first (D-281). 1.8: «Original» of a photo that is only a working copy of 2560 px here (lot 4 of the traspaso) says so in a line and goes on with the copy or stops; never enlarged, never «the very file» (D-259). 1.7: Esc that closes a session's sheet over the board keeps the choice (D-219). 1.5: «Con textos / Solo la foto» only with a ticked piece with texts; no «Cancelar» nor help texts (D-155, D-156, D-162)
  if (M.descargar && M.descargar._off) { try { M.descargar._off(); } catch (e) { /* */ } }   // a previous copy on this page
  const { esc, cssq, nOf } = M._in;   // the mesa's own helpers
  const MAX_PX = 36e6;                         // «Original» never goes over 36 MP (a canvas that big still draws everywhere)
  const CANCELADA = 'cancelada';
  const pausa = () => new Promise(r => setTimeout(r, 0));

  // ---------- the choice: posts of the open board, in the order chosen ----------
  let eleg = [], elegKey = null;
  const piezas = s => I().publishList(s).filter(f => M.files[f]);
  const deX = id => { const X = I(); return X.feedSlot ? X.feedSlot(id) : (X.S && X.S.slots.find(x => x.id === id) ? { s: X.S.slots.find(x => x.id === id), B: X.S } : null); };
  const slotDe = id => (deX(id) || {}).s;                  // a post of any month of the client (pieza 3a)
  const tabDe = s => (s && deX(s.id) || {}).B || I().S;   // and its board: its crops   // what is published of it: slides, pages or a reel's cover
  function vigentes() {                        // the chosen still there, alive and with a photo; another board empties it
    const X = I(), B = X && X.S;
    if (!B) { eleg = []; elegKey = null; return eleg; }
    const c = B.client || X.curClient;   // the client's: it stays from one month to another and empties with another client (pieza 3a)
    if (elegKey !== c) { eleg = []; elegKey = c; }
    eleg = eleg.filter(id => { const s = slotDe(id); return s && X.vivo(s) && piezas(s).length; });
    return eleg;
  }
  function marcar() {                          // after every redraw of the grid (renderFeed)
    const X = I(), root = X && X.root && X.root(); if (!root) return;
    const ids = new Set(vigentes());
    root.querySelectorAll('.feed .grid .cell[data-slot]').forEach(c => c.classList.toggle('dlsel', ids.has(c.dataset.slot)));
  }
  function barra() {                           // the month bar's button (renderBar)
    const n = I() ? vigentes().length : 0;
    return n ? `<button type="button" class="mchip dlbtn" data-dl="abrir" title="Descarga las fotos de las publicaciones elegidas con ⌘+clic">Descargar (${n})</button>` : '';
  }
  function redibujar() { const X = I(); marcar(); if (X && X.renderBar) X.renderBar(); }
  function elegir(id) {
    const X = I(), s = X.S && slotDe(id); if (!s) return;
    vigentes();
    const k = eleg.indexOf(id);
    if (k >= 0) eleg.splice(k, 1);
    else if (!piezas(s).length) { X.toast('Esa publicación no tiene ninguna foto que descargar.'); return; }
    else eleg.push(id);
    redibujar();
  }
  function vaciar() { if (!eleg.length) return; eleg = []; redibujar(); }

  // ---------- the dialog ----------
  const val = (d, n) => { const r = d.querySelector(`input[name="${n}"]:checked`); return r ? r.value : null; };
  const lejania = s => { const t = Date.parse(s.date); return isNaN(t) ? Infinity : Math.abs(t - Date.now()); };
  const limpio = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9.]+/g, '-').replace(/^[-.]+|[-.]+$/g, '');
  function zipNombre() {
    const X = I(), c = X.CL.find(x => x.id === X.curClient), m = String(X.S.month || '').slice(0, 7);
    return `${(limpio(c ? c.name : X.S.client) || 'cliente').toLowerCase()}-${m}`;
  }
  const nombre = (s, i) => `${I().localDay(s.date) || 'sin-fecha'}_${limpio(s.name) || 'publicacion'}_${String(i + 1).padStart(2, '0')}.jpg`;
  // the piece in small, framed as it is published: a plain photo with the mesa's crop, a drawn one whole
  function mini(s, f) {
    const X = I(), d = M.files[f] || {}, r = d.design || !d.w ? { x: 0, y: 0, w: d.w || 4, h: d.h || 5 } : X.postRect(f, s);
    const st = `width:${(d.w / r.w * 100).toFixed(3)}%;height:${(d.h / r.h * 100).toFixed(3)}%;left:${(-r.x / r.w * 100).toFixed(3)}%;top:${(-r.y / r.h * 100).toFixed(3)}%`;
    return `<span class="dl-im" style="aspect-ratio:${(r.w / r.h).toFixed(4)}"><img src="${d.thumbUrl || ''}" style="${d.w ? st : 'width:100%;height:100%'}" alt=""></span>`;
  }
  function abrir() {
    const X = I(), B = X.S, ids = vigentes(); if (!ids.length || job) return;
    const posts = ids.map(id => slotDe(id)).sort((a, b) => lejania(a) - lejania(b) || String(a.date).localeCompare(String(b.date)));
    const lista = posts.map(s => {
      const reel = X.isReel(s.type), pz = piezas(s), tipo = X.tipoPost(s).txt;
      return `<section class="dl-post" data-slot="${esc(s.id)}"><div class="dl-ph"><b>${esc(s.name)}</b><span>${esc(X.fmtDate(s.date))} · ${esc(tipo)}</span>`   // no «· N piezas» / «· su portada»: its thumbnails say it (D-156)
        + (pz.length > 1 ? `<button type="button" class="lnk" data-dl="todas" data-slot="${esc(s.id)}">Ninguna</button>` : '') + '</div><div class="dl-pzs">'
        + pz.map((f, i) => `<label class="dl-pz" title="${esc(nombre(s, i))}"><input type="checkbox" data-slot="${esc(s.id)}" data-f="${esc(f)}" data-i="${i}" checked>${mini(s, f)}<span class="dl-n">${reel ? 'Portada' : String(i + 1).padStart(2, '0')}</span></label>`).join('')
        + '</div></section>';
    }).join('');
    // no «<cliente> · N publicaciones, de la más cercana…»: the client is the tab behind; the order, the list itself (D-156)
    X.showDialog('descargar', `<button class="x" data-act="close" aria-label="Cerrar">×</button><h3>Descargar fotos</h3>`
      // «Con textos / Solo la foto» only when a piece has texts (a design of the editor or of «Diseñar»): otherwise both are the same (D-162)
      + '<div class="dl-ops">' + (posts.some(s => piezas(s).some(f => conTextos(s, f))) ? '<div class="dl-op" role="radiogroup" aria-label="Textos"><label class="dl-ch"><input type="radio" name="dl-txt" value="con" checked><span>Con textos</span></label><label class="dl-ch"><input type="radio" name="dl-txt" value="sin"><span>Solo la foto</span></label></div>' : '')
      + '<div class="dl-op" role="radiogroup" aria-label="Resolución"><label class="dl-ch"><input type="radio" name="dl-res" value="orig" checked><span>Original</span></label><label class="dl-ch"><input type="radio" name="dl-res" value="1440"><span>1440</span></label><label class="dl-ch"><input type="radio" name="dl-res" value="1080"><span>1080</span></label><span class="dl-u">px de ancho · JPEG</span></div></div>'
      + `<div class="dl-list">${lista}</div>`
      + '<div class="dl-prog" hidden><div class="dl-barra"><i></i></div><span class="dl-pt"></span></div><p class="ferr dl-err" hidden></p>'
      + '<div class="form"><div class="row"><span class="left muted dl-res"></span><button type="button" class="btn" data-dl="ir">Descargar</button></div></div>');   // no «Cancelar»: the ×, Esc or a click outside (D-155)
    const d = X.root().querySelector('.detail .card.dlg'); if (d) resumen(d);
  }
  function resumen(d) {                        // how many pieces and where they go, on every change
    const n = d.querySelectorAll('.dl-pz input:checked').length, b = d.querySelector('[data-dl="ir"]'), r = d.querySelector('.dl-res');
    if (b) b.disabled = !n || !!job;
    if (r) r.textContent = !n ? 'Nada marcado' : n === 1 ? '1 pieza · un JPG' : `${n} piezas · ${zipNombre()}.zip`;
    d.querySelectorAll('[data-dl="todas"]').forEach(t => { const any = d.querySelector(`.dl-pz input[data-slot="${cssq(t.dataset.slot)}"]:checked`); t.textContent = any ? 'Ninguna' : 'Todas'; });
    // «Con textos / Solo la foto» only while a ticked piece has texts: unticked, both would give the same (D-162)
    const tx = d.querySelector('.dl-op[aria-label="Textos"]');
    if (tx) { const B = I().S; tx.hidden = ![...d.querySelectorAll('.dl-pz input:checked')].some(i => { const s = B && slotDe(i.dataset.slot); return s && conTextos(s, i.dataset.f); }); }
  }

  // ---------- one piece as a JPEG ----------
  const tope = (W, r) => Math.max(1, Math.min(Math.round(W), Math.floor(Math.sqrt(MAX_PX / r))));   // r = height / width
  async function jpeg(c) { const b = await new Promise((res, rej) => c.toBlob(x => x ? res(x) : rej(new Error('no se pudo hacer el JPEG')), 'image/jpeg', 0.92)); c.width = c.height = 0; return b; }
  // a rectangle of a stored photo (in the mesa's measures), w px wide; the very file when nothing changes
  // Only its copy here and the width asks for more than it has: its original is brought (D-1095). op: how (the core's fotoPara)
  async function recorte(fid, r, ancho, op) {
    const X = I(), f = M.files[fid], trae = !!f.copia && !X.bastaCopia(f, r.w, ancho === 'orig' ? Infinity : +ancho) && !(op && op.copia && op.copia(fid));
    const blob = trae ? await X.getOriginal(fid, op && op.avanza) : await X.getBlob(fid), kc = trae ? 1 : X.kCopia(f);   // a working copy (lot 4): its real pixels
    const W = tope(ancho === 'orig' ? r.w * kc : +ancho, r.h / r.w), H = Math.max(1, Math.round(W * r.h / r.w));
    if ((!f.copia || trae) && r.x < 1 && r.y < 1 && Math.abs(r.w - f.w) < 1 && Math.abs(r.h - f.h) < 1 && W === f.w && blob.type === 'image/jpeg') return { blob, w: f.w, h: f.h };
    const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
    try {
      const k = bmp.width / f.w, c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high';
      x.drawImage(bmp, r.x * k, r.y * k, r.w * k, r.h * k, 0, 0, W, H);
      return { blob: await jpeg(c), w: W, h: H };
    } finally { bmp.close(); }
  }
  const sinTextos = c => ({ ...c, els: (c.els || []).filter(e => e && e.t !== 'texto' && e.t !== 'logo') });   // «Solo la foto»
  function conTextos(s, fid) {                 // «Solo la foto» would change it: texts or logos of the editor, or a «Diseñar» image
    const comp = I().lComp(s, fid);
    if (comp) return (comp.els || []).some(e => e && (e.t === 'texto' || e.t === 'logo'));
    return !!(M.files[fid] || {}).design;
  }
  const libreLista = () => I().esperar(() => M.libre && M.libre.pieza, 'libre');
  // o: {textos, ancho: 'orig' | '1440' | '1080', op?} → {blob, w, h}. It throws when an original doesn't come, unless op.copia(fid) says to go on with its copy
  async function pieza(s, fid, o) {
    const X = I(), f = M.files[fid]; if (!f) throw new Error('la foto no está en la mesa');
    const comp = X.lComp(s, fid), op = { ...(o.op || {}), exige: true };
    if (comp) {                                 // drawn in the editor: drawn again at the size asked, with or without texts
      if (!await libreLista()) throw new Error('el editor no se ha cargado: recarga la mesa');
      const W0 = f.w || 1440, H0 = f.h || Math.round(W0 * 1.25), c = o.textos ? comp : sinTextos(comp);
      let W = +o.ancho;
      if (o.ancho === 'orig') {                 // the slide's width at which its smallest photo is drawn 1:1
        let px = Infinity;
        for (const e of c.els || []) if (e && !e.oculto && e.t === 'foto' && e.src && M.files[e.src]) { const m = await M.libre.rev.medida(e, W0, H0, !!(op.copia && op.copia(e.src))); if (m && m.px) px = Math.min(px, m.px); }
        W = isFinite(px) ? px : W0;
      }
      W = tope(W, H0 / W0); const H = Math.max(1, Math.round(W * H0 / W0));
      return { blob: await M.libre.pieza(c, W, H, op), w: W, h: H };
    }
    if (f.design) {                             // drawn by «Diseñar» (diseno.js): as it was drawn; without texts, its photo
      const d = s.design, k = d && d.out ? d.out.indexOf(fid) : -1, src = !o.textos && k >= 0 && d.slides[k] ? d.slides[k].src : null;
      if (src && M.files[src]) { const p = M.files[src]; return recorte(src, X.rectFor(p.w, p.h, f.w / f.h, (tabDe(s).crops || {})[src] || { cx: 0.5, cy: 0.5, z: 1 }), o.ancho, op); }
      return recorte(fid, { x: 0, y: 0, w: f.w, h: f.h }, o.ancho, op);
    }
    return recorte(fid, X.postRect(fid, s, tabDe(s)), o.ancho, op);   // a photo with the mesa's crop
  }

  // ---------- the ZIP: stored entries, CRC-32, UTF-8 names ----------
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  async function crc32(blob, parar) {          // by 4 MB, letting the page breathe between them
    let c = 0xFFFFFFFF;
    for (let o = 0; o < blob.size; o += 4194304) {
      if (parar && parar()) throw new Error(CANCELADA);
      const u = new Uint8Array(await blob.slice(o, o + 4194304).arrayBuffer());
      for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8);
      await pausa();
    }
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  async function zip(files, parar) {           // files: [{name, blob}] → a Blob
    const enc = new TextEncoder(), loc = [], cen = [], d = new Date();
    const tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    let off = 0;
    for (const f of files) {
      const nm = enc.encode(f.name), sz = f.blob.size, crc = await crc32(f.blob, parar);
      if (off + 30 + nm.length + sz > 0xFFFFFFFF || files.length > 65535) throw new Error('el ZIP pasaría de 4 GB: elige menos piezas o un ancho menor');
      const h = new DataView(new ArrayBuffer(30));
      [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, tm, 2], [12, dt, 2], [14, crc, 4], [18, sz, 4], [22, sz, 4], [26, nm.length, 2], [28, 0, 2]].forEach(([p, v, n]) => n === 4 ? h.setUint32(p, v, true) : h.setUint16(p, v, true));
      const c = new DataView(new ArrayBuffer(46));
      [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, tm, 2], [14, dt, 2], [16, crc, 4], [20, sz, 4], [24, sz, 4], [28, nm.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, off, 4]].forEach(([p, v, n]) => n === 4 ? c.setUint32(p, v, true) : c.setUint16(p, v, true));
      loc.push(h.buffer, nm, f.blob); cen.push(c.buffer, nm);
      off += 30 + nm.length + sz;
    }
    const tam = cen.reduce((n, p) => n + p.byteLength, 0), e = new DataView(new ArrayBuffer(22));
    [[0, 0x06054b50, 4], [4, 0, 2], [6, 0, 2], [8, files.length, 2], [10, files.length, 2], [12, tam, 4], [16, off, 4], [20, 0, 2]].forEach(([p, v, n]) => n === 4 ? e.setUint32(p, v, true) : e.setUint16(p, v, true));
    return new Blob([...loc, ...cen, e.buffer], { type: 'application/zip' });
  }
  function bajar(blob, name) {                 // a normal download: the browser takes it to Descargas
    const u = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = u; a.download = name; a.hidden = true; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 120000);
  }

  // ---------- the originals that are not here (varios-aparatos · lot 11, D-1095) ----------
  // Of a photo of which here there is only its copy of 2560 px, «Original» brings its original from the cloud, with its wait in sight.
  // One that doesn't come stops the download and says why; going on with the copy, the ones that come go whole and the ones that
  // don't, with their copy, and the end says how many.
  function traedor(conCopia, di) {             // di('…' | ' · 40 %' | ''): one is being brought, how far, and that it came
    const sin = new Set(), op = { copia: fid => sin.has(fid), avanza: x => di(x >= 1 ? '' : x > 0 ? ` · ${Math.round(x * 100)} %` : '…') };
    return { op, async con(fn) {               // the same piece again with one copy more, until it comes out
      for (;;) { try { return await fn(); } catch (e) { if (!conCopia || !e || !e.original || sin.has(e.fid)) throw e; sin.add(e.fid); } }
    }, nota: () => (sin.size ? ` ${sin.size === 1 ? 'Una foto va' : `${sin.size} fotos van`} con su copia de 2560 px.` : '') };
  }
  const noLlega = (e, que) => `No ha llegado ${que}: ${String((e && e.message) || e)}.`;
  // ---------- the download: one piece at a time ----------
  let job = null;
  async function ir(card) {
    const X = I(), B = X.S; if (job || !B) return;
    const sel = [...card.querySelectorAll('.dl-pz input:checked')].map(i => ({ s: slotDe(i.dataset.slot), f: i.dataset.f, i: +i.dataset.i })).filter(x => x.s);
    if (!sel.length) return;
    const tg = card.querySelector('.dl-op[aria-label="Textos"]'), o = { textos: !tg || tg.hidden || val(card, 'dl-txt') !== 'sin', ancho: val(card, 'dl-res') || 'orig' };
    const det = X.root().querySelector('.detail'), mio = job = { card };
    const parar = () => job !== mio || !card.isConnected || det.hidden || det.dataset.dlg !== 'descargar';
    const prog = card.querySelector('.dl-prog'), bar = prog.querySelector('i'), pt = prog.querySelector('.dl-pt'), err = card.querySelector('.dl-err'); err.style.color = '';   // an error again in its colour (the copy's line was a notice)
    const paso = (k, t) => { bar.style.width = (100 * k / (sel.length + (sel.length > 1 ? 1 : 0))).toFixed(1) + '%'; pt.textContent = t; };
    card.querySelectorAll('input, [data-dl]').forEach(x => { x.disabled = true; });
    prog.hidden = false; err.hidden = true; card.classList.add('dl-run');
    const files = [], usados = new Set(); let va = '', k = 0;
    const con = card.dataset.conCopia === '1', hechas = con && card._hechas ? card._hechas : (card._hechas = new Map());   // going on with the copy, what had come is not asked for again
    let reloj = 0; const cierre = new Promise((_, no) => { reloj = setInterval(() => { if (parar()) no(new Error(CANCELADA)); }, 200); }); cierre.catch(() => {});   // closing doesn't wait for an original on its way
    const tr = traedor(con, p => { if (job === mio) paso(k, p ? `${va} · trayendo el original${p}` : va); });
    delete card.dataset.conCopia;
    try {
      for (; k < sel.length; k++) {
        if (parar()) throw new Error(CANCELADA);
        const { s, f, i } = sel[k];
        va = `Pieza ${k + 1} de ${sel.length} · ${s.name}`; paso(k, va);
        await pausa();
        const cl = [s.id, f, i, o.textos, o.ancho].join('|'), r = hechas.get(cl) || await Promise.race([tr.con(() => pieza(s, f, { ...o, op: tr.op })), cierre]); hechas.set(cl, r);
        let nm = nombre(s, i); for (let j = 2; usados.has(nm); j++) nm = nombre(s, i).replace(/\.jpg$/, `-${j}.jpg`);
        usados.add(nm); files.push({ name: nm, blob: r.blob, w: r.w, h: r.h, slotId: s.id });
      }
      if (parar()) throw new Error(CANCELADA);
      let blob = files[0].blob, name = files[0].name;
      if (files.length > 1) { paso(sel.length, 'Preparando el ZIP…'); blob = await zip(files, parar); name = zipNombre() + '.zip'; }
      if (parar()) throw new Error(CANCELADA);
      paso(sel.length + (sel.length > 1 ? 1 : 0), 'Listo');
      bajar(blob, name); hechas.clear();
      M.descargar.ultimo = { name, bytes: blob.size, piezas: files.map(x => ({ name: x.name, w: x.w, h: x.h, slotId: x.slotId })) };
      X.closeDetail();
      X.toast(`Descargado ${name}: ${nOf(files.length, 'pieza', 'piezas')}, ${I().pesoTxt(blob.size)}.${tr.nota()} Está en Descargas.`, { ms: 7000 });
    } catch (e) {
      const msg = String((e && e.message) || e), libre = () => { err.hidden = false; prog.hidden = true; card.querySelectorAll('input, [data-dl]').forEach(x => { x.disabled = false; }); card.classList.remove('dl-run'); };
      suelta(hechas);
      if (e && e.original && card.isConnected && !parar()) {   // why, and what can be done: the copy (D-1095)
        err.style.color = 'var(--ink-2)'; err.innerHTML = `${esc(noLlega(e, `el original de «${sel[k].s.name}»`))} <button type="button" class="lnk" data-dl="concopia">Seguir con la copia de 2560 px</button>`; libre();
      } else if (msg === CANCELADA) { if (det.hidden || det.dataset.dlg !== 'descargar') X.toast('Descarga cancelada: no se ha guardado nada.'); }
      else if (card.isConnected) { err.textContent = 'No se pudo descargar: ' + msg + '.'; libre(); }
      else X.toast('No se pudo descargar: ' + msg + '.');
    } finally { clearInterval(reloj); if (job === mio) job = null; if (card.isConnected) resumen(card); }
  }

  // ---------- the tray's photos (D-281): what is chosen with ⌘+click in the mesa's tray (never the editor's), as it is ----------
  // A chosen folder brings its photos and its subfolders', each in its path; a photo chosen loose that is also in a chosen
  // folder goes only there. One photo: its own file. Two or more: one ZIP «cliente-bandeja-AAAA-MM-DD.zip». Nothing is
  // compressed again nor resized, so there is no window of options. A photo of which here there is only its copy of 2560 px brings
  // its original (D-1095); only if it doesn't come there is a question: its copy, or stop.
  const dirNom = t => String(t || '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').trim() || 'carpeta';
  function deBandeja() {
    const X = I(), S = X && X.S; if (!S || !X.trayLote) return [];
    const L = X.trayLote(), cs = S.carpetas || [], out = [], en = new Set(), vistas = new Set();
    const bajo = (c, base) => {
      if (vistas.has(c.id)) return; vistas.add(c.id);
      const p = base + dirNom(c.name) + '/';
      (c.files || []).forEach(f => { if (M.files[f]) { out.push({ id: f, dir: p }); en.add(f); } });
      cs.filter(x => x.parent === c.id).forEach(x => bajo(x, p));
    };
    L.carpetas.forEach(id => { const c = cs.find(x => x.id === id); if (c) bajo(c, ''); });
    L.files.forEach(f => { if (M.files[f] && !en.has(f)) out.push({ id: f, dir: '' }); });
    return out;
  }
  const bandejaN = () => (I() && I().S ? deBandeja().length : 0);
  const MAX_ZIP = 0xFFFFFFFF;
  const EXT = { 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'], 'image/webp': ['.webp'], 'image/heic': ['.heic'], 'image/gif': ['.gif'] };
  const conTipo = (n, b) => { const e = EXT[b && b.type]; return !e || e.some(x => n.toLowerCase().endsWith(x)) ? n : n.replace(/(\.[^./]*)?$/, e[0]); };   // its name with the extension of its bytes
  async function blobDe(X, id, op) { try { return op && op.copia(id) ? await X.getBlob(id) : await X.getOriginal(id, op && op.avanza); } catch (e) { if (e && e.original) throw e; throw new Error(`«${(M.files[id] || {}).name || 'una foto'}»: ${String((e && e.message) || e).replace(/\.$/, '')}`); } }
  let jobB = null;
  async function bandeja(pend) {               // pend: the one that stopped, going on with the copy: its photos and what had come, not what is chosen now
    const X = I(); if (!X || !X.S || jobB) return;
    const l = pend ? pend.l : deBandeja(); if (!l.length) return;
    const hechas = pend ? pend.hechas : new Map(), c = X.CL.find(x => x.id === X.curClient), name = pend ? pend.name : `${(limpio(c ? c.name : X.S.client) || 'cliente').toLowerCase()}-bandeja-${X.hoy()}.zip`;
    const n = l.length, enc = new TextEncoder(), di = (txt, ms) => X.toast(txt, { key: 'dl-bandeja', ms: ms || 600000 });
    // past 4 GB a ZIP can't be made: said before reading anything (the sizes the mesa keeps)
    if (n > 1 && (n > 65535 || l.reduce((t, x) => t + ((M.files[x.id] || {}).size || 0) + 76 + 2 * enc.encode(x.dir + (M.files[x.id] || {}).name).length, 22) > MAX_ZIP)) {
      X.toast('Pasa de 4 GB y no cabe en un ZIP: elige menos fotos.', { ms: 7000 }); return;
    }
    const mio = jobB = {}, todas = () => va(`Bajando ${n} fotos en un ZIP: «${name}», cada foto tal cual.`); let k = 0;
    const va = txt => { const s = [...X.root().querySelectorAll('.toasts .toast')].find(t => t.dataset.msg === 'dl-bandeja'); if (s && !s.querySelector('button')) s.firstChild.textContent = txt; else di(txt); };   // how far, in the same notice
    const tr = traedor(!!pend, p => { if (p) va(`Trayendo el original${n > 1 ? ` de la ${k + 1} de ${n}` : ''}${p}`); else if (n > 1) todas(); }), trae = async id => { const b = hechas.get(id) || await tr.con(() => blobDe(X, id, tr.op)); hechas.set(id, b); return b; };
    try {
      if (n === 1) {
        const id = l[0].id, f = M.files[id], blob = await trae(id), nm = conTipo(f.name || 'foto.jpg', blob);
        bajar(blob, nm);
        M.descargar.ultimo = { name: nm, bytes: blob.size, fotos: 1 };
        di(`Descargada «${nm}»${tr.op.copia(id) ? ', su copia de 2560 px' : ', tal cual'}. Está en Descargas.`, 6000);
        return;
      }
      todas();
      const files = [], usados = new Set();
      for (; k < n; k++) {
        const x = l[k], f = M.files[x.id], blob = await trae(x.id), base = conTipo(f.name || 'foto.jpg', blob);
        let nm = x.dir + base; for (let j = 2; usados.has(nm); j++) nm = x.dir + base.replace(/(\.[^.]*)?$/, m => `-${j}${m}`);
        usados.add(nm); files.push({ name: nm, blob });
      }
      let blob;
      try { blob = await zip(files, () => jobB !== mio); }
      catch (e) { if (/4 GB/.test(String(e && e.message))) { di('Pasa de 4 GB y no cabe en un ZIP: elige menos fotos.', 7000); return; } throw e; }
      bajar(blob, name);
      M.descargar.ultimo = { name, bytes: blob.size, fotos: n, entradas: files.map(x => x.name) };
      di(`Descargado «${name}»: ${nOf(n, 'foto', 'fotos')}, ${I().pesoTxt(blob.size)}.${tr.nota()} Está en Descargas.`, 7000);
    } catch (e) {
      if (e && e.original) preguntarCopia(e, { l, hechas, name }); else di('No se pudo descargar: ' + String((e && e.message) || e) + '.', 7000);
    } finally { if (jobB === mio) jobB = null; }
  }
  // the original of one doesn't come: why, and a short question, as the mesa's «1 / 2» (D-194): «Bajar la copia» or «Parar»
  // Something else is open by then (a window, the editor): the same in a notice with its button, which takes nothing away from under his hands
  // What had come is let go in two minutes, as the lent ones
  const suelta = m => { setTimeout(() => m.clear(), 120000); };
  function preguntarCopia(e, pend) {
    const X = I(), d = X.root().querySelector('.detail'), que = noLlega(e, `el original de «${(M.files[e.fid] || {}).name || 'una foto'}»`); suelta(pend.hechas);
    if ((d && !d.hidden) || (M.libre && M.libre.abierto && M.libre.abierto())) { X.toast(que, { key: 'dl-bandeja', ms: 20000, queda: true, action: 'Bajar la copia', onAction: () => bandeja(pend) }); return; }
    X.root().querySelectorAll('.toasts .toast').forEach(t => { if (t.dataset.msg === 'dl-bandeja') t.remove(); });   // «Trayendo…» is over
    X.showDialog('dlcopia', `<button class="x" data-act="close" aria-label="Cerrar">×</button><h3>${esc(que)}</h3>`
      + '<div class="amode"><button type="button" class="btn2" data-dlb="copia"><kbd>1</kbd><b>Bajar la copia</b></button><button type="button" class="btn2" data-dlb="parar"><kbd>2</kbd><b>Parar</b></button></div>');
    const bs = X.root().querySelectorAll('.detail[data-dlg="dlcopia"] [data-dlb]'), b = bs[0]; bs.forEach(x => { x._pend = pend; }); if (b) b.focus();   // the focus in the question, not on the page behind
  }
  function responderCopia(b) {
    const X = I(), pend = b.dataset.dlb === 'copia' && b._pend, fin = () => { const d = X.root().querySelector('.detail'); if (d && !d.hidden && d.dataset.dlg === 'dlcopia') X.closeDetail(); if (pend) bandeja(pend); };
    if (X.elegirYa) X.elegirYa(b, fin); else fin();   // a second answer while the first one closes: nothing
  }

  // ---------- events (capture: a ⌘+click on a cell never reaches the mesa, which would open it) ----------
  function onClick(e) {
    const X = I(); if (!X || !X.S || !X.root || !e.target || !e.target.closest) return;
    const root = X.root(); if (!root || !root.contains(e.target)) return;
    const cb = e.target.closest('.detail[data-dlg="dlcopia"] [data-dlb]'); if (cb) { responderCopia(cb); return; }   // the tray's copy question (D-281)
    const b = e.target.closest('[data-dl]');
    if (b) {
      const a = b.dataset.dl, card = b.closest('.card.dlg');
      if (a === 'abrir') abrir();
      else if (a === 'ir' && card) ir(card);
      else if (a === 'concopia' && card) { card.dataset.conCopia = '1'; ir(card); }
      else if (a === 'todas' && card) { const ins = [...card.querySelectorAll(`.dl-pz input[data-slot="${cssq(b.dataset.slot)}"]`)], on = ins.some(i => i.checked); ins.forEach(i => { i.checked = !on; }); resumen(card); }
      return;
    }
    const cell = e.target.closest('.feed .grid .cell[data-slot]');
    // choosing is looking: also in a window that only looks («mira», D-553)
    if ((e.metaKey || e.ctrlKey) && cell && !(X.tapada ?? X.locked)) { e.preventDefault(); e.stopPropagation(); elegir(cell.dataset.slot); return; }
    if (eleg.length && !e.metaKey && !e.ctrlKey && e.target.closest('.feed')) vaciar();   // a click without ⌘ does what it always did and empties the choice
  }
  function onChange(e) { const card = e.target && e.target.closest && e.target.closest('.detail[data-dlg="descargar"] .card.dlg'); if (card) resumen(card); }
  function onKey(e) {
    if ((e.key === '1' || e.key === '2') && !e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat) {   // the tray's copy question: 1 or 2 answer it
      const X = I(), d = X && X.root && X.root().querySelector('.detail[data-dlg="dlcopia"]:not([hidden])');
      if (d && !(e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) { const b = d.querySelectorAll('[data-dlb]')[e.key === '1' ? 0 : 1]; if (b) { e.preventDefault(); e.stopPropagation(); responderCopia(b); } return; }
    }
    if (e.key !== 'Escape' || !eleg.length) return;
    const X = I(), root = X && X.root && X.root(), det = root && root.querySelector('.detail');
    if (!root || (det && !det.hidden) || root.classList.contains('pp-card-on') || (M.libre && M.libre.abierto && M.libre.abierto()) || root.querySelector('.cpmenu:not([data-visto] *)')) return;   // Esc closes what is open first (a folder's menu too)
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    vaciar();
  }
  document.addEventListener('click', onClick, true);
  document.addEventListener('change', onChange, true);
  window.addEventListener('keydown', onKey, true);

  // ---------- styles (inside #mesa, with its fonts, radii and greys) ----------
  const CSS = `
#mesa .cell.dlsel::before{content:'';position:absolute;inset:0;z-index:4;pointer-events:none;box-shadow:inset 0 0 0 3px var(--acc),inset 0 0 0 5px var(--on-photo)}
#mesa .mchip.dlbtn{background:var(--acc);border-color:var(--acc);color:var(--on-acc);font-weight:600}#mesa .mchip.dlbtn:hover{background:var(--acc-hover);border-color:var(--acc-hover)}
#mesa .detail[data-dlg="descargar"] .card.dlg{max-width:min((100vw - var(--md-barra, 0px)) * .94,760px);width:min((100vw - var(--md-barra, 0px)) * .94,760px)}
#mesa .dl-ops{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center;margin:10px 0 12px}
#mesa .dl-op{display:inline-flex;align-items:center;gap:0;flex-wrap:wrap}#mesa .dl-op[hidden]{display:none}
#mesa .dl-ch{position:relative;display:inline-flex}
#mesa .dl-ch input{position:absolute;opacity:0;pointer-events:none}
#mesa .dl-ch span{display:inline-flex;align-items:center;min-height:30px;padding:0 13px;border:1px solid var(--line);margin-left:-1px;background:var(--panel-2);color:var(--ink);font-size:12.5px;font-weight:400;cursor:pointer;user-select:none;-webkit-user-select:none;transition:background var(--d1) ease-out,border-color var(--d1) ease-out}
#mesa .dl-ch span:hover{background:var(--bg)}
#mesa .dl-ch:first-of-type span{border-radius:var(--r-pill) 0 0 var(--r-pill);margin-left:0;padding-left:15px}#mesa .dl-ch:last-of-type span{border-radius:0 var(--r-pill) var(--r-pill) 0;padding-right:15px}
#mesa .dl-ch input:checked+span{background:var(--ink);border-color:var(--ink);color:var(--on-ink);font-weight:var(--w-on);position:relative;z-index:1}
#mesa .dl-ch input:focus-visible+span{outline:2px solid var(--focus);outline-offset:2px}
#mesa .dl-u{margin-left:8px;font-size:12px;color:var(--mute)}
#mesa .dl-list{max-height:min(52vh,460px);overflow:auto;border-top:1px solid var(--line2);border-bottom:1px solid var(--line2)}
#mesa .dl-post{padding:10px 0;border-top:1px solid var(--line2)}#mesa .dl-post:first-child{border-top:0}
#mesa .dl-ph{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:6px;font-size:13px}#mesa .dl-ph b{font-weight:400}#mesa .dl-ph span{color:var(--mute);font-size:12px}
#mesa .dl-ph .lnk{margin-left:auto;padding:2px 4px}
#mesa .dl-pzs{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 4px}
#mesa .dl-pz{position:relative;flex:none;display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer}
#mesa .dl-pz input{position:absolute;top:5px;left:5px;z-index:2;width:16px;height:16px;margin:0;accent-color:var(--acc)}
#mesa .dl-im{position:relative;display:block;height:92px;overflow:hidden;border-radius:var(--r-xs);background:var(--cell-ph);transition:opacity var(--d1) ease-out}
#mesa .dl-im img{position:absolute;max-width:none}
#mesa .dl-pz input:not(:checked)~.dl-im{opacity:.35}
#mesa .dl-n{font-size:11px;color:var(--mute);font-variant-numeric:tabular-nums}
#mesa .dl-prog{margin:12px 0 0;display:flex;flex-direction:column;gap:5px;font-size:12px;color:var(--mute)}
#mesa .dl-barra{height:6px;border-radius:var(--r-pill);background:var(--bg-2);overflow:hidden}#mesa .dl-barra i{display:block;height:100%;width:0;background:var(--acc);transition:width .2s ease}
#mesa .dl-prog[hidden]{display:none}
#mesa .card.dl-run .dl-ch span,#mesa .card.dl-run .dl-pz{cursor:default}#mesa .card.dl-run [data-dl]{opacity:.45}
@media (max-width:560px){#mesa .dl-im{height:72px}#mesa .dl-ops{gap:8px}}`;
  I().estilo('mesa-dl-css', CSS);

  M.descargar = {
    version: VERSION, barra, marcar, elegir, vaciar, abrir, elegidas: () => (I() ? vigentes().slice() : []),
    bandeja: () => bandeja(false), bandejaN,   // the tray's chosen photos, as they are (D-281)
    _pieza: pieza, _zip: zip, _crc32: crc32,    // tests
    _off: () => { document.removeEventListener('click', onClick, true); document.removeEventListener('change', onChange, true); window.removeEventListener('keydown', onKey, true); }
  };
  (window.MESA_CARGA = window.MESA_CARGA || {}).descargar = 'ok';
  if (I() && I().S) redibujar();               // a board already open when this file arrives
})();
