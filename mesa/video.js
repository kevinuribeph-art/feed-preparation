// video.js · el vídeo de un reel (D-599 a D-603). Prepara el MP4 (su índice delante, sin recodificar ni cargarlo en memoria: un
// Blob hecho de trozos del archivo), lo sube por partes al almacén `videos` del servidor con el protocolo reanudable de Supabase
// (TUS, trozos de 6 MB, sin librerías), apunta su registro y deja su referencia en el reel; firma para verlo y lo enseña en el sitio
// de la portada. Las reglas (qué es una referencia, su mes, si se guarda, una Publicada) son del núcleo (MESA._in.video, mesa.js).
// Ningún trozo se guarda en IndexedDB (D-279). Se carga en async en el Mac y sin async en el iPhone, que también sube (lote 9, D-605):
// la misma subida; su referencia la pone una operación del iPhone (videoPoner), nunca la lista pendiente del Mac.
(function () {
  'use strict';
  const M = window.MESA; if (!M || !M._in || !M._in.video) return;
  const VERSION = '1.3';   // 1.3: the ▶ of a reel, 44 px with a 32 px triangle with rounded corners, centred by its weight, the same in the Mac, «Vista cliente» and the iPhone (D-652). 1.2: «Cancelar» mientras prepara (D-616); pesos con pesoTxt (D-617); «Esperando a la red» a los 20 s sin avanzar, con «Reintentar» si es un trozo; la pantalla del iPhone encendida mientras sube; subido(): cuándo se subió, por el nombre de su archivo (D-619). 1.1: subir desde el iPhone (D-605): la misma subida, la referencia por su operación; seguir al volver de segundo plano
  const X = M._in, V = X.video;
  const T = {};                                  // las pruebas: red (fetch), proyecto, espera, trozo
  const TROZO = 6 * 1024 * 1024, MB = 1048576, MOOV_TOPE = 64 * MB;
  const ESPERA_RED = 180000;                     // un trozo de 6 MB con una subida lenta
  const PARADA = 20000;                          // sin avanzar tanto, la fila dice «Esperando a la red» (D-619; solo lo que se ve)
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const cssq = v => (window.CSS && window.CSS.escape) ? window.CSS.escape(String(v)) : String(v).replace(/["\\]/g, '\\$&');
  const red = (u, o) => (T.red || window.fetch).call(window, u, o);
  const sb = () => (X.supa ? X.supa() : null);
  const proy = () => T.proyecto || (X.proyectoWeb ? X.proyectoWeb() : null);
  const toast = (m, o) => { if (X.toast) X.toast(m, o); };
  const raiz = () => (X.root && X.root()) || document.getElementById('mesa');
  const MOVIL = document.documentElement.hasAttribute('data-movil');

  // ---------- lo que se dice ----------
  const mbTxt = p => X.pesoTxt(p, { solo: true });   // el peso de la Mesa, en base 1 000 000 (D-617)
  function durTxt(d) {
    if (typeof d !== 'number' || !isFinite(d) || d <= 0) return '';
    const t = Math.round(d), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60, p2 = n => String(n).padStart(2, '0');
    return h ? `${h}:${p2(m)}:${p2(s)}` : `${m}:${p2(s)}`;
  }
  const datos = v => [durTxt(v.duracion), v.peso ? X.pesoTxt(v.peso) : ''].filter(Boolean).join(' · ');
  // cuándo se subió (D-619): no es un campo ni se pide al servidor; sale del nombre de su archivo («v», la hora en base 36 y seis letras al
  // azar, rutaDe). Un nombre de otra forma, o una hora que no puede ser, no dice nada: nunca una fecha inventada
  const HORA_SUB = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  function cuando(v) {
    const m = /\/v([0-9a-z]{7,10})[0-9a-z]{6}\.(mp4|mov)$/.exec(String((v && v.ruta) || '')); if (!m) return null;
    const t = parseInt(m[1], 36); return t >= Date.UTC(2026, 0, 1) && t <= Date.now() + 86400000 ? t : null;
  }
  function subido(v) {
    const t = cuando(v); if (t == null) return '';
    const p = Object.fromEntries(HORA_SUB.formatToParts(new Date(t)).map(x => [x.type, x.value]));
    return `subido el ${p.day} ${String(p.month).replace('.', '').replace(/^sept$/, 'sep')} a las ${p.hour}:${p.minute}`;   // «sep», como el resto de la Mesa
  }
  const mal = e => { const m = String((e && e.message) || e || 'error').replace(/\s+/g, ' ').trim().slice(0, 160); return m.charAt(0).toUpperCase() + m.slice(1); };

  // ---------- preparar el archivo (8.2): su tipo, su índice y sus medidas ----------
  const EXT = { mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', qt: 'video/quicktime' };
  function tipoDe(file) {
    const t = String((file && file.type) || '').toLowerCase(), ext = (String((file && file.name) || '').toLowerCase().match(/\.([a-z0-9]+)$/) || [])[1];
    if (t === 'video/mp4' || t === 'video/x-m4v' || t === 'video/m4v') return 'video/mp4';
    if (t === 'video/quicktime') return 'video/quicktime';
    if (!t || t === 'application/octet-stream') return EXT[ext] || null;
    return null;
  }
  const esVideo = f => !!f && (/^video\//i.test(f.type || '') || /\.(mp4|m4v|mov|qt)$/i.test(f.name || ''));
  const cc = (dv, o) => String.fromCharCode(dv.getUint8(o), dv.getUint8(o + 1), dv.getUint8(o + 2), dv.getUint8(o + 3));
  const u64 = (dv, o) => dv.getUint32(o) * 4294967296 + dv.getUint32(o + 4);
  const leerTrozo = async (blob, a, b) => new DataView(await blob.slice(a, b).arrayBuffer());
  // las cajas de arriba del archivo, leyendo 16 bytes de cada una (nunca el archivo entero); null si no se entiende
  async function cajasArriba(blob) {
    const n = blob.size, out = []; let off = 0;
    while (off + 8 <= n) {
      if (out.length > 5000) return null;
      const v = await leerTrozo(blob, off, Math.min(off + 16, n));
      let tam = v.getUint32(0), cab = 8; const tipo = cc(v, 4);
      if (!/^[\x20-\x7e]{4}$/.test(tipo)) return null;
      if (tam === 1) { if (v.byteLength < 16) return null; tam = u64(v, 8); cab = 16; } else if (tam === 0) tam = n - off;
      if (tam < cab || off + tam > n) return null;
      out.push({ tipo, off, tam, cab }); off += tam;
    }
    return out;
  }
  function cajasDentro(dv, a, b) {
    const out = []; let off = a;
    while (off + 8 <= b) {
      let tam = dv.getUint32(off), cab = 8; const tipo = cc(dv, off + 4);
      if (tam === 1) { if (off + 16 > b) return null; tam = u64(dv, off + 8); cab = 16; } else if (tam === 0) tam = b - off;
      if (tam < cab || off + tam > b) return null;
      out.push({ tipo, off, tam, cab }); off += tam;
    }
    return out;
  }
  const CONT = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl', 'edts', 'dinf']);
  function andar(dv, a, b, pista, r) {
    const l = cajasDentro(dv, a, b); if (!l) throw new Error('caja');
    for (const c of l) {
      const p = c.off + c.cab, f = c.off + c.tam;
      if (c.tipo === 'trak') { const t = { tipo: null, w: 0, h: 0, rot: false, fcc: null }; r.pistas.push(t); andar(dv, p, f, t, r); }
      else if (CONT.has(c.tipo)) andar(dv, p, f, pista, r);
      else if (c.tipo === 'mvex') r.frag = true;
      else if (c.tipo === 'mvhd' && p + 28 <= f) {
        const ver = dv.getUint8(p), ts = ver === 1 ? dv.getUint32(p + 20) : dv.getUint32(p + 12), du = ver === 1 ? u64(dv, p + 24) : dv.getUint32(p + 16);
        if (ts) r.dur = du / ts;
      }
      else if (c.tipo === 'tkhd' && pista) {
        const ver = dv.getUint8(p), m = p + (ver === 1 ? 52 : 40); if (m + 44 > f) continue;
        const a1 = dv.getInt32(m), b1 = dv.getInt32(m + 4);
        pista.rot = Math.abs(a1) < 0x8000 && Math.abs(b1) > 0x8000;   // girado 90° o 270° (un vídeo del móvil en vertical)
        pista.w = dv.getUint32(m + 36) / 65536; pista.h = dv.getUint32(m + 40) / 65536;
      }
      else if (c.tipo === 'hdlr' && pista && !pista.tipo && p + 12 <= f && cc(dv, p + 4) !== 'dhlr') pista.tipo = cc(dv, p + 8);   // el de datos de QuickTime («alis»), no
      else if (c.tipo === 'stsd' && pista && p + 16 <= f) { if (dv.getUint32(p + 4) > 0) pista.fcc = cc(dv, p + 12); }
      else if (c.tipo === 'stco' || c.tipo === 'co64') {
        if (p + 8 > f) throw new Error('caja');
        const n = dv.getUint32(p + 4), w = c.tipo === 'co64' ? 8 : 4;
        if (p + 8 + n * w > f) throw new Error('caja');
        r.cos.push({ ini: p + 8, n, w });
      }
    }
  }
  const HEVC = ['hvc1', 'hev1', 'dvh1', 'dvhe'];
  // {blob, tipo, peso, duracion, ancho, alto, hevc, movido, entendido}. Nunca lanza por un archivo raro: lo sube tal cual.
  async function preparar(file) {
    const tipo0 = tipoDe(file);
    const tal = (o = {}) => ({ blob: file, tipo: tipo0, peso: file.size, duracion: null, ancho: null, alto: null, hevc: false, movido: false, entendido: false, ...o });
    if (!file || !file.size) return tal();
    let cajas; try { cajas = await cajasArriba(file); } catch (e) { if (e && e.name === 'NotReadableError') throw e; return tal(); }
    if (!cajas) return tal();
    const ftyp = cajas.find(c => c.tipo === 'ftyp'), moov = cajas.find(c => c.tipo === 'moov'), mdat = cajas.find(c => c.tipo === 'mdat');
    let tipo = tipo0;
    if (ftyp && ftyp.tam >= ftyp.cab + 4) { const v = await leerTrozo(file, ftyp.off + ftyp.cab, ftyp.off + ftyp.cab + 4); if (cc(v, 0) === 'qt  ') tipo = 'video/quicktime'; }
    if (!moov || moov.tam > MOOV_TOPE) return tal({ tipo });
    const dv = await leerTrozo(file, moov.off, moov.off + moov.tam);
    const r = { dur: null, pistas: [], cos: [], frag: false };
    try { andar(dv, moov.cab, moov.tam, null, r); } catch (e) { return tal({ tipo }); }
    const vid = r.pistas.find(t => t.tipo === 'vide');
    let ancho = null, alto = null;
    if (vid && vid.w >= 1 && vid.h >= 1) { const w = Math.round(vid.w), h = Math.round(vid.h); [ancho, alto] = vid.rot ? [h, w] : [w, h]; }
    const med = { tipo, duracion: r.dur && isFinite(r.dur) ? Math.round(r.dur * 100) / 100 : null, ancho, alto, hevc: !!(vid && HEVC.includes(vid.fcc)), entendido: true };
    // el índice ya va delante, o es un vídeo por fragmentos: tal cual
    if (!mdat || moov.off < mdat.off || r.frag || cajas.some(c => c.tipo === 'moof')) return tal(med);
    // ponerlo delante: delante del primer mdat; lo que estaba entre los dos se mueve lo que mide el índice
    const ins = mdat.off, fin = moov.off + moov.tam, d = moov.tam;
    const buf = new Uint8Array(dv.buffer.slice(0)), w = new DataView(buf.buffer);
    for (const c of r.cos) for (let i = 0; i < c.n; i++) {
      const o = c.ini + i * c.w, x = c.w === 8 ? u64(w, o) : w.getUint32(o);
      if (x < ins || x >= moov.off) continue;
      const y = x + d;
      if (c.w === 4) { if (y > 0xFFFFFFFF) return tal(med); w.setUint32(o, y); }
      else { w.setUint32(o, Math.floor(y / 4294967296)); w.setUint32(o + 4, y >>> 0); }
    }
    const blob = new Blob([file.slice(0, ins), buf, file.slice(ins, moov.off), file.slice(fin)], { type: tipo });
    return { blob, peso: blob.size, ...med, movido: true };
  }

  // ---------- la ruta en el almacén: <cliente>/<publicación>/<nombre nuevo>.mp4|mov (D-596) ----------
  async function huella(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].slice(0, 4).map(x => x.toString(16).padStart(2, '0')).join(''); }
  async function rutaDe(cliente, pub, tipo) {
    const l = String(pub || '').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^[^a-z0-9]+/, '').slice(0, 60);
    const p = l && l === String(pub) ? l : (l ? l.slice(0, 50) + '-' : 'p') + await huella(String(pub));
    const nombre = 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    return `${cliente}/${p}/${nombre}.${tipo === 'video/quicktime' ? 'mov' : 'mp4'}`;
  }

  // ---------- lo que está subiendo: una por reel ----------
  // {slot, key, cliente, pub, mes, nombre, file, blob, tipo, peso, meta, ruta, donde, enviado, estado, error, fase, req}
  // estado: prepara · hevc · sube · espera (sin red) · apunta · fallo · pendiente (subido; su referencia, cuando haya turno) · pone (el
  // iPhone: subido, su operación se está guardando)
  const SUBIDAS = new Map();
  const activa = u => !!u && /^(prepara|hevc|sube|espera|apunta)$/.test(u.estado);
  // subiendo y sin avanzar (D-619): 'crear', el envío que crea la subida (nunca se corta: lo corta su espera de tres minutos, D-605), o
  // 'trozo' (se puede volver a pedir); '' si avanza. Solo dice lo que se ve: ni la red ni su espera cambian
  const parada = u => (u && u.estado === 'sube' && u.req && u.desde && Date.now() - u.desde >= (T.parada != null ? T.parada : PARADA) ? (u.metodo === 'POST' ? 'crear' : 'trozo') : '');
  const SS = 'mesa-video-sube';
  const ssLeer = () => { try { const l = JSON.parse(sessionStorage.getItem(SS) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  const ssPoner = l => { try { if (l.length) sessionStorage.setItem(SS, JSON.stringify(l)); else sessionStorage.removeItem(SS); } catch (e) { /* sin almacenamiento */ } };
  const ssMarcar = u => ssPoner([...ssLeer().filter(x => x.slot !== u.slot), { slot: u.slot, nombre: u.nombre }]);
  const ssQuitar = id => ssPoner(ssLeer().filter(x => x.slot !== id));
  // la referencia de un vídeo ya subido que aún no está en su reel: la pone la ventana con el turno con ese tablero abierto (8.2)
  const PEND = 'mesa-video-pend';
  const pendLeer = () => { try { const l = JSON.parse(localStorage.getItem(PEND) || '[]'); return Array.isArray(l) ? l.filter(p => p && p.key && p.slot && V.ref(p.ref)) : []; } catch (e) { return []; } };
  const pendEscribir = l => { try { if (l.length) localStorage.setItem(PEND, JSON.stringify(l)); else localStorage.removeItem(PEND); } catch (e) { /* sin almacenamiento */ } };
  const pendPoner = p => pendEscribir([...pendLeer().filter(x => x.ref.ruta !== p.ref.ruta), p]);
  const pendQuitar = rutas => pendEscribir(pendLeer().filter(x => !rutas.includes(x.ref.ruta)));
  let canal = null; try { canal = new BroadcastChannel('mesa-video'); } catch (e) { canal = null; }
  if (canal) canal.onmessage = e => {
    const d = e.data || {};
    if (d.t === 'pend') { aplicar(); limpiarHechas(); }
    else if (d.t === 'quien' && Array.isArray(d.slots)) { const mias = d.slots.filter(id => activa(SUBIDAS.get(id))); if (mias.length) canal.postMessage({ t: 'subo', slots: mias }); }
  };

  function esperar(u, ms) { return new Promise(res => { const t = setTimeout(fin, T.espera != null ? Math.min(ms, T.espera) : ms); function fin() { clearTimeout(t); if (u.despierta === fin) u.despierta = null; res(); } u.despierta = fin; }); }
  const despertar = u => { if (u && u.despierta) u.despierta(); };
  window.addEventListener('online', () => SUBIDAS.forEach(despertar));

  // ---------- TUS ----------
  const b64 = t => btoa(unescape(encodeURIComponent(t)));
  class Corte extends Error { constructor(m, o) { super(m); Object.assign(this, o || {}); } }
  async function cabeceras(extra) {
    const S = sb(), p = proy(); if (!S || !p) throw new Corte('sin conexión con el servidor', { fatal: true });
    let tk;
    try { tk = await S.token(); }
    catch (e) {   // renovar la sesión: sin red (o el servidor caído), se espera como cualquier corte; sin sesión, lo dice
      const ses = e && (e.codigo === 'sesion' || e.status === 400 || e.status === 401);
      throw new Corte(ses ? 'la sesión no vale: entra otra vez en la Mesa y vuelve a subirlo' : 'sin conexión', ses ? { fatal: true, sesion: true } : { red: true });
    }
    return { apikey: p.publica, Authorization: 'Bearer ' + tk, 'Tus-Resumable': '1.0.0', ...extra };
  }
  async function pedir(u, url, op) {
    const ctl = new AbortController(); u.req = ctl;
    const t = setTimeout(() => ctl.abort(), ESPERA_RED);
    u.desde = Date.now(); u.metodo = op && op.method;   // antes del temporizador: al saltar, ya cuenta como parada
    let paro = false; const tp = setTimeout(() => { if (u.req === ctl) { paro = true; pintarFila(u.slot); } }, (T.parada != null ? T.parada : PARADA) + 5);   // «Esperando a la red» (D-619)
    try { return await red(url, { ...op, signal: ctl.signal }); }
    catch (e) { if (ctl.signal.reason === 'vuelta') throw new Corte('de vuelta', { vuelta: true }); throw new Corte(e && e.name === 'AbortError' ? 'el servidor no contesta' : 'sin conexión', { red: true }); }
    finally { clearTimeout(t); clearTimeout(tp); if (u.req === ctl) u.req = null; if (paro) Promise.resolve().then(() => pintarFila(u.slot)); }
  }
  const textoDe = async r => { try { const t = await r.text(); try { const j = JSON.parse(t); return j.message || j.error || t; } catch (e) { return t; } } catch (e) { return ''; } };
  async function corteDe(r, que) {
    const m = (await textoDe(r)).slice(0, 160);
    if (r.status === 401 || r.status === 403) return new Corte('la sesión no vale: entra otra vez en la Mesa y vuelve a subirlo', { fatal: true, sesion: true });
    if (r.status === 404 || r.status === 410) return que === 'crear' ? new Corte('el servidor no tiene dónde guardar los vídeos', { fatal: true }) : new Corte('la subida caducó', { caducada: true });
    if (r.status === 409) return new Corte(que === 'crear' ? 'ese nombre ya existe en el almacén' : 'el servidor iba por otro sitio', que === 'crear' ? { fatal: true, existe: true } : { dudoso: true });
    if (r.status === 413) return new Corte('pesa más de lo que deja el servidor', { fatal: true });
    if (r.status === 400 || r.status === 415) return new Corte(m || 'el servidor no lo acepta', { fatal: true });
    return new Corte(m || 'error ' + r.status, { red: r.status >= 500 || r.status === 429 || !r.status });
  }
  async function tusCrear(u) {
    const p = proy();
    const meta = [['bucketName', 'videos'], ['objectName', u.ruta], ['contentType', u.tipo], ['cacheControl', '3600']].map(([k, v]) => k + ' ' + b64(v)).join(',');
    const r = await pedir(u, p.url + '/storage/v1/upload/resumable', { method: 'POST', headers: await cabeceras({ 'Upload-Length': String(u.peso), 'Upload-Metadata': meta, 'x-upsert': 'false' }) });
    if (r.status !== 201 && r.status !== 200) throw await corteDe(r, 'crear');
    const loc = r.headers.get('Location'); let abs = null;
    if (loc) try { abs = new URL(loc, p.url + '/storage/v1/upload/resumable/'); } catch (e) { abs = null; }
    if (!abs || abs.origin !== new URL(p.url).origin) throw new Corte('el servidor no dijo dónde seguir', { fatal: true });   // el token nunca va a otro sitio
    return abs.href;
  }
  async function tusDonde(u) {
    const r = await pedir(u, u.donde, { method: 'HEAD', headers: await cabeceras() });
    if (!r.ok) throw await corteDe(r, 'mirar');
    const o = Number(r.headers.get('Upload-Offset'));
    if (!isFinite(o) || o < 0) throw new Corte('el servidor no dijo por dónde iba', { red: true });
    return o;
  }
  async function tusMandar(u, buf) {
    const r = await pedir(u, u.donde, { method: 'PATCH', headers: await cabeceras({ 'Upload-Offset': String(u.enviado), 'Content-Type': 'application/offset+octet-stream' }), body: buf });
    if (r.status !== 204 && r.status !== 200) throw await corteDe(r, 'mandar');
    const o = Number(r.headers.get('Upload-Offset'));
    return isFinite(o) && o > u.enviado ? o : u.enviado + buf.byteLength;
  }
  function tusQuitar(u) {
    if (!u.donde) return;
    cabeceras().then(h => red(u.donde, { method: 'DELETE', headers: h })).catch(() => null);   // lo que quede, para el borrado de huérfanos
  }

  async function bucle(u) {
    let intentos = 0, sesion = 0, rehechas = 0;
    while (u.estado === 'sube' || u.estado === 'espera') {
      try {
        if (!u.donde) { u.enviado = 0; u.donde = await tusCrear(u); u.empezada = true; }
        else if (u.dudoso) { u.enviado = await tusDonde(u); u.dudoso = false; }
        if (u.enviado >= u.peso) break;
        const buf = await u.blob.slice(u.enviado, Math.min(u.enviado + (T.trozo || TROZO), u.peso)).arrayBuffer();
        if (u.estado !== 'sube' && u.estado !== 'espera') return;
        u.enviado = await tusMandar(u, buf);
        intentos = 0; sesion = 0;
        if (u.estado === 'espera') u.estado = 'sube';
        pintarFila(u.slot);
      } catch (e) {
        if (u.estado !== 'sube' && u.estado !== 'espera') return;   // cancelada
        if (e && e.name === 'NotReadableError') { fallo(u, MOVIL ? 'no se pudo leer el archivo: vuelve a elegirlo' : 'no se pudo leer el archivo: ¿se desconectó el disco?'); return; }
        if (e && e.existe && u.empezada) { u.enviado = u.peso; break; }   // rehecha tras una que ya acabó (su última respuesta no llegó): el archivo está entero
        if (e && e.vuelta) { u.dudoso = !!u.donde; continue; }   // de vuelta de segundo plano (el iPhone, D-605): por dónde iba y sigue, sin esperar
        if (e && e.sesion && ++sesion < 2) { u.dudoso = !!u.donde; continue; }
        if (!(e instanceof Corte) || e.fatal) { fallo(u, mal(e)); return; }
        if (e.caducada) {   // el servidor la olvidó: otra vez desde el principio, con una espera y no más de dos veces
          if (++rehechas > 2) { fallo(u, mal(e)); return; }
          u.donde = null; u.dudoso = false; await esperar(u, 2000); continue;
        }
        u.dudoso = !!u.donde;
        const sinRed = navigator.onLine === false || e.red;
        if (sinRed && navigator.onLine === false) { u.estado = 'espera'; pintarFila(u.slot); await esperar(u, 30000); continue; }
        if (++intentos > 10) { fallo(u, mal(e)); return; }
        if (sinRed) { u.estado = 'espera'; pintarFila(u.slot); }
        await esperar(u, Math.min(30000, 1000 * 2 ** Math.min(intentos, 5)));
      }
    }
    if (u.estado !== 'sube' && u.estado !== 'espera') return;
    await apuntar(u);
  }
  // el registro (D-596) y, después, la referencia
  async function apuntar(u) {
    u.estado = 'apunta'; u.fase = 'apunta'; pintarFila(u.slot);
    for (let n = 0; ; n++) {
      if (u.estado !== 'apunta') return;
      try { await sb().insertar('videos', [{ ruta: u.ruta, cliente_id: u.cliente, pub: u.pub, mes: u.mes, peso: u.peso }]); break; }
      catch (e) {
        if (u.estado !== 'apunta') return;
        if (e && (e.status === 409 || e.codigo === '23505')) break;   // ya apuntado (una respuesta que no llegó)
        const otra = !e || !e.status || e.status >= 500 || e.status === 429 || (e.codigo === 'PT422' && /almac/.test(e.message || '') && n < 3);
        if (!otra || n >= 8) { fallo(u, mal(e)); return; }
        await esperar(u, Math.min(30000, 1000 * 2 ** (n + 1)));
      }
    }
    if (u.estado !== 'apunta') return;   // cancelada mientras se apuntaba: no se pone (su registro sin referencia lo quita repasar)
    const ref = V.fila({ ruta: u.ruta, peso: u.peso, tipo: u.tipo, ...u.meta });
    if (MOVIL) return ponerMovil(u, ref);
    pendPoner({ key: u.key, slot: u.slot, nombre: u.nombre, mes: u.mes, ref, at: Date.now(), antes: u.visto || null });   // lo que vio al empezar (D-605)
    ssQuitar(u.slot);
    u.estado = 'pendiente'; u.fase = null; u.file = null; u.blob = null;
    pintarFila(u.slot);
    if (canal) canal.postMessage({ t: 'pend' });
    aplicar();
  }
  function fallo(u, m) { u.estado = 'fallo'; u.error = m; ssQuitar(u.slot); pintarFila(u.slot); }
  // el iPhone (D-605): subido y apuntado, su referencia la pone su operación (la de su cara, u.poner: apuntar y guardar como cualquier
  // cambio, con lo visto al empezar); sin turno ni lista pendiente. Lo que no llegue queda en «sin subir», como los demás cambios
  async function ponerMovil(u, ref) {
    ssQuitar(u.slot);
    u.estado = 'pone'; u.fase = null; u.file = null; u.blob = null; u.ref = ref;
    pintarFila(u.slot);
    try { if (u.poner) await u.poner(ref, u); } catch (e) { /* lo dice su cara */ }
    if (SUBIDAS.get(u.slot) === u) { SUBIDAS.delete(u.slot); pintarFila(u.slot); }
  }

  // ---------- empezar, seguir y dejarlo ----------
  // o (el iPhone, D-605): {key, visto, poner}: el tablero de su página, el vídeo que vio y cómo se pone (su operación); sin turno
  async function subir(id, file, o) {
    o = o || {};
    const r = V.abierto(id, MOVIL ? o.key : undefined); if (!r) { if (MOVIL) toast('Ese reel ya no está en el mes.'); return false; }
    const s = r.s;
    if (MOVIL && typeof o.poner !== 'function') return false;
    if (X.locked && !MOVIL) { toast('Esta ventana solo mira: pulsa «Usar aquí» para subir el vídeo.'); return false; }
    if (!X.isReel(s.type)) { toast('Un vídeo solo va en un reel.'); return false; }
    if (X.estadoDe(s) === 'publicado') { toast(V.PUB, { key: 'video-publicada' }); return false; }
    if (activa(SUBIDAS.get(id))) { toast('Ya se está subiendo un vídeo para este reel.'); return false; }
    const mes = V.mes(s); if (!V.vale(mes)) { toast('Ese reel es de un mes que ya no guarda vídeos (se borran a los dos meses).'); return false; }
    if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(String(r.client || ''))) { toast('Este cliente no puede guardar vídeos en el servidor.'); return false; }
    if (!file || !tipoDe(file)) { toast('Solo MP4 o MOV.'); return false; }
    if (!file.size) { toast('Ese archivo está vacío.'); return false; }
    const S = sb(); if (!S || !proy() || !S.usuario()) { toast('Para subir un vídeo, entra en la Mesa con tu cuenta.'); return false; }
    const u = { slot: id, key: r.key, cliente: r.client, pub: s.id, mes, nombre: s.name || 'el reel', file, estado: 'prepara', enviado: 0, peso: file.size, visto: o.visto === undefined ? V.fila(s.video) : o.visto, ...(MOVIL ? { poner: o.poner } : {}) };
    SUBIDAS.set(id, u); pintarFila(id);
    let p;
    try { p = await preparar(file); }
    catch (e) { if (u.estado === 'prepara') { SUBIDAS.delete(id); pintarFila(id); toast('No se pudo leer el archivo.'); } return false; }
    if (u.estado !== 'prepara') return false;                      // cancelado mientras se preparaba
    if (p.peso > V.TOPE) { SUBIDAS.delete(id); pintarFila(id); toast(`Pesa ${X.pesoTxt(p.peso)}: el tope es 500 MB.`); return false; }
    Object.assign(u, { blob: p.blob, peso: p.peso, tipo: p.tipo, movido: p.movido, meta: { duracion: p.duracion, ancho: p.ancho, alto: p.alto } });
    if (p.hevc) { u.estado = 'hevc'; pintarFila(id); return true; }   // «Subir igualmente» (8.0 b)
    return arrancar(u);
  }
  async function arrancar(u) {
    u.ruta = await rutaDe(u.cliente, u.pub, u.tipo);
    if (!V.RUTA.test(u.ruta)) { fallo(u, 'su nombre no vale para el servidor'); return false; }
    u.estado = 'sube'; u.enviado = 0; u.donde = null; u.dudoso = false; u.error = null; u.fase = 'sube';
    ssMarcar(u); pintarFila(u.slot);
    bucle(u).catch(e => { if (u.estado === 'sube' || u.estado === 'espera' || u.estado === 'apunta') fallo(u, mal(e)); });
    return true;
  }
  function reintentar(id) {
    const u = SUBIDAS.get(id); if (!u) return;
    if (parada(u) === 'trozo') { try { u.req.abort('vuelta'); } catch (e) { /* */ } return; }   // un trozo parado: el reintento de volver de segundo plano (por dónde iba y sigue, D-619)
    if (u.estado !== 'fallo') return;
    if (u.fase === 'apunta') { apuntar(u).catch(e => fallo(u, mal(e))); return; }
    if (!u.blob) { SUBIDAS.delete(id); pintarFila(id); return; }
    if (!u.ruta || !u.donde) { arrancar(u); return; }
    u.estado = 'sube'; u.dudoso = true; u.error = null; ssMarcar(u); pintarFila(id);
    bucle(u).catch(e => fallo(u, mal(e)));
  }
  function cancelar(id) {
    const u = SUBIDAS.get(id); if (!u || u.estado === 'pone') return;   // subido: ya es su operación (D-605)
    const iba = u.estado; u.estado = 'cancelada';
    if (u.req) { try { u.req.abort(); } catch (e) { /* */ } }
    despertar(u);
    if (iba === 'sube' || iba === 'espera' || iba === 'fallo') tusQuitar(u);
    if (iba === 'pendiente' && u.ruta) pendQuitar([u.ruta]);
    SUBIDAS.delete(id); ssQuitar(id); pintarFila(id);
    repasarLuego(15000);
  }
  function quitar(id) {
    const r = V.abierto(id); if (!r || !r.s.video) return false;
    if (X.estadoDe(r.s) === 'publicado') { toast(V.PUB, { key: 'video-publicada' }); return false; }
    const ok = V.poner(id, null);
    if (ok) {
      toast('Vídeo quitado: lo borra el servidor en dos días (⌘Z lo devuelve).', { key: 'video-quitado' }); repasarLuego(4000);
      const r0 = raiz(), b = r0 && r0.querySelector(`.detail .vd-fila[data-vd-slot="${cssq(id)}"] [data-vd="subir"]`); if (b) b.focus({ preventScroll: true });   // la ventana se redibujó: el foco, en su fila
    }
    return ok;
  }

  // ---------- poner las referencias pendientes (la ventana con el turno, con su tablero abierto) ----------
  // lo que esta ventana subió y otra puso en su reel (con el turno): fuera de «subido, se pone…», con lo que tenga el reel
  function limpiarHechas() {
    const l = pendLeer(); let n = 0;
    SUBIDAS.forEach((u, id) => { if (u.estado === 'pendiente' && !l.some(p => p.ref.ruta === u.ruta)) { SUBIDAS.delete(id); n++; pintarFila(id); } });
    return n;
  }
  // una referencia que lleva rato esperando (otro navegador pudo dar su vídeo por quitado y el servidor borrarlo a los dos días):
  // antes de ponerla, su registro; si ya se borró, se dice; si está quitado, vuelve; si no se ve (sin permiso, otra sesión), se pone
  const VIEJA = 9 * 60000, COMPRUEBA = new Set();
  // su registro (D-600, D-605): 'borrado' si el servidor ya lo borró; 'ok' si sigue (uno «quitado» vuelve); null si no se pudo ver
  async function vigente(ruta) {
    const S = sb(); if (!S || !proy() || !S.usuario()) return null;
    const filas = await S.leer('videos?select=ruta,quitado,borrado&ruta=eq.' + encodeURIComponent(ruta));
    if (!Array.isArray(filas)) return null;
    const f = filas.find(x => x && x.ruta === ruta);
    if (f && f.borrado) return 'borrado';
    if (f && f.quitado) await S.actualizar('videos?ruta=eq.' + encodeURIComponent(ruta) + '&borrado=is.null', { quitado: null });
    return 'ok';
  }
  async function comprobarVieja(p) {
    const ruta = p.ref.ruta; if (COMPRUEBA.has(ruta)) return; COMPRUEBA.add(ruta);
    try {
      const v = await vigente(ruta); if (!v) return;
      if (v === 'borrado') { pendQuitar([ruta]); limpiarHechas(); toast(`El vídeo de «${p.nombre}» ya no está en el servidor: súbelo otra vez.`, { key: 'video-viejo' }); return; }
      pendEscribir(pendLeer().map(x => x.ref.ruta === ruta ? { ...x, visto: Date.now() } : x));
      aplicar();
    } catch (e) { /* otra vez en la siguiente vuelta */ }
    finally { COMPRUEBA.delete(ruta); }
  }
  function aplicar() {
    const l = pendLeer(); if (!l.length || MOVIL || X.locked || (V.puede && !V.puede())) return 0;   // con la Mesa al día y sin importar (D-596)
    const st = M.status && M.status(); if (!st || !st.key) return 0;
    const hechas = []; let n = 0; const ahora = Date.now(), ultima = new Map();
    for (const p of l) if (p.key === st.key && !(ultima.get(p.slot) && ultima.get(p.slot).at >= p.at)) ultima.set(p.slot, p);
    for (const p of l.sort((a, b) => a.at - b.at)) {
      if (p.key !== st.key) continue;
      if (ultima.get(p.slot) !== p) {   // otra más nueva para el mismo reel: gana esa, como cambiar dos veces (la de antes, la borra el servidor)
        hechas.push(p.ref.ruta); const u0 = SUBIDAS.get(p.slot);
        if (u0 && u0.ruta === p.ref.ruta && u0.estado === 'pendiente') { SUBIDAS.delete(p.slot); pintarFila(p.slot); }
        continue;
      }
      if (ahora - p.at > VIEJA && !(p.visto && ahora - p.visto < VIEJA)) { comprobarVieja(p); continue; }
      hechas.push(p.ref.ruta);
      const r = V.abierto(p.slot), u = SUBIDAS.get(p.slot);
      if (u && u.ruta === p.ref.ruta) SUBIDAS.delete(p.slot);
      if (!r) { toast(`«${p.nombre}» ya no está en el mes: su vídeo no se pone (lo borra el servidor).`); continue; }
      if (!X.isReel(r.s.type)) { toast(`«${p.nombre}» ya no es un reel: su vídeo no se pone (lo borra el servidor).`); continue; }
      const ya = JSON.stringify(V.fila(r.s.video));   // otro vídeo puesto mientras esperaba (el iPhone, D-605): se queda ese, como un choque que gana la Mesa
      if ('antes' in p && ya !== JSON.stringify(p.antes || null) && ya !== JSON.stringify(V.fila(p.ref))) { toast(ya === 'null' ? `El vídeo de «${p.nombre}» se quitó en otro sitio mientras se subía este: no se pone (este lo borra el servidor).` : `El vídeo de «${p.nombre}» cambió en otro sitio mientras se subía este: se queda el de allí (este lo borra el servidor).`, { key: 'video-otro' }); pintarFila(p.slot); continue; }
      if (V.poner(p.slot, p.ref)) n++;
      pintarFila(p.slot);
    }
    if (hechas.length) { pendQuitar(hechas); repasarLuego(5000); if (canal) canal.postMessage({ t: 'pend' }); }   // la ventana que lo subió deja su «se pone…»
    return n;
  }

  // ---------- el registro, al día con lo que nombran los tableros (D-596): quitado, de vuelta y su mes ----------
  let repT = null, repQ = null;
  function repasarLuego(ms = 4000) { if (MOVIL) return; clearTimeout(repT); repT = setTimeout(() => { repasar().catch(() => null); }, ms); }
  function repasar() {
    if (repQ) return repQ;
    repQ = (async () => {
      if (MOVIL || !V.puede || !V.puede()) return { hecho: false, por: 'turno' };
      const S = sb(); if (!S || !proy() || !S.usuario()) return { hecho: false, por: 'sesion' };
      const filas = await S.leer('videos?select=ruta,mes,subido,quitado&borrado=is.null&order=ruta&limit=5000');
      if (!Array.isArray(filas) || !filas.length) return { hecho: true, quitados: 0, vueltos: 0, meses: 0 };
      const nom = await V.nombrados();
      pendLeer().forEach(p => { if (!nom.has(p.ref.ruta)) nom.set(p.ref.ruta, { mes: p.mes }); });
      SUBIDAS.forEach(u => { if (u.ruta && !nom.has(u.ruta)) nom.set(u.ruta, { mes: u.mes }); });
      if (!V.puede()) return { hecho: false, por: 'turno' };           // lo perdió mientras leía
      const ahora = Date.now(), cambia = [];
      for (const f of filas) {
        const n = nom.get(f.ruta);
        if (n && f.quitado) cambia.push([f.ruta, { quitado: null }, 'vueltos']);
        else if (!n && !f.quitado && !(ahora - Date.parse(f.subido) < 10 * 60000)) cambia.push([f.ruta, { quitado: new Date(ahora).toISOString() }, 'quitados']);
        if (n && n.mes && n.mes !== f.mes && V.vale(n.mes)) cambia.push([f.ruta, { mes: n.mes }, 'meses']);
      }
      const out = { hecho: true, quitados: 0, vueltos: 0, meses: 0, fallos: 0 };
      for (const [ruta, campos, que] of cambia) {
        try { await S.actualizar('videos?ruta=eq.' + encodeURIComponent(ruta) + '&borrado=is.null', campos); out[que]++; }
        catch (e) { out.fallos++; }
      }
      return out;
    })().finally(() => { repQ = null; });
    return repQ;
  }

  // ---------- firmar para verlo (con la sesión de Kevin, D-596) ----------
  const FIRMAS = new Map(), VUELO = new Map(), NOFIRMA = new Map();
  function firmar(ruta, nueva) {
    const c = FIRMAS.get(ruta); if (!nueva && c && c.hasta - Date.now() > 5 * 60000) return Promise.resolve(c.url);
    if (!nueva && VUELO.has(ruta)) return VUELO.get(ruta);   // la misma, una sola petición a la vez
    const pr = (async () => {
      const S = sb(); if (!S || !S.firmarSesion) throw new Error('sin conexión con el servidor');
      const url = await S.firmarSesion('videos', ruta, 3600);
      FIRMAS.set(ruta, { url, hasta: Date.now() + 3600 * 1000 }); NOFIRMA.delete(ruta);
      return url;
    })();
    VUELO.set(ruta, pr);
    pr.catch(() => NOFIRMA.set(ruta, Date.now())).finally(() => { if (VUELO.get(ruta) === pr) VUELO.delete(ruta); });
    return pr;
  }

  // ---------- la ventana del reel en el Mac ----------
  // the ▶ (D-652, Kevin's C): a triangle with rounded corners, its centre of gravity at the centre of its box (x = 12.1), drawn at 32 px
  // in a 44 px circle with no margin: about 17 × 19 px, the same in the Mac, «Vista cliente», the iPhone and the client's web (lot 2)
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M8.5 5.8 19.3 12 8.5 18.2Z"/></svg>';
  const ACEPTA = 'video/mp4,video/quicktime,.mp4,.m4v,.mov';
  function cuerpo(s, u, v, pub) {
    const id = esc(s.id), off = pub ? ` aria-disabled="true" title="${esc(V.PUB)}"` : '';
    const b = (vd, txt, extra = '') => `<button type="button" data-vd="${vd}" data-slot="${id}"${extra}>${txt}</button>`;
    const inp = `<input type="file" class="vdin" data-slot="${id}" accept="${ACEPTA}" hidden tabindex="-1">`;
    if (u) {
      const pc = u.peso ? Math.floor(u.enviado / u.peso * 100) : 0;
      const barra = `<span class="vd-barra" aria-hidden="true"><i style="width:${pc}%"></i></span>`;
      switch (u.estado) {
        case 'prepara': return `<span class="vd-dato" role="status">Preparando el vídeo…</span>${b('cancelar', 'Cancelar')}`;   // como durante la subida (D-616)
        case 'hevc': return `<span class="vd-dato vd-aviso" role="status">En HEVC: puede no verse en Chrome o Firefox de Windows y Android.</span>${b('igual', 'Subir igualmente')}${b('cancelar', 'Cancelar')}`;
        case 'sube': { const pa = parada(u); return `<span class="vd-dato${pa ? ' vd-aviso' : ''}">${pa ? `Esperando a la red · ${pc} % · ${mbTxt(u.enviado)} de ${mbTxt(u.peso)} MB` : `Subiendo el vídeo · ${pc} % · ${mbTxt(u.enviado)} de ${mbTxt(u.peso)} MB`}</span>${pa === 'trozo' ? b('reintentar', 'Reintentar') : ''}${b('cancelar', 'Cancelar')}${barra}`; }   // D-619
        case 'espera': return `<span class="vd-dato vd-aviso">Sin conexión: sigue al volver · ${pc} %</span>${b('cancelar', 'Cancelar')}${barra}`;
        case 'apunta': return `<span class="vd-dato" role="status">Terminando la subida…</span>${barra.replace(/width:\d+%/, 'width:100%')}`;
        case 'fallo': return `<span class="vd-dato vd-mal" role="alert">No se pudo subir el vídeo: ${esc(u.error || 'error')}</span>${b('reintentar', 'Reintentar')}${b('cancelar', 'Cancelar')}`;
        case 'pendiente': return `<span class="vd-dato" role="status">Vídeo subido: se pone en cuanto esta ventana use la Mesa.</span>`;
      }
    }
    if (v) return `<span class="vd-dato">${esc(datos(v)) || 'Vídeo'}</span>${b('cambiar', 'Cambiar vídeo', off)}${b('quitar', 'Quitar vídeo', off)}${inp}`;
    return `<span class="vd-dato">MP4 o MOV · hasta 500 MB</span>${b('subir', 'Subir vídeo', off)}${inp}`;
  }
  // la fila de debajo de la portada (8.2); nada fuera de un reel ni en un mes que ya no guarda vídeos
  function fila(s) {
    if (!s || !X.isReel(s.type) || MOVIL) return '';
    const u = SUBIDAS.get(s.id), v = V.de(s);
    if (!u && !v && (!V.vale(V.mes(s)) || X.estadoDe(s) === 'publicado')) return '';   // nada que hacer: ni un mes que ya no guarda vídeos ni una Publicada sin él
    return `<div class="pacts vd-fila" data-vd-slot="${esc(s.id)}" data-vd-estado="${u ? u.estado + (parada(u) ? '-' + parada(u) : '') : v ? 'video' : 'nada'}">${cuerpo(s, u, v, X.estadoDe(s) === 'publicado')}</div>`;
  }
  // el ▶ en el sitio de la portada (8.3): con la referencia ya a la vista (la del Mac, la del iPhone)
  const boton = (id, v, nombre) => !v || !V.ref(v) ? '' : `<button type="button" class="vd-play" data-vd="ver" data-slot="${esc(id)}" data-ruta="${esc(v.ruta)}" data-nombre="${esc(nombre || '')}" aria-label="Ver el vídeo${datos(v) ? ' (' + esc(datos(v)) + ')' : ''}">${PLAY}</button>`;
  const escena = (s, B) => (s ? boton(s.id, V.de(s, B), s.name) : '');
  // un reel sin portada con vídeo: su caja oscura con el ▶
  const caja = s => (V.de(s) ? `<div class="vd-caja">${escena(s)}</div>` : '');
  const OIR = new Set();   // quien dibuja la fila en otra cara (el iPhone, D-605): oye cada cambio de una subida
  // la pantalla del iPhone encendida mientras sube (D-619): se pide al empezar, se suelta al acabar, fallar o cancelar y se pide otra vez al
  // volver a la página (iOS la suelta al esconderse); si el iPhone no la da, no pasa nada, no se dice y no se pide en cada avance: otra vez
  // solo al volver a la página o en otra subida
  let vela = null, velaPide = false, velaNo = false;
  async function velar(otraVez) {
    if (!MOVIL) return;
    const sube = u => activa(u) && u.estado !== 'hevc', hay = [...SUBIDAS.values()].some(sube), wl = T.wakeLock || navigator.wakeLock;   // esperando la respuesta de HEVC, apagada
    if (!hay) { velaNo = false; if (vela) { const v = vela; vela = null; v.release().catch(() => null); } return; }
    if (otraVez) velaNo = false;
    if (vela || velaPide || velaNo || document.visibilityState !== 'visible' || !wl || !wl.request) return;
    velaPide = true;
    try {
      const v = await wl.request('screen');
      if ([...SUBIDAS.values()].some(sube)) { vela = v; if (v.addEventListener) v.addEventListener('release', () => { if (vela === v) vela = null; }); }
      else v.release().catch(() => null);
    } catch (e) { velaNo = true; /* no la da: sin aviso */ } finally { velaPide = false; }
  }
  function pintarFila(id) {
    velar();
    OIR.forEach(f => { try { f(id); } catch (e) { /* su cara */ } });
    const r0 = raiz(), el = r0 && r0.querySelector(`.detail .vd-fila[data-vd-slot="${cssq(id)}"]`); if (!el) return;
    const ab = V.abierto(id); if (!ab) return;
    const html = fila(ab.s); if (!html) { el.remove(); return; }
    const u = SUBIDAS.get(id), est = u ? u.estado + (parada(u) ? '-' + parada(u) : '') : V.de(ab.s) ? 'video' : 'nada';
    if (el.dataset.vdEstado === est && (est === 'sube' || est === 'espera')) {   // la misma cara: solo su texto y su barra
      const pc = u.peso ? Math.floor(u.enviado / u.peso * 100) : 0, t = el.querySelector('.vd-dato'), i = el.querySelector('.vd-barra i');
      if (t) t.textContent = est === 'sube' ? `Subiendo el vídeo · ${pc} % · ${mbTxt(u.enviado)} de ${mbTxt(u.peso)} MB` : `Sin conexión: sigue al volver · ${pc} %`;
      if (i) i.style.width = pc + '%';
      return;
    }
    const ae = document.activeElement, foco = ae && el.contains(ae) ? (ae.dataset.vd || '') : null;   // '' : la fila misma (sin botones)
    const t = document.createElement('div'); t.innerHTML = html; const nuevo = t.firstElementChild;
    el.replaceWith(nuevo);
    const sinCancelar = foco === '' || foco === 'reintentar' || foco === 'igual';   // tras confirmar algo, o desde la fila: otro Intro no cancela la subida
    if (foco !== null) { const b = (foco && nuevo.querySelector(`[data-vd="${foco}"]`)) || nuevo.querySelector(sinCancelar ? 'button[data-vd]:not([data-vd="cancelar"])' : 'button[data-vd]'); if (b) b.focus({ preventScroll: true }); else { nuevo.tabIndex = -1; nuevo.focus({ preventScroll: true }); } }   // sin botones (terminando), o tras «Reintentar» o «Subir igualmente» sin otro botón que «Cancelar»: la fila, no fuera del diálogo
  }

  // ---------- verlo ----------
  // mientras se ve en el sitio de la portada (el Mac), su zoom, «Cambiar portada» y «Quitar portada», apagados y en su sitio (nada salta);
  // vuelven al cerrarlo. Solo se enciende lo que se apagó aquí: lo de una Publicada sigue apagado (D-616)
  function portadaApagada(caja, on) {
    const pl = caja && caja.closest && caja.closest('.pleft'); if (!pl || MOVIL) return;
    const els = [...pl.querySelectorAll('.ptools .zoom, .ptools .zoomr, .ptools .phint, .pacts button[data-act="pickcover"], .pacts button[data-act="unpick"]')];
    for (const e of els) {
      const txt = e.matches('.phint');   // la pista del zoom («Se ve entera…»): solo atenuada, como el zoom
      if (on) { if (e.dataset.vdApaga) continue; if (txt) { /* nada que apagar */ } else if (e.matches('label')) { if (e.getAttribute('aria-disabled') === 'true') continue; e.setAttribute('aria-disabled', 'true'); } else { if (e.disabled) continue; e.disabled = true; } e.dataset.vdApaga = '1'; }
      else if (e.dataset.vdApaga) { delete e.dataset.vdApaga; if (txt) { /* */ } else if (e.matches('label')) e.removeAttribute('aria-disabled'); else e.disabled = false; }
    }
  }
  let viendo = null;   // {slot, ruta, nodo, el, otra}
  function soltarViendo() {
    if (!viendo) return;
    const { el } = viendo; viendo = null;
    try { el.pause(); el.removeAttribute('src'); el.load(); } catch (e) { /* */ }
  }
  function cerrarVer() {
    if (!viendo) return;
    const { nodo, boton: b0 } = viendo;
    soltarViendo();
    if (nodo.isConnected) { portadaApagada(nodo, false); b0.removeAttribute('aria-busy'); nodo.replaceWith(b0); b0.focus({ preventScroll: true }); }
  }
  async function ver(btn) {
    const id = btn.dataset.slot, ruta = btn.dataset.ruta; if (!ruta || btn.getAttribute('aria-busy') === 'true') return;
    btn.setAttribute('aria-busy', 'true');
    let url; const c0 = FIRMAS.get(ruta);
    if (c0 && c0.hasta - Date.now() > 5 * 60000) url = c0.url;   // firmado al abrir la ventana: se pone en el mismo toque (Safari del iPhone)
    else try { url = await firmar(ruta); }
    catch (e) { btn.removeAttribute('aria-busy'); toast('No se pudo abrir el vídeo: ' + mal(e).replace(/^./, c => c.toLowerCase())); return; }
    const b = btn.isConnected ? btn : document.querySelector(`.vd-play[data-slot="${cssq(id)}"][data-ruta="${cssq(ruta)}"]`);
    if (!b) return;
    soltarViendo();
    const nodo = document.createElement('div'); nodo.className = 'vd-ver';
    const el = document.createElement('video');
    el.className = 'vd-v'; el.controls = true; el.preload = 'metadata'; el.playsInline = true; el.setAttribute('playsinline', '');
    const caja0 = b.closest('.stage, .car, .igmedia'), portada = caja0 && caja0.querySelector('img.big, .lam img, img.igimg');
    if (portada && portada.src && portada.complete && portada.naturalWidth) el.poster = portada.currentSrc || portada.src;
    el.setAttribute('aria-label', 'Vídeo de ' + (b.dataset.nombre || 'el reel'));
    const x = document.createElement('button'); x.type = 'button'; x.className = 'vd-cerrar'; x.dataset.vd = 'cerrar'; x.setAttribute('aria-label', 'Volver a la portada'); x.title = 'Volver a la portada'; x.textContent = '×';
    nodo.append(el, x);
    viendo = { slot: id, ruta, nodo, el, otra: 0, boton: b };
    el.addEventListener('error', () => {
      if (!viendo || viendo.el !== el) return;
      if (el.error && el.error.code === 3) { toast('Este navegador no puede reproducir este vídeo.'); return; }
      if (viendo.otra++ >= 1) { toast('El vídeo no se puede ver aquí: este navegador no lo reproduce o ya no está en el servidor.'); return; }   // Chrome sin HEVC da el 4, como una dirección que falla
      const t = el.currentTime || 0;
      firmar(ruta, true).then(u2 => { if (!viendo || viendo.el !== el) return; el.src = u2; if (t) el.addEventListener('loadedmetadata', () => { try { el.currentTime = t; } catch (e) { /* */ } }, { once: true }); }, () => toast('El vídeo no se puede ver ahora.'));
    });
    el.src = url;
    b.replaceWith(nodo);
    if (!MOVIL && nodo.closest('.pleft') && nodo.closest('.pleft').querySelector('.cpick') && X.refreshDetail) X.refreshDetail();   // la tira de «Cambiar portada» abierta se cierra al redibujar (la cierra el núcleo: con el vídeo delante, la portada no se cambia, D-616); el vídeo vuelve a su sitio sin pararse
    portadaApagada(nodo, true);
    el.focus({ preventScroll: true });
    const pr = el.play(); if (pr && pr.catch) pr.catch(() => { /* lo empieza con sus controles */ });
  }
  // tras dibujar la ventana (openDetail en el Mac, dibujar en el iPhone): el vídeo que se estaba viendo, en su sitio, sin pararse
  // (se vuelve a poner en la misma tarea en que se quitó: no llega a pararse); si su ▶ ya no está, se va
  function pintar(d) {
    if (d && d.querySelectorAll) d.querySelectorAll('.vd-play[data-ruta]').forEach(b => { if (Date.now() - (NOFIRMA.get(b.dataset.ruta) || 0) > 60000) firmar(b.dataset.ruta).catch(() => null); });   // firmado antes del toque (una hora); si falló, no en cada dibujo
    if (!viendo || !d) return;
    const b = d.querySelector(`.vd-play[data-slot="${cssq(viendo.slot)}"][data-ruta="${cssq(viendo.ruta)}"]`);
    if (b) { viendo.boton = b; b.replaceWith(viendo.nodo); portadaApagada(viendo.nodo, true); } else soltarViendo();
  }
  const cerrado = () => soltarViendo();

  // ---------- soltar un vídeo encima de la ventana de un reel ----------
  function soltar(id, files) {
    const l = [...(files || [])], f = l.find(esVideo); if (!f) return false;
    const r = V.abierto(id); if (!r) return true;
    if (!X.isReel(r.s.type)) { toast('Un vídeo solo va en un reel: cambia antes su tipo a Reel.'); return true; }
    if (l.length > 1) toast('Se sube solo el vídeo; lo demás se queda fuera.');
    pedirSubir(id, f);
    return true;
  }
  // con un vídeo ya puesto o subiéndose, «Cambiar» pasa por aquí; uno subiéndose se cancela antes
  function pedirSubir(id, f) { subir(id, f).catch(e => { toast('No se pudo subir el vídeo: ' + mal(e)); const u = SUBIDAS.get(id); if (u && u.estado === 'prepara') { SUBIDAS.delete(id); pintarFila(id); } }); }

  // ---------- gestos ----------
  // Esc con el vídeo abierto: vuelve a la portada (la × lo dice), no cierra la ventana. Con el foco en el vídeo, en la columna de la foto
  // (un clic en un botón apagado deja el foco en ninguna parte) o en ninguna parte (D-616); en un campo de la otra columna, como siempre
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !viendo || !e.target) return;
    if (!viendo.nodo || !viendo.nodo.isConnected) { soltarViendo(); return; }   // la ventana se rehízo sin él (otro diálogo): Esc, como siempre
    const t = e.target, pl = viendo.nodo && viendo.nodo.isConnected && viendo.nodo.closest('.pleft');
    if ((t.closest && t.closest('.vd-ver')) || t === document.body || t === document.documentElement || (pl && pl.contains(t))) { e.preventDefault(); e.stopImmediatePropagation(); cerrarVer(); }
  }, true);
  // recargar o cerrar con una subida a medias: el navegador pregunta antes (la subida se corta, D-600); no en una ventana que mira o
  // en pausa, cuyas recargas las lanza la Mesa («Usar aquí», la nube), como el editor (D-099)
  window.addEventListener('beforeunload', e => { if (!X.locked && [...SUBIDAS.values()].some(u => ['prepara', 'hevc', 'sube', 'espera', 'apunta'].includes(u.estado))) { e.preventDefault(); e.returnValue = ''; } });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#mesa [data-vd], #movil [data-vd]'); if (!b || b.disabled) return;
    const id = b.dataset.slot, que = b.dataset.vd;
    if (que === 'ver') { e.preventDefault(); ver(b); return; }
    if (que === 'cerrar') { e.preventDefault(); cerrarVer(); return; }
    if (que === 'cancelar') { e.preventDefault(); cancelar(id); return; }
    if (b.getAttribute('aria-disabled') === 'true') { e.preventDefault(); const r = V.abierto(id); if (r && X.estadoDe(r.s) === 'publicado') toast(V.PUB, { key: 'video-publicada' }); return; }
    if (que === 'subir' || que === 'cambiar') { e.preventDefault(); const i = b.parentElement && b.parentElement.querySelector('input.vdin'); if (i) { i.value = ''; i.click(); } return; }
    if (que === 'quitar') { e.preventDefault(); quitar(id); return; }
    if (que === 'igual') { e.preventDefault(); const u = SUBIDAS.get(id); if (u && u.estado === 'hevc') arrancar(u); return; }
    if (que === 'reintentar') { e.preventDefault(); reintentar(id); }
  });
  document.addEventListener('change', e => {
    const i = e.target; if (!i.matches || !i.matches('#mesa input.vdin')) return;
    const f = i.files && i.files[0]; i.value = '';
    if (f) pedirSubir(i.dataset.slot, f);
  });
  // las que esperan su sitio: al abrir un tablero, al volver a la pestaña, al recuperar el turno y cada medio minuto
  let eraLocked = X.locked;
  setInterval(() => {
    const l = X.locked;
    if ((eraLocked && !l) || pendLeer().length) aplicar();
    if ([...SUBIDAS.values()].some(u => u.estado === 'pendiente')) limpiarHechas();
    if (eraLocked && !l) repasarLuego(8000);
    eraLocked = l;
  }, MOVIL ? 60000 : 5000);
  setInterval(() => repasarLuego(0), 10 * 60000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { aplicar(); repasarLuego(8000); } });
  // de vuelta de segundo plano (el iPhone para la subida al irse, D-605): lo que esperaba sigue ya, y una petición que salió antes de
  // irse (iOS la congela y no siempre la corta) se deja y se pregunta por dónde iba
  let oculto = 0;
  function deVuelta() {
    const desde = oculto; oculto = 0; if (!desde) return;
    SUBIDAS.forEach(u => {
      if (!activa(u)) return;
      if (MOVIL && u.req && u.metodo !== 'POST' && u.desde && u.desde <= desde && Date.now() - desde > (T.vuelta != null ? T.vuelta : 3000)) { try { u.req.abort('vuelta'); } catch (e) { /* */ } }
      despertar(u);
    });
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { if (!oculto) oculto = Date.now(); } else { deVuelta(); velar(true); } });
  window.addEventListener('pagehide', () => { if (!oculto) oculto = Date.now(); });
  window.addEventListener('pageshow', () => deVuelta());
  function alAbrir() { aplicar(); repasarLuego(20000); }

  // ---------- al recargar se pierde (8.2): se dice al volver ----------
  // (una pestaña duplicada copia la lista: lo que otra ventana sigue subiendo no se dice)
  const cortadas0 = ssLeer();
  if (cortadas0.length) {
    ssPoner([]);
    const siguen = new Set();
    let oir = null; if (canal) { oir = e => { const d = e.data || {}; if (d.t === 'subo' && Array.isArray(d.slots)) d.slots.forEach(x => siguen.add(x)); }; canal.addEventListener('message', oir); canal.postMessage({ t: 'quien', slots: cortadas0.map(x => x.slot) }); }
    setTimeout(() => {
      if (oir) canal.removeEventListener('message', oir);
      const cortadas = cortadas0.filter(x => !siguen.has(x.slot)); if (!cortadas.length) return;
      const al = MOVIL ? '' : ' al recargar';   // en el iPhone, lo normal es que iOS cerrara la página en segundo plano
      toast(cortadas.length === 1 ? `Se cortó la subida del vídeo de «${cortadas[0].nombre}»${al}: vuelve a subirlo.` : `Se cortaron ${cortadas.length} subidas de vídeo${al}: vuelve a subirlos.`, { ms: 12000, key: 'video-cortada' });
    }, 1500);
  }

  const CSS = `#mesa .vd-fila{margin-top:6px}
#mesa .vd-fila .vd-dato{flex:1 1 auto;min-width:0;margin-right:auto;color:var(--mute);font-size:12px;overflow-wrap:anywhere}
#mesa .vd-fila .vd-aviso{color:var(--ink-2,var(--ink))}#mesa .vd-fila .vd-mal{color:var(--red)}
#mesa .vd-fila .vd-barra{flex:1 0 100%;height:3px;margin-top:2px;border-radius:2px;background:var(--line2);overflow:hidden}
#mesa .vd-fila .vd-barra i{display:block;height:100%;background:var(--acc);transition:width .3s ease-out}
:is(#mesa,#movil) .vd-play{position:absolute;left:50%;top:50%;z-index:4;display:grid;place-items:center;width:44px;height:44px;margin:-22px 0 0 -22px;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.92);color:#16110E;box-shadow:0 2px 14px rgba(0,0,0,.28);cursor:pointer;transition:transform var(--d1,.15s) ease-out,opacity var(--d1,.15s) ease-out}
:is(#mesa,#movil) .vd-play svg{width:32px;height:32px;margin:0}:is(#mesa,#movil) .vd-play svg path{vector-effect:none}#mesa .vd-play:hover{transform:scale(1.06)}:is(#mesa,#movil) .vd-play:active{transform:scale(.96)}
:is(#mesa,#movil) .vd-play:focus-visible{outline:2px solid var(--focus);outline-offset:3px}:is(#mesa,#movil) .vd-play[aria-busy="true"]{opacity:.6;cursor:progress}
:is(#mesa,#movil) .vd-ver{position:absolute;inset:0;z-index:5;background:#000}
:is(#mesa,#movil) .vd-ver video{display:block;width:100%;height:100%;object-fit:contain;background:#000}
:is(#mesa,#movil) .vd-cerrar{position:absolute;top:8px;left:50%;margin-left:-16px;z-index:1;display:grid;place-items:center;width:32px;height:32px;padding:0;border:0;border-radius:50%;background:rgba(0,0,0,.55);color:#fff;font:400 20px/1 var(--font,system-ui);cursor:pointer}
:is(#mesa,#movil) .vd-cerrar:focus-visible{outline:2px solid #fff;outline-offset:2px}#movil .vd-cerrar{width:44px;height:44px;top:6px;margin-left:-22px}
#mesa .vd-caja{position:relative;width:min(100%,280px);aspect-ratio:9/16;margin:0 auto 8px;overflow:hidden;border-radius:var(--r-sm,6px);background:var(--stage)}
#mesa.client .vd-fila{display:none}
@media (prefers-reduced-motion:reduce){:is(#mesa,#movil) .vd-play,#mesa .vd-fila .vd-barra i{transition:none}:is(#mesa,#movil) .vd-play:hover,:is(#mesa,#movil) .vd-play:active{transform:none}}`;
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);

  M.video = {
    version: VERSION, preparar, subir: (id, file, o) => subir(id, file, o), cancelar, quitar, firmar, repasar, aplicar,
    fila, escena, boton, caja, pintar, cerrado, soltar, alAbrir,
    estado: id => { const u = SUBIDAS.get(id); return u ? { estado: u.estado, enviado: u.enviado, peso: u.peso, ruta: u.ruta || null, error: u.error || null, movido: !!u.movido, nombre: u.nombre, key: u.key, ref: u.ref || null, parada: parada(u) } : null; },
    pendientes: () => pendLeer(),
    // el iPhone (D-605): su cara oye los cambios (oir), sigue lo que pidió (reintentar, igual: «Subir igualmente») y dice lo mismo (datos, mb)
    oir: f => { OIR.add(f); return () => OIR.delete(f); }, reintentar, igual: id => { const u = SUBIDAS.get(id); if (u && u.estado === 'hevc') { arrancar(u); return true; } return false; },
    vigente, datos, subido, mb: mbTxt, ACEPTA, viendoEn: id => !!(viendo && viendo.slot === id && viendo.nodo && viendo.nodo.isConnected), viendo: () => (viendo ? viendo.slot : null),
    _test: { T, SUBIDAS, pintarFila, limpiarHechas, aplicar, tipoDe, rutaDe, pendLeer, pendEscribir, ssLeer, ssPoner, durTxt, mbTxt, TROZO, cuando, parada, vela: () => vela, velar, vaciar: () => { SUBIDAS.forEach(u => { u.estado = 'cancelada'; despertar(u); if (u.req) try { u.req.abort(); } catch (e) { /* */ } }); SUBIDAS.clear(); pendEscribir([]); ssPoner([]); FIRMAS.clear(); VUELO.clear(); NOFIRMA.clear(); soltarViendo(); } }
  };
  if (X.refreshDetail && !MOVIL) { const d = raiz() && raiz().querySelector('.detail'); if (d && !d.hidden && d.dataset.slot) X.refreshDetail(); }   // un reel ya abierto: su fila
  (window.MESA_CARGA = window.MESA_CARGA || {}).video = 'ok';   // D-115 (B2)
})();
