// carpetas.js 1.2: folders into the tray (D-074, D-075) and the right-click menus (D-076, D-077), loaded on its own: the mesa never waits for it.
// A folder dragged onto the tray or chosen with «Subir carpeta» becomes a folder of the client's tray with its subfolders; so
// does «+ Carpeta», empty. Before an upload it says how many photos and GB and how much room is left; then a progress bar. The
// photos and their place in the tray are written by mesa.js (entrarFoto), one transaction each: the same bytes as a tray
// photo, never reduced (D-061), and a photo already here is the same file (D-022, D-069).
(function carpetasBoot() {
  'use strict';
  const M = window.MESA = window.MESA || {};
  const I = () => M._in;                       // read on every use: a reloaded mesa replaces the bridge
  const VERSION = '1.12';   // 1.12: a window you confirm goes into the button he pressed, which becomes its tick (D-1202 to D-1206). 1.11: placed and measured inside the Mesa's own width (D-813, D-814). 1.10: a stopped upload says «La Mesa se está usando en otra ventana.», as the window that looks (varias ventanas, lot 4, D-559). 1.9: the same photo exported again is compared by eye before it goes up: the same one doesn't go up, another retouch takes the place of the old one if nothing uses it, another photo goes up (D-528 to D-531). 1.8: right click anywhere in the mesa's tray; a tab gives its folder's menu without «Abrir» (D-399). 1.7: «Descargar N fotos» at the top of the mesa's tray menu, on what is chosen (D-281). 1.6: a photo over the mesa's limit (200 MB) is skipped and counted, nothing of it written (D-279). 1.5: «Pegar» on only when it would paste something (D-201). 1.4: «Nueva carpeta…» and «Subir carpeta…» in the mesa tray's right-click menu; no «Cancelar» (D-155, D-158)
  const AVISO_DESDE = 20;                      // loose photos: fewer than this go in as always, without a warning
  const SISTEMA = /^(\.|__MACOSX$|Thumbs\.db$|desktop\.ini$)/i;   // .DS_Store, ._foto.jpg (the disk is exFAT), the system's folders
  const POR_EXT = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
  const num = n => n.toLocaleString('es-ES');
  const ext = n => { const i = n.lastIndexOf('.'); return i > 0 ? n.slice(i + 1).toLowerCase() : ''; };
  const margen = () => (M.cfg && M.cfg.margenSubida != null ? M.cfg.margenSubida : I().MARGEN_SUBIDA);
  let enMarcha = null, pendiente = null;       // the upload under way ({cancelar}), what the warning is asking about
  let comparando = null;                       // the comparison under way ({cancelar}, D-528)

  // ---------- reading what was dropped or chosen: [{path: ['Sesión', 'Sub'], file}] ----------
  const archivoDe = en => new Promise((res, rej) => en.file(res, rej));
  function hijosDe(dir) {                      // readEntries gives them in batches: until one comes empty
    const r = dir.createReader(), out = [];
    return new Promise((res, rej) => { const otra = () => r.readEntries(l => { if (!l.length) return res(out); out.push(...l); otra(); }, rej); otra(); });
  }
  async function recorrer(en, path, out, av) {
    if (en.isFile) {
      try { out.items.push({ path, file: await archivoDe(en) }); } catch (e) { out.fallan++; }
      if (!(++av.n % 100)) barra(`Leyendo la carpeta: ${num(av.n)} archivos…`, null);
      return;
    }
    if (SISTEMA.test(en.name)) return;
    let hijos; try { hijos = await hijosDe(en); } catch (e) { out.fallan++; return; }
    for (const h of hijos) await recorrer(h, [...path, en.name], out, av);
  }

  // what enters and what is left out, and why
  function clasificar(items) {
    const fotos = [], otros = new Map(); let sistema = 0;
    for (const it of items) {
      const f = it.file, n = f.name;
      if (SISTEMA.test(n)) { sistema++; continue; }
      const type = I().OK_TYPES.includes(f.type) ? f.type : !f.type ? POR_EXT[ext(n)] : null;
      if (!type || !f.size) { const k = f.size ? (ext(n) ? '.' + ext(n).toUpperCase() : 'sin extensión') : 'vacíos'; otros.set(k, (otros.get(k) || 0) + 1); continue; }
      fotos.push({ path: it.path, file: f.type ? f : new File([f], n, { type, lastModified: f.lastModified }), type, orig: f });
    }
    const cmp = (a, b) => a.localeCompare(b, 'es', { numeric: true });
    fotos.sort((a, b) => cmp(a.path.join('/'), b.path.join('/')) || cmp(a.file.name, b.file.name));
    return { fotos, otros, sistema };
  }
  const textoSaltados = (c, extra = 0) => {
    const partes = [...c.otros].map(([k, n]) => `${num(n)} ${k}`);
    if (c.sistema) partes.push(`${num(c.sistema)} del sistema`);
    if (extra) partes.push(`${num(extra)} sin leer`);
    const n = [...c.otros.values()].reduce((a, b) => a + b, 0) + c.sistema + extra;
    return n ? `${num(n)} ${n === 1 ? 'archivo saltado' : 'archivos saltados'} (${partes.join(', ')})` : '';
  };
  const carpetasDe = fotos => { const r = new Set(); fotos.forEach(x => x.path.forEach((_, i) => r.add(x.path.slice(0, i + 1).join('\u0000')))); return [...r].sort((a, b) => a.split('\u0000').length - b.split('\u0000').length); };

  // ---------- the same photo, exported again (D-528) ----------
  // A photo with the name of one of this client's that is already here and another weight is compared with it by eye, small: the
  // new one from its own whole decoding (the one its thumbnail needs, kept for the upload), the one here from its thumbnail. They
  // must measure the same in pixels; then the drawing, in grey with its light and contrast evened out (ranks: it stands a
  // retouch), and the colour. The same drawing and colour (only its metadata or its compression changed): «igual», it doesn't go
  // up. The same drawing, another light or colour: «retoque». Another drawing: another photo (the camera repeats its counter).
  // Measured with real photos (02/12/2026): recompressed, drawing 1.000 and colour 0.3; retouched, drawing 0.96 or more and colour
  // 4 to 18; moved 1 % or zoomed 3 %, drawing 0.72 or less; another photo, about 0. Never between clients (fotosPorNombre).
  const N = 64, DIBUJO = 0.9, RANGOS = 0.035, COLOR = 1.5, BLOQUE = 3, A_LA_VEZ = 2;
  async function muestra(blob) {               // its RGBA at N × N, halving (the same in every browser: no reduced decoding)
    const bm = await createImageBitmap(blob);
    let c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; c.getContext('2d').drawImage(bm, 0, 0); bm.close && bm.close();
    while (c.width > N * 2 || c.height > N * 2) {
      const d = document.createElement('canvas'); d.width = Math.max(N, Math.round(c.width / 2)); d.height = Math.max(N, Math.round(c.height / 2));
      const x = d.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, d.width, d.height); c.width = c.height = 1; c = d;
    }
    const d = document.createElement('canvas'); d.width = d.height = N; const x = d.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, N, N);
    return x.getImageData(0, 0, N, N).data;
  }
  function comparar(pa, pb) {                  // 'igual' | 'retoque' | 'otra', and its figures
    const gris = p => { const y = new Float32Array(N * N); for (let i = 0; i < N * N; i++) y[i] = 0.299 * p[i * 4] + 0.587 * p[i * 4 + 1] + 0.114 * p[i * 4 + 2]; return y; };
    const rangos = y => {                      // each pixel's place among the others, 0 to 1 (ties share it): any curve of light gives the same
      const o = [...y.keys()].sort((a, b) => y[a] - y[b]), r = new Float32Array(y.length);
      for (let i = 0; i < o.length;) { let j = i; while (j + 1 < o.length && y[o[j + 1]] === y[o[i]]) j++; const v = (i + j) / 2 / (o.length - 1); for (let k = i; k <= j; k++) r[o[k]] = v; i = j + 1; }
      return r;
    };
    const grad = y => { const g = new Float32Array(2 * (N - 1) * (N - 1)); let k = 0; for (let r = 0; r < N - 1; r++) for (let c = 0; c < N - 1; c++) { g[k++] = y[r * N + c + 1] - y[r * N + c]; g[k++] = y[(r + 1) * N + c] - y[r * N + c]; } return g; };
    const norm = v => { let m = 0; v.forEach(x => { m += x; }); m /= v.length; let s = 0; v.forEach(x => { s += (x - m) ** 2; }); s = Math.sqrt(s / v.length) || 1; return v.map(x => (x - m) / s); };
    const ra = rangos(gris(pa)), rb = rangos(gris(pb)), ga = norm(grad(ra)), gb = norm(grad(rb));
    let dib = 0, ran = 0, col = 0, peor = 0;
    for (let i = 0; i < ga.length; i++) dib += ga[i] * gb[i];
    dib /= ga.length;
    for (let i = 0; i < ra.length; i++) ran += Math.abs(ra[i] - rb[i]);
    ran /= ra.length;
    const dif = i => (Math.abs(pa[i] - pb[i]) + Math.abs(pa[i + 1] - pb[i + 1]) + Math.abs(pa[i + 2] - pb[i + 2])) / 3;
    for (let i = 0; i < pa.length; i += 4) col += dif(i);
    col /= N * N;
    for (let by = 0; by < N; by += 8) for (let bx = 0; bx < N; bx += 8) { let t = 0; for (let y = by; y < by + 8; y++) for (let x = bx; x < bx + 8; x++) t += dif((y * N + x) * 4); peor = Math.max(peor, t / 64); }
    const t = dib < DIBUJO || ran > RANGOS ? 'otra' : col < COLOR && peor < BLOQUE ? 'igual' : 'retoque';
    return { t, dib, ran, col, peor };
  }
  async function minis(plan, fotos) {          // the two pictures of the first six retouches the warning shows (fotos' order)
    for (const it of fotos.filter(x => (plan.por.get(x) || {}).t === 'retoque').slice(0, 6)) {
      const r = plan.por.get(it);
      if (r.vAnt === undefined) r.vAnt = await mini(r.ant);
      if (r.vNueva === undefined) r.vNueva = await mini(plan.pre.get(it) && plan.pre.get(it).thumb);
    }
  }
  async function mini(blob) {                  // a small picture for the warning, inside the page (nothing to let go of later)
    try {
      const bm = await createImageBitmap(blob), k = 160 / Math.max(bm.width, bm.height), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(bm.width * k)); c.height = Math.max(1, Math.round(bm.height * k));
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bm, 0, 0, c.width, c.height); bm.close && bm.close();
      return c.toDataURL('image/jpeg', 0.82);
    } catch (e) { return ''; }
  }
  // fotos [{path, file, type}] -> {por: Map(item -> {t: 'ya' | 'igual' | 'retoque' | 'sinBajar' | 'nueva', id | item, sustituye,
  // uso, ant, nueva}), pre: Map(item -> {w, h, thumb}), hay, nRet, cancelada}. A name repeated in this upload: compared with the
  // first, as if it were here already (item). Only the candidates are decoded, two at a time; past a second, a bar with «Cancelar».
  async function analizar(fotos) {
    const cliente = I().S && I().S.client, idx = await I().indiceFotos(), nom = await I().fotosPorNombre(), por = new Map(), pre = new Map(), antes = new Map(), mira = [];
    for (const it of fotos) {
      const n = it.file.name;
      if (idx.has(n + '|' + it.file.size)) { por.set(it, { t: 'ya', id: idx.get(n + '|' + it.file.size) }); continue; }
      const prev = antes.get(n) || [];
      if ((nom.get(n) || []).length || prev.length) mira.push({ it, ids: nom.get(n) || [], prev: prev.slice() }); else por.set(it, { t: 'nueva' });
      antes.set(n, [...prev, it]);
    }
    if (!mira.length) return { por, pre, hay: false, nRet: 0, cliente };
    const yo = comparando = { cancelar: false }, t0 = Date.now(), decod = [...new Set(mira.flatMap(m => [m.it, ...m.prev]))];
    let i = 0, hechas = 0, ahora = decod[0].file.name;
    const pinta = () => { if (comparando === yo && Date.now() - t0 >= 1000) barra(`Comparando ${num(Math.min(hechas + 1, decod.length))} de ${num(decod.length)} · ${ahora}`, hechas / decod.length); };
    const tic = setTimeout(pinta, 1000);       // past a second, the bar with «Cancelar», also while a big one decodes
    try {
      const uno = async it => {
        ahora = it.file.name;
        try { pre.set(it, await I().makeThumb(it.file)); } catch (e) { /* a damaged one goes up as always and fails there */ }
        hechas++; pinta();
      };
      await Promise.all(Array.from({ length: Math.min(A_LA_VEZ, decod.length) }, async () => { while (i < decod.length && !yo.cancelar) await uno(decod[i++]); }));
      const parada = () => yo.cancelar && { por, pre, cancelada: true, cliente };
      if (yo.cancelar) return parada();
      const info = new Map(), mu = new Map();   // the ones here (one per name and weight: a copy is the same photo), their samples
      for (const id of new Set(mira.flatMap(m => m.ids))) { const x = await I().fotoParaComparar(id); if (x) info.set(id, x); }
      const muestraDe = async (k, blob) => { if (!mu.has(k)) mu.set(k, await muestra(blob).catch(() => null)); return mu.get(k); };
      const vaComoNueva = q => { const r = por.get(q); return !!r && (r.t === 'nueva' || r.t === 'sinBajar' || r.t === 'retoque'); };   // a retouch that stays: settled below
      for (const { it, ids, prev } of mira) {
        const p = pre.get(it); if (!p) { por.set(it, { t: 'nueva' }); continue; }
        const mi = await muestraDe(it, p.thumb); if (!mi) { por.set(it, { t: 'nueva' }); continue; }
        const grupos = new Map();              // name|size -> its ids, the one in the tray first
        let pend = false;                      // an id without its record (an old index) is not compared: it isn't a photo of here
        ids.forEach(id => { const x = info.get(id); if (!x) return; const k = x.name + '|' + x.size; grupos.set(k, [...(grupos.get(k) || []), x].sort((a, b) => b.enBandeja - a.enBandeja)); });
        let igual = null; const ret = [];
        for (const [k, l] of grupos) {
          const x = l[0];
          if (l.some(y => y.pendiente)) { pend = true; continue; }   // not arrived here (D-256): not compared
          if (x.w !== p.w || x.h !== p.h) continue;
          const v = comparar(mi, await muestraDe(k, x.thumb) || new Uint8ClampedArray(N * N * 4));
          if (v.t === 'igual') { igual = { id: x.id }; break; }
          if (v.t === 'retoque') ret.push({ id: x.id, thumb: x.thumb });
        }
        if (!igual) for (const q of prev) {
          const pq = pre.get(q); if (!vaComoNueva(q) || !pq || pq.w !== p.w || pq.h !== p.h) continue;
          const v = comparar(mi, await muestraDe(q, pq.thumb) || new Uint8ClampedArray(N * N * 4));
          if (v.t === 'igual') { igual = { item: q }; break; }
          if (v.t === 'retoque') ret.push({ item: q, thumb: pq.thumb });
        }
        if (igual) por.set(it, { t: 'igual', ...igual });
        else if (ret.length === 1 && !pend) por.set(it, { t: 'retoque', id: ret[0].id, item: ret[0].item, ant: ret[0].thumb });
        else por.set(it, { t: pend ? 'sinBajar' : 'nueva' });
      }
      if (yo.cancelar) return parada();
      const rets = [...por.entries()].filter(([, r]) => r.t === 'retoque');
      const us = rets.some(([, r]) => r.id) ? await I().fotosUsadas(rets.filter(([, r]) => r.id).map(([, r]) => r.id)) : new Map();
      for (const [it, r] of rets) {
        if (r.item) {                          // of the first of this upload: replaces it if that one goes in as a new one
          const q = por.get(r.item);
          if (q.t === 'retoque' && !q.sustituye) { r.t = 'nueva'; delete r.item; } else r.sustituye = true;
        } else if (!us) r.uso = 'nose';        // it can't be known: the old one stays (D-530)
        else if (us.has(r.id)) r.uso = us.get(r.id); else r.sustituye = true;
      }
      // one photo here taken by more than one of this upload (D-530): with one the same, nothing replaces it; with two retouches,
      // only the first. The others go in as new ones: the old one is never deleted while one of this upload still names it
      const toma = new Map();
      por.forEach((r, it) => { if (r.id && (r.t === 'ya' || r.t === 'igual' || r.t === 'retoque')) toma.set(r.id, [...(toma.get(r.id) || []), r]); });   // «ya»: the very same file names it too
      toma.forEach(l => {
        let libre = !l.some(r => r.t !== 'retoque' || !r.sustituye);
        l.forEach(r => { if (r.t !== 'retoque' || !r.sustituye) return; if (libre) { libre = false; return; } r.t = 'nueva'; delete r.sustituye; delete r.id; delete r.ant; });
      });
      rets.splice(0, rets.length, ...rets.filter(([, r]) => r.t === 'retoque'));
      await minis({ por, pre }, fotos);
      if (yo.cancelar) return parada();
      const hay = [...por.values()].some(r => r.t === 'igual' || r.t === 'retoque');
      return { por, pre, hay, nRet: rets.length, cliente };
    } finally { clearTimeout(tic); if (comparando === yo) comparando = null; barra(null); }
  }

  // ---------- the warning ----------
  // ctx: {titulo, a: where they go, carpetas, espacio: {libre, m, persistida}, saltados}. With the same photo exported again (D-529):
  // how many are new, how many are here already (the same ones and the ones exported again, in one line), each «otro retoque»
  // with its two pictures and what happens to it, and «Subir N» with «Subir las N igualmente», as today. Without, as today.
  function textoAviso(fotos, plan, ctx) {
    const pes = I().pesoTxt, esc = I().esc, l = t => fotos.filter(it => (plan.por.get(it) || { t: 'nueva' }).t === t || (t === 'nueva' && (plan.por.get(it) || {}).t === 'sinBajar'));
    const nuevas = l('nueva'), ya = l('ya'), iguales = l('igual'), rets = l('retoque'), sinBajar = fotos.filter(it => (plan.por.get(it) || {}).t === 'sinBajar');
    const sust = rets.filter(it => plan.por.get(it).sustituye), bNuevas = nuevas.reduce((n, x) => n + x.file.size, 0), bytes = bNuevas + sust.reduce((n, x) => n + x.file.size, 0);
    const nYa = ya.length + iguales.length, sube = nuevas.length + sust.length, una = fotos.length === 1, donde = `${ctx.carpetas ? ` en ${num(ctx.carpetas)} ${ctx.carpetas === 1 ? 'carpeta' : 'carpetas'}` : ''}, a ${ctx.a}`;
    let h = !plan.hay ? `<p><b>${num(fotos.length)} ${fotos.length === 1 ? 'foto' : 'fotos'} · ${pes(bNuevas)}</b>${donde}.</p>`
      : nuevas.length ? `<p><b>${num(nuevas.length)} ${nuevas.length === 1 ? 'foto nueva' : 'fotos nuevas'} · ${pes(bNuevas)}</b>${donde}.</p>`
      : `<p>${una ? 'Va' : 'Van'} a ${ctx.a}${ctx.carpetas ? `, en ${num(ctx.carpetas)} ${ctx.carpetas === 1 ? 'carpeta' : 'carpetas'}` : ''}.</p>`;   // nothing new: where they go
    const Una = t => (una ? t.charAt(0).toUpperCase() + t.slice(1) : 'Una ' + t);   // with a single photo, without «Una»
    if (nYa && !iguales.length) h += `<p>${nYa === 1 ? Una('ya está en la Mesa: se usa el mismo archivo y no ocupa más') : `${num(nYa)} ya están en la Mesa: se usan los mismos archivos y no ocupan más`}.</p>`;
    else if (nYa) h += `<p>${nYa === 1 ? Una('ya está en la Mesa y no se sube: es la misma foto, exportada otra vez')
      : `${num(nYa)} ya están en la Mesa y no se suben: ${iguales.length === nYa ? 'son las mismas fotos, exportadas otra vez' : iguales.length === 1 ? 'una es la misma foto, exportada otra vez' : `${num(iguales.length)} son las mismas fotos, exportadas otra vez`}`}.</p>`;
    if (rets.length) {
      const fila = it => {
        const r = plan.por.get(it), que = r.sustituye ? 'La nueva sustituye a la anterior, que no se usa. No se puede deshacer.' : r.uso === 'nose' ? 'Se queda la anterior y la nueva no se sube: no se pudo comprobar si la anterior se usa.' : `Se queda la anterior, que ${esc(r.uso)}; la nueva no se sube.`;
        const fotoDe = (u, alt) => (u ? `<img src="${u}" alt="${alt}">` : `<i class="cp-sin" aria-hidden="true"></i>`);
        return `<li${r.sustituye ? '' : ' class="queda"'}><span class="cp-par">${fotoDe(r.vAnt, 'La de la Mesa')}<svg class="cp-fl" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>${fotoDe(r.vNueva, 'La nueva')}</span><span class="cp-rt"><b title="${esc(it.file.name)}">${esc(it.file.name)}</b><span>${que}</span></span></li>`;
      };
      h += `<p>${rets.length === 1 ? Una('tiene') : `${num(rets.length)} tienen`} otro retoque.</p>`
        + `<ul class="cp-ret">${rets.slice(0, 6).map(fila).join('')}</ul>${rets.length > 6 ? `<p class="cp-mas">y ${num(rets.length - 6)} más</p>` : ''}`;
    }
    if (sinBajar.length) h += `<p>${sinBajar.length === 1 ? Una('no se puede comparar') : `${num(sinBajar.length)} no se pueden comparar`}: la de la Mesa aún no ha llegado a este ordenador. Se ${sinBajar.length === 1 ? 'sube' : 'suben'} como ${sinBajar.length === 1 ? 'nueva' : 'nuevas'}.</p>`;
    const e = ctx.espacio;
    if (e) h += (e.libre != null ? `<p>Quedan ${pes(e.libre)} libres para la Mesa, según el navegador.</p>` : '')
      + (e.libre != null && bytes > e.libre - e.m ? `<p><b>No cabe todo:</b> la subida se para cuando queden ${pes(e.m)} libres, y lo subido se queda en su carpeta.</p>` : '')
      + (e.persistida ? '' : '<p>El navegador no garantiza conservar estas fotos si el disco se llena: deja espacio libre y guarda los originales en el disco.</p>');
    if (ctx.saltados) h += `<p>${esc(ctx.saltados)}.</p>`;
    const todas = plan.hay ? `<button type="button" class="lnk" data-act="cp-todas">${una ? 'Subirla igualmente' : `Subir las ${num(fotos.length)} igualmente`}</button>` : '';
    return h + `<div class="form"><div class="row">${todas}<button type="button" class="btn" data-act="cp-ir">${!plan.hay ? 'Subir' : sube ? `Subir ${num(sube)}` : una ? 'Usar la de la Mesa' : 'Usar las de la Mesa'}</button></div></div>`;   // no «Cancelar»: the × (D-155)
  }
  function mostrar(fotos, plan, ctx) {
    I().showDialog('subircarpeta', `<button class="x" data-act="close" aria-label="Cerrar">×</button><h3>${ctx.titulo}</h3>` + textoAviso(fotos, plan, ctx));
    const x = I().root().querySelector('.detail .card > .x'); if (x) x.focus();   // the safe one (it was on the page): Enter closes
  }
  // another client opened while comparing: what it found is the other client's (D-528); nothing goes up
  const otroCliente = plan => { if (I().S && I().S.client === plan.cliente) return false; I().toast('Has cambiado de cliente: no se ha subido nada.'); return true; };
  const sinPlan = (fotos, idx) => ({ por: new Map(fotos.map(it => [it, { t: idx.has(it.file.name + '|' + it.file.size) ? 'ya' : 'nueva' }])), pre: new Map(), hay: false, nRet: 0 });
  // the warning closed by the ×, Esc, a click outside or another window: a question from a post gets nothing (D-531)
  function cerrado() { const p = pendiente; pendiente = null; if (p && p.casilla) p.casilla(null); }
  async function preparar(items, destino, fallan = 0) {
    const c = clasificar(items), { fotos } = c;
    if (comparando) { I().toast('Ya hay una subida en marcha.'); return null; }   // never two comparisons at once (D-528)
    barra(null);
    if (!fotos.length) { I().toast(`No hay fotos que subir.${textoSaltados(c, fallan) ? ' ' + textoSaltados(c, fallan) + '.' : ''}`, { ms: 8000 }); return null; }
    let plan = null;
    try { plan = await analizar(fotos); } catch (e) { plan = null; }   // it can't compare: as before
    if (plan && plan.cancelada) { I().toast('Subida cancelada: no se ha subido nada.'); return null; }
    if (plan && otroCliente(plan)) return null;
    if (!plan) plan = sinPlan(fotos, await I().indiceFotos());
    const carpetas = carpetasDe(fotos), e = await M.espacio(), esc = I().esc;
    const top = [...new Set(fotos.filter(x => x.path.length).map(x => x.path[0]))], dest = destino && (I().S.carpetas.find(x => x.id === destino) || {}).name;
    const titulo = top.length === 1 ? `Subir «${esc(top[0])}»` : top.length > 1 ? `Subir ${num(top.length)} carpetas` : `Subir ${num(fotos.length)} fotos`;
    mostrar(fotos, plan, { titulo, a: dest ? `«${esc(dest)}»` : 'la bandeja', carpetas: carpetas.length, saltados: textoSaltados(c, fallan),
      espacio: { libre: e.cupo != null ? Math.max(0, e.cupo - (e.usado || 0)) : null, m: margen(), persistida: e.persistida } });
    pendiente = { c, destino, fallan, plan };   // after the window: opening it closes what was asked before
    return pendiente;
  }
  // files dropped on a post (addFilesNow, D-531): {pre, usar: Map(file -> the photo here it is), sust: Map(file -> the one it
  // replaces)}, or null (nothing goes in). With «otro retoque», always the warning; the same ones, without asking.
  async function paraCasilla(files, into) {
    const vacio = { pre: new Map(), usar: new Map(), sust: new Map() };
    if (!I().S || comparando || enMarcha) return vacio;
    let plan; const fotos = files.map(file => ({ path: [], file, type: file.type, orig: file }));
    try { plan = await analizar(fotos); } catch (e) { return vacio; }
    if (plan.cancelada) { I().toast('Subida cancelada: no se ha subido nada.'); return null; }
    if (otroCliente(plan)) return null;
    plan.por.forEach((v, it) => { if (!v.id && (v.t === 'igual' || v.t === 'retoque')) plan.por.set(it, { t: 'nueva' }); });   // two of this drop with one name: both go in, as before (D-531)
    plan.nRet = [...plan.por.values()].filter(v => v.t === 'retoque').length;
    plan.hay = [...plan.por.values()].some(v => v.t === 'igual' || v.t === 'retoque');
    await minis(plan, fotos);
    const res = { pre: new Map([...plan.pre].map(([it, v]) => [it.file, v])), usar: new Map(), sust: new Map() };
    if (plan.nRet) {
      const esc = I().esc, s = into && I().slot(into);
      mostrar(fotos, plan, { titulo: fotos.length === 1 ? `Subir «${esc(fotos[0].file.name)}»` : `Subir ${num(fotos.length)} fotos`, a: s ? `«${esc(s.name)}»` : 'la publicación' });
      const v = await new Promise(r => { pendiente = { casilla: r }; });
      if (!v) return null;
      if (v === 'todas') return res;
    }
    plan.por.forEach((v, it) => {
      if (v.t === 'igual' && v.id) res.usar.set(it.file, v.id);
      else if (v.t === 'retoque' && v.id) (v.sustituye ? res.sust : res.usar).set(it.file, v.id);
    });
    return res;
  }

  // ---------- the upload ----------
  function barra(txt, frac) {
    const root = I().root && I().root(), tray = root && root.querySelector('.tray');
    let b = tray && tray.querySelector('.cpprog');
    if (txt == null) { if (b) b.remove(); return; }
    if (!tray) return;
    if (!b) {
      b = document.createElement('div'); b.className = 'cpprog';
      b.innerHTML = '<div class="cpt"><span class="cptx"></span><button type="button" class="btn2" data-act="cp-cancelar">Cancelar</button></div><div class="cpbar"><i></i></div>';
      tray.querySelector('.trayhead').after(b);
    }
    b.querySelector('.cptx').textContent = txt;
    b.querySelector('.btn2').hidden = !(enMarcha || comparando);
    b.querySelector('.cpbar').hidden = frac == null;
    if (frac != null) b.querySelector('i').style.width = `${Math.round(frac * 1000) / 10}%`;
  }
  const pintar = () => { I().renderTray(); if (M.libre && M.libre.bandeja) M.libre.bandeja(); };
  async function subirYa({ c, destino, fallan = 0, plan = null }) {
    if (enMarcha) { I().toast('Ya hay una subida en marcha.'); return null; }
    const sb = await I().empezarSubida();
    if (!sb) { I().toast('Ahora no se puede subir: abre un mes o espera a que termine lo que está en marcha.'); return null; }
    if (plan && plan.cliente !== sb.client) plan = null;   // compared for another client: as before (D-528)
    const yo = enMarcha = { cancelar: false }, ids = new Map(), creadas = [], { fotos } = c, idDe = new Map();   // idDe: each photo's file, as it goes in (D-528)
    const r = { total: fotos.length, subidas: 0, yaEstaban: 0, sustituidas: 0, danadas: 0, grandes: 0, bytes: 0, parada: null, saltados: textoSaltados(c, fallan), carpetas: 0 };
    try {
      for (const k of carpetasDe(fotos)) {     // all of them first: a sister with the same name is the same folder (D-069)
        const p = k.split('\u0000'), padre = p.length > 1 ? ids.get(p.slice(0, -1).join('\u0000')) : destino || null;
        const h = M.crearCarpeta(p[p.length - 1], padre);
        if (h.error) throw new Error(h.error);
        ids.set(k, h.id); if (!h.ya) creadas.push(h.id);
      }
      r.carpetas = creadas.length;
      await M.flush();
      let t = 0;
      for (let i = 0; i < fotos.length; i++) {
        if (yo.cancelar) { r.parada = 'cancelada'; break; }
        if (!(i % 20) && margen() > 0) {
          const e = await M.espacio();
          if (e.cupo != null && e.cupo - (e.usado || 0) < margen()) { r.parada = 'espacio'; break; }
        }
        const x = fotos[i], cid = x.path.length ? ids.get(x.path.join('\u0000')) : destino || null;
        barra(`Subiendo ${num(i + 1)} de ${num(fotos.length)} · ${x.file.name}`, i / fotos.length);
        try {
          const v = plan && plan.por.get(x), o = {};
          if (plan && plan.pre.get(x)) o.pre = plan.pre.get(x);   // decoded while comparing: not twice
          if (v && (v.t === 'igual' || (v.t === 'retoque' && !v.sustituye))) { const id = v.id || idDe.get(v.item); if (id) sb.idx.set(x.file.name + '|' + x.file.size, id); }   // the one here, also in this folder
          else if (v && v.t === 'retoque') { const id = v.id || idDe.get(v.item); if (id) o.sustituye = id; }   // in the old one's place (D-530)
          const h = await I().entrarFoto(sb, cid, x.file, x.type, o);
          idDe.set(x, h.id);
          if (h.nuevo) { r.subidas++; r.bytes += h.bytes; if (h.sustituyo) r.sustituidas++; } else r.yaEstaban++;
        } catch (e) {
          if (e && (e.name === 'QuotaExceededError' || /quota/i.test(String(e.message)))) { r.parada = 'espacio'; break; }
          if (e && e.name === 'MesaLocked') { r.parada = 'pestaña'; break; }
          if (e && e.name === 'ArchivoGrande') r.grandes++; else r.danadas++;   // D-279
        }
        if (Date.now() - t > 1500) { t = Date.now(); pintar(); }
      }
    } catch (e) { r.parada = 'error'; r.error = String((e && e.message) || e); }
    enMarcha = null;
    barra(null);
    await I().acabarSubida(sb, creadas);
    pintar();
    informar(r);
    return r;
  }
  function informar(r) {
    const pes = I().pesoTxt, esc = I().esc;
    const hechas = [r.subidas ? `${num(r.subidas)} ${r.subidas === 1 ? 'foto subida' : 'fotos subidas'} (${pes(r.bytes)})` : '', r.sustituidas ? `${num(r.sustituidas)} ${r.sustituidas === 1 ? 'sustituye a la anterior' : 'sustituyen a las anteriores'}` : '', r.yaEstaban ? `${num(r.yaEstaban)} ya ${r.yaEstaban === 1 ? 'estaba' : 'estaban'}` : '', r.danadas ? `${num(r.danadas)} no se ${r.danadas === 1 ? 'pudo leer' : 'pudieron leer'}` : '', r.grandes ? `${num(r.grandes)} de más de ${pes(I().limiteArchivo())} sin subir` : '', r.saltados].filter(Boolean).join(' · ') || 'Nada subido';
    if (r.parada === 'espacio' || r.parada === 'error' || r.parada === 'pestaña') {
      const por = r.parada === 'espacio' ? `No queda espacio: la subida se ha parado para dejar ${pes(margen())} libres.` : r.parada === 'pestaña' ? 'La Mesa se está usando en otra ventana.' : `Ha fallado: ${r.error}.`;
      I().showDialog('subidaparada', `<button class="x" data-act="close" aria-label="Cerrar">×</button><h3>Subida parada</h3><p>${esc(por)}</p><p>${esc(hechas)}, de ${num(r.total)}.</p><p>Lo subido se queda en su carpeta. Para seguir, vuelve a subir la misma carpeta: lo que ya está no se repite.</p>`);   // no «Entendido»: the × (D-155)
      const x = I().root().querySelector('.detail .card > .x'); if (x) x.focus();
      return;
    }
    I().toast(`${r.parada === 'cancelada' ? 'Subida cancelada: ' : ''}${hechas}.`, { ms: 10000 });
  }

  // ---------- the ways in ----------
  // subir: items [{path, file}], into destino (a folder's id or null). sinAviso: straight away, and it gives what happened.
  function subir(items, destino = null, o = {}) {
    if (o.sinAviso) return subirYa({ c: clasificar(items), destino, fallan: o.fallan || 0 });
    return preparar(items, destino, o.fallan || 0);
  }
  async function desdeEntradas(entradas, destino = null, o = {}) {
    if (enMarcha || comparando) { I().toast('Ya hay una subida en marcha.'); return null; }
    barra('Leyendo la carpeta…', null);
    const out = { items: [], fallan: 0 }, av = { n: 0 };
    for (const en of entradas) await recorrer(en, [], out, av);
    barra(null);
    return subir(out.items, destino, { ...o, fallan: out.fallan });
  }
  // photos without a folder: a few go in as always; many, with the warning. A few with the same photo exported again (D-529):
  // the same ones don't go up, with a short notice that can upload them; one with another retouch, the warning.
  async function elegidas(files, destino = null) {
    if (files.length >= AVISO_DESDE) return subir(files.map(file => ({ path: [], file })), destino);
    const c = clasificar(files.map(file => ({ path: [], file }))), op = o => Object.assign({}, destino ? { carpeta: destino } : {}, o);
    if (enMarcha || comparando) return M.addFiles(files, null, op());   // with an upload under way, as before: nothing compared (D-528)
    let plan = null;
    try { if (c.fotos.length && I().S) plan = await analizar(c.fotos); } catch (e) { plan = null; }
    if (plan && plan.cancelada) { I().toast('Subida cancelada: no se ha subido nada.'); return []; }
    if (plan && otroCliente(plan)) return [];
    const pre = new Map(plan ? [...plan.pre].map(([it, v]) => [it.orig, v]) : []);
    const de = t => (plan ? c.fotos.filter(it => (plan.por.get(it) || {}).t === t) : []), iguales = de('igual'), sinBajar = de('sinBajar');
    if (!plan || (!plan.hay && !sinBajar.length)) return M.addFiles(files, null, op({ pre }));
    if (plan.nRet) {                           // another retouch: the warning (and the upload of folders)
      mostrar(c.fotos, plan, { titulo: c.fotos.length === 1 ? `Subir «${I().esc(c.fotos[0].file.name)}»` : `Subir ${num(c.fotos.length)} fotos`, a: destino ? `«${I().esc((I().S.carpetas.find(x => x.id === destino) || {}).name || '')}»` : 'la bandeja' });
      pendiente = { c, destino, fallan: 0, plan };
      return pendiente;
    }
    const fuera = new Set(iguales.map(it => it.orig)), got = await M.addFiles(files.filter(f => !fuera.has(f)), null, op({ pre }));
    if (destino && I().S) {                    // the one here goes into the folder too, as when a folder comes up
      const sb = { client: I().S.client, idx: new Map(), paso: Promise.resolve() };
      for (const it of iguales) { const v = plan.por.get(it); if (!v.id) continue; sb.idx.set(it.file.name + '|' + it.file.size, v.id); try { await I().entrarFoto(sb, destino, it.file, it.type); } catch (e) { /* it stays where it was */ } }
    }
    const n = iguales.length, b = sinBajar.length;
    const txt = [n ? `${n === 1 ? 'Una ya estaba' : `${num(n)} ya estaban`} en la Mesa: no se ${n === 1 ? 'ha' : 'han'} subido` : '', b ? `${b === 1 ? 'una no se pudo comparar' : `${num(b)} no se pudieron comparar`} (la de la Mesa aún no ha llegado a este ordenador): se ${b === 1 ? 'ha' : 'han'} subido` : ''].filter(Boolean).join('; ');
    const t = txt.charAt(0).toUpperCase() + txt.slice(1) + '.';
    const cli = plan.cliente;
    if (n) I().toast(t, { action: n === 1 ? 'Subirla' : 'Subirlas', ms: 10000, onAction: () => { if (!I().S || I().S.client !== cli) { I().toast('Has cambiado de cliente: no se ha subido nada.'); return; } M.addFiles(iguales.map(it => it.orig), null, op()); } });
    else I().toast(t, { ms: 8000 });
    return got;
  }
  // from a drop: entries must be asked for before anything is awaited
  function soltar(dt, destino = null) {
    const en = [...(dt.items || [])].filter(i => i.kind === 'file').map(i => (i.webkitGetAsEntry ? i.webkitGetAsEntry() : null)).filter(Boolean);
    if (en.some(x => x.isDirectory)) return desdeEntradas(en, destino);
    return elegidas([...(dt.files || [])], destino);
  }
  function elegirCarpeta(destino) {            // needs the click: nothing is awaited before it
    const i = document.createElement('input');
    i.type = 'file'; i.hidden = true; i.multiple = true; i.webkitdirectory = true;
    i.addEventListener('change', () => {
      const items = [...i.files].map(file => ({ path: (file.webkitRelativePath || '').split('/').slice(0, -1).filter(Boolean), file }));
      i.remove();
      const buenas = items.filter(x => !x.path.some(p => SISTEMA.test(p)));   // a system folder, as when it is dragged
      if (buenas.length) subir(buenas, destino);
    });
    i.addEventListener('cancel', () => i.remove());
    document.body.append(i);
    i.click();
  }
  function pedirNombre(padre = I().trayCarpeta) {
    const esc = I().esc, dentro = padre && (I().S.carpetas.find(x => x.id === padre) || {}).name;
    I().showDialog('nuevacarpeta', `<button class="x" data-act="close" aria-label="Cerrar">×</button><h3>Nueva carpeta</h3>${dentro ? `<p>Dentro de «${esc(dentro)}».</p>` : ''}`   // D-156 and D-155
      + '<form class="form" data-form="cp-nueva" autocomplete="off"><label for="cp-nombre">Nombre</label><input id="cp-nombre" name="nombre" type="text" maxlength="80" required><div class="row"><button type="submit" class="btn">Crear</button></div></form>');
    const form = I().root().querySelector('.detail form[data-form="cp-nueva"]');
    form.addEventListener('submit', e => {
      e.preventDefault(); e.stopPropagation();
      const c = I().confirma(e.submitter, { e }), r = M.crearCarpeta(form.nombre.value, padre);
      I().closeDetail(c, r.error || r.ya ? false : 'larga');
      if (r.error) I().toast(r.error); else if (r.ya) I().toast('Ya hay una carpeta con ese nombre aquí.');
    });
  }
  function accion(act) {
    if (act === 'cp-nueva') pedirNombre();
    else if (act === 'cp-subir') elegirCarpeta(I().trayCarpeta);
    else if (act === 'cp-ir' || act === 'cp-todas') {   // «Subir N» / «Subir las N igualmente», as today (D-529)
      const p = pendiente; pendiente = null; I().closeDetail();
      if (!p) return;
      if (p.casilla) p.casilla(act === 'cp-ir' ? 'si' : 'todas');
      else subirYa(act === 'cp-ir' || !p.plan ? p : { ...p, plan: { por: new Map(), pre: p.plan.pre, cliente: p.plan.cliente } });
    }
    else if (act === 'cp-cancelar') { if (enMarcha) enMarcha.cancelar = true; if (comparando) comparando.cancelar = true; }
  }

  // ---------- the right-click menu of a folder, in the mesa's tray and in the editor's (D-076) ----------
  let menuAbierto = null;
  function cerrarMenu() {
    if (!menuAbierto) return;
    const m = menuAbierto; menuAbierto = null;
    m.el.remove();
    document.removeEventListener('pointerdown', m.fuera, true); document.removeEventListener('keydown', m.tecla, true);
    window.removeEventListener('blur', cerrarMenu); window.removeEventListener('resize', cerrarMenu); document.removeEventListener('scroll', cerrarMenu, true);
  }
  // what ⌘C takes from this click: the chosen, if the one clicked is among them; if not, only that one
  function loteDe(t) {
    const en = M.libre && M.libre.abierto() && M.libre.trayLote ? M.libre.trayLote() : I().trayLote();
    if (t.id) return en.carpetas.includes(t.id) ? en : { files: [], carpetas: [t.id] };
    if (t.file) return en.files.includes(t.file) ? en : { files: [t.file], carpetas: [] };
    return en;
  }
  const pegaAlgo = hacia => (I().trayPegaAlgo ? I().trayPegaAlgo(hacia) : I().trayPuedePegar());
  function abrirMenu(x, y, id, t = { id }) {
    cerrarMenu();
    const root = I().root(), c = id && I().S && I().S.carpetas.find(q => q.id === id); if (id && !c) return;
    const it = (a, t, on = true, kb = '', tip = '') => `<button type="button" role="menuitem" data-a="${a}"${on ? '' : ' disabled'}${tip ? ` title="${I().esc(tip)}"` : ''}>${t}${kb ? `<span class="kb">${kb}</span>` : ''}</button>`;
    const el = document.createElement('div'); el.className = 'cpmenu'; el.setAttribute('role', 'menu');
    const aqui = t.donde !== undefined ? t.donde : I().trayCarpeta;   // where the hole's menu acts: the fixed tab's own place (D-399), else what the tray shows
    const copiable = !!(t.id || t.file), pegable = pegaAlgo(id || aqui);   // «Pegar» on only when it would paste something (D-201)
    // in the mesa's tray (not the editor's, D-075) the menu ends with what «+ Carpeta» and «Subir carpeta» did: they create or
    // upload in what the tray has open (D-158)
    const crear = t.mesa ? '<hr>' + it('nueva', 'Nueva carpeta…') + it('subir', 'Subir carpeta…') : '';
    // in the mesa's tray, on what is chosen (or on an empty spot) with something chosen: «Descargar N fotos» first (D-281)
    const sel = I().trayLote(), enSel = t.id ? sel.carpetas.includes(t.id) : t.file ? sel.files.includes(t.file) : true;
    const nDl = t.mesa && enSel && (sel.files.length || sel.carpetas.length) && M.descargar && M.descargar.bandejaN ? M.descargar.bandejaN() : 0;
    // on a tab, its folder's menu without «Abrir»: a click on the tab already opens it (D-201, D-399)
    el.innerHTML = (nDl ? it('descargar', `Descargar ${nDl} ${nDl === 1 ? 'foto' : 'fotos'}`) + '<hr>' : '') + (c ? (t.pest ? '' : it('abrir', 'Abrir') + it('pestana', 'Abrir en una pestaña nueva') + '<hr>')
      + it('copiar', 'Copiar', true, '⌘C') + it('pegar', 'Pegar', pegable, '⌘V') + '<hr>'
      + it('borrar', 'Borrar carpeta…', !c.fija, '', c.fija ? `«${c.name}» no se puede borrar: sus fotos se quitan una a una` : '')
      : (copiable ? it('copiar', 'Copiar', true, '⌘C') : '') + it('pegar', 'Pegar', pegable, '⌘V')) + crear;
    el.addEventListener('click', e => {
      const b = e.target.closest('button[data-a]'); if (!b || b.disabled) return;
      cerrarMenu();
      if (b.dataset.a === 'abrir') I().trayAbrir(id);
      else if (b.dataset.a === 'pestana') I().pestNueva(id);
      else if (b.dataset.a === 'borrar') M.pedirBorrarCarpeta(id);
      else if (b.dataset.a === 'copiar') I().trayCopiar(loteDe(t));
      else if (b.dataset.a === 'descargar') { if (M.descargar && M.descargar.bandeja) M.descargar.bandeja(); }
      else if (b.dataset.a === 'pegar') { I().trayPegar(id || aqui); if (M.libre && M.libre.bandeja) M.libre.bandeja(); }
      else if (b.dataset.a === 'nueva') pedirNombre(aqui);
      else if (b.dataset.a === 'subir') elegirCarpeta(aqui);
    });
    root.append(el);
    const r = el.getBoundingClientRect();
    el.style.left = `${Math.max(I().anchura.barra() + 8, Math.min(x, innerWidth - r.width - 8))}px`;
    el.style.top = `${Math.max(8, Math.min(y, innerHeight - r.height - 8))}px`;
    const m = menuAbierto = { el, fuera: e => { if (!el.contains(e.target)) cerrarMenu(); }, tecla: e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrarMenu(); } } };
    document.addEventListener('pointerdown', m.fuera, true); document.addEventListener('keydown', m.tecla, true);
    window.addEventListener('blur', cerrarMenu); window.addEventListener('resize', cerrarMenu); document.addEventListener('scroll', cerrarMenu, true);
    const b0 = el.querySelector('button:not([disabled])'); if (b0) b0.focus();   // the first one that works: «Pegar» may be off in a hole (D-158)
  }
  document.addEventListener('contextmenu', e => {
    if (!I() || !I().root || !e.target.closest) return;
    const mesa = !e.target.closest('.lb-tray') && !!e.target.closest('.side > .tray');   // the mesa's tray: its menu also creates and uploads (D-158)
    // in the mesa's tray, never the browser's (D-399): its header, the size bar, the path and an empty spot give the hole's menu;
    // a tab, its folder's; the fixed one, always the hole's of the place it shows (never the folder open in another tab, nor its own folder's)
    const pe = mesa && e.target.closest('.cptab[data-pest]'), pp = pe && I().pestLista ? I().pestLista().find(p => p.id === pe.dataset.pest) : null;
    const fija = !!(pe && (pe.classList.contains('fija') || (pp && pp.fija))), pc = pe && !fija && pp ? pp.carpeta || null : null;
    const t = !pe && e.target.closest('.tcarpeta[data-id], .lb-tcarp[data-id]'), ph = !pe && !t && e.target.closest('.tray .titem[data-file], .lb-tray .lb-tph[data-f]'), hueco = !t && !ph && (mesa || e.target.closest('.lb-tray'));
    if (!t && !ph && !(hueco && (mesa || pegaAlgo(I().trayCarpeta)))) return;   // elsewhere, and in the editor with nothing to paste on an empty spot: the browser's own
    e.preventDefault(); e.stopImmediatePropagation();
    if (pc && I().S && I().S.carpetas.some(q => q.id === pc)) abrirMenu(e.clientX, e.clientY, pc, { id: pc, mesa, pest: true });
    else if (t) abrirMenu(e.clientX, e.clientY, t.dataset.id, { id: t.dataset.id, mesa });
    else if (fija) abrirMenu(e.clientX, e.clientY, null, { mesa, donde: pp ? pp.carpeta || null : null });
    else abrirMenu(e.clientX, e.clientY, null, ph ? { file: ph.dataset.file || ph.dataset.f, mesa } : { mesa });
  }, true);

  M.carpetasUI = { version: VERSION, accion, soltar, elegidas, subir, desdeEntradas, clasificar, abrirMenu, cerrarMenu, analizar, paraCasilla, cerrado, _comparar: comparar, _muestra: muestra };
  (window.MESA_CARGA = window.MESA_CARGA || {}).carpetas = 'ok';   // it ran to the end: a module that throws while loading is told apart (D-115)
})();
