// Copia — Mesa de trabajo · v1.6 (D-249, D-279, D-364)
// «Exportar todo» (menú ⇅): the whole mesa at its original size, in one file per client and one «general» (what is no monthly
// client's: the locations' catalog, tasks and sessions without one, the sporadic clients and their invoices, the list of
// material). Each file is a .tar (ustar, nothing compressed, any Mac opens it): first «manifiesto.json» (what the part holds,
// each file with its size and its SHA-256), in part 1 «datos.json» (every record of every store of the mesa's data as it is,
// its blobs replaced by a reference to their hash), then the files themselves («archivos/<sha256>.<ext>»). Over 2 GB, in parts.
// No base64 nor giant strings: a part is a Blob made of the stored blobs. Each file downloads from its own click (the Claude
// app's browser only downloads, a save dialog per file) and the list says how each one is.
// «Importar…» (mesa.js) hands the .tar here: they are read in parts (File.slice), every hash is checked and an incomplete or
// damaged set is refused without touching anything; then mesa.js merges as the import of always (M.importData).
// D-279: a piece of a .tar (File.slice) is only for planning. WebKit (Safari) stores a piece as the WHOLE file it comes from: on
// 20/11/2026 each photo of a 2 GB part took 2 GB of disk (the disk filled) and, reopened, was the whole .tar. Each file gets its
// own bytes (propio) right before mesa.js writes it, one at a time; no file over the mesa's limit (200 MB) goes in.
// If this file doesn't load, «Exportar todo» says so and the mesa works as the 4.29.
(function copiaBoot() {
  'use strict';
  const M = window.MESA = window.MESA || {};
  const VERSION = '1.11';   // 1.11: «Exportar» warns of what's in «Quedó sin subir» and a copy that fails halfway says to import it again (D-706). 1.10: the review's note no longer sends to «Revisar» (D-572). 1.9: the avisos, in the general file (D-471). 1.8: the export's notices fixed at the top of its own dialog, and «Listo» says how many originals are missing (D-395). 1.7: the campaigns and their deliverables' photos go with their client's .tar (a sporadic one's, with the general one, as its tasks) (D-391). 1.6: «Exportar» offers only the full copy; every click on an enabled button answers (the double-click brake is by time and shows); progress with its bar and a visible «Cancelar» that frees memory; the D-037 and D-040 notices inside the dialog; importing can be cancelled while nothing is half done (D-364). 1.5: el estilo de cada cliente y lo enviado a su web van en su archivo (D-356, D-355). 1.4: a client's agreements go with it, the packages in the general file (D-305, D-307). 1.3: the deliveries of a «Solo contenido» client go with it (D-290). 1.2: each file of a copy written with its own bytes, never a piece of the .tar; 200 MB a file at most (D-279)
  const I = () => M._in, X = () => M._in.xfer;
  if (M.copia && M.copia._off) { try { M.copia._off(); } catch (e) { /* */ } }
  const FORMATO = 'mesa-copia', V = 1;
  // a part never passes 2 GB (in bytes, as the Finder counts them): the browser's downloads and Blobs stay well below their limits
  let PARTE_MAX = 2e9;
  const MANIFIESTO = 'manifiesto.json', DATOS = 'datos.json';
  const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'image/heif': 'heif', 'image/gif': 'gif', 'application/pdf': 'pdf' };
  const enc = new TextEncoder(), dec = new TextDecoder();
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const peso = n => I().pesoTxt(n);
  const n_ = n => Number(n).toLocaleString('es-ES');
  const OFF = [];
  // D-279: the pieces of the .tar this import made (never written: propio gives each its own bytes) and whether some are alive
  const TROZOS = new WeakSet();
  let VIVAS = 0;
  // a Blob of any window (a .tar chosen from another page's input is that page's: `instanceof Blob` doesn't see it)
  const esBlob = b => !!b && typeof b === 'object' && (b instanceof Blob || /^\[object (Blob|File)\]$/.test(Object.prototype.toString.call(b)));
  async function propio(v) {
    if (!v || typeof v !== 'object') return v;
    if (TROZOS.has(v)) {
      const ab = await v.arrayBuffer();   // only this piece: its bytes, read now
      if (ab.byteLength !== v.size) { const e = new Error(`Un archivo de la copia no salió con su tamaño (${ab.byteLength} de ${v.size} bytes).`); e.name = 'TrozoError'; throw e; }
      return typeof v.name === 'string' && Object.prototype.toString.call(v) === '[object File]' ? new File([ab], v.name, { type: v.type, lastModified: v.lastModified }) : new Blob([ab], { type: v.type });
    }
    if (esBlob(v)) return v;
    let cambia = false;
    if (Array.isArray(v)) { const o = []; for (const x of v) { const y = await propio(x); if (y !== x) cambia = true; o.push(y); } return cambia ? o : v; }
    if (Object.getPrototypeOf(v) !== Object.prototype) return v;
    const o = {}; for (const k of Object.keys(v)) { const y = await propio(v[k]); if (y !== v[k]) cambia = true; o[k] = y; }
    return cambia ? o : v;
  }

  // ---------- hashes and the tar (ustar) ----------
  const hex = b => { const u = new Uint8Array(b); let s = ''; for (let i = 0; i < u.length; i++) s += u[i].toString(16).padStart(2, '0'); return s; };
  const huellaDe = async ab => hex(await crypto.subtle.digest('SHA-256', ab));
  const huella = async blob => huellaDe(await blob.arrayBuffer());
  const bloques = n => Math.ceil(n / 512) * 512;
  const relleno = n => new Uint8Array(bloques(n) - n);
  const octal = (n, len) => n.toString(8).padStart(len - 1, '0') + '\0';
  // a 512-byte ustar header: name ≤ 100 ASCII bytes, size up to 8 GB (11 octal digits)
  function cabecera(nombre, tam, mtime) {
    const h = new Uint8Array(512), put = (t, o) => h.set(enc.encode(t), o);
    put(nombre, 0); put('0000644\0', 100); put('0000000\0', 108); put('0000000\0', 116);
    put(octal(tam, 12), 124); put(octal(Math.max(0, Math.floor(mtime)), 12), 136); put('        ', 148); put('0', 156); put('ustar\0', 257); put('00', 263);
    let s = 0; for (let i = 0; i < 512; i++) s += h[i];
    put(s.toString(8).padStart(6, '0') + '\0 ', 148);
    return h;
  }
  // the header at `off`: {nombre, tam, datos (where its bytes start), sig (the next header)} | {fin} (the two zero blocks) | {mal}
  async function leerCab(f, off) {
    if (off + 512 > f.size) return { mal: 'cortado' };
    const h = new Uint8Array(await f.slice(off, off + 512).arrayBuffer());
    if (h.every(b => b === 0)) return { fin: true };
    const txt = (a, b) => { let e = a; while (e < b && h[e]) e++; return dec.decode(h.subarray(a, e)); };
    if (txt(257, 262) !== 'ustar') return { mal: 'cabecera' };
    let s = 0; for (let i = 0; i < 512; i++) s += i >= 148 && i < 156 ? 32 : h[i];
    if (parseInt(txt(148, 156).trim(), 8) !== s) return { mal: 'cabecera' };
    const pre = txt(345, 500), tam = parseInt(txt(124, 136).trim(), 8);
    if (!(tam >= 0)) return { mal: 'cabecera' };
    const r = { nombre: (pre ? pre + '/' : '') + txt(0, 100), tam, datos: off + 512, sig: off + 512 + bloques(tam) };
    return r.datos + tam > f.size ? { mal: 'cortado' } : r;
  }

  // ---------- records as text: a blob is its hash (and the data a File keeps: its name and date) ----------
  function codificar(v, sha) {
    if (v instanceof Blob) {
      const o = { $copia: 'blob', sha: sha.get(v), tipo: v.type, tam: v.size };
      if (typeof File !== 'undefined' && v instanceof File) { o.nombre = v.name; o.lm = v.lastModified; }
      return o;
    }
    if (v instanceof Date) return { $copia: 'fecha', v: v.toISOString() };
    if (Array.isArray(v)) return v.map(x => codificar(x, sha));
    if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = codificar(v[k], sha); return o; }
    return v;
  }
  function decodificar(v, blobDe) {
    if (Array.isArray(v)) return v.map(x => decodificar(x, blobDe));
    if (v && typeof v === 'object') {
      if (v.$copia === 'blob') return blobDe(v);
      if (v.$copia === 'fecha') return new Date(v.v);
      const o = {}; for (const k of Object.keys(v)) o[k] = decodificar(v[k], blobDe); return o;
    }
    return v;
  }
  function blobsEn(v, out) {
    if (v instanceof Blob) out.add(v);
    else if (Array.isArray(v)) v.forEach(x => blobsEn(x, out));
    else if (v && typeof v === 'object' && !(v instanceof Date)) for (const k of Object.keys(v)) blobsEn(v[k], out);
    return out;
  }
  // a blob that can't be read: a photo whose image can't be read stays out (its thumbnail alone: the photo is its own, as a
  // reduced one's); in any other record the blob is left empty (and counted)
  function sinMalos(n, v, malos) {
    if (!malos.size) return v;
    if (n === 'files' || n === 'tfotos' || n === 'cfacturas') {
      if (v && v.blob instanceof Blob && !malos.has(v.blob) && [v.thumb, v.mini].some(b => malos.has(b))) { const o = { ...v }; if (malos.has(o.thumb)) o.thumb = o.blob; if (malos.has(o.mini)) o.mini = o.blob; return [...blobsEn(o, new Set())].some(b => malos.has(b)) ? undefined : o; }
      return [...blobsEn(v, new Set())].some(b => malos.has(b)) ? undefined : v;
    }
    const lim = x => x instanceof Blob ? (malos.has(x) ? null : x) : Array.isArray(x) ? x.map(lim) : x && typeof x === 'object' && !(x instanceof Date) ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, lim(y)])) : x;
    return lim(v);
  }

  // ---------- what goes in each file ----------
  // a snapshot of every store in one read (what a later change does is not in the copy)
  async function instantanea() {
    const A = X().ALMACENES, out = {};
    await X().tx(A, 'readonly', o => A.forEach(n => {
      const k = o[n].getAllKeys(), v = o[n].getAll();
      k.onsuccess = () => { (out[n] = out[n] || {}).k = k.result; };
      v.onsuccess = () => { (out[n] = out[n] || {}).v = v.result; };
    }));
    const R = {};
    for (const n of A) { const { k = [], v = [] } = out[n] || {}; R[n] = k.map((key, i) => [key, v[i]]); }
    R.boards = R.boards.map(([k, b]) => [k, b && X().newest(String(k), b)]);
    return R;
  }
  // a session has several clients (D-217); a task or a note, one (as personal.js)
  const clis = k => !k ? [] : k.tipo === 'sesion' && Array.isArray(k.clientes) ? k.clientes.filter(c => typeof c === 'string' && c) : typeof k.cliente === 'string' && k.cliente ? [k.cliente] : [];
  // each record to the monthly clients it belongs to; none: to the general file. A photo two clients use (a collab) goes in both
  function repartir(R) {
    const x = X(), CL = (I().CL || []);
    const clientes = R.clients.map(([, c]) => c).filter(c => c && typeof c.id === 'string' && c.id);
    const orden = [...CL.map(c => c.id), ...clientes.map(c => c.id), ...R.boards.map(([, b]) => b && x.boardClient(b))].filter(Boolean);
    const ids = [...new Set(orden)], es = new Set(ids), nombre = id => ((clientes.find(c => c.id === id) || CL.find(c => c.id === id) || {}).name) || id;
    const A = x.ALMACENES, amb = new Map([...ids.map(id => [id, { id, tipo: 'cliente', nombre: nombre(id), recs: {} }]), ['', { id: '', tipo: 'general', nombre: 'General', recs: {} }]]);
    amb.forEach(a => A.forEach(n => { a.recs[n] = []; }));
    const poner = (n, par, quien) => { const l = [...(quien || [])].filter(c => es.has(c)); (l.length ? l : ['']).forEach(c => amb.get(c).recs[n].push(par)); };
    // the files each client uses: its boards (posts, designs, editor, stories, the month before's thumbnails), its tray and its
    // folders, its kit's final photo, its profile photo and the editor's logos
    const usos = new Map(), usa = (f, c) => { if (!f || !c) return; if (!usos.has(f)) usos.set(f, new Set()); usos.get(f).add(c); };
    for (const [, b] of R.boards) { const c = b && x.boardClient(b); if (!c) continue; x.refsTodo(b).forEach(f => usa(f, c)); (b.past || []).forEach(p => p && p.id && usa('past:' + p.id, c)); }
    for (const [k, r] of R.bandejas) { const c = (r && r.client) || String(k); ((r && r.tray) || []).forEach(f => usa(f, c)); x.enCarpetas(r && r.carpetas).forEach(f => usa(f, c)); }
    for (const c of clientes) { usa(x.kitRef(c), c.id); usa(c.foto, c.id); ((c.libre && c.libre.logos) || []).forEach(f => usa(f, c.id)); }
    const deFijo = k => ids.find(id => k.startsWith('kit-' + id + '-') || k.startsWith('perfil-' + id + '-'));
    for (const par of R.files) { const k = String(par[0]), v = par[1]; poner('files', par, usos.get(k) || [(v && v.de) || deFijo(k)]); }
    for (const par of R.clients) poner('clients', par, [String(par[0])]);
    for (const par of R.boards) poner('boards', par, [par[1] && x.boardClient(par[1])]);
    for (const par of R.bandejas) poner('bandejas', par, [(par[1] && par[1].client) || String(par[0])]);
    // the locations: the whole catalog in the general file, and each client's those its list or its posts use
    const ubDe = new Map(), ubUsa = (u, c) => { if (!u) return; if (!ubDe.has(u)) ubDe.set(u, new Set()); ubDe.get(u).add(c); };
    clientes.forEach(c => (Array.isArray(c.ubicaciones) ? c.ubicaciones : []).forEach(u => ubUsa(u, c.id)));
    R.boards.forEach(([, b]) => { const c = b && x.boardClient(b); ((b && b.slots) || []).forEach(s => s && typeof s.ubicacion === 'string' && ubUsa(s.ubicacion, c)); });
    for (const par of R.ubicaciones) { amb.get('').recs.ubicaciones.push(par); [...(ubDe.get(String(par[0])) || [])].filter(c => es.has(c)).forEach(c => amb.get(c).recs.ubicaciones.push(par)); }
    const deTarea = new Map();
    for (const par of R.tareas) { const q = clis(par[1]).filter(c => es.has(c)); deTarea.set(String(par[0]), q); poner('tareas', par, q); }
    const deCamp = new Map();            // a client's campaigns (D-391), and with them their deliverables' photos
    for (const par of R.campanas || []) { const c = par[1] && par[1].cliente; deCamp.set(String(par[0]), es.has(c) ? [c] : []); poner('campanas', par, [c]); }
    for (const par of R.tfotos) poner('tfotos', par, par[1] && par[1].campana ? deCamp.get(String(par[1].campana)) || [] : deTarea.get(String((par[1] && par[1].sesion) || '')) || []);
    const dePdf = new Map();
    for (const par of R.cobros) { const r = par[1] || {}; poner('cobros', par, [r.cliente]); if (r.pdf) { if (!dePdf.has(r.pdf)) dePdf.set(r.pdf, new Set()); dePdf.get(r.pdf).add(r.cliente); } }
    for (const par of R.cfacturas) poner('cfacturas', par, dePdf.get(String(par[0])) || []);
    for (const par of R.meses) poner('meses', par, [par[1] && par[1].cliente]);
    for (const par of R.entregas || []) poner('entregas', par, [par[1] && par[1].cliente]);   // a «Solo contenido» client's deliveries (D-290)
    for (const par of R.acuerdos || []) poner('acuerdos', par, [par[1] && par[1].cliente]);   // a client's agreements (D-305)
    for (const par of R.paquetes || []) poner('paquetes', par, []);   // the packages, in the general file (D-307)
    for (const par of R.avisos || []) poner('avisos', par, []);   // the avisos, in the general file (D-471)
    for (const par of R.estilos || []) poner('estilos', par, [par[1] && par[1].cliente]);   // each client's style, in its file (D-356)
    for (const par of R.enviados || []) poner('enviados', par, [par[1] && par[1].cliente]);   // what went to its web (D-355)
    return [...amb.values()].filter(a => a.tipo === 'general' || A.some(n => a.recs[n].length));
  }

  // ---------- «Exportar todo» ----------
  let EXP = null;                      // the dialog's state while it is open
  // a browser's error said in words (its message is in English)
  const errTxt = err => { const n = err && err.name; return n === 'NotReadableError' || n === 'NotFoundError' ? 'un archivo guardado no se pudo leer' : n === 'QuotaExceededError' ? 'el navegador se quedó sin sitio' : 'el navegador dio un error'; };
  async function exportar() {
    // already open: it says so, instead of doing nothing (D-364)
    if (EXP) { const m = '«Exportar» ya está abierto.'; I().toast(m, { ms: 5000 }); const x = vivo(EXP) && EXP.dlg.querySelector('.card > .x'); if (x) x.focus(); return { error: m }; }
    const e = X().empezar('export'); if (e) { I().toast(e, { ms: 7000 }); return { error: e }; }
    // what has to be read goes inside the dialog, fixed at its top while it is open: a toast was cleared by its own showDialog (D-395)
    const avisos = []; let sinOrig = 0;
    if (X().edPendiente && X().edPendiente()) avisos.push('El editor tiene cambios sin aplicar: no van en la copia. Aplícalos y vuelve a exportar si los quieres.');
    // lot 4 (D-259): in a computer that only has working copies (or not even them), this copy can't carry those originals: it says so
    if (I().NUBE && I().NUBE.activa) { try { const l = await I().idbAll('files'), n = l.filter(v => v && (v.copia || (I().esRefNube && I().esRefNube(v.blob)))).length; if (n) { sinOrig = n; avisos.push(`En este ordenador ${n === 1 ? 'una foto solo tiene' : n.toLocaleString('es-ES') + ' fotos solo tienen'} su copia de 2560 px o aún no ha${n === 1 ? '' : 'n'} llegado: esta copia no lleva ${n === 1 ? 'su original' : 'sus originales'}. La copia completa se hace en el Mac que los tiene.`); } } catch (e) { /* */ } }
    const st = EXP = { parar: false, urls: [], copia: (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)), at: new Date(), suelto: false, cache: new WeakMap(), actual: null, avisos, sinOrig };
    const soltar = () => { if (!st.suelto) { st.suelto = true; X().acabar(); } };
    try {
      dibujar(st);
      await avisoSinSubir(st);   // mesa-100 · lote 4 (D-706): after drawing, so the dialog opens at once (it is counted in a moment)
      await X().pendientes();
      if (st.parar) return { cancelled: true };
      const R = await instantanea();
      if (st.parar) return { cancelled: true };
      const ambitos = st.ambitos = repartir(R);
      // clients first, in the tabs' order, the general file last
      ambitos.sort((a, b) => (a.tipo === 'general') - (b.tipo === 'general'));
      ambitos.forEach(a => { a.estado = 'cola'; a.bytes = 0; const vistos = new Set(); for (const n of Object.keys(a.recs)) for (const [, v] of a.recs[n]) blobsEn(v, vistos); vistos.forEach(b => { a.bytes += b.size; }); a.previstas = previstas(a, vistos); });
      if (st.cerrado) return { cancelled: true };
      lista(st);
      for (const a of ambitos) { if (st.parar) break; st.actual = a; await prepararUno(st, a); }
      if (st.parar) return { cancelled: true };
      st.actual = null; avance(st); soltar();   // made: the lock goes now (what follows only reads)
      const res = { ok: !ambitos.some(a => a.estado === 'fallo'), archivos: ambitos.flatMap(a => a.partes || []).length };
      await revisarCopia(st, R);
      return res;
    } catch (err) {
      if (st.parar) return { cancelled: true };
      const m = `No se pudo preparar la copia: ${errTxt(err)}.`;
      if (EXP === st) { cerrarExp(st, true); I().closeDetail(); } I().toast(m, { ms: 9000 }); return { error: m };
    } finally { soltar(); }
  }
  async function prepararUno(st, a) {
    a.reintento = a.estado === 'fallo';   // retried, its one row stays until its parts are made: nothing under it moves
    a.estado = 'prep'; a.pct = 0; a.error = null; pintarFila(st, a);
    try { await preparar(st, a, st.cache); if (st.parar) return; a.estado = 'listo'; }
    catch (err) { if (st.parar) return; a.estado = 'fallo'; a.error = errTxt(err); }
    pintarFila(st, a);
  }
  const siguePreparando = st => { if (st.parar) throw new Error('parada'); };
  // how many parts a client's file will have, by the sizes of its files and records (the same packing as preparar, without the
  // hashes): its rows are drawn from the start, so nothing moves under the pointer while it prepares (D-364)
  function previstas(a, blobs) {
    let datos = 0; try { datos = JSON.stringify(a.recs, (k, v) => (v instanceof Blob ? 'x'.repeat(150) : v)).length; } catch (e) { /* only an estimate */ }
    let n = 1, tam = 512 + 8192 + 1024 + 512 + bloques(datos), vacia = true;
    for (const b of blobs) { const t = 512 + bloques(b.size) + 256; if (!vacia && tam + t > PARTE_MAX) { n++; tam = 512 + 8192 + 1024; vacia = true; } tam += t; vacia = false; }
    return n;
  }
  // a client (or the general file): its blobs hashed, its records as text, its parts made
  async function preparar(st, a, cache) {
    const A = Object.keys(a.recs), todos = new Set();
    for (const n of A) for (const [, v] of a.recs[n]) blobsEn(v, todos);
    const total = [...todos].reduce((s, b) => s + b.size, 0) || 1, malos = new Set();
    let hecho = 0, ult = 0;
    for (const b of todos) {
      siguePreparando(st);
      if (!cache.has(b)) { try { cache.set(b, await huella(b)); } catch (err) { malos.add(b); } }
      siguePreparando(st);   // «Cancelar» while this file was being hashed (D-364)
      hecho += b.size;
      if (Date.now() - ult > 120) { ult = Date.now(); a.pct = Math.min(99, Math.floor(hecho / total * 100)); pintarFila(st, a); }
    }
    const sha = new Map([...todos].filter(b => !malos.has(b)).map(b => [b, cache.get(b)]));
    const almacenes = {}, porSha = new Map();
    let fuera = 0; const sinNombre = [];
    for (const n of A) {
      almacenes[n] = [];
      for (const [k, v0] of a.recs[n]) {
        const v = sinMalos(n, v0, malos); if (v === undefined) { fuera++; sinNombre.push(String((v0 && (v0.name || v0.nombre)) || k)); continue; }
        if (v !== v0 && !(v && v0 && v.blob === v0.blob)) fuera++;
        blobsEn(v, new Set()).forEach(b => { const h = sha.get(b); if (h && !porSha.has(h)) porSha.set(h, b); });
        almacenes[n].push([codificar(k, sha), codificar(v, sha)]);
      }
    }
    a.fuera = fuera; a.fueraN = sinNombre;
    const datos = enc.encode(JSON.stringify({ format: FORMATO + '-datos', v: V, almacenes }));
    const hDatos = await huellaDe(datos);
    siguePreparando(st);   // before the parts are made (D-364)
    const entradas = [...porSha].map(([h, b]) => ({ nombre: `archivos/${h}.${EXT[b.type] || 'bin'}`, sha256: h, tam: b.size, blob: b }));
    // the parts: part 1 starts with the records; then the files, in order, a new part when the next one wouldn't fit
    const partes = [], nueva = () => { const p = { entradas: [], tam: 512 + 8192 + 1024 }; partes.push(p); return p; };
    let p = nueva(); p.tam += 512 + bloques(datos.length);
    for (const e of entradas) { const t = 512 + bloques(e.tam) + 256; if (p.entradas.length && p.tam + t > PARTE_MAX) p = nueva(); p.entradas.push(e); p.tam += t; }
    const mt = st.at.getTime() / 1000, regs = Object.fromEntries(A.map(n => [n, almacenes[n].length]).filter(([, c]) => c));
    a.partes = partes.map((q, i) => {
      const man = enc.encode(JSON.stringify({ format: FORMATO, v: V, app: M.version, idb: X().IDB, copia: st.copia, exportadaEl: st.at.toISOString(),
        ambito: a.tipo === 'general' ? { tipo: 'general', nombre: 'General' } : { tipo: 'cliente', id: a.id, nombre: a.nombre },
        parte: i + 1, partes: partes.length, ...(i === 0 ? { datos: { nombre: DATOS, tam: datos.length, sha256: hDatos }, registros: regs } : {}),
        archivos: q.entradas.map(e => ({ nombre: e.nombre, tam: e.tam, sha256: e.sha256 })), total: { archivos: entradas.length, bytes: entradas.reduce((s, e) => s + e.tam, 0) } }));
      const trozos = [cabecera(MANIFIESTO, man.length, mt), man, relleno(man.length)];
      if (i === 0) trozos.push(cabecera(DATOS, datos.length, mt), datos, relleno(datos.length));
      q.entradas.forEach(e => trozos.push(cabecera(e.nombre, e.tam, mt), e.blob, relleno(e.tam)));
      trozos.push(new Uint8Array(1024));
      const blob = new Blob(trozos, { type: 'application/x-tar' });
      return { i: i + 1, n: partes.length, blob, nombre: nombreArchivo(st, a, i + 1, partes.length), hecho: 0, ult: 0 };
    });
  }
  const dos = n => String(n).padStart(2, '0');
  function nombreArchivo(st, a, i, n) {
    const d = st.at, slug = a.tipo === 'general' ? 'general' : String(a.id).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'cliente';
    return `mesa-copia-${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}-${dos(d.getHours())}${dos(d.getMinutes())}-${slug}${n > 1 ? `-parte-${i}-de-${n}` : ''}.tar`;
  }
  // each file from its own click (never several downloads at once). The browser only says it took it: whether the save dialog
  // saved it, the page can't know, so the row says «Descarga lanzada» and the foot asks to check the SSD
  const FRENO = 1500;   // a double click is one download (lesson 57): by time and seen on the button, never by the click's count (A55-3)
  const frenado = p => !!(p && p.ult && Date.now() - p.ult < FRENO);
  function descargar(st, a, p) {
    if (!p || !p.blob || frenado(p)) return;
    if (!p.url) { p.url = URL.createObjectURL(p.blob); st.urls.push(p.url); }
    const el = document.createElement('a'); el.href = p.url; el.download = p.nombre; el.hidden = true; document.body.append(el); el.click(); el.remove();
    p.hecho++; p.ult = Date.now(); pintarFila(st, a); pie(st);
    setTimeout(() => pintarFila(st, a), FRENO + 20);   // the button back to «Otra vez» (nothing if the dialog went)
  }

  // ---------- the dialog ----------
  function estadoDe(a, p) {
    if (a.estado === 'fallo') return { t: `No se pudo preparar: ${a.error}.`, k: 'mal' };
    if (p && p.hecho) return { t: `${peso(p.blob.size)} · Descarga lanzada${p.hecho > 1 ? ` (${n_(p.hecho)} veces)` : ''}`, k: 'ok' };
    if (p && p.blob) return { t: `${peso(p.blob.size)} · Listo${a.fuera ? ` · sin ${n_(a.fuera)} ${a.fuera === 1 ? 'archivo que no se pudo leer' : 'archivos que no se pudieron leer'}${(a.fueraN || []).length ? ` (${a.fueraN.slice(0, 3).join(', ')}${a.fueraN.length > 3 ? '…' : ''})` : ''}` : ''}`, k: a.fuera ? 'aviso' : '' };
    const tam = p && p.n > 1 ? '' : `${peso(a.bytes)} · `;
    if (a.estado === 'prep') return { t: `${tam}Preparando${a.pct ? ` ${a.pct} %` : '…'}`, k: '' };
    return { t: `${tam}En cola`, k: '' };
  }
  const nombreFila = (a, p) => a.nombre + (p && p.n > 1 ? `, parte ${p.i} de ${p.n}` : '');
  const boton = (a, p) => a.estado === 'fallo' ? { t: 'Reintentar', l: 'Preparar otra vez ' + a.nombre, on: true }
    : { t: frenado(p) ? 'Lanzada' : p && p.hecho ? 'Otra vez' : 'Descargar', l: (frenado(p) ? 'Lanzada: ' : p && p.hecho ? 'Descargar otra vez ' : 'Descargar ') + nombreFila(a, p), on: !!(p && p.blob), freno: frenado(p) };
  function filaHTML(a, p, j) {
    const e = estadoDe(a, p), b = boton(a, p);
    return `<li class="cp-f" data-a="${j}" data-p="${p.i}"><span class="cp-q"><span class="cp-n"><span class="cp-nm">${esc(a.nombre)}</span>${p.n > 1 ? `<span class="cp-pt">· parte ${p.i} de ${p.n}</span>` : ''}</span><span class="cp-s ${e.k}">${esc(e.t)}</span></span>`
      + `<button type="button" class="btn2${b.freno ? ' cp-freno' : ''}" data-cp="bajar"${b.on ? '' : ' disabled'}${b.freno ? ' aria-disabled="true"' : ''} aria-label="${esc(b.l)}">${b.t}</button></li>`;
  }
  // its rows: its parts once made; before, as many as it will have (previstas)
  const partesDe = a => a.partes || (a.estado === 'fallo' || a.reintento ? [{ i: 1, n: 1 }] : Array.from({ length: a.previstas || 1 }, (_, i) => ({ i: i + 1, n: a.previstas || 1 })));
  const filasDe = (a, j) => partesDe(a).map(p => filaHTML(a, p, j)).join('');
  function pie(st) {
    const el = vivo(st) && st.dlg.querySelector('.cp-pie'); if (!el) return;
    const ps = (st.ambitos || []).flatMap(a => a.partes || []), hechos = ps.filter(p => p.hecho).length;
    const prep = (st.ambitos || []).some(a => a.estado === 'cola' || a.estado === 'prep');
    const t = !st.ambitos ? '' : prep ? (hechos ? `${n_(hechos)} ${hechos === 1 ? 'lanzado' : 'lanzados'}` : '')
      : !hechos ? `${n_(ps.length)} ${ps.length === 1 ? 'archivo' : 'archivos'}`
      : `${n_(hechos)} de ${n_(ps.length)} ${ps.length === 1 ? 'archivo lanzado' : 'archivos lanzados'}: comprueba en el SSD que están${hechos > 1 ? ' todos' : ''} y con su tamaño.`;
    if (el.textContent !== t) el.textContent = t;
  }
  // the line over the rows (D-364): what is being made, which of how many, and how much is left (by bytes). It keeps its
  // place from the start to the end; «Cancelar» is there only while something is being made
  function avance(st) {
    if (!vivo(st)) return;
    const A = st.ambitos || [], falta = !A.length || A.some(a => a.estado === 'cola' || a.estado === 'prep'), a = st.actual || A.find(x => x.estado === 'prep');
    let t = 'Leyendo la Mesa…', cuantos = '', pct = 0;
    if (A.length) {
      const de = x => x.bytes || 1, total = A.reduce((s, x) => s + de(x), 0);
      pct = Math.floor(A.reduce((s, x) => s + (x.estado === 'listo' || x.estado === 'fallo' ? de(x) : x.estado === 'prep' ? de(x) * (x.pct || 0) / 100 : 0), 0) / total * 100);
      if (falta && a) { t = `Preparando ${a.nombre}`; cuantos = ` · ${A.indexOf(a) + 1} de ${A.length}`; }
      else if (!falta) {
        const mal = A.filter(x => x.estado === 'fallo').length;
        const sin = st.sinOrig ? `, sin ${st.sinOrig === 1 ? 'un original' : n_(st.sinOrig) + ' originales'}` : '';   // a copy without originals says so to the end (D-395)
        t = mal === A.length ? 'No se ha podido preparar ningún archivo: pulsa «Reintentar».' : mal ? `Listo${sin}, menos ${n_(mal)} que no se ${mal === 1 ? 'ha podido' : 'han podido'} preparar.` : `Listo${sin}: descarga cada archivo.`;
        if (st.rev && mal < A.length) t += ' Revisa lo de abajo.';   // what is under the rows may be out of sight, and this line is read out
        pct = 100;
      } else return;
    }
    const el = st.dlg.querySelector('.cp-estado'), bar = st.dlg.querySelector('.cp-barra'), can = st.dlg.querySelector('[data-cp="cancelar"]');
    if (el.textContent !== t + cuantos) {   // a long name is cut short; «· N de M» never
      el.replaceChildren(...[['cp-que', t], ['cp-cuantos', cuantos]].filter(x => x[1]).map(([c, x]) => { const s = document.createElement('span'); s.className = c; s.textContent = x; return s; }));
    }
    bar.firstElementChild.style.transform = `scaleX(${pct / 100})`; bar.setAttribute('aria-valuenow', String(pct));
    const quita = !falta && !can.hidden, foco = quita && document.activeElement === can;
    can.hidden = !falta;
    if (foco) { const x = st.dlg.querySelector('.card > .x'); if (x) x.focus(); }
  }
  // mesa-100 · lote 4 (D-706): what is in «Quedó sin subir» lives in the cloud's store, outside the copy: it says so, on top with the rest
  async function avisoSinSubir(st) {
    let n = 0;
    try { const na = I().nubeAlmacen; n = na && na.cuantosSinSubir ? +(await na.cuantosSinSubir()) || 0 : 0; } catch (e) { return; }   // the copy goes out anyway
    if (!n || !vivo(st)) return;
    const t = `Tienes ${n === 1 ? '1 cambio' : n_(n) + ' cambios'} sin subir: no ${n === 1 ? 'va' : 'van'} en la copia. ${n === 1 ? 'Súbelo o descártalo' : 'Súbelos o descártalos'} en «Nube → Quedó sin subir» y vuelve a exportar si ${n === 1 ? 'lo quieres' : 'los quieres'}.`;
    st.avisos.push(t);
    let l = st.dlg.querySelector('#cp-exp-av');
    if (!l) { l = document.createElement('div'); l.className = 'cp-avl'; l.id = 'cp-exp-av'; st.dlg.querySelector('#cp-exp-t').after(l); st.dlg.querySelector('.card').setAttribute('aria-describedby', 'cp-exp-av'); }
    const p = document.createElement('p'); p.className = 'cp-avs'; p.textContent = t; l.append(p);
  }
  const vivo = st => !st.cerrado && st.dlg && st.dlg.isConnected && st.dlg.dataset.dlg === 'copia' && !!st.dlg.querySelector('.cp-l');
  function dibujar(st) {
    I().showDialog('copia', `<button class="x" data-act="close" aria-label="Cerrar">×</button><h3 id="cp-exp-t">Exportar</h3>`
      + ((st.avisos || []).length ? `<div class="cp-avl" id="cp-exp-av">${st.avisos.map(x => `<p class="cp-avs">${esc(x)}</p>`).join('')}</div>` : '')   // fixed while it is open (D-395)
      + `<p>${st.sinOrig ? 'Cada foto a su mayor tamaño en este ordenador' : 'Todo a su tamaño original'}: un .tar por cliente y uno general. Guárdalos juntos en el SSD: «Importar…» los lee a la vez.</p>`
      + '<div class="cp-av"><div class="cp-top"><p class="cp-estado" aria-live="polite"><span class="cp-que">Leyendo la Mesa…</span></p><button type="button" class="btn2" data-cp="cancelar">Cancelar</button></div><div class="cp-barra" role="progressbar" aria-label="Preparando la copia" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div></div>'
      + '<ul class="cp-l"></ul><p class="cp-pie" aria-live="polite"></p>'
      + '<section class="cp-rev" aria-label="Antes de subir o programar" hidden></section>');
    const d = I().root().querySelector('.detail'); st.dlg = d;
    d.querySelector('.card').setAttribute('aria-labelledby', 'cp-exp-t');
    if ((st.avisos || []).length) d.querySelector('.card').setAttribute('aria-describedby', 'cp-exp-av'); else d.querySelector('.card').removeAttribute('aria-describedby');   // read out as it opens
    // on this dialog's card: the .detail stays for the next dialogs
    d.querySelector('.card').addEventListener('click', ev => {
      if (ev.target.closest('[data-cp="cancelar"]')) { cancelar(st); return; }
      const b = ev.target.closest('[data-cp="bajar"]'); if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true') return;
      const li = b.closest('.cp-f'), a = st.ambitos && st.ambitos[+li.dataset.a]; if (!a) return;
      if (a.estado === 'fallo') { prepararUno(st, a).then(() => avance(st)); return; }
      descargar(st, a, (a.partes || []).find(p => p.i === +li.dataset.p));
    });
    st.mo = new MutationObserver(() => { if (d.hidden || d.dataset.dlg !== 'copia') cerrarExp(st); });
    st.mo.observe(d, { attributes: true, attributeFilter: ['hidden', 'data-dlg'] });
    const x = d.querySelector('.card > .x'); if (x) x.focus();
  }
  function lista(st) {
    if (!vivo(st)) return;
    st.dlg.querySelector('.cp-l').innerHTML = st.ambitos.map(filasDe).join('');
    pie(st); avance(st);
  }
  // only what changed: a row's line of state and its button; a client whose parts are not the ones foreseen, only its rows
  function pintarFila(st, a) {
    if (!vivo(st) || !st.ambitos) return;
    const j = st.ambitos.indexOf(a), filas = [...st.dlg.querySelectorAll(`.cp-f[data-a="${j}"]`)], ps = partesDe(a);
    if (!filas.length) return;
    if (ps.length !== filas.length || ps.some((p, k) => filas[k].dataset.p !== String(p.i)) || ps.some((p, k) => (p.n > 1) !== !!filas[k].querySelector('.cp-pt'))) {   // another number of parts than foreseen: its rows anew
      const foco = filas.some(li => li.contains(document.activeElement));
      filas[0].insertAdjacentHTML('beforebegin', filasDe(a, j)); filas.forEach(li => li.remove());
      if (foco) { const b = st.dlg.querySelector(`.cp-f[data-a="${j}"] button`); if (b) b.focus(); }
    } else filas.forEach((li, k) => {
      const p = ps[k], e = estadoDe(a, p), s = li.querySelector('.cp-s'), bt = li.querySelector('button'), b = boton(a, p);
      const pt = li.querySelector('.cp-pt'), tpt = `· parte ${p.i} de ${p.n}`; if (pt && pt.textContent !== tpt) pt.textContent = tpt;
      if (s.textContent !== e.t) s.textContent = e.t; if (s.className !== 'cp-s ' + e.k) s.className = 'cp-s ' + e.k;
      bt.disabled = !b.on; if (bt.textContent !== b.t) bt.textContent = b.t; bt.setAttribute('aria-label', b.l);
      bt.classList.toggle('cp-freno', !!b.freno); if (b.freno) bt.setAttribute('aria-disabled', 'true'); else bt.removeAttribute('aria-disabled');
    });
    pie(st); avance(st);
  }
  // «Cancelar» (D-364): stops preparing, lets go of what it had in memory and closes; what was already downloaded stays
  const lanzado = st => (st.ambitos || []).some(a => (a.partes || []).some(p => p.hecho));
  const textoCancelada = hubo => hubo ? 'Exportación cancelada. Comprueba en el SSD lo que ya habías lanzado.' : 'Exportación cancelada: no se ha descargado nada.';
  function cancelar(st) {
    const hubo = lanzado(st);
    cerrarExp(st, true); I().closeDetail();
    tragarSegundoClic();
    const b = I().root().querySelector('.appbar .brand'); if (b) b.focus({ preventScroll: true });   // where «Exportar…» came from
    I().toast(textoCancelada(hubo), { ms: 7000 });
  }
  // the dialog goes with the first click: the second of a double click must not land on what was under it
  function tragarSegundoClic() {
    const traga = ev => { if (ev.detail >= 2) { ev.preventDefault(); ev.stopPropagation(); } }, T = ['mousedown', 'click', 'dblclick'];   // the press too: it would take the focus away
    T.forEach(t => window.addEventListener(t, traga, true));
    setTimeout(() => T.forEach(t => window.removeEventListener(t, traga, true)), 600);
  }
  function cerrarExp(st, sinAviso) {
    if (st.cerrado) return; st.cerrado = true; st.parar = true;
    if (st.mo) st.mo.disconnect();
    if (EXP === st) EXP = null;
    const urls = st.urls.slice(); setTimeout(() => urls.forEach(u => URL.revokeObjectURL(u)), 30 * 60000);   // a download the app's dialog still holds keeps its file
    if (!st.suelto) { st.suelto = true; X().acabar(); }
    // closed (×, Esc, a click outside) while still preparing: said as «Cancelar» says it; with everything made and files
    // that never went, how many: not lost in silence (they are made again in a moment)
    const aMedias = !st.ambitos || st.ambitos.some(a => a.estado === 'cola' || a.estado === 'prep'), hubo = lanzado(st);
    const faltan = (st.ambitos || []).flatMap(a => a.partes || []).filter(p => !p.hecho).length;
    (st.ambitos || []).forEach(a => (a.partes || []).forEach(p => { if (!p.hecho) p.blob = null; }));   // what never went is let go (D-364)
    st.ambitos = null; st.cache = null;
    if (!sinAviso && aMedias) I().toast(textoCancelada(hubo), { ms: 7000 });
    else if (!sinAviso && faltan) I().toast(`${faltan === 1 ? 'Ha quedado 1 archivo' : `Han quedado ${n_(faltan)} archivos`} de la copia sin descargar: «Exportar…» los vuelve a preparar.`, { ms: 9000 });
  }
  // once made, what the light copy said after it (D-364): the review of the month open here (D-040) and the empty photo holes
  // of every other month (D-037). Here in the dialog, to read: opening a point would close the copy and it would be made again
  async function revisarCopia(st, R) {
    if (!vivo(st)) return;
    const I_ = I(), boards = R.boards.map(([, b]) => b).filter(Boolean), nombres = new Map(R.clients.map(([, c]) => c).filter(Boolean).map(c => [c.id, c.name || c.id]));
    let huecos = [];
    try { huecos = boards.flatMap(b => (b.slots || []).filter(I_.vivo).flatMap(s => { const d = I_.huecosVacios(s, b.slots); return d.length ? [{ key: b.key, client: X().boardClient(b), month: b.month, post: I_.shortLabel(s.name, s.type), diapositivas: d }] : []; })); }
    catch (e) { console.warn('huecos:', e); }
    let res = null;
    try { if (M.revisar) res = await M.revisar(); } catch (e) { console.warn('revisión:', e); res = null; }   // without the review, its holes below: D-037's notice is never lost
    if (!vivo(st)) return;
    const S = I().S, abierto = res && S && res.key === S.key && !res.sinFeed ? S.key : null;
    const puntos = abierto ? res.puntos : [], otros = huecos.filter(h => h.key !== abierto);
    if (!puntos.length && !otros.length) return;
    const nom = id => nombres.get(id) || id, dia = h => `${h.diapositivas.length === 1 ? 'diapositiva' : 'diapositivas'} ${h.diapositivas.join(', ')}`;
    let html = '';
    if (puntos.length) {
      const bl = puntos.filter(p => p.bloquea).length, av = puntos.length - bl;
      const cuenta = [bl && (bl === 1 ? '1 punto bloquea' : `${n_(bl)} puntos bloquean`), av && (av === 1 ? '1 aviso' : `${n_(av)} avisos`)].filter(Boolean).join(' y ');
      const grupos = []; for (const p of puntos) { const g = grupos[grupos.length - 1], id = p.historiaId || p.slotId; if (g && g.id === id) g.ps.push(p); else grupos.push({ id, post: p.post, ps: [p] }); }
      html += `<h4>${esc(nom(S.client))}, ${esc(I_.monthLabel(S.month).toLowerCase())}: ${cuenta}</h4><ul class="cp-rl">${grupos.map(g => `<li><b>${esc(g.post)}</b><ul>${g.ps.map(p => `<li${p.bloquea ? ' class="cp-bl"' : ''}>${p.diapositiva ? `Diapositiva ${p.diapositiva}: ` : ''}${esc(p.texto)}${p.bloquea ? ' <i>(bloquea)</i>' : ''}</li>`).join('')}</ul></li>`).join('')}</ul>`;
    }
    if (otros.length) html += `<h4>${otros.length === 1 ? 'Un hueco de foto vacío' : `Huecos de foto vacíos en ${n_(otros.length)} publicaciones`}${puntos.length ? ', en otros meses' : ''}</h4><ul class="cp-rl">${otros.map(h => `<li><b>${esc(h.post)}</b>: ${dia(h)} <span>· ${esc(nom(h.client))}, ${esc(I_.monthLabel(h.month).toLowerCase())}</span></li>`).join('')}</ul>`;
    html += `<p class="cp-rvpie">La copia lleva todo tal cual. ${puntos.length ? 'Lo del mes abierto se mira en el editor o en su publicación antes de programar.' : otros.length === 1 ? 'Rellénalo en el editor antes de subir o programar esa publicación.' : 'Llénalos en el editor antes de subir o programar esas publicaciones.'}</p>`;
    const sec = st.dlg.querySelector('.cp-rev'); sec.innerHTML = html; sec.hidden = false;
    st.rev = true; avance(st);
  }

  // ---------- «Importar…» of a copy ----------
  async function leerManifiesto(f) {
    if (f.size < 1536 || (await f.slice(257, 262).text()) !== 'ustar') return { mal: 'no' };   // not a tar (a .json, a photo…)
    const h = await leerCab(f, 0);
    if (h.mal || h.fin || h.nombre !== MANIFIESTO || h.tam > 64 * 1048576) return { mal: h.mal === 'cortado' ? 'cortado' : 'no' };
    let m; try { m = JSON.parse(dec.decode(await f.slice(h.datos, h.datos + h.tam).arrayBuffer())); } catch (e) { return { mal: 'danado' }; }
    if (!m || m.format !== FORMATO) return { mal: m && typeof m.format === 'string' && m.format.startsWith(FORMATO) ? 'danado' : 'no' };
    if (!(m.v >= 1) || m.v > V || !(m.idb >= 1) || m.idb > X().IDB) return { mal: 'nueva', m };
    if (typeof m.copia !== 'string' || !m.copia || !(m.parte >= 1) || !(m.partes >= m.parte) || !m.ambito || !Array.isArray(m.archivos) || (m.parte === 1 && !(m.datos && m.datos.sha256))) return { mal: 'danado' };
    return { m, sig: h.sig };
  }
  const nomAmb = m => m.ambito && m.ambito.tipo === 'general' ? 'General' : (m.ambito && (m.ambito.nombre || m.ambito.id)) || 'un cliente';
  let IMP = null;
  async function importar(files, opts = {}) {
    if (IMP) { const m = 'Espera: ya se está importando una copia.'; I().toast(m, { ms: 7000 }); return { error: m }; }
    const e = X().empezar('import'); if (e) { avisoImp(null, e); return { error: e }; }
    const st = IMP = { parar: false, suelto: false };
    const soltar = () => { if (!st.suelto) { st.suelto = true; X().acabar(); } };
    const fallo = m => { avisoImp(st, m); return { error: m }; };
    try {
      if (!(window.crypto && crypto.subtle)) return fallo('Este navegador no puede comprobar las huellas de la copia.');
      dibujarImp(st);
      // 1. what each file is
      const leidos = [];
      for (const f of files) {
        if (st.parar) return parada(st);
        const r = await leerManifiesto(f);
        if (r.mal === 'nueva') return fallo(`«${f.name || 'archivo'}» viene de una versión más nueva de la Mesa: recarga la página para tener la última y vuelve a importarla.`);
        if (r.mal === 'cortado') return fallo(`«${f.name || 'archivo'}» está cortado: ¿terminó de copiarse?`);
        if (r.mal === 'danado') return fallo(`«${f.name || 'archivo'}» está dañado: no se puede leer su manifiesto.`);
        if (r.mal) return fallo(`«${f.name || 'archivo'}» no es una copia de «Exportar…».${/\.json$/i.test(f.name || '') ? ' Un archivo .json se importa solo, sin los .tar.' : ''}`);
        const lim = I().limiteArchivo(), g = r.m.archivos.find(a => a && a.tam > lim);   // D-279: before a byte is written
        if (g) return fallo(`«${f.name || 'archivo'}» trae un archivo de ${peso(g.tam)}: la Mesa no guarda archivos de más de ${peso(lim)}. No se ha importado nada.`);
        leidos.push({ f, ...r });
      }
      // 2. every part of each file: none missing, none twice with something else
      const grupos = new Map(), deAmbito = new Map();
      for (const x of leidos) {
        const ka = x.m.ambito.tipo === 'general' ? '' : 'c:' + x.m.ambito.id, otra = deAmbito.get(ka);
        if (otra && otra !== x.m.copia) return fallo(`Has elegido dos copias distintas de «${nomAmb(x.m)}»: impórtalas de una en una (la segunda se une con lo que trajo la primera, con las reglas de siempre).`);
        deAmbito.set(ka, x.m.copia);
        const k = x.m.copia + '|' + (x.m.ambito.tipo === 'general' ? '' : 'c:' + x.m.ambito.id);
        if (!grupos.has(k)) grupos.set(k, { m: x.m, partes: new Map() });
        const g = grupos.get(k), ya = g.partes.get(x.m.parte);
        if (x.m.partes !== g.m.partes) return fallo(`Las partes de «${nomAmb(x.m)}» no son de la misma copia.`);
        if (ya && ya.f.size !== x.f.size) return fallo(`Has elegido dos veces la parte ${x.m.parte} de «${nomAmb(x.m)}» y no son iguales.`);
        if (!ya) g.partes.set(x.m.parte, x);
      }
      for (const g of grupos.values()) {
        const faltan = []; for (let i = 1; i <= g.m.partes; i++) if (!g.partes.has(i)) faltan.push(i);
        if (faltan.length) return fallo(`Falta${faltan.length > 1 ? 'n las partes' : ' la parte'} ${faltan.join(', ').replace(/, (\d+)$/, ' y $1')} de ${g.m.partes} de «${nomAmb(g.m)}»: elígela${faltan.length > 1 ? 's' : ''} junto a las demás.`);
      }
      // 3. every file inside, as the manifest says: its size and its hash
      const partes = [...grupos.values()].flatMap(g => [...g.partes.values()]);
      const total = partes.reduce((s, x) => s + x.f.size, 0) || 1, donde = new Map();
      let hecho = 0, ult = 0;
      for (const x of partes) {
        const lista = new Map(x.m.archivos.map(a => [a.nombre, a])); if (x.m.parte === 1) lista.set(DATOS, { nombre: DATOS, tam: x.m.datos.tam, sha256: x.m.datos.sha256 });
        const vistos = new Set(); let off = x.sig;
        for (;;) {
          if (st.parar) return parada(st);
          const h = await leerCab(x.f, off);
          if (h.mal) return fallo(h.mal === 'cortado' ? `«${x.f.name}» está cortado: ¿terminó de copiarse?` : `«${x.f.name}» está dañado.`);
          if (h.fin) break;
          const a = lista.get(h.nombre);
          if (!a || a.tam !== h.tam || vistos.has(h.nombre)) return fallo(`«${x.f.name}» está dañado: no coincide con su manifiesto.`);
          const ab = await x.f.slice(h.datos, h.datos + h.tam).arrayBuffer();
          if (await huellaDe(ab) !== a.sha256) return fallo(`«${x.f.name}» está dañado: un archivo no coincide con su huella.`);
          vistos.add(h.nombre);
          if (h.nombre === DATOS) x.datos = ab; else donde.set(a.sha256, { f: x.f, off: h.datos, tam: h.tam });
          hecho += 512 + bloques(h.tam); off = h.sig;
          if (Date.now() - ult > 150) { ult = Date.now(); progresoImp(st, `Comprobando la copia: ${peso(hecho)} de ${peso(total)}…`); }
        }
        if (vistos.size !== lista.size) return fallo(`«${x.f.name}» está incompleto: le faltan archivos de su manifiesto.`);
      }
      if (st.parar) return parada(st);
      progresoImp(st, 'Preparando la copia…');
      // 4. the records of every file; one key in several files (a collab's photo, a location): the newest copy's (the order the
      // files were chosen in changes nothing)
      const elegido = new Map();
      for (const g of grupos.values()) {
        const x = g.partes.get(1); let d;
        try { d = JSON.parse(dec.decode(x.datos)); } catch (err) { return fallo(`«${x.f.name}» está dañado: no se pueden leer sus datos.`); }
        if (!d || d.format !== FORMATO + '-datos' || !d.almacenes || typeof d.almacenes !== 'object') return fallo(`«${x.f.name}» está dañado: no se pueden leer sus datos.`);
        const orden = [String(g.m.exportadaEl || ''), g.m.copia, g.m.ambito.tipo === 'general' ? '' : String(g.m.ambito.id || '')];
        for (const [n, l] of Object.entries(d.almacenes)) {
          if (!X().ALMACENES.includes(n)) continue;   // a store this mesa doesn't know (only from a newer one, refused above)
          if (!Array.isArray(l)) return fallo(`«${x.f.name}» está dañado: no se pueden leer sus datos.`);
          for (const par of l) {
            if (!Array.isArray(par) || par.length !== 2 || typeof par[0] !== 'string') return fallo(`«${x.f.name}» está dañado: no se pueden leer sus datos.`);
            const k = n + '\u0000' + par[0], ya = elegido.get(k), nu = { n, k: par[0], v: par[1], orden };
            if (!ya || gana(nu, ya)) elegido.set(k, nu);
          }
        }
      }
      // 5. the blobs, slices of the files (nothing read into memory, only to plan: each one gets its own bytes right before it's
      // written, D-279); every reference has its file
      let falta = null;
      const blobDe = r => {
        const w = donde.get(r.sha); if (!w || w.tam !== r.tam) { falta = r; return null; }
        const b = w.f.slice(w.off, w.off + w.tam, r.tipo || '');
        const out = typeof r.nombre === 'string' && typeof File !== 'undefined' ? new File([b], r.nombre, { type: r.tipo || '', lastModified: +r.lm || 0 }) : b;
        TROZOS.add(b); TROZOS.add(out); return out;
      };
      if (!st.viva) { st.viva = true; VIVAS++; }
      const raw = Object.fromEntries(X().ALMACENES.map(n => [n, new Map()]));
      for (const e2 of elegido.values()) { const mismo = new Map(); raw[e2.n].set(e2.k, decodificar(e2.v, r => { const k = r.sha + '|' + (r.nombre || '') + '|' + (r.tipo || ''); if (!mismo.has(k)) mismo.set(k, blobDe(r)); return mismo.get(k); })); }
      if (falta) return fallo('La copia está incompleta: le falta uno de sus archivos.');
      const vals = n => [...raw[n].values()];
      const ambitos = [...grupos.values()].map(g => g.m), nc = ambitos.filter(m => m.ambito.tipo !== 'general').length, gen = ambitos.some(m => m.ambito.tipo === 'general');
      const bytes = [...donde.values()].reduce((s, w) => s + w.tam, 0), fecha = ambitos.map(m => String(m.exportadaEl || '')).sort().pop();
      const info = [nc && `${n_(nc)} ${nc === 1 ? 'cliente' : 'clientes'}`, gen && 'general'].filter(Boolean).join(' y ') + ` · ${n_(donde.size)} ${donde.size === 1 ? 'archivo' : 'archivos'} a tamaño original (${peso(bytes)})`;
      // what the import of always merges with what is here (each record as «Importar» checks it in a .json; anything else only
      // goes in where nothing is, as it was)
      const fechaOk = v => typeof v === 'string' && !isNaN(Date.parse(v)), txt = v => typeof v === 'string' && !!v;
      const d = {
        format: 'mesa-feed', exportedAt: fecha, clients: vals('clients').filter(c => c && txt(c.id)), boards: vals('boards').filter(b => b && txt(b.key) && /^.+-\d{4}-\d{2}$/.test(b.key) && Array.isArray(b.slots)),
        bandejas: vals('bandejas').filter(r => r && txt(r.client) && Array.isArray(r.tray)),
        ubicaciones: vals('ubicaciones').filter(u => u && txt(u.id) && typeof u.nombre === 'string' && typeof u.locationId === 'string'),
        tareas: vals('tareas').filter(t => t && txt(t.id) && typeof t.tipo === 'string' && typeof t.txt === 'string'),
        cobros: vals('cobros').filter(r => r && txt(r.id) && txt(r.cliente) && fechaOk(r.at)), meses: vals('meses').filter(r => r && txt(r.cliente) && /^\d{4}-\d{2}$/.test(r.mes || '') && fechaOk(r.at)),
        entregas: (raw.entregas ? vals('entregas') : []).filter(r => r && txt(r.id) && txt(r.cliente) && fechaOk(r.at)),   // D-290
        acuerdos: (raw.acuerdos ? vals('acuerdos') : []).filter(r => X().acuRecValido ? X().acuRecValido(r) : false), paquetes: (raw.paquetes ? vals('paquetes') : []).filter(r => X().paqRecValido ? X().paqRecValido(r) : false),   // D-305, D-307: as «Importar» checks them in a .json
        estilos: (raw.estilos ? vals('estilos') : []).filter(r => X().estRecValido ? X().estRecValido(r) : false), enviados: (raw.enviados ? vals('enviados') : []).filter(r => X().envRecValido ? X().envRecValido(r) : false),   // D-356, D-355
        avisos: (raw.avisos ? vals('avisos') : []).filter(r => X().avValida ? X().avValida(r) : false),   // D-471
        campanas: (raw.campanas ? vals('campanas') : []).filter(r => X().campValida ? X().campValida(r) : false),   // D-391: its photos come raw, in 'tfotos'
        cfacturas: vals('cfacturas').map(f => ({ ...f, data: f.blob })),
        files: Object.fromEntries([...raw.files].filter(([k]) => !k.startsWith('past:')).map(([k, v]) => [k, { ...v, data: v && v.blob }])), past: {},
        copia: { raw, info }
      };
      if (st.parar) return parada(st);
      // 6. mesa.js merges it (its confirmation, its writing with «Cancelar», its notices). Until its confirmation, this
      // «Cancelar» keeps working: nothing is written yet (D-364)
      soltar();
      return importaAMedias(st, await M.importData(d, { ...opts, parar: { pedido: () => st.parar, antes: () => { st.cerrado = true; if (st.mo) st.mo.disconnect(); }, parada: () => parada(st) } }));   // mesa-100 · lote 4 (D-706)
    } catch (err) {
      const q = err && (err.name === 'NotReadableError' || err.name === 'NotFoundError');
      return fallo(q ? 'No se pudo leer un archivo de la copia: ¿sigue donde estaba (el SSD conectado)?' : `No se pudo leer la copia: ${errTxt(err)}.`);
    } finally { soltar(); if (IMP === st) IMP = null; if (st.viva) { st.viva = false; VIVAS--; } }
  }
  // mesa-100 · lote 4 (D-706): un fallo después de la confirmación puede llegar con una parte ya guardada (los archivos van primero):
  // el aviso dice que se vuelva a importar la misma copia, como «Importación parada». No los que dicen que no se importó nada.
  function importaAMedias(st, r) {
    if (!r || !r.error || !st.cerrado || /no se ha importado nada|no hay espacio en el navegador para la copia/i.test(r.error)) return r;
    // «Libera espacio y vuelve a intentarlo» (the browser out of room while writing) says the same thing: one order, not two
    const base = String(r.error).replace(/[.\s]*$/, '.'), sitio = / ?Libera espacio y vuelve a intentarlo\.$/;
    const m = sitio.test(base) ? base.replace(sitio, ' Libera espacio y vuelve a importar la misma copia para terminar (lo ya guardado no se repite).')
      : base + ' Vuelve a importar la misma copia para terminar (lo ya guardado no se repite).';
    I().toast(m, { ms: 12000, key: r.error });
    return { ...r, error: m };
  }
  const mayor = (a, b) => { for (let i = 0; i < a.length; i++) { if (a[i] > b[i]) return true; if (a[i] < b[i]) return false; } return false; };
  // two files of different copies with the same record: a full photo over a reduced one (D-017), the newer `at` (as «Importar»),
  // then the newest copy; never the order the files were chosen in
  function gana(a, b) {
    if (a.n === 'files') { const ra = !!(a.v && (a.v.reduced || a.v.copia)), rb = !!(b.v && (b.v.reduced || b.v.copia)); if (ra !== rb) return rb; }   // a working copy (lot 4) loses as a reduced one
    const at = x => (x.v && typeof x.v.at === 'string' ? x.v.at : '');
    if (at(a) !== at(b)) return at(a) > at(b);
    return mayor(a.orden, b.orden);
  }
  function parada(st) { cerrarImp(st); I().toast('Importación cancelada: no se ha importado nada.', { ms: 7000 }); return { cancelled: true }; }
  function dibujarImp(st) {
    I().showDialog('copia-leer', '<h3>Importar la copia</h3><p class="cp-prog" aria-live="polite">Leyendo los archivos…</p><div class="form"><div class="row"><button type="button" class="btn2" data-cp="parar">Cancelar</button></div></div>');
    const d = I().root().querySelector('.detail'); st.dlg = d;
    const bp = d.querySelector('[data-cp="parar"]');
    bp.addEventListener('click', () => { st.parar = true; bp.disabled = true; bp.textContent = 'Parando…'; });
    st.mo = new MutationObserver(() => { if (d.hidden || d.dataset.dlg !== 'copia-leer') { st.parar = true; if (st.mo) st.mo.disconnect(); } });
    st.mo.observe(d, { attributes: true, attributeFilter: ['hidden', 'data-dlg'] });
    d.querySelector('[data-cp="parar"]').focus();
  }
  function progresoImp(st, t) { const p = st.dlg && st.dlg.isConnected && st.dlg.dataset.dlg === 'copia-leer' && st.dlg.querySelector('.cp-prog'); if (p && p.textContent !== t) p.textContent = t; }
  function cerrarImp(st) { if (st.mo) st.mo.disconnect(); st.cerrado = true; if (st.dlg && st.dlg.isConnected && st.dlg.dataset.dlg === 'copia-leer') I().closeDetail(); }
  // why nothing was imported, in the dialog that was open (or a notice)
  function avisoImp(st, m) {
    if (st && st.mo) st.mo.disconnect();
    const d = st && st.dlg;
    if (d && d.isConnected && !d.hidden && d.dataset.dlg === 'copia-leer') {
      I().showDialog('copia-leer', `<button class="x" data-act="close" aria-label="Cerrar">×</button><h3 id="cp-err-t">No se ha importado la copia</h3><p class="cp-err" role="alert">${esc(m)}</p>`);
      const c = I().root().querySelector('.detail .card'); if (c) c.setAttribute('aria-labelledby', 'cp-err-t');
      const x = c && c.querySelector('.x'); if (x) x.focus();
    } else I().toast(m + ' No se ha importado nada.', { ms: 9000 });
  }

  // ---------- its look (the mesa's tokens, D-131 to D-174) ----------
  I().estilo('copia-css', `
#mesa .detail[data-dlg="copia"]{align-items:flex-start;padding-top:clamp(16px,10vh,96px)}
#mesa .detail[data-dlg="copia"] .card.dlg{max-width:520px;width:min(520px,100%)}
#mesa .cp-l{list-style:none;margin:6px -4px 10px;padding:0 4px;max-height:min(52vh,440px);overflow:auto}
#mesa .cp-f{display:flex;align-items:center;gap:12px;padding:9px 0;border-top:1px solid var(--line)}
#mesa .cp-f:last-child{border-bottom:1px solid var(--line)}
#mesa .cp-q{flex:1;min-width:0}
#mesa .cp-n{display:flex;gap:4px;min-width:0;font-size:13px;font-weight:400;color:var(--ink);white-space:nowrap}
#mesa .cp-nm{min-width:0;overflow:hidden;text-overflow:ellipsis}
#mesa .cp-pt{flex:none;font-weight:400;color:var(--mute)}
#mesa .cp-s{display:flex;align-items:center;gap:5px;margin-top:2px;font-size:12px;color:var(--mute);font-variant-numeric:tabular-nums}
#mesa .cp-s.ok{color:var(--ink-2)}
#mesa .cp-s.ok::before{content:'';flex:none;width:13px;height:13px;background:var(--ok);-webkit-mask:var(--i-check) center/contain no-repeat;mask:var(--i-check) center/contain no-repeat}
#mesa .cp-s.aviso{color:var(--chg)}#mesa .cp-s.mal{color:var(--red)}
#mesa .cp-f .btn2{flex:none;min-width:104px}
#mesa .cp-f .btn2.cp-freno,#mesa .cp-f .btn2.cp-freno:hover:not(:disabled):not(.on){border-color:var(--line);background:var(--panel-2);color:var(--mute);cursor:default;transform:none}
#mesa .cp-f .btn2.cp-freno::before{content:'';flex:none;width:13px;height:13px;background:var(--ok);-webkit-mask:var(--i-check) center/contain no-repeat;mask:var(--i-check) center/contain no-repeat}
#mesa .cp-av{margin:2px 0 8px}
#mesa .cp-avl{display:flex;flex-direction:column;gap:6px;margin:2px 0 12px}   /* what has to be read, on top of the dialog (D-395) */
#mesa .card .cp-avl>p.cp-avs{margin:0;padding:9px 12px;border-radius:var(--r-md);background:var(--chg-soft);font-size:13px;line-height:1.45;color:var(--ink)}
#mesa .cp-top{display:flex;align-items:center;gap:12px;min-height:36px;margin-bottom:4px}#mesa .cp-top>.btn2{flex:none}#mesa .cp-top>[hidden]{display:none}
#mesa .card .cp-top>p.cp-estado{flex:1;min-width:0;display:flex;margin:0;font-size:13px;font-weight:400;color:var(--ink);white-space:pre}
#mesa .cp-que{min-width:0;overflow:hidden;text-overflow:ellipsis}#mesa .cp-cuantos{flex:none}
#mesa .cp-barra{height:4px;border-radius:var(--r-pill);background:var(--line);overflow:hidden}
#mesa .cp-barra>i{display:block;height:100%;border-radius:inherit;background:var(--acc);transform-origin:left center;transform:scaleX(0);transition:transform var(--d2) ease-out}
#mesa .cp-rev{margin-top:12px;padding-top:12px;border-top:1px solid var(--line);font-size:13px;line-height:1.45;color:var(--ink-2)}#mesa .cp-rev[hidden]{display:none}
#mesa .cp-rev h4{margin:0 0 6px;font-size:13px;font-weight:800;color:var(--ink);letter-spacing:-.02em}
#mesa .cp-rl{list-style:none;margin:0 0 10px;padding:0;max-height:min(22vh,180px);overflow:auto}#mesa .cp-rl>li{margin:0 0 4px}#mesa .cp-rl b{font-weight:400;color:var(--ink)}
#mesa .cp-rl ul{list-style:none;margin:1px 0 0;padding:0 0 0 10px}#mesa .cp-rl span{color:var(--mute)}#mesa .cp-rl li.cp-bl{color:var(--red)}#mesa .cp-rl i{font-style:normal;font-weight:400}
#mesa .card .cp-rev>p.cp-rvpie{margin:0;font-size:12px;color:var(--mute)}
#mesa .cp-f .cp-s:empty{display:none}
#mesa .card>p.cp-pie{margin:0;font-size:12px;color:var(--mute)}#mesa .card>p.cp-pie:empty{display:none}
#mesa .card>p.cp-prog{font-variant-numeric:tabular-nums}
#mesa .card>p.cp-err{color:var(--ink-2)}
`);

  M.copia = {
    exportar, importar,
    _propio: propio, _esTrozo: b => !!b && typeof b === 'object' && TROZOS.has(b), _viva: () => VIVAS > 0, _esBlob: esBlob,   // D-279: mesa.js writes a copy's files with their own bytes
    _test: { parteMax: n => { PARTE_MAX = n > 0 ? n : 2e9; }, leerCab, huella, repartir: async () => repartir(await instantanea()) },
    _off: () => { OFF.forEach(f => f()); }
  };
  (window.MESA_CARGA = window.MESA_CARGA || {}).copia = 'ok';
})();
