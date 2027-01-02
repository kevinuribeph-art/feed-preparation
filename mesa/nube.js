// nube.js · 1.0 · la Mesa con servidor, lote 3 del traspaso C (D-253 a D-257). Mesa ≥ 4.32.
// La Mesa sigue trabajando sobre IndexedDB; esto sube por detrás cada cambio del diario (D-250) al servidor (servidor/mesa.sql,
// D-251) y, al abrir, baja lo último antes de dibujar. Una sola Mesa a la vez entre ordenadores (el turno, en dos fases) y,
// sin red, los cambios esperan; si el turno ya no es de este navegador, nada sube solo: va a «quedó sin subir».
// Dos partes. El núcleo (`window.NubeNucleo`) decide todo sin DOM ni IndexedDB y sin la hora del aparato: recibe `servidor`,
// `almacen` y `reloj` (contrato: .claude/rediseno/traspaso/contrato.md, «Nube (lote 3)»), y se prueba en Node sin red
// (tests/nube-simulada.mjs). El pegamento (solo con `window.MESA`) los hace con la sesión de «Web del cliente» y con
// `MESA._in.nubeAlmacen` (en mesa.js: solo mesa.js abre IndexedDB), pinta el estado y los avisos y da `window.MESA.nube`.
// Apagada (lo normal hasta la mudanza, lote 5) no hace nada: ni red ni temporizadores.
(function (G) {
  'use strict';
  const VERSION = '1.28';   // 1.28: a thumbnail kept here that can't be read any more comes down again (D-1213). 1.27: bringing an original: where it is, in pieces, checked and lent (D-1092). 1.26: the move of the originals that were here before: its order, its progress, «Parar» and «Seguir», its accounts and its check, each original looked at up there (D-1072 to D-1076). 1.25: the originals: each photo that comes in goes up whole too, by parts and behind (D-1062 to D-1068). 1.24: the shadow: what each upload would be as changes, worked out and checked behind, `MESA.nube.sombra()` (D-1022 to D-1027). 1.23: its titles for the line over Avisos, `avisosTit` (D-935). 1.22: the mailbox of Finanzas, taken with the turn (D-847, D-848). 1.21: its reloads are said first, so Finanzas doesn't ask (D-821). 1.19: the server that doesn't answer with the network fine, said so (D-683). 1.18: another epoch sets aside what's newer here before going down, like «traer» (D-705). 1.17: «Avisos» says when the server couldn't delete the old videos of the reels (videos_fallo, D-603). 1.16: with the Mesa on another device the Mac looks instead of pausing under a cover: it downloads every 10 s in front, on coming back, on pageshow and with the network back, without taking it; ceding uploads and looks; «no contesta» gains «Cancelar» (mesa_turno_no_pedir); the beat says whether the editor has unapplied changes, only with a server that knows it (varias ventanas, lote 5, D-565 to D-567). 1.15: in a window that only looks, its buttons that write (Visto, a device's answer, what stayed unsent, bring the Mesa) do nothing (varias ventanas, lote 3, D-555). 1.14: what an R2 or zernio.com block stops is only what goes from this Mac: the skills program through the server (D-489). 1.13: la guardia de LaLiga del servidor en «Avisos» (laliga, laliga_fin, guardia_ciega, guardia_vuelve, guardia_parada, guardia_correo; D-483). 1.12: the avisos' calls (the list, what Zernio said, this iPhone's subscription; D-471, D-472, D-474). 1.11: asking for a thumbnail says whether a new ask began (D-457). 1.10: the store 'campanas' goes up and comes down as the others (D-391). 1.9: los estilos y lo enviado a la web (D-356, D-355). 1.8: the agreements and the packages, two stores more (D-305, D-307). 1.7: «Es mío» y «No lo reconozco» en el aviso de aparato nuevo, que dice cuál es; una sesión cerrada en el servidor lleva a entrar otra vez (D-298); «Visto» de los avisos en el servidor (D-299). 1.6: las entregas de un cliente de solo contenido, un almacén más (D-290). 1.5: los avisos del portal (portal_aparato_nuevo, portal_no_miembro, portal_codigos, portal_fallo; D-278). 1.4: las fotos de tareas y sesiones bajan al verlas (M.nube.archivo), mira cada 10 s, el avance para el monograma (D-271). 1.3: el iPhone (D-268): mira sin coger la Mesa, la coge sin recargar para cada cambio y la suelta en cuanto sube; «no contesta» al momento; «aparato nuevo». 1.2: la entrada (D-262): «falta el código» (`verificacion`), el avance de la bajada para la pantalla de carga, sin «Entrar y traer tu Mesa»

  // ================= el núcleo =================
  const TOPES = Object.freeze({ cambios: 500, valor: 1950000, lote: 3600000, masivo: 20, sombra: 20, siembra: 200, enorme: 1500 });   // como jsonb; los del servidor: 500 / 2 MB / 4 MB
  const TIEMPOS = Object.freeze({ latido: 5000, calma: 3000, pideViva: 60, espera: 20000, primera: 4000, primeraSuya: 15000, actividad: 60000, pedirCada: 3000, fotos: 30000, buzon: 5000, buzonDetras: 20000, buzonPausa: 60000, buzonSin: 600000, siembra: 30000, siembraPausa: 2000, siembraFallo: 600000,   // siembra…: las bases de lo que ya estaba (D-1023) · buzon…: cada cuánto se mira lo que pide Finanzas (D-847)
    reintento: Object.freeze([5000, 10000, 20000, 40000, 60000]) });
  const AVISA = ['ajeno', 'ajeno_tope', 'dispositivo_nuevo', 'borrado_masivo', 'portal_aparato_nuevo', 'portal_no_miembro', 'portal_codigos', 'portal_fallo', 'avisos_aparato', 'laliga', 'laliga_fin', 'guardia_ciega', 'guardia_vuelve', 'guardia_parada', 'guardia_correo', 'videos_fallo'];   // portal_*: el portal (D-278); avisos_aparato: un aparato nuevo recibe los avisos (D-476); laliga…, guardia_…: la guardia de LaLiga del servidor (D-483)
  const esAviso = f => !!f && (AVISA.includes(f.tipo) || (f.tipo === 'rechazo' && !!f.detalle && f.detalle.funcion === 'mesa_escribir'));

  const esBlob = x => !!x && typeof x === 'object' && typeof x.size === 'number' && typeof x.type === 'string' && typeof x.arrayBuffer === 'function';
  const esRef = x => !!x && typeof x === 'object' && !Array.isArray(x) && typeof x.__blob === 'string' && /^[0-9a-f]{64}$/.test(String(x.sha256 || ''));
  const plano = x => { const p = Object.getPrototypeOf(x); return p === null || Object.getPrototypeOf(p) === null; };   // {} de cualquier contexto
  const deQue = x => { const t = Object.prototype.toString.call(x).slice(8, -1); return t === 'Object' ? ((x.constructor && x.constructor.name) || 'un objeto') : t; };
  const enc = typeof TextEncoder === 'function' ? new TextEncoder() : null;
  const bytesDe = t => (enc ? enc.encode(t).length : unescape(encodeURIComponent(t)).length);
  // lo que jsonb no admite: \u0000 fuera; un sustituto UTF-16 suelto (un emoji cortado), por U+FFFD
  function sanear(t) {
    if (!/[\u0000\uD800-\uDFFF]/.test(t)) return t;
    let o = '';
    for (let i = 0; i < t.length; i++) {
      const c = t.charCodeAt(i);
      if (c === 0) continue;
      if (c >= 0xD800 && c <= 0xDBFF) { const d = t.charCodeAt(i + 1); if (d >= 0xDC00 && d <= 0xDFFF) { o += t[i] + t[i + 1]; i++; } else o += '�'; continue; }
      o += c >= 0xDC00 && c <= 0xDFFF ? '�' : t[i];
    }
    return o;
  }
  const hex = buf => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
  const huellaPorOmision = async b => hex(await G.crypto.subtle.digest('SHA-256', await b.arrayBuffer()));
  const forma = m => { const e = new Error(m); e.codigo = 'forma'; return e; };

  // El valor tal como sube: cada Blob es una referencia «pendiente» (el lote 4 la llenará); lo que JSON cambiaría en silencio
  // (Map, Set, Date, ArrayBuffer…) es un error a la vista, nunca otra cosa subida.
  async function serializar(valor, huella) {
    const h = huella || huellaPorOmision, blobs = [];   // el recorrido es síncrono (no cede el hilo por cada nodo); las huellas, después
    let sep = 0;
    function ir(x, ruta) {
      if (x === null) return null;
      const t = typeof x;
      if (t === 'string') return sanear(x);
      if (t === 'boolean') return x;
      if (t === 'number') { if (!Number.isFinite(x)) throw forma(`un número que no es finito en ${ruta}`); return x; }
      if (t === 'undefined') return undefined;
      if (t !== 'object') throw forma(`${t} en ${ruta}`);
      if (esBlob(x)) {
        const r = { __blob: 'pendiente', sha256: '', tam: x.size, tipo: sanear(x.type || '') };
        if (typeof x.name === 'string' && typeof x.lastModified === 'number') { r.nombre = sanear(x.name); r.fecha = x.lastModified; }
        blobs.push([r, x, ruta]);
        return r;
      }
      if (Array.isArray(x)) {
        const o = new Array(x.length);
        for (let i = 0; i < x.length; i++) { const v = ir(x[i], ruta + '[' + i + ']'); o[i] = v === undefined ? null : v; }
        if (o.length > 1) sep += o.length - 1;
        return o;
      }
      if (!plano(x)) throw forma(`${deQue(x)} en ${ruta}`);
      const o = {}; let n = 0;
      for (const k of Object.keys(x)) { const v = ir(x[k], ruta + '.' + k); if (v === undefined) continue; o[sanear(k)] = v; n++; }
      if (n) sep += n + n - 1;   // un «:» por clave y una «,» entre ellas
      return o;
    }
    let v = ir(valor, 'el valor'); if (v === undefined) v = null;
    // la huella sola (lote 3) o, con el lote 4, {sha256, ruta, trabajo?}: dónde están sus bytes en el almacén `mesa`; null = sus
    // bytes aún no han subido (el registro espera en el diario: «esperando»). Se piden todos (así todos se ponen en cola)
    let falta = false;
    for (const [r, b, ruta] of blobs) {
      const x = await h(b, ruta);
      if (typeof x === 'string') r.sha256 = x;
      else if (x && typeof x === 'object' && /^[0-9a-f]{64}$/.test(String(x.sha256 || ''))) {
        r.sha256 = x.sha256;
        if (x.ruta) r.ruta = sanear(String(x.ruta));
        if (x.trabajo) r.trabajo = { sha256: String(x.trabajo.sha256), tam: +x.trabajo.tam || 0, tipo: sanear(String(x.trabajo.tipo || '')), w: +x.trabajo.w || 0, h: +x.trabajo.h || 0 };
      } else falta = true;
      sep += estr(r);
    }
    if (falta) { const e = new Error('sus archivos aún no han subido'); e.codigo = 'esperando'; throw e; }
    const bytes = bytesDe(JSON.stringify(v));
    return { valor: v, bytes, jsonb: bytes + sep };
  }
  // los «:» y «,» de estructura de un objeto plano (lo que jsonb cuenta de más sobre JSON.stringify)
  function estr(v) {
    if (Array.isArray(v)) return Math.max(v.length - 1, 0) + v.reduce((s, x) => s + estr(x), 0);
    if (v && typeof v === 'object') { const ks = Object.keys(v).filter(k => v[k] !== undefined); return ks.length + Math.max(ks.length - 1, 0) + ks.reduce((s, k) => s + estr(v[k]), 0); }
    return 0;
  }
  // Las referencias con ruta de un valor bajado (para el registro de lo que ya está arriba: `almacen.aplicar({refs})`)
  function refsDe(v, out = [], donde = 'el valor') {
    if (esRef(v)) { if (v.ruta) out.push({ sha256: v.sha256, tam: v.tam, tipo: v.tipo, ruta: v.ruta, donde, ...(v.trabajo ? { trabajo: { ...v.trabajo } } : {}) }); return out; }
    if (Array.isArray(v)) { v.forEach((x, i) => refsDe(x, out, donde + '[' + i + ']')); return out; }
    if (v && typeof v === 'object') for (const k of Object.keys(v)) refsDe(v[k], out, donde + '.' + k);
    return out;
  }

  // Lo bajado, salvo cada Blob de aquí donde lo bajado trae su referencia (mismo tamaño y tipo): las fotos solo están aquí.
  function unir(local, bajado) {
    if (esRef(bajado)) return esBlob(local) && local.size === bajado.tam && (local.type || '') === (bajado.tipo || '') ? local : { ...bajado };
    if (Array.isArray(bajado)) {
      const L = Array.isArray(local) ? local : [];
      const conId = e => !!e && typeof e === 'object' && !Array.isArray(e) && e.id != null;
      const porId = bajado.some(conId) ? new Map(L.filter(conId).map(e => [String(e.id), e])) : null;
      return bajado.map((e, i) => unir(porId && conId(e) ? porId.get(String(e.id)) : L[i], e));
    }
    if (bajado && typeof bajado === 'object') {
      const L = local && typeof local === 'object' && !Array.isArray(local) && !esBlob(local) ? local : {};
      const o = {}; for (const k of Object.keys(bajado)) o[k] = unir(L[k], bajado[k]); return o;
    }
    return bajado;
  }
  // El mismo valor sin mirar el orden de las claves (jsonb las ordena); un Blob y su referencia, por tamaño y tipo.
  function igual(a, b) {
    if (a === b) return true;
    if (esBlob(a) || esRef(a) || esBlob(b) || esRef(b)) {
      const t = x => esBlob(x) ? [x.size, x.type || ''] : esRef(x) ? [x.tam, x.tipo || ''] : null, p = t(a), q = t(b);
      return !!p && !!q && p[0] === q[0] && p[1] === q[1];
    }
    if (a == null || b == null || typeof a !== 'object' || typeof b !== 'object') {
      if (typeof a === 'string' && typeof b === 'string') return sanear(a) === sanear(b);
      return false;
    }
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => igual(x === undefined ? null : x, b[i] === undefined ? null : b[i]));
    const ka = Object.keys(a).filter(k => a[k] !== undefined), kb = Object.keys(b).filter(k => b[k] !== undefined);
    return ka.length === kb.length && ka.every(k => Object.prototype.hasOwnProperty.call(b, k) && igual(a[k], b[k]));
  }
  const conBlob = x => { if (esBlob(x)) return true; if (!x || typeof x !== 'object') return false; return Array.isArray(x) ? x.some(conBlob) : Object.keys(x).some(k => conBlob(x[k])); };
  const vNum = s => String(s || '0.0').split('.').map(n => parseInt(n, 10) || 0);
  const masNueva = (min, app) => { const [a1, a2] = vNum(min), [b1, b2] = vNum(app); return a1 > b1 || (a1 === b1 && a2 > b2); };
  const esRed = e => !!e && (!e.status || e.codigo === 'red' || e.status >= 500 || e.status === 408 || e.status === 429);
  const sinSesionE = e => !!e && (e.status === 401 || e.codigo === 'sesion');
  const sinFuncionE = e => !!e && (e.status === 404 || e.codigo === 'PGRST202');   // un servidor de antes (esquema 5): sin mesa_visto, mesa_aparato ni `vistos` (D-299)

  // ================= la sombra (varios-aparatos, lote 4: D-1022 a D-1026) =================
  // El Mac sube lo de siempre: registros enteros. Por detrás, aquí se calcula qué cambios mandaría (cambios.js) y se comprueba que con
  // ellos saldría lo mismo. Nadie la espera: va en su propia cola, con copias de lo que mira; un fallo suyo ni para ni cambia una subida.
  // La base de un registro es lo último que bajó o que el servidor confirmó, con su versión y su época: solo vale la de la versión
  // conocida y la época de ahora (tras restaurar una copia del servidor, las versiones se repiten con otro valor). Las cuentas no
  // llevan un solo dato: de cada cambio, los nombres de sus campos, y el que no esté en esta lista sale como «·».
  const CAMPOS = new Set(('acc acciones acuerdo acuerdoAt adelanto alcance alinear alt alto ancho ancla anterior anuncio apartados aprendizajes aprox at auto avisos avisosPor base basis bg blob borrado brief campana campo campos cancelada cap caption carpetas cifras clase client cliente clientes cob cobrada col colaborador '
    + 'colaboradores color colores comp concepto condiciones contacto contexto copia creada creadores createdAt crop crops cuando cuanto cuota cuotaAt cycleDay date dato design desde detalles dia dias dir direccion duracion editedAt efectivo emitida enlace enlaces entrega entregables entregada entregasDia entregasDiaAt enviada '
    + 'esperaCliente esperaDesde estado estadoAt estilo estilos etiqueta etiquetas fallo familia fecha fija file fileIds files fillers fin firma fmt forma foto fotoAt fotos frase fuente grupo grupos guardados guias handle hasta hecha hecho hechos hfalta hfallo hidden historia historias historiasKit historiasKitIds hitos hold hora hpub '
    + 'hueco huella id importe incluida incluye interacciones items iva key kit kitAt known lado leads libre libreAt libres lista locationId logo logos lugar marco material meses meta metricas metricasAt mini modo month motivo name neto noIncluye nombre nombres note notion notionAt notionDate notionName notionType numero numeros '
    + 'objetivo ocultos options orden orig orientacion origen out outAt padre pago paquete parejas parent partes pasado pasos past pdf periodo permanencia personal personas personasAt pestanas pfalta photos pick pins plantilla plantillas plazo porPost porque porqueAt postDate posts ppub precio prev prevUnlocked previa previews prog '
    + 'publicaciones real recibe recordado reduced reel reglas reneg renegociar renueva resumen resumenAt retocada reunion ruta savedAt secciones seguidores serie servicio servicioAt sesion sig sigs sinHora sinIva sinIvaAt size slides slot slotId slots sola src stash subtareas tarde termina texto textos thumb tipo tipos titulo tone tones '
    + 'tono tonos trabajo tray txt type ubicacion ubicaciones ubicacionesAt uploaded url usuario valor vence video visible zernio como de derechos factura h lastModified memo mes own por que quien ref sha256 span tam w').split(' '));
  function crearSombra({ A, C, R, llamar, puede, epoca, soltar }) {
    const clon = x => (x == null ? null : JSON.parse(JSON.stringify(x))), tiene = (o, k) => Object.prototype.hasOwnProperty.call(o, k) && o[k] !== undefined;
    const vale = (b, v, e) => !!b && b.v === v && (b.e == null ? null : b.e) === (e == null ? null : e);
    let cola = Promise.resolve(), van = 0, esperan = 0, perdidos = 0, huecos = false;
    // su cola: lo de antes acaba primero (leer la base vieja, mirar, escribir la nueva). Con tope: si se atasca, suelta trabajo y lo cuenta
    function enCola(f, mira = 0) {   // mira: cuántos registros miraría, para decir cuántos se quedan sin mirar
      if (van >= TOPES.sombra) { perdidos += mira; return Promise.resolve(false); }
      van++; esperan += mira;
      const p = cola.then(f).then(() => true, async e => { await fallo(e); return false; });
      cola = p.then(() => { van--; esperan -= mira; });
      return p;
    }
    const fallo = e => sumar({ fallos: { [e && /^[A-Za-z]{1,40}$/.test(String(e.name || '')) ? e.name : 'Error']: 1 } });   // su nombre; nunca su texto, que puede llevar un dato
    // ---- las cuentas ----
    const cuenta = () => ({ mirados: 0, altas: 0, borrados: 0, iguales: 0, marcas: 0, enormes: 0, cambios: 0, desajustes: 0, sinBase: 0, errores: 0, choques: 0, solos: 0, choquesSinBase: 0, rechazados: 0, ms: 0, max: 0, rutas: {}, malas: {} });
    const deAhora = s => (s && s.motor === C.version ? s : { motor: C.version, desde: R.ahora(), dias: 0, dia: null, por: {}, perdidos: 0, fallos: {}, siembra: (s && s.siembra) || null });   // otro motor: se cuenta otra vez
    const rutasMas = (o, d) => { for (const k of Object.keys(d)) { const q = tiene(o, k) || Object.keys(o).length < 150 ? k : '(otras)'; o[q] = (o[q] || 0) + d[k]; } return o; };
    async function sumar({ por = {}, fallos = {}, subida }) {
      const p = perdidos, h = huecos; perdidos = 0; huecos = false;
      try {
        await A.sumarSombra(s0 => {
          const s = deAhora(s0), hoy = Math.floor(R.ahora() / 864e5);
          if (subida && s.dia !== hoy) { s.dia = hoy; s.dias++; }
          s.perdidos += p; if (h && s.siembra) s.siembra.huecos = true; rutasMas(s.fallos, fallos);
          for (const a of Object.keys(por)) {
            const t = s.por[a] || (s.por[a] = cuenta()), d = por[a];
            for (const k of Object.keys(d)) { if (k === 'rutas' || k === 'malas') rutasMas(t[k], d[k]); else if (k === 'max') t.max = Math.max(t.max || 0, d.max); else t[k] = (t[k] || 0) + d[k]; }
          }
          return s;
        });
      } catch (e) { perdidos += p; huecos = huecos || h; }   // sin sitio para apuntarlo: se sigue sin contar
    }
    // el nombre de un cambio, sin ids ni valores: «slots[].caption», «slots[] (photos+libre+design)»
    const campo = k => (CAMPOS.has(String(k)) ? k : '·');
    const camino = r => (r || []).reduce((t, s) => t + (s && typeof s === 'object' ? '[]' : (t ? '.' : '') + campo(s)), '');
    const nombre = c => { const r = camino(c.r); return c.op === 'grupo' ? `${r} (${(c.k || []).map(campo).join('+')})`.trim() : r ? r + (c.op === 'orden' ? ' (orden)' : '') : c.op ? '(vacío)' : c.de === undefined ? '(nuevo)' : c.a === undefined ? '(borrado)' : '(entero)'; };
    // solo se movió una marca de hora (`at`, `…At`) que ya estaba: nada que decir (D-1026). `hecha`, o una que aparece, sí dice algo
    const soloMarcas = l => l.length > 0 && l.every(c => c.f === 'sello' && c.de !== undefined && c.a !== undefined && /^at$|[a-z\d]At$/.test(String(c.r[c.r.length - 1])));
    // dónde se separan dos valores (su ruta), o null si son el mismo sin mirar el orden de las claves, que jsonb ordena
    function separa(a, b, r) {
      if (a === b) return null;
      if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return r;
      if (Array.isArray(a)) {
        if (a.length !== b.length) return r;
        r.push({}); for (let i = 0; i < a.length; i++) if (separa(a[i] === undefined ? null : a[i], b[i] === undefined ? null : b[i], r)) return r; r.pop(); return null;
      }
      for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { if (!tiene(a, k) && !tiene(b, k)) continue; r.push(k); if (!tiene(a, k) || !tiene(b, k) || separa(a[k], b[k], r)) return r; r.pop(); }
      return null;
    }
    // ---- lo que sube ----
    async function mirarLote(l, e) {
      const B = await A.leerBases(l.map(x => [x.almacen, x.clave])); let por = {}, desde = R.ahora();
      for (let i = 0; i < l.length; i++) {
        // suelta el hilo cada 15 ms de trabajo, no cada registro: en una pestaña de fondo el navegador tarda un segundo o más en devolverlo
        if (i && R.ahora() - desde >= 15) { await soltar(); desde = R.ahora(); }
        if (i && i % 50 === 0) { await sumar({ por, subida: true }); por = {}; }   // a tandas: cerrar la Mesa a medias no se lleva lo ya visto
        const { almacen: a, base: v0, valor } = l[i], b = (B[i] || {}).base, t = por[a] || (por[a] = cuenta()), t0 = R.ahora();
        t.mirados++;
        if (v0 > 0 && !vale(b, v0, e)) { t.sinBase++; if (sembrada) huecos = true; continue; }   // con la siembra acabada tenía que estar: otra vez (D-1023)
        try {
          const antes = v0 > 0 && !b.b ? b.valor : null, v = clon(valor), l2 = clon(C.diferencia(clon(antes), clon(v), a));   // como viajarían: en JSON
          if (!Array.isArray(l2)) throw new TypeError('sin lista');
          if (l2.length > TOPES.enorme) { t.enormes++; continue; }   // miles de cambios de golpe: aplicarlos pararía la Mesa un rato. Se dice y no se comprueba
          const r = C.aplicar(clon(antes), l2), d = !r || (r.choques || []).length ? [] : separa(r.valor === undefined ? null : r.valor, v, []);
          t.cambios += l2.length; if (!l2.length) t.iguales++; else if (antes === null) t.altas++; else if (v === null) t.borrados++; else if (soloMarcas(l2)) t.marcas++;
          for (const c of l2) { const k = nombre(c); t.rutas[k] = (t.rutas[k] || 0) + 1; }
          if (d) { const k = camino(d) || '(entero)'; t.desajustes++; t.malas[k] = (t.malas[k] || 0) + 1; await sumar({ por, subida: true }); por = {}; }
        } catch (x) { t.errores++; }
        const ms = R.ahora() - t0; t.ms += ms; t.max = Math.max(t.max, ms);
      }
      await sumar({ por, subida: true });
    }
    // ---- lo que baja encima de algo sin subir: ¿lo habría juntado solo? ----
    // las fotos de aquí, sin volver a calcular su huella: la que tienen la base o lo bajado en ese sitio, si pesa y es del mismo tipo
    function conRefs(x, otros) {
      if (!x || typeof x !== 'object') return x;
      if (typeof x.__blob === 'string' && !x.sha256) return otros.find(z => esRef(z) && z.tam === x.tam && (z.tipo || '') === (x.tipo || '')) || x;
      if (Array.isArray(x)) return x.map((e, i) => conRefs(e, otros.map(z => (!Array.isArray(z) ? undefined : e && typeof e === 'object' && e.id != null ? z.find(q => q && q.id === e.id) : z[i]))));
      const o = {}; for (const k of Object.keys(x)) o[k] = conRefs(x[k], otros.map(z => (z && typeof z === 'object' && !Array.isArray(z) && tiene(z, k) ? z[k] : undefined))); return o;
    }
    async function mirarChoques(l, e) {
      const B = await A.leerBases(l.map(x => [x.f.almacen, x.f.clave])), por = {};
      for (let i = 0; i < l.length; i++) {
        if (i) await soltar();
        const { f, local, v0 } = l[i], b = (B[i] || {}).base, t = por[f.almacen] || (por[f.almacen] = cuenta());
        t.choques++;
        if (v0 > 0 && !vale(b, v0, e)) { t.choquesSinBase++; continue; }
        try {
          const antes = v0 > 0 && !b.b ? b.valor : null, arriba = f.borrado ? null : f.valor;
          const aqui = local === undefined ? null : conRefs((await serializar(local, async () => '')).valor, [antes, arriba]);
          const r = C.fusionar(clon(antes), clon(aqui), clon(arriba), f.almacen);
          if (!r || !Array.isArray(r.choques)) throw new TypeError('sin choques'); if (!r.choques.length) t.solos++;
        } catch (x) { t.errores++; }
      }
      await sumar({ por });
    }
    const conEpoca = (l, e) => l.map(x => ({ ...x, e: e == null ? null : e }));
    const deFila = f => ({ a: f.almacen, k: f.clave, v: f.version, b: !!f.borrado, valor: f.borrado ? null : f.valor });
    // ---- la siembra: una vez, por detrás, la base de todo lo que este navegador ya tenía ----
    // Baja todo por páginas, sin prisa, y guarda la base de cada registro cuya versión es la conocida. No escribe nada más ni mueve el
    // cursor de la bajada. Se corta y sigue donde iba; solo en la ventana con el turno (D-555)
    // No hace falta si la primera bajada de este navegador fue entera y cada base quedó puesta. Si después falta alguna que tenía que estar
    // (`huecos`), se siembra otra vez al abrir, como mucho una vez al día
    let sembrando = false, sembrada = false, proxima = null, seguidos = 0, primera = null;
    async function sembrar() {
      if (sembrada || sembrando || seguidos >= 3) return;   // tres fallos seguidos: hasta que se abra otra vez
      if (proxima === null) { proxima = R.ahora() + TIEMPOS.siembra; return; }
      if (R.ahora() < proxima || !puede(true)) return;
      sembrando = true; let bien = false;
      try {
        const e = epoca(), s0 = ((await A.sombra()) || {}).siembra, s = s0 && s0.e === e && !(s0.fin && s0.huecos && R.ahora() - s0.fin >= 864e5) ? s0 : { e, desde: 0, filas: 0, puestas: 0, fin: null };
        if (s.fin) { sembrada = bien = true; return; }
        const r = await llamar('mesa_bajar', { desde: s.desde, limite: TOPES.siembra });
        if (!r || r.ok !== true) { if (r && r.error && r.error.codigo === 'cursor') await A.sumarSombra(x => x && { ...x, siembra: null }); return; }
        if (r.epoca !== e || !puede()) return;   // otra época, o la Mesa ya no es de esta ventana: lo de siempre decide y después se sigue
        const F = r.filas || [];
        bien = await enCola(async () => {
          const B = await A.leerBases(F.map(f => [f.almacen, f.clave]));
          const l = F.filter((f, i) => { const c = (B[i] || {}).conocida; return !!c && c.v === f.version && !vale(B[i].base, f.version, e); }).map(deFila);
          await A.ponerBases(conEpoca(l, e));
          await A.sumarSombra(x => { const q = (x || {}).siembra; return { ...deAhora(x), siembra: { e, desde: r.hasta, filas: s.filas + F.length, puestas: s.puestas + l.length, fin: r.mas ? null : R.ahora(), ...(q && q.e === e && !q.fin && q.huecos ? { huecos: true } : {}) } }; });   // un hueco de mientras, sin perderlo
        });
      } catch (x) { /* sin red, o sin sitio: otra vez más tarde */ } finally { sembrando = false; seguidos = bien ? 0 : seguidos + 1; proxima = R.ahora() + (bien ? TIEMPOS.siembraPausa : TIEMPOS.siembraFallo); }
    }
    return {
      mirar(lote, e) { const l = lote.filter(x => !x.visto); l.forEach(x => { x.visto = true; }); if (l.length) enCola(() => mirarLote(l.map(x => x.c), e), l.length); },   // una vez, aunque se parta o se mande otra vez
      guardar(l, e) { return !l.length ? Promise.resolve(true) : enCola(() => A.ponerBases(conEpoca(l, e))).then(bien => { if (!bien) huecos = true; return bien; }); },
      confirmado(lote, resultados, e) {
        const l = []; (resultados || []).forEach((x, i) => { const c = (lote[i] || {}).c; if (x && c && (x.estado === 'ok' || x.estado === 'igual') && x.version >= 1) l.push({ a: c.almacen, k: c.clave, v: x.version, b: c.valor === null, valor: c.valor }); });
        this.guardar(l, e);
      },
      bajado(filas, e, chocan, desde, hasta, mas) {
        if (chocan.length) enCola(() => mirarChoques(chocan, e));
        const g = this.guardar(filas.map(deFila), e);
        // la primera bajada de este navegador, desde 0 y entera, ya las deja todas
        if (desde === 0) primera = { e, hasta: 0, filas: 0, bien: Promise.resolve(true) };
        if (!primera || primera.e !== e || primera.hasta !== desde) { primera = null; return; }
        primera.hasta = hasta; primera.filas += filas.length; primera.bien = Promise.all([primera.bien, g]).then(x => x[0] && x[1]);
        if (mas) return;
        const p = primera; primera = null;
        p.bien.then(bien => { if (bien) enCola(() => A.sumarSombra(s => ({ ...deAhora(s), siembra: { e, desde: p.hasta, filas: p.filas, puestas: p.filas, fin: R.ahora() } }))); });
      },
      rechazados(l) { const por = {}; l.forEach(x => { (por[x.a] || (por[x.a] = { rechazados: 0 })).rechazados++; }); if (l.length) enCola(() => sumar({ por })); },
      olvidar() { sembrada = false; proxima = null; seguidos = 0; primera = null; enCola(() => A.vaciarBases()); enCola(() => A.sumarSombra(s => s && { ...s, siembra: null })); },
      sembrar,
      async informe() {
        const s = await A.sombra(), total = cuenta(); if (!s) return { motor: C.version, desde: null, dias: 0, total, almacenes: {}, siembra: null, perdidos, esperan, fallos: {}, bases: await A.contarBases() };
        for (const t of Object.values(s.por)) for (const k of Object.keys(t)) { if (k === 'max') total.max = Math.max(total.max, t.max); else if (k !== 'rutas' && k !== 'malas') total[k] += t[k]; }
        delete total.rutas; delete total.malas; total.comprobados = total.mirados - total.sinBase - total.errores - total.iguales - total.altas - total.borrados - total.marcas - total.enormes;   // los que cambiaron por campos: un alta o un borrado van enteros y no prueban nada
        const q = s.siembra; return { motor: s.motor, desde: s.desde, dias: s.dias, total, almacenes: s.por, siembra: q && { filas: q.filas, puestas: q.puestas, fin: q.fin, huecos: !!q.huecos || huecos }, perdidos: s.perdidos + perdidos, esperan, fallos: s.fallos, bases: await A.contarBases() };
      },
      quieta: () => cola   // para las pruebas: cuando acaba lo que tiene en la cola
    };
  }

  function crear(o) {
    const S = o.servidor, A = o.almacen, R = o.reloj, D = o.dispositivo, APP = o.app, E = o.efectos || {};
    // the iPhone (D-268): it never takes the Mesa by opening it; it looks (downloads in the pause), takes it to write what Kevin
    // touched, uploads without the calm and lets it go; nothing reloads. Off (the Mac), everything as before.
    const MOVIL = !!o.movil, CALMA = MOVIL ? 0 : TIEMPOS.calma;
    let apartando = false, rechSeguidos = 0, mirandoP = null, tomando = false, retenido = false, soltando = null, vistoA = null, irse = false, irseTras = false, entrando = false, forzando = false, perdidaCon = 0;
    // whoever has the Mesa has said nothing for 20 s: «no contesta» at once (Mac and phone); a holder with no beat known waits as before
    const callado = t => !!t && t.latido_hace != null && t.latido_hace >= TIEMPOS.espera / 1000;
    const H0 = o.huella || huellaPorOmision, HC = new Map();   // huellas de esta sesión: a|k|ruta|tamaño|tipo
    // Lote 4: con `o.archivo(a, k, ruta, blob, {esperar})` cada Blob da {sha256, ruta, trabajo?} (sus bytes ya están en el almacén
    // `mesa`) o null (aún no: el registro espera en el diario); con `esperar`, espera a que suban (ceder y subirTodo)
    const ARCH = typeof o.archivo === 'function' ? o.archivo : null;
    const soltarHilo = typeof o.ceder === 'function' ? o.ceder : () => Promise.resolve();   // soltar el hilo de vez en cuando en una pasada larga (la Mesa: setTimeout 0)
    const CON_ARCH = new Set(['files', 'tfotos', 'cfacturas', 'tareas']);
    const huellaDe = (a, k, esperar, valor) => (b, ruta) => {
      if (ARCH) return ARCH(a, k, ruta, b, { esperar: !!esperar, valor });
      const c = a + '\u0001' + k + '\u0001' + ruta + '\u0001' + b.size + '\u0001' + b.type + '\u0001' + (b.lastModified || ''); if (!HC.has(c)) HC.set(c, H0(b).catch(e => { HC.delete(c); throw e; })); return HC.get(c);
    };
    // la sombra (D-1024): solo en el Mac y con el motor de cambios; nada de lo que sigue la espera ni depende de ella
    const SOM = !MOVIL && o.cambios && A.leerBases ? crearSombra({ A, C: o.cambios, R, llamar: (f, a) => llamar(f, a), epoca: () => st.epoca, soltar: () => soltarHilo(),
      puede: empezar => conTurno && st.alDia && !parado && !cediendo && !(o.mirando && o.mirando()) && !(empezar && (subiendo || todoEnMarcha)) }) : null;
    const som = (f, ...a) => { if (SOM) try { const p = SOM[f](...a); if (p && p.catch) p.catch(() => {}); } catch (e) { /* la sombra nunca para la nube */ } };
    const ILEGIBLE = new Map();   // a|k → intentos fallidos de leer sus fotos (un Blob que IndexedDB ya no puede leer)
    const st = { fase: 'apagada', turno: null, cursor: 0, epoca: null, cola: 0, sinSubir: 0, tiene: null, error: '', alDia: false };
    let conTurno = false, modoLocal = false, parado = false, ocupado = false, cediendo = false, subiendo = null, bajado = false, todoEnMarcha = false;
    // the turn as the phone's Mesa sees it (D-268): every change goes through here, so mesa.js is unlocked exactly while the core holds
    // it (E.tomada) and locked again the moment it doesn't (E.soltada), whatever took it away (lost, no session, no code, another epoch)
    const ponerTurno = v => {
      if (conTurno === v) return; conTurno = v;
      if (!MOVIL) return;
      try { const p = v ? E.tomada && E.tomada() : E.soltada && E.soltada(); if (p && p.catch) p.catch(() => { /* */ }); } catch (e) { /* the face doesn't stop the cloud */ }
    };
    let ultSubida = -Infinity, proximoFotos = 0, esperandoN = 0, traerPend = false;   // fotos: un registro que espera sus archivos no se reintenta cada segundo
    let ultCambio = -Infinity, ultLatido = -Infinity, colaLatida = -1, ultActividad = -Infinity, proximo = 0, reint = 0, enVuelo = null, AV = [];
    let conVistos = null;   // el servidor guarda «Visto» y «Es mío» (esquema 6, D-298, D-299): null hasta la primera lectura
    const sesionCerrada = () => { const ya = st.fase === 'sin_sesion'; ponerTurno(false); modoLocal = false; fase('sin_sesion'); if (!ya) { try { if (E.sesionCerrada) E.sesionCerrada(); } catch (e) { /* la cara decide */ } } };   // D-298: «No lo reconozco» u otra contraseña cerró esta sesión: entrar otra vez, sin apartar nada
    const avisar = () => { try { if (E.estado) E.estado(estado()); } catch (e) { /* un oyente roto no para la nube */ } };
    const fase = f => { if (st.fase !== f) { st.fase = f; } avisar(); };
    const otroIntento = () => { const l = TIEMPOS.reintento; proximo = R.ahora() + l[Math.min(reint++, l.length - 1)]; };
    // the server takes `editor` in the beat (esquema 9, varias ventanas lote 5: D-567) once one of its answers says so: an older one
    // doesn't know the parameter and would answer «no such function», so until then it never goes
    let conEditor = false, edLatido = null;
    const editorAqui = () => { if (!conEditor || !E.editor) return null; try { return !!E.editor(); } catch (e) { return null; } };
    async function llamar(fn, args) {
      try { const r = await S.rpc(fn, args); if (r && r.con_editor === true) conEditor = true; return r; }
      catch (e) { throw { status: (e && e.status) || 0, codigo: (e && e.codigo) || '', message: String((e && e.message) || e), red: esRed(e) }; }
    }
    function conTope(p, ms) {
      p.catch(() => { /* lo dice quien gana */ });
      return Promise.race([p, R.esperar(Math.max(0, ms)).then(() => { throw { status: 0, codigo: 'red', message: 'el servidor no contesta a tiempo', red: true, tope: true }; })]);
    }
    async function contarSinSubir() { try { st.sinSubir = A.cuantosSinSubir ? await A.cuantosSinSubir() : (await A.sinSubir()).length; } catch (e) { /* */ } }
    async function contarCola() { try { st.cola = await A.contarDiario(); } catch (e) { /* */ } }

    // ---------- estados de los que no se sale solo ----------
    async function pausar(info, f = 'pausada') {
      ponerTurno(false); modoLocal = false;
      fase(f);
      try { if (E.pausar) await E.pausar(info); } catch (e) { /* la pausa de la Mesa no para la nube */ }
    }
    const vieja = () => pausar({ motivo: 'vieja' }, 'vieja');
    async function perdido(info) {
      if ((st.fase === 'pausada' || st.fase === 'mirando') && !conTurno) return;
      ponerTurno(false); modoLocal = false; retenido = false; apartando = true;   // the Mac doesn't look until what it wrote is aside (review of lot 5, point 6)
      try {
        st.tiene = info && info.dispositivo ? { dispositivo: info.dispositivo } : st.tiene;
        fase(MOVIL ? 'mirando' : 'pausada');
        try { if (E.pausar) await E.pausar({ motivo: 'perdido', dispositivo: info && info.dispositivo }); } catch (e) { /* */ }
        const n = await A.contarDiario().catch(() => 0); if (MOVIL && n) perdidaCon = n;   // what it had written goes aside: its soltar says so (review of lot 4, point 8)
        await apartarDiario('turno');   // nada sube encima de quien la tiene ahora: Kevin decide en «quedó sin subir»
      } finally { apartando = false; }
      avisar();
    }
    async function trasRechazo(r) {
      const er = (r && r.error) || {}, c = er.codigo;
      if (c === 'turno') return perdido({ dispositivo: er.dispositivo || null });
      if (c === 'app') return vieja();
      if (c === 'permiso') { ponerTurno(false); modoLocal = false; return fase('otra_cuenta'); }
      if (c === 'verificacion') { ponerTurno(false); modoLocal = false; return fase('sin_codigo'); }   // pasaron los 30 días del código de la app (D-262): nada se aparta, espera
      if (c === 'sesion') return sesionCerrada();   // la sesión ya no está abierta en el servidor (D-298): nada se aparta, se entra otra vez
      st.error = er.mensaje || (r ? 'respuesta sin «ok»' : 'sin respuesta'); otroIntento(); avisar();
    }
    function sinRed(e) {
      if (sinSesionE(e)) { ponerTurno(false); modoLocal = false; fase('sin_sesion'); return false; }
      st.error = e && e.message || 'sin conexión'; otroIntento(); fase('sin_conexion'); return false;
    }
    async function apartarDiario(motivo) {
      let despues = null;
      for (;;) {
        const pag = await A.diario({ despues, n: 500 }); if (!pag.length) break;
        const u = pag[pag.length - 1]; despues = u.k == null ? [u.a] : [u.a, u.k];
        const l = pag.filter(e => e.k != null).map(e => ({ a: e.a, k: e.k, v: e.v, motivo }));
        if (l.length) await A.apartar(l);
      }
      await contarSinSubir();
    }

    // ---------- abrir: primero bajar ----------
    // op.traer (lote 4, «Entrar y traer tu Mesa»): un aparato que no es el primero. Lo que tenía antes no sube: lo que difiere de
    // arriba y lo que arriba no está se apartan («antes», fuera de la Mesa: no se borra), y se baja todo antes de dibujar. Un
    // Blob de aquí con el mismo tamaño y tipo que la referencia bajada se queda (la Mesa comprueba su huella después).
    async function abrir(op = {}) {
      parado = false; conTurno = false; modoLocal = false; bajado = false; st.alDia = false; st.error = '';
      const traer = !!op.traer && !op.mirar; traerPend = traer;   // opening only to look never brings it (review 2 of lot 5, A)
      fase('abriendo');
      if (traer) { await A.olvidar(); som('olvidar'); await A.apuntarSinVersion(); }   // todo lo de aquí, con su nota: nada se pisa sin apartarlo
      let t0 = R.ahora(); const m = await A.meta();
      EPOCA = !MOVIL && !traer ? epDe(m.epocaAntes) : null; if (traer && m.epocaAntes) await A.ponerMeta({ epocaAntes: null });   // mesa-100 · lote 4 (D-705): the epoch of before left halfway (a reload); «traer» drops it
      if (EPOCA && !EPOCA.notas) { await epNotasPoner(await epNotas()); t0 = R.ahora(); }   // reloaded while it was getting ready: finish it (outside the cap)
      st.cursor = m.cursor || 0; st.epoca = m.epoca || null; await contarSinSubir(); await contarCola();
      let r;
      try { r = await conTope(llamar('mesa_turno_ver', { dispositivo: D }), TIEMPOS.primera); }
      catch (e) { return abrirLocal(e); }
      if (!r || r.ok !== true) return abrirRechazo(r);
      if (masNueva(r.version_minima, APP)) { await vieja(); return { modo: 'vieja' }; }
      if (traer && !(r.orden > 0)) { fase('apagada'); return { modo: 'vacia' }; }
      st.total = +r.total || 0;
      if (MOVIL && !r.tuyo) return abrirMovil(r, t0, traer);   // the phone never takes it by opening (D-268)
      if (!MOVIL && op.mirar && !traer && (r.tuyo || r.libre)) return abrirPausada(null);   // opened only to look (mesa.js nubeRelevo): never takes it
      if (MOVIL) { retenido = false; const x = await entrar(r.turno, 0); return x.hecho ? { modo: 'turno' } : abrirLocal({ message: x.error || 'sin conexión' }); }   // still its own (closed with it): up, and let go   // los registros vivos de arriba (esquema 4): el «de N» de la pantalla de carga (D-262)   // arriba no hay Mesa: se sube desde el primer ordenador (la mudanza)
      let otraEpoca = false;
      if (st.epoca && r.epoca && r.epoca !== st.epoca) { await epocaNueva(); otraEpoca = true; t0 = R.ahora(); }   // se restauró una copia del servidor   // mesa-100 · lote 4 (D-705): its work, outside the cap
      let orden = 0;
      if (r.tuyo) { st.turno = r.turno; }
      else if (r.libre) {
        let c;
        try { c = await conTope(llamar('mesa_turno_reclamar', { dispositivo: D, visto: r.turno, app: APP, forzar: false }), TIEMPOS.primera - (R.ahora() - t0)); }
        catch (e) { return abrirLocal(e); }
        if (!c || c.ok !== true) {
          if (c && c.error && c.error.codigo === 'turno') return abrirPausada({ dispositivo: c.error.dispositivo || null });
          return abrirRechazo(c);
        }
        st.turno = c.turno; orden = c.orden || 0;
      } else {
        if (traer) {   // un ordenador nuevo (D-262): baja la Mesa aunque otro la tenga abierta; se queda en pausa, sin escribir arriba (D-254)
          try { await bajarTodo(0, t0, otraEpoca, TIEMPOS.primera, true); await trasTraer(); traerPend = false; }
          catch (e) { if (e && e.vieja) { await vieja(); return { modo: 'vieja' }; } return e && e.rechazo ? abrirRechazo(e.rechazo) : abrirLocal(e); }
          return { ...(await abrirPausada(r.tiene)), traido: true };
        }
        return abrirPausada(r.tiene);
      }
      try { await bajarTodo(orden, t0, otraEpoca, r.tuyo ? TIEMPOS.primeraSuya : TIEMPOS.primera, traer); if (traer) { await trasTraer(); traerPend = false; } }   // ya suya (tras «Recarga»): la red contesta; un tope más largo
      catch (e) {
        if (e && e.vieja) { if (!r.tuyo) { try { await llamar('mesa_turno_soltar', { dispositivo: D, turno: st.turno }); } catch (x) { /* */ } } await vieja(); return { modo: 'vieja' }; }   // la tomó al abrir: la suelta, que no espere quien tiene la nueva
        return e && e.rechazo ? abrirRechazo(e.rechazo) : abrirLocal(e);
      }
      conTurno = true; st.alDia = true; st.tiene = null;
      await A.ponerMeta({ turno: st.turno });
      fase('guardado');
      return { modo: 'turno' };
    }
    async function abrirLocal(e) {
      await contarCola();
      if (sinSesionE(e)) { fase('sin_sesion'); return { modo: 'sin_sesion' }; }
      if (MOVIL) { st.error = (e && e.message) || 'sin conexión'; fase('sin_conexion'); return { modo: 'local', motivo: 'sin_conexion' }; }   // the phone tries again by looking, never reconnecting to take it
      modoLocal = true; st.error = (e && e.message) || 'sin conexión'; otroIntento(); fase('sin_conexion');
      return { modo: 'local', motivo: 'sin_conexion' };
    }
    async function abrirRechazo(r) {
      const c = r && r.error && r.error.codigo;
      if (c === 'app') { await vieja(); return { modo: 'vieja' }; }
      if (c === 'permiso') { fase('otra_cuenta'); return { modo: 'otra_cuenta' }; }
      if (c === 'verificacion') { fase('sin_codigo'); return { modo: 'sin_codigo' }; }   // D-262: abre con lo de aquí, sin escribir arriba
      if (c === 'sesion') { await contarCola(); sesionCerrada(); return { modo: 'sin_sesion' }; }   // D-298: abre con lo de aquí y lleva a entrar otra vez
      return abrirLocal({ message: (r && r.error && r.error.mensaje) || 'respuesta sin «ok»' });
    }
    // The phone opens looking: a device that never came down (traer) comes down whole first, without taking it (D-262 without the
    // turn); otherwise the face draws what it has at once and looks behind (lesson 156: the first page's 4 s lie on slow 4G).
    async function abrirMovil(r, t0, traer) {
      st.tiene = r.tiene || null;
      if (traer) {
        try { await bajarTodo(0, t0, false, TIEMPOS.primera, true); await trasTraer(); traerPend = false; }
        catch (e) { if (e && e.vieja) { await vieja(); return { modo: 'vieja' }; } return e && e.rechazo ? abrirRechazo(e.rechazo) : abrirLocal(e); }
        vistoA = R.ahora(); fase('mirando');
        return { modo: 'mirando', tiene: st.tiene, traido: true };
      }
      fase('mirando');
      return { modo: 'mirando', tiene: st.tiene };
    }
    async function abrirPausada(t) {
      st.tiene = t || null; fase('pausada');
      return { modo: 'pausada', tiene: st.tiene };
    }
    async function olvidar() { await A.olvidar(); som('olvidar'); st.cursor = 0; st.epoca = null; }
    // ---- mesa-100 · lote 4 (D-705): otra época, como «traer» ----
    // Tras restaurar una copia del servidor (época nueva, o un cursor que el servidor ya no tiene) se baja todo otra vez. Antes,
    // como al traer la Mesa a otro ordenador, todo lo de aquí lleva su nota: lo distinto no se pisa sin apartarlo. Lo que aquí era
    // más nuevo que lo restaurado (una versión conocida mayor, o lo que estaba en cola) va a «Quedó sin subir»; lo que aquí iba
    // atrasado se pone al día; lo que arriba no está sube como nuevo; y al acabar se quitan las notas de lo que arriba está igual
    // (solo las puestas aquí: una nota cambiada después es un cambio de Kevin y sube). Las versiones de antes, en memoria: si la
    // página se recarga a media bajada, lo que falta se aparta entero si difiere (nada se pisa) y lo igual vuelve a subir. El iPhone, como antes.
    let EPOCA = null;
    const epK = (a, k) => a + '\u0001' + String(k);
    async function epNotas() {
      const m = new Map();
      for (let despues = null; ;) {
        const pag = await A.diario({ despues, n: 500 }); if (!pag.length) break;
        const u = pag[pag.length - 1]; despues = u.k == null ? [u.a] : [u.a, u.k];
        for (const e of pag) if (e.k != null) m.set(epK(e.a, e.k), { a: e.a, k: e.k, v: e.v });
      }
      return m;
    }
    // second round: what it knew of the epoch before also goes in the cloud's state (`epocaAntes`), so a reload halfway down
    // still sets nothing over without putting it aside; abrir takes it from there, and trasEpoca clears it
    // (it is kept before forgetting, with no notes yet: a reload from there on still has it; `abrir` finishes the notes)
    const epGuardar = () => A.ponerMeta({ epocaAntes: EPOCA ? { vers: [...EPOCA.vers].map(([k, o]) => [k, +o.v, o.b ? 1 : 0]), cola: [...EPOCA.cola], notas: EPOCA.notas ? [...EPOCA.notas.values()].map(e => [e.a, e.k, e.v]) : null } : null });
    function epDe(x) {
      if (!x || !Array.isArray(x.vers) || !Array.isArray(x.cola) || !(x.notas === null || Array.isArray(x.notas))) return null;
      return { vers: new Map(x.vers.map(([k, v, b]) => [k, { v, b: !!b }])), cola: new Set(x.cola), notas: x.notas ? new Map(x.notas.map(([a, k, v]) => [epK(a, k), { a, k, v }])) : null };
    }
    // the notes of the new epoch: what is here, noted to go up; kept with the rest. Left halfway (a reload), every note there is
    // counts as queued: what differs goes aside, nothing is set over (some behind may go aside too: safe)
    async function epNotasPoner(antes) {
      if (antes) for (const k of antes.keys()) EPOCA.cola.add(k);
      await A.apuntarSinVersion();
      EPOCA.notas = await epNotas(); await epGuardar();
    }
    async function epocaNueva() {
      if (MOVIL) return olvidar();
      const antes = await epNotas();
      let vers, cola;
      if (EPOCA) {   // the one before had not finished: its versions still hold (these were forgotten); what changed here since, as in the queue
        vers = EPOCA.vers; cola = new Set(EPOCA.cola);
        for (const [k, e] of antes) { const n = EPOCA.notas && EPOCA.notas.get(k); if (!n || n.v !== e.v) cola.add(k); }
      } else {
        vers = new Map(); cola = new Set(antes.keys());
        for (const a of await almacenes()) { const c = (await A.conocidas(a)) || {}; for (const k of Object.keys(c)) vers.set(epK(a, k), c[k]); }
      }
      EPOCA = { vers, cola, notas: null }; await epGuardar();   // before forgetting
      await olvidar(); await epNotasPoner();
    }
    // behind here only if its note is still the one the new epoch wrote: one changed afterwards (offline, halfway down) is Kevin's
    function epAtrasado(f, pendiente) { if (!EPOCA || !pendiente) return false; const k = epK(f.almacen, f.clave), o = EPOCA.vers.get(k), n = EPOCA.notas && EPOCA.notas.get(k); return !EPOCA.cola.has(k) && !!o && +o.v < +f.version && !!n && n.v === pendiente.v; }
    function epBorradoAqui(f) { if (!EPOCA) return false; const o = EPOCA.vers.get(epK(f.almacen, f.clave)); return !!o && !!o.b && +o.v > +f.version; }
    async function trasEpoca() {
      const l = [...(EPOCA.notas || new Map()).values()], quitar = [];
      for (let i = 0; i < l.length; i += 500) {
        const t = l.slice(i, i + 500), L = await A.leerVarios(t.map(e => [e.a, e.k]));
        t.forEach((e, j) => { const x = L[j] || {}; if (x.pendiente && x.pendiente.v === e.v && (x.valor === undefined || (x.conocida && !x.conocida.b))) quitar.push(e); });
      }
      for (let i = 0; i < quitar.length; i += 500) await A.confirmar({ versiones: [], quitar: quitar.slice(i, i + 500) });
      EPOCA = null; await epGuardar();
      await contarSinSubir(); await contarCola();
    }
    async function bajarTodo(ordenMin, t0, yaOlvidada, tope = TIEMPOS.primera, traer = false, quieto = false) {
      if (!quieto) fase('bajando');   // the phone's look every 10 s doesn't blink «Bajando…» (D-268)
      let desde = st.cursor, primera = true, otraEpoca = !!yaOlvidada, nuevos = 0, sig = null, hechos = 0;
      const avance = () => { try { if (E.avance) E.avance(hechos, st.total || 0); } catch (e) { /* la pantalla de carga no para la bajada */ } };
      avance();
      const pedirPag = (d, lim) => { const q = llamar('mesa_bajar', { desde: d, limite: lim }); q.catch(() => { /* se mira al esperarla */ }); return q; };
      for (;;) {
        // la primera, entera si la red ya contestó deprisa; si no, pequeña, para que llegue antes del tope
        const p = sig || pedirPag(desde, primera && t0 != null && R.ahora() - t0 > 1000 ? 100 : 500);
        sig = null;
        const r = t0 != null && primera && !traer ? await conTope(p, tope - (R.ahora() - t0)) : await p;   // traer: sin tope (no hay Mesa de aquí que abrir)
        if (!r || r.ok !== true) {
          if (r && r.error && r.error.codigo === 'cursor' && !otraEpoca) { await (traer ? olvidar() : epocaNueva()); if (t0 != null) t0 = R.ahora(); desde = 0; otraEpoca = true; continue; }   // mesa-100 · lote 4 (D-705)
          throw { rechazo: r };
        }
        if (st.epoca && r.epoca && r.epoca !== st.epoca && !otraEpoca) { await (traer ? olvidar() : epocaNueva()); if (t0 != null) t0 = R.ahora(); desde = 0; otraEpoca = true; continue; }   // mesa-100 · lote 4 (D-705)
        const fin = !r.mas && (r.hasta >= (ordenMin || 0) || !(r.filas || []).length);
        if (!fin) sig = pedirPag(r.hasta, 500);   // la siguiente se pide mientras esta se escribe (el cursor solo avanza al escribirla)
        nuevos += await aplicarPagina(r.filas || [], r.hasta, r.epoca, traer, desde, !fin);
        hechos += (r.filas || []).length; avance();
        st.cursor = r.hasta; st.epoca = r.epoca || st.epoca; desde = r.hasta; primera = false;
        if (fin) break;
      }
      if (otraEpoca) await A.apuntarSinVersion();   // lo de aquí que no está arriba, para subirlo como nuevo
      if (EPOCA && !traer) await trasEpoca();   // mesa-100 · lote 4 (D-705): las notas de lo que arriba está igual, fuera
      bajado = true;
      await contarSinSubir();
      return nuevos;
    }
    // Lo bajado gana siempre; lo de aquí que no estaba arriba (con su nota en el diario y otra versión arriba) queda aparte.
    async function aplicarPagina(filas, hasta, epoca, traer, desde, mas) {
      if (A.conoce && filas.some(f => !A.conoce(f.almacen))) throw { vieja: true };   // un almacén que esta Mesa no conoce: la escribió una más nueva
      const L = filas.length ? await A.leerVarios(filas.map(f => [f.almacen, f.clave])) : [];
      const escribir = [], saltar = [], aparte = [], refs = [], chocan = [];
      for (const f of filas) if (!f.borrado) for (const r of refsDe(f.valor)) refs.push({ ...r, a: f.almacen, k: f.clave });   // lo que ya está arriba: no se vuelve a subir
      filas.forEach((f, i) => {
        const { valor: local, pendiente, conocida } = L[i] || {}, ver = { a: f.almacen, k: f.clave, v: f.version, o: f.orden, b: !!f.borrado };
        if (conocida && f.version <= conocida.v) return;   // ya lo tiene (su propia escritura, o una página repetida)
        const mismo = f.borrado ? local === undefined : igual(local, f.valor);
        if (mismo) { saltar.push(ver); return; }
        // lo escribió este mismo navegador y su respuesta se perdió (una versión justo sobre la que sabía): lo de aquí es lo último
        if (pendiente && conocida && f.dispositivo === D && f.version === conocida.v + 1) { saltar.push(ver); return; }
        // una lápida sobre fotos que solo están aquí (hasta el lote 4, arriba no hay bytes): no se borran, se apartan para Kevin
        if (f.borrado && conBlob(local) && !traer) { aparte.push({ a: f.almacen, k: f.clave, valor: local, borrado: false, motivo: 'borrado_arriba', ficha: pendiente ? pendiente.v : null, ultima: f.version, de: f.dispositivo, turnoDe: f.turno }); saltar.push(ver); return; }
        if (pendiente && !traer && epAtrasado(f, pendiente)) { escribir.push({ ...ver, valor: f.borrado ? null : unir(local, f.valor) }); return; }   // mesa-100 · lote 4 (D-705): otra época y aquí iba atrasado: se pone al día sin apartarlo
        if (!pendiente && !traer && local === undefined && !f.borrado && epBorradoAqui(f)) aparte.push({ a: f.almacen, k: f.clave, valor: undefined, borrado: true, motivo: 'bajada', ficha: null, ultima: f.version, de: f.dispositivo, turnoDe: f.turno });   // … y aquí se borró después de la copia: el borrado, apartado
        if (pendiente && !traer && !EPOCA) chocan.push({ f, local, v0: conocida ? conocida.v : 0 });
        if (pendiente) aparte.push({ a: f.almacen, k: f.clave, valor: local, borrado: local === undefined, motivo: traer ? 'antes' : 'bajada', ficha: pendiente.v, ultima: f.version, de: f.dispositivo, turnoDe: f.turno });
        escribir.push({ ...ver, valor: f.borrado ? null : unir(local, f.valor) });
      });
      await A.aplicar({ escribir, saltar, aparte, cursor: hasta, epoca, refs });
      som('bajado', filas, epoca, chocan, desde, hasta, mas);
      return escribir.length + aparte.length;
    }
    // Tras bajar todo en un aparato que no es el primero: lo que quedó en el diario es de antes. Lo que arriba está igual se
    // queda (ya está arriba: su nota sobra); lo que arriba no está, o está borrado, se aparta y sale de la Mesa (no se borra).
    async function trasTraer() {
      let despues = null; const fuera = [], quitar = [];
      for (;;) {
        const pag = await A.diario({ despues, n: TOPES.cambios }); if (!pag.length) break;
        const u = pag[pag.length - 1]; despues = u.k == null ? [u.a] : [u.a, u.k];
        for (const e of pag) if (e.k == null) quitar.push({ a: e.a, k: null, v: e.v });
        const ents = pag.filter(e => e.k != null), L = ents.length ? await A.leerVarios(ents.map(e => [e.a, e.k])) : [];
        ents.forEach((e, i) => {
          const x = L[i] || {};
          if (x.valor === undefined) quitar.push({ a: e.a, k: e.k, v: e.v });
          else if (x.conocida && !x.conocida.b) quitar.push({ a: e.a, k: e.k, v: e.v });
          else fuera.push({ a: e.a, k: e.k, v: e.v, motivo: 'antes', quitar: true });
        });
      }
      if (quitar.length) await A.confirmar({ versiones: [], quitar });
      for (let i = 0; i < fuera.length; i += 200) await A.apartar(fuera.slice(i, i + 200));
      await contarSinSubir(); await contarCola();
      return { apartados: fuera.length };
    }

    // ---------- el pulso: latido, subir, actividad ----------
    async function tic() {
      if (parado || ocupado) return;
      ocupado = true;
      try {
        if (modoLocal || st.fase === 'sin_sesion' || st.fase === 'sin_codigo' || st.fase === 'recargar' || st.fase === 'pausada' || st.fase === 'mirando') {   // sin turno: la cola a la vista, también
          const c0 = st.cola; await contarCola(); if (st.cola !== c0) avisar();
          if (modoLocal && R.ahora() >= proximo) await reconectar();
          return;
        }
        if (!conTurno || cediendo) return;
        const cola = await A.contarDiario(); if (cola !== st.cola) { st.cola = cola; avisar(); }   // el estado nunca dice «al día» con cambios esperando
        if (R.ahora() - ultLatido >= TIEMPOS.latido || cola !== colaLatida || (conEditor && editorAqui() !== edLatido)) {   // the editor's say goes up at once (D-567)
          if (R.ahora() < proximo && st.fase === 'sin_conexion') return;
          if (!(await latir(cola))) return;
        }
        if (!todoEnMarcha && (cola > 0 || enVuelo) && R.ahora() - ultCambio >= CALMA && R.ahora() >= proximo && (R.ahora() >= proximoFotos || ultCambio > ultSubida)) await subir();
        if (E.buzon && conTurno && !enBuzon && R.ahora() >= bzProximo && (!MOVIL || (st.buzon && !retenido))) buzon();   // sin esperarla: el latido sigue. En el iPhone, solo si la última mirada dijo que había y la cara no la tiene (D-847)
        // the phone lets it go once all is up and it isn't applying anything (D-268); another device can take it at once
        const quieta = () => conTurno && !retenido && !soltando && !subiendo && !enVuelo && !cediendo && !tomando && !enBuzon && !bzMirando;
        if (MOVIL && quieta() && st.fase !== 'sin_conexion' && !(await A.contarDiario()) && quieta()) { await soltar({ auto: true }); return; }
        if (conTurno && R.ahora() - ultActividad >= TIEMPOS.actividad) await leerActividad();
        if (conTurno && !subiendo && st.fase !== 'sin_conexion' && st.fase !== 'guardado') fase('guardado');
        som('sembrar');   // sin esperarla (D-1023)
      } catch (e) { st.error = String((e && e.message) || e); avisar(); }
      finally { ocupado = false; }
    }
    async function latir(cola) {
      let r; const ed = editorAqui();
      try { r = await llamar('mesa_turno_latido', { dispositivo: D, turno: st.turno, app: APP, cola, ...(ed == null ? {} : { editor: ed }) }); }
      catch (e) { ultLatido = R.ahora(); return sinRed(e); }
      ultLatido = R.ahora(); edLatido = ed;
      if (!r || r.ok !== true) { await trasRechazo(r); return false; }
      colaLatida = cola; reint = 0; proximo = 0; st.error = '';
      if (st.fase === 'sin_conexion') fase('guardado');
      if (masNueva(r.version_minima, APP)) { await vieja(); return false; }
      const p = r.pide;
      if (p && !p.tuyo && p.dispositivo !== D && (p.ultima_hace == null ? p.hace : p.ultima_hace) <= TIEMPOS.pideViva) { await ceder(p); return false; }
      return true;
    }
    async function reconectar() {
      if (traerPend) { modoLocal = false; fase('recargar'); return; }   // traer la Mesa a medias: primero bajarla entera, al recargar
      let r;
      try { r = await llamar('mesa_turno_ver', { dispositivo: D }); } catch (e) { return sinRed(e); }
      if (!r || r.ok !== true) return trasRechazo(r);
      if (masNueva(r.version_minima, APP)) return vieja();
      const m = await A.meta();
      if (r.tuyo && r.turno === m.turno && (!m.epoca || !r.epoca || r.epoca === m.epoca)) {
        // la tenía y nadie la reclamó entretanto: nadie más escribió. Si la bajada de esta sesión no acabó, se acaba ahora (lo que
        // falte solo puede ser de este navegador); si trajera algo nuevo, la Mesa en memoria ya no vale: recargar
        st.turno = r.turno;
        if (!bajado) {
          let n;
          try { n = await bajarTodo(0, null); } catch (e) { if (e && e.vieja) return vieja(); return e && e.rechazo ? trasRechazo(e.rechazo) : sinRed(e); }
          if (n) { modoLocal = false; fase('recargar'); return; }
        }
        modoLocal = false; conTurno = true; st.alDia = true; reint = 0; proximo = 0; st.error = ''; fase('guardado'); return;
      }
      modoLocal = false;
      if (r.tuyo || r.libre) { fase('recargar'); return; }   // no se reclama a mitad: primero bajar, al recargar
      await perdido({ dispositivo: r.tiene && r.tiene.dispositivo });
    }
    // ---------- el buzón: lo que Finanzas pide a la Mesa (D-847, D-848) ----------
    // Quien tiene la Mesa toma lo que espera (el servidor da la primera de cada cosa, en orden), el núcleo lo aplica (`E.buzon`, una
    // operación más), se sube, y solo cuando ya está arriba se dice cómo acabó. Un corte a medias: sigue esperando, y al tomarla otra vez el
    // núcleo ve que ya está hecho (y en este navegador, ni eso: lo aplicado y sin decir queda apuntado en `meta`). Nunca abre una pregunta.
    // Un fallo no para la nube ni se toma por «no hay nada»: se espera y se mira otra vez.
    const BZ = new Map(), BZ_MAL = new Map();   // id → lo aplicado y aún sin decir; id → cuántas veces no se pudo
    let bzLeido = false, enBuzon = null, tomaBz = null, bzMirando = false, bzProximo = -Infinity, bzVer = -Infinity;
    const bzApuntar = () => A.ponerMeta({ buzon: [...BZ].slice(-200) }).catch(() => { /* sin apuntarlo, el núcleo lo reconoce */ });
    const bzSigo = () => conTurno && !cediendo && !parado && !soltando && !todoEnMarcha;
    const bzPausa = ms => { bzProximo = Math.max(bzProximo, R.ahora() + ms); };
    const bzVisto = b => { if (JSON.stringify(st.buzon || null) !== JSON.stringify(b)) { st.buzon = b; avisar(); } };
    function buzon() {
      if (enBuzon) return enBuzon;
      if (!E.buzon || !bzSigo() || st.fase === 'sin_conexion') return Promise.resolve({ hechas: 0, dichas: 0 });
      bzPausa(E.delante && !E.delante() ? TIEMPOS.buzonDetras : TIEMPOS.buzon);
      let hechas = 0, dichas = 0;
      enBuzon = buzonYa(v => { dichas += v.length; hechas += v.filter(x => x.ok).length; }).catch(e => { bzPausa(TIEMPOS.buzonPausa); return { error: String((e && e.message) || e) }; })
        .then(async r => { if (hechas && E.buzonFin) { try { await E.buzonFin(hechas); } catch (e) { /* los avisos o la cara: lo hecho, hecho está */ } } return { ...(r || {}), hechas, dichas }; }).finally(() => { enBuzon = null; });
      return enBuzon;
    }
    async function bzLlamar(fn, args) {   // {r} o {fin}: por qué se deja por ahora
      const con = st.turno; let r;
      try { r = await llamar(fn, { dispositivo: D, turno: con, app: APP, ...args }); }
      catch (e) { bzPausa(sinFuncionE(e) ? TIEMPOS.buzonSin : TIEMPOS.buzonPausa); if (sinSesionE(e)) sinRed(e); return { fin: { error: sinFuncionE(e) ? 'sin_buzon' : 'sin_conexion' } }; }   // un servidor de antes no lo tiene: como siempre
      if (r && r.ok === true) return { r };
      const c = r && r.error && r.error.codigo; bzPausa(TIEMPOS.buzonPausa);
      if (/^(permiso|verificacion|sesion)$/.test(c || '') || (c === 'turno' && con === st.turno)) await trasRechazo(r);   // de un turno que ya no es este (soltada y vuelta a coger mientras contestaba), nada; lo demás es del buzón: la nube sigue
      return { fin: { error: c || 'sin respuesta' } };
    }
    async function bzArriba(hay) {   // que suba lo que `hay` dice que falta: true si ya no falta. Una subida que ya estaba en marcha puede no llevarlo: otra
      for (let i = 0; i < 5; i++) { if (!(await hay())) return true; if (!conTurno || parado) return false; const s = await subir({}); if (s && s.parar) break; }
      return !(await hay());
    }
    async function buzonYa(cuenta) {
      if (!bzLeido) { const m = await A.meta(); for (const [k, v] of Array.isArray(m.buzon) ? m.buzon : []) if (!BZ.has(k) && v && v.turno === st.turno) BZ.set(k, v); bzLeido = true; }   // solo lo de este turno: con otro en medio, el núcleo lo vuelve a mirar
      const dejadas = new Set();   // las que esta vuelta no pudo: no otra vez hasta la siguiente
      while (bzSigo()) {
        const t = await bzLlamar('mesa_buzon_tomar', {}); if (t.fin) return t.fin;
        const l = t.r.peticiones || [], listas = []; let nuevas = false, mal = false;
        if (!l.length) { bzVisto(+t.r.cuantas ? { n: +t.r.cuantas, nueva: true } : null); if (BZ.size && !+t.r.cuantas) { BZ.clear(); await bzApuntar(); } return {}; }   // `nueva`: lo que queda pide una Mesa más nueva
        for (const p of l) {
          if (!bzSigo()) break;
          if (dejadas.has(p.id)) continue;
          let x = BZ.get(p.id); if (x && x.turno !== st.turno) x = null;
          if (!x) {
            if (p.op && p.op.campo === 'tareaEliminar' && !(await bzArriba(() => A.enDiario('tareas', p.op.slot)))) x = { espera: true, motivo: 'fallo' };   // la tarea como está, arriba antes de borrarla: es lo que se devuelve (una foto aún subiendo: espera)
            else x = await E.buzon(p);
            if (!x || x.espera) {
              if (!x || x.motivo === 'fallo') { mal = true; const n = (BZ_MAL.get(p.id) || 0) + 1; BZ_MAL.set(p.id, n); if (n >= 5) x = { no: true, respuesta: { motivo: 'fallo', error: 'La Mesa no ha podido hacerlo.' } }; }   // nunca a vueltas con la misma
              if (!x || x.espera) { dejadas.add(p.id); continue; }
            }
            if (x.hecha) { x.turno = st.turno; x.aparte = x.toca ? await A.yaApartado(x.toca[0], x.toca[1]) : ''; BZ.set(p.id, x); nuevas = true; }
          }
          listas.push([p, x]);
        }
        if (nuevas) await bzApuntar();
        const queda = async x => !!(x.hecha && x.toca && await A.enDiario(x.toca[0], x.toca[1]));
        await bzArriba(async () => { for (const [, x] of listas) if (await queda(x)) return true; return false; });
        const van = [];
        for (const [p, x] of listas) {
          if (await queda(x)) { mal = true; dejadas.add(p.id); continue; }   // aún no ha subido: ni hecha ni otra vez; en la siguiente vuelta
          let y = x;
          if (x.hecha && x.toca && (await A.yaApartado(x.toca[0], x.toca[1])) !== x.aparte) { y = { no: true, turno: x.turno, respuesta: { motivo: 'fallo', error: 'La Mesa no ha podido subirlo.' } }; BZ.set(p.id, y); await bzApuntar(); }   // el servidor no lo quiso y quedó aparte: nunca «hecha», tampoco en la vuelta siguiente (aquí el valor ya está puesto)
          van.push({ id: p.id, ok: !!y.hecha, respuesta: y.respuesta || {} });
        }
        if (van.length) {
          if (!conTurno || parado) return {};
          const h = await bzLlamar('mesa_buzon_hecho', { hechas: van }); if (h.fin) return h.fin;
          van.forEach(v => { BZ.delete(v.id); BZ_MAL.delete(v.id); }); nuevas = true; cuenta(van);
          bzVisto(+h.r.cuantas ? { n: +h.r.cuantas } : null);
        } else bzVisto({ n: +t.r.cuantas || l.length });
        if (nuevas) await bzApuntar();
        if (mal) bzPausa(TIEMPOS.buzonPausa);
        if (!van.length) return {};   // lo que queda espera (lo tiene Kevin entre manos, o no se pudo): otra vez en un rato
      }
      return {};
    }
    // El iPhone que mira (D-848): cuántas esperan y, con la Mesa libre y nadie pidiéndola, la coge, las aplica y la suelta. Nunca se la pide
    // ni se la quita a otro aparato: entonces solo lo dice (`estado().buzon`), y Kevin decide con «Usarla aquí».
    async function buzonMirar(m) {
      if (!MOVIL || !E.buzon || parado || conTurno || tomando || bzMirando || R.ahora() < bzVer || !m || m.error || m.ocupado) return null;
      bzMirando = true;
      try {
        let v;
        try { v = await llamar('mesa_buzon_ver', { breve: true }); }
        catch (e) { if (sinFuncionE(e)) { bzVer = R.ahora() + TIEMPOS.buzonSin; bzVisto(null); } return null; }   // sin red: lo último que se supo, nunca «nada»
        if (!v || v.ok !== true) return null;
        const n = +v.cuantas || 0, mias = Object.entries(v.versiones || {}).reduce((t, [k, c]) => t + (masNueva(k, APP) ? 0 : +c), 0), t = m.tiene;
        bzVisto(n ? { n, hace: v.hace == null ? null : +v.hace, ...(t && t.dispositivo ? { de: t.dispositivo, callado: callado(t) } : {}), ...(mias ? {} : { nueva: true }) } : null);
        if (!mias || !m.libre || m.pide || R.ahora() < bzProximo || (E.delante && !E.delante()) || conTurno || tomando || forzando || entrando || soltando || parado) return { n };
        tomando = true;
        tomaBz = (async () => {
          const r = await llamar('mesa_turno_ver', { dispositivo: D });
          if (!r || !r.ok || !r.libre || (r.pide && !r.pide.tuyo && r.pide.dispositivo) || parado) return {};
          const c = await llamar('mesa_turno_reclamar', { dispositivo: D, visto: r.turno, app: APP, forzar: false });
          if (!c || !c.ok) return {};   // otro llegó antes
          await A.ponerMeta({ turno: c.turno }); return entrar(c.turno, c.orden || 0);
        })().catch(() => ({})).finally(() => { tomando = false; tomaBz = null; });
        const x = await tomaBz; let r = { hechas: 0, dichas: 0 };
        if (x && x.hecho && !irse) { bzProximo = -Infinity; r = await buzon(); if (!r.dichas) bzPausa(TIEMPOS.buzonPausa); }   // la suelta el pulso, o quien la haya cogido mientras (Kevin)
        trasIrse();
        return { n, ...r };
      } finally { bzMirando = false; }
    }

    // Otro la pide: se pausa la Mesa (vuelca mesa-pending al diario), sube todo sin esperar calma y la suelta.
    async function ceder(pide) {
      if (cediendo) return;
      cediendo = true;
      try {
        if (enBuzon) { try { await conTope(enBuzon, 15000); } catch (e) { /* lo que quede sigue esperando en el servidor */ } }   // una ronda del buzón a medias, hasta donde iba (D-847)
        if (!conTurno) return;   // la perdió mientras
        if (E.antesDeSoltar) { try { await E.antesDeSoltar(); } catch (e) { /* its write is in the journal or not at all */ } }   // the phone's write in flight first (R7)
        await pausar({ motivo: 'cede', dispositivo: pide.dispositivo }, 'subiendo'); conTurno = true;
        // mientras sube (las fotos pueden tardar), sigue latiendo: quien la pide ve que contesta y cuánto le queda
        (async () => { while (cediendo && !parado) { await R.esperar(TIEMPOS.latido); if (!cediendo || parado) break; try { await llamar('mesa_turno_latido', { dispositivo: D, turno: st.turno, app: APP, cola: await A.contarDiario() }); } catch (e) { /* sin red: ya reintenta la subida */ } } })();
        let antes = -1, quietas = 0;
        for (let vuelta = 0; !parado; vuelta++) {
          const r = await subir({ todo: true });
          if (r.parar && !r.sinRed) return;   // la perdió entretanto (la forzaron) o la app es vieja
          const n = await A.contarDiario();
          if (!n) break;
          if (r.sinRed || r.esperando) {   // sin red, o fotos que no pudieron subir: otra vez; tras 8 vueltas sin avance, lo que queda va aparte
            quietas = r.esperando && !r.sinRed && n === antes ? quietas + 1 : 0; antes = n;   // sin red se espera siempre (como antes)
            if (quietas >= 8) { await apartarDiario('cede'); break; }
            await R.esperar(TIEMPOS.reintento[Math.min(vuelta, TIEMPOS.reintento.length - 1)]); continue;
          }
          if (n === antes) { await apartarDiario('cede'); break; }   // lo que ya no sube (una marca sin poder reescanear)
          antes = n;
        }
        for (let vuelta = 0; !parado; vuelta++) {
          let r;
          try { r = await llamar('mesa_turno_soltar', { dispositivo: D, turno: st.turno }); }
          catch (e) { if (sinSesionE(e)) break; await R.esperar(TIEMPOS.reintento[Math.min(vuelta, TIEMPOS.reintento.length - 1)]); continue; }
          if ((r && r.ok) || (r && r.error && r.error.codigo === 'turno')) break;
          await R.esperar(TIEMPOS.reintento[Math.min(vuelta, TIEMPOS.reintento.length - 1)]);
        }
        ponerTurno(false); retenido = false; st.tiene = { dispositivo: pide.dispositivo }; fase(MOVIL ? 'mirando' : 'pausada');
      } finally { cediendo = false; }
    }

    // ---------- subir ----------
    function subir(op = {}) {
      if (!conTurno) return Promise.resolve({ subidos: 0, aparte: 0, parar: true });
      if (subiendo) return subiendo;
      subiendo = subirYa(op).finally(() => { subiendo = null; });
      return subiendo;
    }
    async function subirYa(op = {}) {
      fase('subiendo'); ultSubida = R.ahora(); esperandoN = 0;
      const esperar = !!op.todo, tot = { subidos: 0, aparte: 0 };
      const suma = r => { tot.subidos += r.subidos || 0; tot.aparte += r.aparte || 0; return r; };
      if (enVuelo) { const r = suma(await mandar(enVuelo.lote, enVuelo.resc, enVuelo.args)); if (r.parar) return { ...tot, ...r }; }
      let despues = null; const marcas = [];
      for (;;) {
        const pag = await A.diario({ despues, n: TOPES.cambios }); if (!pag.length) break;
        const u = pag[pag.length - 1]; despues = u.k == null ? [u.a] : [u.a, u.k];
        marcas.push(...pag.filter(e => e.k == null));
        const ents0 = pag.filter(e => e.k != null); if (!ents0.length) continue;
        // lo que no lleva archivos sube antes: un caption no espera a las huellas de las fotos de su misma página
        for (const ents of [ents0.filter(e => !CON_ARCH.has(e.a)), ents0.filter(e => CON_ARCH.has(e.a))]) {
          if (!ents.length) continue;
          const L = await A.leerVarios(ents.map(e => [e.a, e.k])), lista = [], fuera = [];
          for (let i = 0; i < ents.length; i++) {
            if (i && i % 50 === 0) await soltarHilo();
            const e = ents[i], { valor, conocida } = L[i] || {};
            const x = await cambioDe(e.a, e.k, valor, conocida, e.v, fuera, esperar); if (x) lista.push(x);
          }
          if (fuera.length) { await A.apartar(fuera); tot.aparte += fuera.length; }
          for (const lote of partir(lista)) { const r = suma(await mandar(lote, false)); if (r.parar) return { ...tot, ...r }; }
        }
      }
      if (st.alDia) for (const m of marcas) { const r = suma(await reescanear(m)); if (r.parar) return { ...tot, ...r }; }
      await contarSinSubir();
      if (esperandoN) proximoFotos = R.ahora() + TIEMPOS.fotos;   // lo que espera sus fotos, otra vez cuando suba una (archivosListos) o en 30 s
      st.cola = await A.contarDiario(); st.esperando = esperandoN; fase('guardado');
      return { ...tot, esperando: esperandoN };
    }
    async function cambioDe(a, k, valor, conocida, ficha, fuera, esperar) {
      let v = null, med = { jsonb: 4 };
      if (valor !== undefined) {
        try { const s = await serializar(valor, huellaDe(a, k, esperar, valor)); v = s.valor; med = s; }
        catch (x) {
          if (x && x.codigo === 'forma') { fuera.push({ a, k, v: ficha, motivo: 'forma', mensaje: String(x.message || x) }); return null; }
          if (x && (x.codigo === 'esperando' || x.codigo === 'red')) { esperandoN++; return null; }   // sus fotos aún suben (o sin red): se queda en el diario
          if (x && x.codigo === 'archivo') { fuera.push({ a, k, v: ficha, motivo: 'archivo', mensaje: String(x.message || x) }); return null; }   // un archivo que el almacén no admite
          // no se pudo leer (una foto que IndexedDB ya no tiene): este se queda en el diario y los demás siguen; al tercer intento, aparte
          const n = (ILEGIBLE.get(a + '|' + k) || 0) + 1; ILEGIBLE.set(a + '|' + k, n);
          if (n >= 3) { ILEGIBLE.delete(a + '|' + k); fuera.push({ a, k, v: ficha, motivo: 'ilegible', mensaje: String((x && x.message) || x) }); }
          return null;
        }
      }
      if (med.jsonb > TOPES.valor) { fuera.push({ a, k, v: ficha, motivo: 'tope', mensaje: `pesa ${Math.round(med.jsonb / 1e5) / 10} MB; el tope de un registro es 2 MB` }); return null; }
      return { c: { almacen: a, clave: k, base: conocida ? conocida.v : 0, valor: v }, ficha, tam: med.jsonb + bytesDe(a) + bytesDe(String(k)) + 64 };
    }
    function partir(lista) {
      const out = []; let cur = [], tam = 0;
      for (const x of lista) {
        if (cur.length && (cur.length >= TOPES.cambios || tam + x.tam > TOPES.lote)) { out.push(cur); cur = []; tam = 0; }
        cur.push(x); tam += x.tam;
      }
      if (cur.length) out.push(cur);
      return out;
    }
    async function porMitades(lote, resc, motivo, mensaje) {
      if (lote.length === 1) { const x = lote[0]; if (x.ficha !== null) await A.apartar([{ a: x.c.almacen, k: x.c.clave, v: x.ficha, motivo, mensaje }]); return { subidos: 0, aparte: 1 }; }
      const m = Math.ceil(lote.length / 2), out = { subidos: 0, aparte: 0 };
      for (const parte of [lote.slice(0, m), lote.slice(m)]) { const r = await mandar(parte, resc); out.subidos += r.subidos || 0; out.aparte += r.aparte || 0; if (r.parar) return { ...out, parar: true, sinRed: r.sinRed }; }
      return out;
    }
    // Un lote en vuelo: si no hay respuesta, el mismo objeto de argumentos se manda otra vez (lo ya escrito vuelve «igual»).
    async function mandar(lote, resc, args0) {
      const args = args0 || { dispositivo: D, turno: st.turno, app: APP, cambios: lote.map(x => x.c), ...(resc ? { reescanear: true } : {}) };
      let r;
      if (!args0) som('mirar', lote, st.epoca);
      try { r = await llamar('mesa_escribir', args); }
      catch (e) {
        if (e.status === 400 && (e.codigo === '22P05' || e.codigo === '22P02')) { enVuelo = null; return porMitades(lote, resc, 'texto', 'un texto que el servidor no admite'); }
        if (sinSesionE(e)) { enVuelo = null; sinRed(e); return { parar: true }; }
        enVuelo = { lote, resc, args }; sinRed(e); st.cola = await A.contarDiario().catch(() => st.cola); avisar();
        return { parar: true, sinRed: true };
      }
      enVuelo = null; reint = 0; proximo = 0; st.error = '';
      if (!r || r.ok !== true) {
        const er = (r && r.error) || {}, c = er.codigo;
        if (c === 'tope' && er.tope === 'valor') {
          const i = lote.findIndex(x => x.c.almacen === er.almacen && String(x.c.clave) === String(er.clave));
          if (i < 0) return porMitades(lote, resc, 'tope', er.mensaje);
          const [x] = lote.splice(i, 1);
          if (x.ficha !== null) await A.apartar([{ a: x.c.almacen, k: x.c.clave, v: x.ficha, motivo: 'tope', mensaje: er.mensaje || 'pasa del tope de un registro' }]);
          if (!lote.length) return { subidos: 0, aparte: 1 };
          const r2 = await mandar(lote, resc); return { ...r2, aparte: (r2.aparte || 0) + 1 };
        }
        if (c === 'tope') return lote.length > 1 ? porMitades(lote, resc, 'tope', er.mensaje) : porMitades(lote, resc, 'tope', er.mensaje);
        if (c === 'forma' && er.indice >= 1 && er.indice <= lote.length) {
          const [x] = lote.splice(er.indice - 1, 1);
          if (x.ficha !== null) await A.apartar([{ a: x.c.almacen, k: x.c.clave, v: x.ficha, motivo: 'forma', mensaje: er.mensaje || 'el servidor no lo admite' }]);
          if (!lote.length) return { subidos: 0, aparte: 1 };
          const r2 = await mandar(lote, resc); return { ...r2, aparte: (r2.aparte || 0) + 1 };
        }
        if (c === 'forma') return porMitades(lote, resc, 'forma', er.mensaje);
        if (c === 'turno' && args.turno != null && st.turno != null && args.turno !== st.turno && conTurno) return { subidos: 0, viejo: true };   // un lote de un turno anterior: obsoleto, no la Mesa perdida
        await trasRechazo(r); return { parar: true };
      }
      if (r.epoca && st.epoca && r.epoca !== st.epoca) { ponerTurno(false); fase(MOVIL ? 'mirando' : 'recargar'); return { parar: true }; }   // the phone: the next look comes down again from the start   // se restauró una copia del servidor
      const versiones = [], quitar = [], aparte = [];
      (r.resultados || []).forEach((x, i) => {
        const it = lote[i]; if (!it || !x) return;
        const a = it.c.almacen, k = it.c.clave;
        if (x.estado === 'ok' || x.estado === 'igual') {
          versiones.push({ a, k, v: x.version, o: x.orden, b: it.c.valor === null });
          if (it.ficha !== null) quitar.push({ a, k, v: it.ficha });
        } else if (x.estado === 'choque') {
          if (x.dispositivo === D && x.turno === st.turno && it.c.base > 0) versiones.push({ a, k, v: x.ultima, o: x.orden, b: !!x.borrado });   // la suya, sin respuesta: otra vez con esta base
          else if (it.ficha !== null) aparte.push({ a, k, v: it.ficha, motivo: 'choque', ultima: x.ultima, de: x.dispositivo, turnoDe: x.turno });
        }
      });
      await A.confirmar({ versiones, quitar });
      if (aparte.length) await A.apartar(aparte);
      som('confirmado', lote, r.resultados, r.epoca || st.epoca); som('rechazados', aparte);
      return { subidos: quitar.length, escritos: versiones.length, aparte: aparte.length };
    }
    // Un vaciado (la marca {a, k: null}): cada clave de aquí sube; cada una que este navegador conoce viva y ya no está, como
    // lápida; nunca una que no conoce. Solo después de haber bajado entero en esta sesión.
    async function reescanear(m) {
      const a = m.a, locales = await A.claves(a), con = (await A.conocidas(a)) || {}, aqui = new Set(locales.map(String));
      const L = locales.length ? await A.leerVarios(locales.map(k => [a, k])) : [], lista = [], fuera = [];
      for (let i = 0; i < locales.length; i++) {
        const k = locales[i], x = L[i] || {};
        const c = await cambioDe(a, k, x.valor, x.conocida || con[k] || null, x.pendiente ? x.pendiente.v : null, fuera); if (c) lista.push(c);
      }
      const vivas = Object.entries(con).filter(([, c]) => c && !c.b), lap = vivas.filter(([k]) => !aqui.has(String(k)));
      // un vaciado que borraría muchos arriba (más de 20, o más de 2 que sean más de una décima parte de lo que se conoce) no sube solo: cada lápida
      // espera en «quedó sin subir» a que Kevin la confirme con «Subir encima»
      if (lap.length > TOPES.masivo || (lap.length > 2 && lap.length * 10 > vivas.length)) fuera.push(...lap.map(([k]) => ({ a, k, v: null, motivo: 'masivo', mensaje: `un vaciado de ${a} borraría ${lap.length} registros arriba` })));
      else for (const [k, c] of lap) lista.push({ c: { almacen: a, clave: k, base: c.v, valor: null }, ficha: null, tam: 120 });
      if (fuera.length) await A.apartar(fuera);
      const tot = { subidos: 0, aparte: fuera.length };
      for (const lote of partir(lista)) { const r = await mandar(lote, true); tot.subidos += r.subidos || 0; tot.aparte += r.aparte || 0; if (r.parar) return { ...tot, ...r }; }
      await A.confirmar({ versiones: [], quitar: [{ a, k: null, v: m.v }] });
      return tot;
    }

    // ---------- pasar el turno ----------
    async function usarAqui(op = {}) {
      if (!MOVIL && (cediendo || soltando)) return { error: 'ocupado' };   // still handing it over (ceding before the page was drawn): «Usar aquí» waits (review 2 of lot 5, C)
      let r = null;
      try { r = await usarAquiYa(op); return r; }
      finally { if (!MOVIL && !(r && (r.hecho || r.espera)) && st.fase === 'esperando') fase('pausada'); }
    }
    async function usarAquiYa(op) {
      fase('esperando'); cancelado = false;
      const t0 = R.ahora();
      for (;;) {
        if (cancelado) { cancelado = false; return { error: 'cancelado' }; }
        let r;
        try { r = await llamar('mesa_turno_pedir', { dispositivo: D, app: APP }); }
        catch (e) { if (sinSesionE(e)) { fase('sin_sesion'); return { error: 'sin_sesion' }; } fase('pausada'); return { error: 'sin_conexion' }; }
        if (!r || r.ok !== true) { await trasRechazo(r); return { error: (r && r.error && r.error.codigo) || 'sin respuesta' }; }
        if (masNueva(r.version_minima, APP)) { await vieja(); return { error: 'app' }; }
        if (r.tuyo) { if (E.recargar) E.recargar(); return { hecho: true }; }
        if (r.libre) {
          let c;
          try { c = await llamar('mesa_turno_reclamar', { dispositivo: D, visto: r.turno, app: APP, forzar: false }); }
          catch (e) { fase('pausada'); return { error: 'sin_conexion' }; }
          if (c && c.ok) { if (E.recargar) E.recargar(); return { hecho: true }; }
          if (c && c.error && c.error.codigo === 'turno') continue;   // otro llegó antes: sigue pidiendo
          await trasRechazo(c); return { error: (c && c.error && c.error.codigo) || 'sin respuesta' };
        }
        st.tiene = r.tiene || null; avisar();
        if (R.ahora() - t0 >= TIEMPOS.espera || (callado(r.tiene) && !op.esperar)) {   // «Esperar más» waits the 20 s
          const t = r.tiene || {};
          return { espera: { dispositivo: t.dispositivo || null, desde: t.desde || null, latido: t.latido || null, latido_hace: t.latido_hace == null ? null : t.latido_hace, cola: t.cola || 0, turno: r.turno } };
        }
        await R.esperar(TIEMPOS.pedirCada);
        if (parado) return { error: 'parada' };
        if (cancelado) { cancelado = false; return { error: 'cancelado' }; }
      }
    }
    async function forzar(visto) {
      if (!MOVIL) { let r = null; try { r = await forzarYa(visto); return r; } finally { if (!(r && r.hecho) && st.fase === 'esperando') fase('pausada'); } }
      while (tomaBz) await tomaBz;   // D-848
      if (forzando) return { error: 'ocupado' };
      forzando = true; perdidaCon = 0;   // a look that starts meanwhile waits: it never enters nor lets go (review 2, point 3)
      try { if (mirandoP) await mirandoP.catch(() => null); if (parado) return { error: 'parada' }; retenido = true; return await forzarYa(visto); }   // held for the face; asleep, nothing
      finally { forzando = false; trasIrse(); }
    }
    async function forzarYa(visto) {
      let c;
      try { c = await llamar('mesa_turno_reclamar', { dispositivo: D, visto, app: APP, forzar: true }); }
      catch (e) { return { error: sinSesionE(e) ? 'sin_sesion' : 'sin_conexion' }; }
      if (c && c.ok) { if (MOVIL) { await A.ponerMeta({ turno: c.turno }); const x = await entrar(c.turno, c.orden || 0); if (!x.hecho) retenido = false; return x; } if (E.recargar) E.recargar(); return { hecho: true }; }
      if (MOVIL) retenido = false;
      if (c && c.error && c.error.codigo === 'turno_cambiado') return { otraVez: true };
      await trasRechazo(c); return { error: (c && c.error && c.error.codigo) || 'sin respuesta' };
    }

    // ---------- the phone (D-268): look, take, let go ----------
    // mirar(): without the Mesa, what changed comes down (never while it has it). The journal of a phone that wrote and lost the
    // Mesa before uploading goes to «quedó sin subir» (Kevin decides, D-255); if the Mesa is still its own, it goes up.
    // The Mac too (varias ventanas, lote 5: D-565), only while another device has it (its «pausada») or a look of it lost the
    // network: it comes down and stays «pausada»; it never takes the Mesa by looking (its own or free: «Usar aquí» takes it, with a
    // reload, D-254), and what this browser has in its journal waits there, as in a pause (it goes up when it has the Mesa again).
    const macMira = () => !MOVIL && !conTurno && !modoLocal && !apartando && (st.fase === 'pausada' || st.fase === 'sin_conexion');
    // a refusal that says nothing of its own (not a newer version, another account, the app's code or a closed session): the Mac
    // that looks goes on looking and tries again at its next look; never «local», where nothing looks again (review of lot 5, point 1)
    function macRechazo(r) {
      const c = r && r.error && r.error.codigo;
      if (MOVIL || c === 'app' || c === 'permiso' || c === 'verificacion' || c === 'sesion') return false;
      rechSeguidos++; st.mirarMal = rechSeguidos >= 3; st.error = rechSeguidos >= 3 ? ((r && r.error && r.error.mensaje) || (r ? 'respuesta sin «ok»' : 'sin respuesta')) : ''; fase('pausada'); return true;   // a one-off stays quiet; from the third in a row, the header says it (review 2 of lot 5, D)
    }
    function mirar() {
      if (parado || (!MOVIL && !macMira())) return Promise.resolve({ nuevos: 0, ...(MOVIL ? {} : { ocupado: true }) });
      if (conTurno || tomando || cediendo || soltando || entrando || forzando) return Promise.resolve({ nuevos: 0, ocupado: true });
      if (mirandoP) return mirandoP;
      mirandoP = (async () => {
        let r;
        try { r = await llamar('mesa_turno_ver', { dispositivo: D }); }
        catch (e) { sinRed(e); return { error: sinSesionE(e) ? 'sin_sesion' : 'sin_conexion' }; }
        if (!r || r.ok !== true) { if (macRechazo(r)) return { error: (r && r.error && r.error.codigo) || 'sin respuesta' }; await abrirRechazo(r); return { error: (r && r.error && r.error.codigo) || 'sin respuesta' }; }
        if (masNueva(r.version_minima, APP)) { await vieja(); return { error: 'app' }; }
        if (conTurno || tomando || soltando || cediendo || entrando || forzando || parado || (!MOVIL && !macMira())) return { nuevos: 0, ocupado: true };   // the turn changed meanwhile: nothing of a look
        st.total = +r.total || st.total || 0; reint = 0; proximo = 0; st.error = ''; rechSeguidos = 0; st.mirarMal = false;
        if (!MOVIL && r.tuyo) { st.tiene = null; fase('pausada'); return { nuevos: 0, tuyo: true }; }   // the Mac never takes it by looking
        if (r.tuyo) { if (!tomando && !forzando) retenido = false; return entrar(r.turno, 0).then(x => ({ nuevos: 0, ...x, tuyo: true })); }   // its own (closed or frozen with it): up, and let go (unless the face is taking it)
        if (traerPend) {   // a first coming down that stopped half way: whole, as at opening (nothing of here goes up)
          try { const n0 = await bajarTodo(0, null, false, undefined, true, true); await trasTraer(); traerPend = false; vistoA = R.ahora(); fase(MOVIL ? 'mirando' : 'pausada'); avisar(); if (E.releido) { try { await E.releido(n0); } catch (e) { /* */ } } return { nuevos: n0, traido: true }; }
          catch (e) { sinRed(e); return { error: 'sin_conexion' }; }
        }
        if (MOVIL && await A.contarDiario()) await apartarDiario('turno');
        st.tiene = r.tiene || null;
        let n = 0;
        try { n = await bajarTodo(0, null, false, undefined, false, true); }
        catch (e) { if (e && e.vieja) { await vieja(); return { error: 'app' }; } if (e && e.rechazo) { if (!macRechazo(e.rechazo)) await abrirRechazo(e.rechazo); return { error: 'rechazo' }; } sinRed(e); return { error: 'sin_conexion' }; }
        if (conTurno) return { nuevos: n };
        if (!MOVIL) { if (!macMira()) return { nuevos: n, ocupado: true }; vistoA = R.ahora(); fase('pausada'); return { nuevos: n, tiene: st.tiene, pide: r.pide && !r.pide.tuyo && r.pide.dispositivo ? { dispositivo: r.pide.dispositivo } : null }; }   // the Mac's face paints what came down by pieces (mesa.js); who asked, for its name while the Mesa is free on its way (VF14)
        vistoA = R.ahora(); fase('mirando'); avisar();
        if (n && E.releido) { try { await E.releido(n); } catch (e) { /* the face draws what there is */ } }
        return { nuevos: n, tiene: st.tiene, libre: !!r.libre, pide: !!(r.pide && !r.pide.tuyo && r.pide.dispositivo) };
      })().finally(() => { mirandoP = null; });
      return mirandoP;
    }
    // The Mesa is its own: what changed comes down first (so what Kevin saw is compared with the latest), nothing reloads.
    async function entrar(turno, orden) {
      entrando = true;
      try { return await entrarYa(turno, orden); } finally { entrando = false; if (!tomando && !forzando) trasIrse(); }
    }
    // gone to the background while taking, forcing or entering: once that ends, let go — at once if nobody holds it, or when the
    // face lets it go (retener(false)), never over its write
    function trasIrse() { if (!irse) return; irse = false; if (!conTurno) return; if (retenido) irseTras = true; else soltar().catch(() => {}); }
    async function entrarYa(turno, orden) {
      if (enVuelo && enVuelo.args && enVuelo.args.turno !== turno) enVuelo = null;   // a batch in flight with the old turn: its entries go up again from the journal
      st.turno = turno; await A.ponerMeta({ turno });   // known at once: a phone closed now knows it is its own when it comes back
      let n = 0;
      try { n = await bajarTodo(orden, null, false, undefined, false, true); }
      catch (e) {
        try { await llamar('mesa_turno_soltar', { dispositivo: D, turno }); } catch (x) { /* the next look finds it its own and lets it go */ }
        if (e && e.vieja) { await vieja(); return { error: 'app' }; }
        fase('mirando'); return { error: e && e.rechazo ? (e.rechazo.error && e.rechazo.error.codigo) || 'rechazo' : 'sin_conexion' };
      }
      st.alDia = true; st.tiene = null; reint = 0; proximo = 0; st.error = ''; ultLatido = R.ahora(); colaLatida = -1; vistoA = R.ahora();
      ponerTurno(true);
      fase('guardado');
      if (n && E.releido) { try { await E.releido(n); } catch (e) { /* the face draws what there is */ } }   // what came down, on the screen
      return { hecho: true };
    }
    // tomar(): to write what Kevin touched. Free: at once. Someone else's: it asks every 3 s while the other uploads and lets go;
    // {espera} after 20 s, or at once if the other has said nothing for 20 s. retenido until the face says so (retener(false)).
    async function tomar(op = {}) {
      if (!MOVIL) return { error: 'solo en el móvil' };
      while (tomaBz) await tomaBz;   // el buzón la está cogiendo: primero acaba, y ya es de este iPhone (D-848)
      if (tomando) return { error: 'ocupado' };
      tomando = true; retenido = true;   // marked at once: a look that starts now waits, and a release of the pulse in flight stops
      try {
        // whatever is in flight goes first, again and again until nothing is (never «done» over a release, a look or an entry;
        // a look that found the Mesa its own cleared retenido: it is set again below; review of lot 4, point 4)
        for (;;) {
          if (parado) { retenido = false; return { error: 'parada' }; }   // asleep (another tab of this iPhone): never asks nor claims
          if (soltando) { await soltando.catch(() => null); continue; }
          if (mirandoP) { await mirandoP.catch(() => null); continue; }
          if (cediendo || entrando || forzando) { await R.esperar(250); continue; }
          break;
        }
        retenido = true; perdidaCon = 0;
        if (conTurno) { try { const p = E.tomada && E.tomada(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* */ } return { hecho: true }; }   // its own: the Mesa unlocked (after «Subir encima», for instance)
        const t0 = R.ahora();
        for (;;) {
          let r;
          try { r = await llamar('mesa_turno_pedir', { dispositivo: D, app: APP }); }
          catch (e) { retenido = false; return { error: sinSesionE(e) ? 'sin_sesion' : 'sin_conexion' }; }
          if (!r || r.ok !== true) { retenido = false; await abrirRechazo(r); return { error: (r && r.error && r.error.codigo) || 'sin respuesta' }; }
          if (masNueva(r.version_minima, APP)) { retenido = false; await vieja(); return { error: 'app' }; }
          const dentro = async (t, o) => { const x = await entrar(t, o); if (!x.hecho) retenido = false; return x; };
          if (r.tuyo) { if (parado) { retenido = false; return { error: 'parada' }; } return await dentro(r.turno, 0); }
          if (r.libre) {
            if (parado) { retenido = false; return { error: 'parada' }; }   // asleep meanwhile: never claims
            let c;
            try { c = await llamar('mesa_turno_reclamar', { dispositivo: D, visto: r.turno, app: APP, forzar: false }); }
            catch (e) { retenido = false; return { error: 'sin_conexion' }; }
            if (c && c.ok) { await A.ponerMeta({ turno: c.turno }); return await dentro(c.turno, c.orden || 0); }
            if (c && c.error && c.error.codigo === 'turno') continue;   // another came first: keep asking
            retenido = false; await abrirRechazo(c); return { error: (c && c.error && c.error.codigo) || 'sin respuesta' };
          }
          st.tiene = r.tiene || null; avisar();
          if (R.ahora() - t0 >= TIEMPOS.espera || (callado(r.tiene) && !op.esperar)) {
            const t = r.tiene || {}; retenido = false;
            return { espera: { dispositivo: t.dispositivo || null, desde: t.desde || null, latido: t.latido || null, latido_hace: t.latido_hace == null ? null : t.latido_hace, cola: t.cola || 0, turno: r.turno } };
          }
          await R.esperar(TIEMPOS.pedirCada);
          if (parado) { retenido = false; return { error: 'parada' }; }
        }
      } finally { tomando = false; trasIrse(); }   // gone to the background while taking it: once the face lets it go
    }
    // going to the background: with the Mesa, up and let go; while taking it, as soon as it is taken
    function pedirIrse() { if (conTurno && !entrando && !forzando) return soltar(); if (tomando || forzando || entrando) irse = true; return Promise.resolve({ hecho: true }); }
    // soltar(): what is in the journal goes up (no calm) and the Mesa is let go; the operation in flight writes first (R7).
    // Without network it waits with the Mesa (nothing aside, lesson 152): the pulse tries again.
    // op.auto (the pulse): it stops if the face takes it again meanwhile (retenido), and never clears that
    function soltar(op = {}) {
      const auto = !!op.auto;
      if (parado) return Promise.resolve({ error: 'parada' });   // a sleeping core never lets go a Mesa another tab took (review 2, point 7)
      if (!conTurno) {   // lost meanwhile with something written (in the journal or set aside): not «done» (review of lot 4, point 8)
        if (!auto) retenido = false;
        const p = perdidaCon; if (!auto) perdidaCon = 0;
        return A.contarDiario().then(n => (n || p ? { error: 'perdida', cola: n || p } : { hecho: true }), () => ({ hecho: true }));
      }
      if (soltando) return soltando;
      soltando = (async () => {
        if (!auto) retenido = false;
        const otraVez = () => auto && retenido;
        if (enBuzon) { try { await conTope(enBuzon, 15000); } catch (e) { /* lo que quede sigue esperando en el servidor */ } }   // D-847
        const perdidaSi = async () => { const c = await A.contarDiario().catch(() => 0), p = perdidaCon; if (!auto) perdidaCon = 0; return c || p ? { error: 'perdida', cola: c || p } : { hecho: true }; };   // lost meanwhile: what it wrote is in the journal or aside
        if (!conTurno) return perdidaSi();   // la perdió mientras acababa esa ronda
        if (E.antesDeSoltar) { try { await E.antesDeSoltar(); } catch (e) { /* */ } }
        if (otraVez()) return { cancelado: true };
        const subirCola = async corta => {   // the journal up; null once empty, or what to answer
          let antes = -1;
          for (let vuelta = 0; conTurno && !parado; vuelta++) {
            const r = await subir({ todo: true });
            if (r.parar && !r.sinRed) return { error: 'perdida' };
            const n = await A.contarDiario(); if (!n) return null;
            if (r.sinRed || r.esperando) return { error: r.sinRed ? 'sin_conexion' : 'esperando', cola: n };
            if (n === antes) { await apartarDiario('cede'); return null; }
            antes = n;
            if (!corta && otraVez()) return { cancelado: true };
          }
          return null;
        };
        let x = await subirCola(false); if (x) return x;
        if (!conTurno) return perdidaSi();
        if (otraVez()) return { cancelado: true };
        // the last step (review 2, point 2): the phone's Mesa locked first, the face's write in flight waited and the journal
        // counted again — a write that slipped in after the upload goes up before the turn is let go, never aside. From here it
        // isn't cancelled: the face that takes it again waits for this release (or unlocks it, if it stops before letting go)
        if (MOVIL && E.congelar) {
          try { await E.congelar(); } catch (e) { /* */ }
          if (E.antesDeSoltar) { try { await E.antesDeSoltar(); } catch (e) { /* */ } }
          if (await A.contarDiario()) { x = await subirCola(true); if (x) return x; }
          if (!conTurno) return perdidaSi();
        }
        let r;
        try { r = await llamar('mesa_turno_soltar', { dispositivo: D, turno: st.turno }); }
        catch (e) { return { error: 'sin_conexion' }; }
        if (!(r && (r.ok || (r.error && r.error.codigo === 'turno')))) return { error: (r && r.error && r.error.codigo) || 'sin respuesta' };
        ponerTurno(false); fase('mirando');
        return { hecho: true };
      })().finally(() => { soltando = null; });
      return soltando;
    }

    // ---------- «quedó sin subir» ----------
    const esta = (claves, x) => claves.some(c => c[0] === x.a && String(c[1]) === String(x.k));
    async function subirEncima(claves) {
      if (!conTurno || !st.alDia) return { error: 'sin turno: usa la Mesa aquí antes' };
      const lista = (await A.sinSubir()).filter(x => esta(claves, x));
      if (E.congelar) await E.congelar();   // lo que hay en memoria ya no se guarda encima: se escribe y se recarga
      try {
        for (const x of lista) {
          const [L] = await A.leerVarios([[x.a, x.k]]), con = L && L.conocida;
          await A.reponer(x.a, x.k, x.borrado ? undefined : x.valor);
          const base = Math.max(con ? con.v : 0, x.ultima || 0);   // la última del servidor que se sabe: la siguiente subida la pisa
          await A.confirmar({ versiones: [{ a: x.a, k: x.k, v: base, o: con ? con.o : undefined, b: !!(con && con.b) }], quitar: [] });
        }
        await A.quitarSinSubir(lista.map(x => [x.a, x.k]));
        ultCambio = -Infinity; const r = await subir({ todo: true });
        await contarSinSubir();
        if (!conTurno) return { error: 'perdida' };   // lost meanwhile (another device, the session, the code…): it went aside again (dos aparatos, escenario 5)
        if (r && r.sinRed) return { error: 'sin_conexion', hecho: 0 };   // in the journal: it goes up as soon as the network is back
        if (r && (r.parar || r.esperando)) return { error: 'no_subio', hecho: 0 };
        return { hecho: lista.length };
      } finally { if (E.recargar) E.recargar(); }   // también si algo falla: la Mesa no se queda congelada
    }
    async function descartar(claves) {
      if (!conTurno || !st.alDia) return { error: 'sin turno: usa la Mesa aquí antes' };
      const lista = (await A.sinSubir()).filter(x => esta(claves, x)), escribir = [], quedan = [];
      if (E.congelar) await E.congelar();
      for (const x of lista) {
        const [L] = await A.leerVarios([[x.a, x.k]]);
        if (!L || !L.conocida) { quedan.push(x); continue; }   // nunca subió: arriba no hay nada que dejar; se queda en la lista
        if (L.pendiente) continue;   // cambiado otra vez aquí: lo de aquí se queda y sube
        const aquiLoApartado = x.borrado ? L.valor === undefined : igual(L.valor, x.valor);
        if (!aquiLoApartado) continue;                   // aquí ya está lo del servidor (lo trajo una bajada)
        let r;
        try { r = await llamar('mesa_bajar', { desde: Math.max(0, (L.conocida.o || 1) - 1), limite: 1 }); }
        catch (e) { quedan.push(x); continue; }
        const f = r && r.ok && (r.filas || [])[0];
        if (!f || f.almacen !== x.a || String(f.clave) !== String(x.k)) { quedan.push(x); continue; }   // cambió arriba: se baja al recargar
        escribir.push({ a: f.almacen, k: f.clave, v: f.version, o: f.orden, b: !!f.borrado, valor: f.borrado ? null : unir(L.valor, f.valor) });
      }
      try {
        if (escribir.length) await A.aplicar({ escribir, saltar: [], aparte: [], cursor: st.cursor, epoca: st.epoca });
        await A.quitarSinSubir(lista.filter(x => !quedan.includes(x)).map(x => [x.a, x.k]));
        await contarSinSubir();
        return { hecho: lista.length - quedan.length, quedan: quedan.length };
      } finally { if (E.recargar) E.recargar(); }
    }

    // ---------- avisos de actividad (lote 2): como mucho uno cada minuto ----------
    async function leerActividad() {
      ultActividad = R.ahora();
      await enviarVistos();
      const m = await A.meta(), primera = m.actividad == null;
      let desde = primera ? 0 : m.actividad, hora = null, vdesde = m.vistos == null ? 0 : m.vistos; const nuevos = [], vistos = [];
      for (let i = 0; i < 4; i++) {
        let r;
        const args = conVistos === false ? { desde, limite: 200 } : { desde, limite: 200, vistos: vdesde };
        try { r = await llamar('mesa_actividad', args); }
        catch (e) { if (conVistos !== true && sinFuncionE(e) && args.vistos !== undefined) { conVistos = false; continue; } return; }   // un servidor de antes: otra vez, sin `vistos`
        if (!r || r.ok !== true) { if (r && r.error && r.error.codigo === 'sesion') sesionCerrada(); return; }
        if (Array.isArray(r.vistos)) { conVistos = true; vistos.push(...r.vistos); if (Number.isFinite(+r.vistos_hasta)) vdesde = +r.vistos_hasta; }
        hora = r.hora || hora; nuevos.push(...(r.filas || []).filter(f => esAviso(f) && f.visto !== true)); desde = r.hasta;
        if (!r.mas && !r.vistos_mas) break;
      }
      let l = nuevos;
      if (primera && hora) { const lim = Date.parse(hora) - 7 * 864e5; l = l.filter(f => Date.parse(f.hora) >= lim); }   // la primera vez, solo la última semana (horas del servidor)
      const fuera = new Set(vistos.map(Number));
      l = l.filter(f => !fuera.has(+f.id));
      if (l.length) await A.ponerAvisos(l);
      for (const id of fuera) await A.quitarAviso(id);   // vistos en otro aparato (D-299)
      await A.ponerMeta(conVistos ? { actividad: desde, vistos: vdesde } : { actividad: desde });
      AV = await A.avisos(); avisar();
    }
    // «Visto» (D-299): se quita aquí al momento y sube con lo que esperaba (sin red, en la siguiente lectura). Un servidor de antes
    // no lo guarda: se queda en este aparato, como hasta la 4.48.
    async function enviarVistos() {
      const m = await A.meta(), pend = Array.isArray(m.vistosPend) ? m.vistosPend.filter(x => Number.isFinite(+x) && +x > 0).slice(-500) : [];
      if (!pend.length) return;
      if (conVistos === false) { await A.ponerMeta({ vistosPend: [] }); return; }
      let r;
      try { r = await llamar('mesa_visto', { dispositivo: D, avisos: pend }); }
      catch (e) { if (sinFuncionE(e)) { conVistos = false; await A.ponerMeta({ vistosPend: [] }); } return; }
      if (r && r.error && r.error.codigo === 'sesion') { sesionCerrada(); return; }
      if (r && (r.ok === true || (r.error && r.error.codigo === 'forma'))) { const m2 = await A.meta(); await A.ponerMeta({ vistosPend: (m2.vistosPend || []).filter(x => !pend.includes(x)) }); }
    }
    async function marcarVisto(id) {
      await A.quitarAviso(id);
      const m = await A.meta(); await A.ponerMeta({ vistosPend: [...new Set([...(Array.isArray(m.vistosPend) ? m.vistosPend : []), id])].slice(-500) });
      AV = await A.avisos(); avisar();
      await enviarVistos();
    }
    // Un aparato nuevo (D-298): «Es mío» (esMio) o «No lo reconozco», en el servidor. Con «No lo reconozco», el servidor cierra todas
    // las sesiones, también esta: queda «sin sesión» y la cara lleva a entrar (sin llamar a sesionCerrada: lo pidió ella).
    async function aparato(id, esMio) {
      const f = (await A.avisos()).find(x => +x.id === +id);
      if (!f || f.tipo !== 'dispositivo_nuevo' || !f.dispositivo) return { error: 'sin_aparato' };
      let r;
      try { r = await llamar('mesa_aparato', { dispositivo: D, aparato: f.dispositivo, es_mio: !!esMio }); }
      catch (e) { return { error: sinFuncionE(e) ? 'viejo' : sinSesionE(e) ? 'sin_sesion' : 'sin_conexion' }; }
      if (!r || r.ok !== true) { const c = (r && r.error && r.error.codigo) || 'sin respuesta'; if (c === 'sesion') sesionCerrada(); return { error: c, mensaje: r && r.error && r.error.mensaje }; }
      conVistos = true;
      for (const x of await A.avisos()) if (x.tipo === 'dispositivo_nuevo' && x.dispositivo === f.dispositivo) await A.quitarAviso(x.id);
      AV = await A.avisos(); avisar();
      if (!esMio) { ponerTurno(false); modoLocal = false; fase('sin_sesion'); }
      return { ok: true, sesiones: r.sesiones };
    }

    // ---------- la mudanza (lote 5): subirlo todo y comprobarlo ----------
    const ALMS0 = ['files', 'boards', 'clients', 'bandejas', 'ubicaciones', 'tareas', 'tfotos', 'cobros', 'cfacturas', 'meses', 'entregas', 'acuerdos', 'paquetes', 'estilos', 'enviados', 'campanas', 'avisos'];   // avisos: D-471; entregas: D-290; acuerdos and paquetes: D-305, D-307; estilos and enviados: D-356, D-355; campanas: D-391
    const almacenes = async () => (A.almacenes ? await A.almacenes() : ALMS0);
    // Recorre todos los almacenes (no solo el diario) y sube cada registro que el servidor no tiene con su versión: lo ya subido
    // con esa versión y sin cambiar se salta, así que se puede cortar, retomar y repetir sin duplicar. Las fotos esperan a subir
    // sus archivos (las copias de 2560 px se hacen al vuelo). Mientras corre, la subida del diario espera; lo que cubre sale del
    // diario (por su ficha: lo que cambió entretanto se queda).
    async function subirTodo(op = {}) {
      if (!conTurno || !st.alDia) return { error: 'sin turno: abre la Mesa con la nube antes (y que haya bajado entera)' };
      if (todoEnMarcha) return { error: 'ya está subiendo todo' };
      todoEnMarcha = true;
      try {
        while (subiendo) { try { await subiendo; } catch (e) { /* */ } }
        const p = subirTodoYa(op); subiendo = p;
        return await p;
      } finally { todoEnMarcha = false; subiendo = null; }
    }
    async function subirTodoYa(op) {
      fase('subiendo');
      const t0 = R.ahora(), TROZO = op.trozo || 40, tot = { total: 0, hechos: 0, subidos: 0, saltados: 0, aparte: 0, pendientes: 0 };
      const listas = [];
      for (const a of await almacenes()) { const ks = await A.claves(a); listas.push([a, ks]); tot.total += ks.length; }
      const avisa = () => { tot.segundos = Math.round((R.ahora() - t0) / 1000); try { if (op.progreso) op.progreso({ ...tot }); } catch (e) { /* */ } };
      avisa();
      const enviar = async lote => {   // lote null: el que quedó en vuelo
        for (let vuelta = 0; ; vuelta++) {
          const r = (vuelta || !lote) && enVuelo ? await mandar(enVuelo.lote, enVuelo.resc, enVuelo.args) : lote ? await mandar(lote, false) : { escritos: 0 };
          if (!r.parar) { tot.subidos += r.escritos || 0; tot.aparte += r.aparte || 0; return true; }
          if (!r.sinRed || vuelta >= 6 || parado) return false;
          await R.esperar(TIEMPOS.reintento[Math.min(vuelta, TIEMPOS.reintento.length - 1)]);
          if (!enVuelo) return true;   // la respuesta llegó en otra vuelta
        }
      };
      if (enVuelo && !(await enviar(null))) { avisa(); return { ...tot, cortado: true, sinRed: st.fase === 'sin_conexion' }; }   // el lote que quedó en vuelo de antes, primero
      for (const [a, ks] of listas) {
        for (let i = 0; i < ks.length; i += TROZO) {
          if (parado || !conTurno || (o.mirando && o.mirando())) return { ...tot, cortado: true };   // «mira» meanwhile (o.mirando, the Mesa's): the window with the turn goes on (D-555)
          const trozo = ks.slice(i, i + TROZO), L = await A.leerVarios(trozo.map(k => [a, k])), cand = [], fuera = [];
          trozo.forEach((k, j) => {
            const x = L[j] || {};
            if (x.valor === undefined) { tot.hechos++; return; }   // ya no está (lo quitó una limpieza entretanto)
            if (x.conocida && !x.conocida.b && !x.pendiente) { tot.saltados++; tot.hechos++; return; }   // arriba con esta versión
            if (x.conocida && x.conocida.b && !x.pendiente) { tot.saltados++; tot.hechos++; return; }   // borrado arriba y aquí sin cambiar (apartado, «borrado_arriba»): no se resucita
            cand.push([k, x]);
          });
          const antes = esperandoN;
          const hechos = await Promise.all(cand.map(([k, x]) => cambioDe(a, k, x.valor, x.conocida, x.pendiente ? x.pendiente.v : '', fuera, true)));
          tot.pendientes += esperandoN - antes; esperandoN = antes;
          if (fuera.length) { await A.apartar(fuera); tot.aparte += fuera.length; }
          for (const lote of partir(hechos.filter(Boolean))) if (!(await enviar(lote))) { st.cola = await A.contarDiario(); fase(st.fase === 'sin_conexion' ? 'sin_conexion' : 'guardado'); avisa(); return { ...tot, cortado: true, sinRed: st.fase === 'sin_conexion' }; }
          tot.hechos += cand.length; avisa();
        }
      }
      await contarSinSubir(); st.cola = await A.contarDiario(); fase('guardado'); avisa();
      return { ...tot, cola: st.cola, sinSubir: st.sinSubir };
    }
    // Compara cada registro de aquí con el servidor (todo bajado por páginas, sin escribir nada aquí) y cada referencia con los
    // archivos del almacén (`op.rutas()` → Set de rutas). Solo un resumen: verde si cada registro de aquí está arriba con su
    // versión y su valor, y cada archivo con su ruta. Lo que arriba tiene de más se cuenta sin fallar (las limpiezas de aquí).
    async function comprobar(op = {}) {
      const t0 = R.ahora(), arriba = new Map(), K = (a, k) => a + '\u0001' + k;
      let desde = 0;
      for (;;) {
        let r;
        try { r = await llamar('mesa_bajar', { desde, limite: 500 }); } catch (e) { return { verde: false, error: (e && e.message) || 'sin conexión' }; }
        if (!r || r.ok !== true) return { verde: false, error: (r && r.error && (r.error.mensaje || r.error.codigo)) || 'respuesta sin «ok»' };
        for (const f of r.filas || []) arriba.set(K(f.almacen, f.clave), f);
        desde = r.hasta; if (!r.mas) break;
      }
      let rutas = null;
      if (op.rutas) { try { rutas = await op.rutas(); } catch (e) { return { verde: false, error: 'no se pudo listar el almacén: ' + ((e && e.message) || e) }; } }
      const out = { registros: { aqui: 0, arriba: 0, iguales: 0 }, faltan: 0, distintos: 0, archivos: { referencias: 0, faltan: 0 }, deMas: 0, muestra: { faltan: [], distintos: [], archivos: [], deMas: [] } };
      const muestra = (l, x) => { if (l.length < 10) l.push(x); };
      const vistos = new Set();
      for (const a of await almacenes()) {
        const ks = await A.claves(a);
        for (let i = 0; i < ks.length; i += 200) {
          const trozo = ks.slice(i, i + 200), L = await A.leerVarios(trozo.map(k => [a, k]));
          trozo.forEach((k, j) => {
            const x = L[j] || {}; if (x.valor === undefined) return;
            out.registros.aqui++;
            const f = arriba.get(K(a, k)); vistos.add(K(a, k));
            if (!f || f.borrado) { out.faltan++; muestra(out.muestra.faltan, a + '/' + k); return; }
            if (!igual(x.valor, f.valor)) { out.distintos++; muestra(out.muestra.distintos, a + '/' + k + ' (valor)'); }
            else if (!x.conocida || x.conocida.v !== f.version) { out.distintos++; muestra(out.muestra.distintos, a + '/' + k + ' (versión)'); }
            else out.registros.iguales++;
          });
        }
      }
      for (const [key, f] of arriba) {
        if (f.borrado) continue;
        out.registros.arriba++;
        if (!vistos.has(key)) { out.deMas++; muestra(out.muestra.deMas, f.almacen + '/' + f.clave); }
        for (const ref of refsDe(f.valor, []).concat(sinRuta(f.valor))) {
          out.archivos.referencias++;
          if (!ref.ruta) { out.archivos.faltan++; muestra(out.muestra.archivos, f.almacen + '/' + f.clave + ' (sin ruta)'); }
          else if (rutas && !rutas.has(ref.ruta)) { out.archivos.faltan++; muestra(out.muestra.archivos, ref.ruta); }
        }
      }
      out.cola = await A.contarDiario(); await contarSinSubir(); out.sinSubir = st.sinSubir;
      out.verde = !out.faltan && !out.distintos && !out.archivos.faltan;
      out.segundos = Math.round((R.ahora() - t0) / 1000);
      return out;
    }
    const sinRuta = (v, out = []) => { if (esRef(v)) { if (!v.ruta) out.push({ sha256: v.sha256 }); return out; } if (v && typeof v === 'object') for (const k of Object.keys(v)) sinRuta(v[k], out); return out; };
    // Un registro tal como está arriba (para una huella que no cuadra tras traer la Mesa): {valor, version, orden, borrado} o null
    async function traerFila(a, k) {
      const [L] = await A.leerVarios([[a, k]]), c = L && L.conocida; if (!c || !c.o) return null;
      let r; try { r = await llamar('mesa_bajar', { desde: Math.max(0, c.o - 1), limite: 1 }); } catch (e) { return null; }
      const f = r && r.ok && (r.filas || [])[0];
      return f && f.almacen === a && String(f.clave) === String(k) ? f : null;
    }

    // what the server says now of the Mesa, without asking for it (varias ventanas, lote 5: D-567, its editor before «Usar aquí»)
    async function ver() { try { const r = await llamar('mesa_turno_ver', { dispositivo: D }); return r && r.ok === true ? r : null; } catch (e) { return null; } }
    // «Cancelar» of «no contesta» (the Mac that looks, D-566): back to looking, and the request withdrawn (esquema 9: a server of
    // before doesn't know how, and the one that has it may still cede within the minute the request lives, D-254)
    let cancelado = false;
    async function seguir() {
      if (MOVIL || conTurno) return;
      cancelado = true;
      if (st.fase === 'esperando') fase('pausada');
      if (conEditor) { try { await llamar('mesa_turno_no_pedir', { dispositivo: D }); } catch (e) { /* the request dies on its own in a minute */ } }
    }
    function estado() { return { movil: MOVIL, vistoA, retenido, fase: st.fase, turno: st.turno, cursor: st.cursor, epoca: st.epoca, cola: st.cola, sinSubir: st.sinSubir, tiene: st.tiene, error: st.error, mirarMal: !!st.mirarMal, alDia: st.alDia, avisos: AV.length, esperando: st.esperando || 0, todo: todoEnMarcha, buzon: st.buzon || null }; }
    return {
      abrir, tic, subir, usarAqui, forzar, subirEncima, descartar, estado, subirTodo, comprobar, traerFila, ver, seguir,
      buzon, buzonMirar, mirar, tomar, soltar, pedirIrse, retener: v => { retenido = !!v; if (!v && irseTras) { irseTras = false; if (conTurno) soltar().catch(() => {}); } },   // the phone (D-268); gone to the background while taking it: let go once the face is done
      dormir: () => { parado = true; },   // another tab of this phone took over: nothing more from this one (never releases its Mesa)
      // una foto acabó de subir: lo que la esperaba, en la siguiente vuelta
      sombra: SOM ? () => SOM.informe() : null, _sombra: SOM,   // D-1025
      archivosListos: () => { proximoFotos = Math.min(proximoFotos, ultSubida + 5000); },   // como mucho una pasada adelantada cada 5 s
      cambio: () => { ultCambio = R.ahora(); },
      avisos: async () => { AV = await A.avisos(); return AV; },
      marcarVisto, aparato, conVistos: () => conVistos,
      sinSubir: () => A.sinSubir(),
      leerActividad, enviarVistos,
      conTurno: () => conTurno,
      // la sesión volvió (Kevin entró otra vez): como al volver la red, sin reclamar a mitad
      reintentar: () => { if (!conTurno && (st.fase === 'sin_sesion' || st.fase === 'sin_codigo' || st.fase === 'sin_conexion')) { proximo = 0; reint = 0; if (MOVIL) { fase('mirando'); return; } if (o.mirando && o.mirando()) { modoLocal = false; fase('pausada'); return; } modoLocal = true; } },   // the phone tries again by looking (D-268)
      parar: async () => {
        if (enBuzon) { parado = true; try { await conTope(enBuzon, 15000); } catch (e) { /* */ } parado = false; }
        if (conTurno) { try { await subir({ todo: true }); } catch (e) { /* */ } try { await llamar('mesa_turno_soltar', { dispositivo: D, turno: st.turno }); } catch (e) { /* */ } }
        parado = true; conTurno = false; modoLocal = false; fase('apagada');
      }
    };
  }

  // ================= los originales (D-1063 a D-1068) =================
  // Cada foto que entra deja su entrada en la cola, en la misma transacción que la guarda (mesa.js, txEntra). Esto la lleva a la nube
  // por detrás: una a una, por partes, sin que su registro la espere, y apunta en el servidor dónde quedó. Nada recorre lo que ya había.
  // Como el núcleo: sin DOM, sin IndexedDB y sin la hora del aparato. o: {
  //   almacen: { originales() → [{a, k, t, g?, donde?, sha?, dicho?}], con `mudanza` (su cabecera o null) leída a la vez, ponerOriginal(e, parcial), quitarOriginal(e) },
  //   servidor: { rpc }, partes: lo de partes.js o null si no ha llegado, reloj: { ahora },
  //   original(e) → null (ya no está, o no es un original) | { espera: true } (su registro va primero)
  //     | { blob, sha256, tam, tipo, almacen: 'originales'|'mesa', ruta|null, clientes },
  //   puede(): esta ventana tiene la Mesa · libre(): no hay nada más urgente subiendo · cambia(): algo que enseñar · dice(e, codigo) }
  // La mudanza de las que ya estaban (D-1072 a D-1076) va por la misma cola, con `m` en su entrada y detrás de las nuevas. Pide además:
  //   almacen: { ponerMudanza(parcial) → la cabecera, encolarOriginales([{k, g, p}], cabecera) → la cabecera;
  //     quitarOriginal(e, cuenta) → la cabecera si esa entrada era suya: la cuenta sube en la transacción que la quita },
  //   censo() → [{k, clase: 'original'|'reducida'|'copia'|'apartada'|'porBajar'|'otro', g, p, sha?}], huella(k) → sha256, acaba(estado)
  const SESION_RX = /jwt|jws|unauthori|token|signature|row-level security/i;   // el almacén dice a veces con un 400 que la sesión no vale
  const ORIGINAL = Object.freeze({ tope: 200 * 1048576, espera: 15000, mira: 30000, veces: 6, reintento: Object.freeze([5000, 10000, 20000, 40000, 60000, 300000]) });
  function originales(o) {
    // MEM, por entrada y hasta recargar: n, veces que se dejó para luego; desde, no antes de; parada, por qué se queda aquí; y lo que
    // lleva contado para no repetir sin fin: subidas creadas, enteras que no llegaron, noes al crear, fallos del servidor y lecturas que no
    const A = o.almacen, R = o.reloj, MEM = new Map();
    let lista = [], leida = false, leido = 0, sucia = true, va = null, u = null, corte = false, proximo = 0, malas = 0, sinMesa = false; const RACHA = new Map();   // RACHA: las que el servidor ha rechazado seguidas, sin un «ok» en medio
    let MU = null, empieza = null, uE = null, hito = 0, exitos = 0; const RITMO = [];   // MU: la cabecera de la mudanza; RITMO: los últimos trozos, [bytes, ms]
    const cl = e => e.a + '\u0001' + e.k + '\u0001' + e.t;
    const mem = e => { const c = cl(e); if (!MEM.has(c)) MEM.set(c, { n: 0, desde: 0, parada: '', creadas: 0, enteras: 0, noes: 0, fallos: 0, lee: 0, otra: 0, ex: 0 }); return MEM.get(c); };
    const pausa = n => ORIGINAL.reintento[Math.min(n, ORIGINAL.reintento.length) - 1];
    const parado = e => !!(e.m && MU && MU.parada);            // las de la mudanza, si él la paró: las nuevas siguen
    const sigue = e => !corte && o.puede() && o.libre() && !parado(e);
    const toca = () => { if (o.cambia) o.cambia(); };
    async function leer() {
      sucia = false;
      // las que entran ahora, delante; de las de la mudanza, primero las que solo hay que apuntar
      try { const l = await A.originales(); MU = l.mudanza || null; lista = l.sort((x, y) => (x.m || 0) - (y.m || 0) || (x.m ? (x.g || 0) - (y.g || 0) : 0) || x.t - y.t); leida = true; leido = R.ahora(); } catch (e) { sucia = true; throw e; }
      const vivas = new Set(lista.map(cl)); for (const c of MEM.keys()) if (!vivas.has(c)) MEM.delete(c);
      toca();
    }
    // una cabecera que la lista aún no conoce (la mudanza se pidió mientras esta subía) no se estrena aquí: se leen las dos juntas
    async function fuera(e, cuenta) { const m = await A.quitarOriginal(e, cuenta), c = cl(e); if (m && MU && MU.desde === m.desde) MU = m; else if (m) sucia = true; lista = lista.filter(x => cl(x) !== c); MEM.delete(c); toca(); }
    // otra vez más tarde, sin avisar: esta, o todas (sin red, sin sesión: la siguiente fallaría igual)
    // Una de la mudanza no se deja para luego sin fin, o no acabaría nunca: seis veces mientras otras llegan, o doce, y se cuenta como que no pudo
    const luego = e => {
      const m = mem(e); m.n++; m.desde = R.ahora() + pausa(m.n); if (!e.m) return false;
      if (!m.otra) m.ex = exitos;
      return ++m.otra >= 2 * ORIGINAL.veces || (m.otra >= ORIGINAL.veces && exitos > m.ex) ? queda(e, 'llega') : false;
    };
    const todas = () => { malas++; proximo = R.ahora() + pausa(malas); return false; };
    // el servidor falla con esta (un 5xx): se aparta un rato y pasan las demás. Con tres distintas seguidas es él: esperan todas, y ese
    // intento no les cuenta (con el almacén caído una hora se darían por perdidas), salvo que dure un día entero (300 esperas de 5 min)
    const falla = e => {
      RACHA.set(cl(e), e); if (RACHA.size < 3) return luego(e);
      const tres = [...RACHA.values()]; RACHA.clear(); todas();
      for (const y of tres) { const m = mem(y); m.caidas = (m.caidas || 0) + 1; if (y !== e) { m.n = Math.max(0, m.n - 1); m.otra = Math.max(0, m.otra - 1); m.desde = 0; } }
      return Promise.all(tres.filter(y => y.m && mem(y).caidas >= 300 && !mem(y).parada).map(y => queda(y, 'llega'))).then(() => false);
    };
    const ilegible = e => (++mem(e).lee >= ORIGINAL.veces ? queda(e, 'lee') : luego(e));
    // se queda aquí: se dice una vez, y se vuelve a mirar al recargar
    async function queda(e, codigo) {
      mem(e).parada = codigo; toca();
      if (!e.dicho) { e.dicho = codigo; await A.ponerOriginal(e, { dicho: codigo }); if (o.dice && !e.m) o.dice(e, codigo); }   // las de la mudanza, juntas al acabar
      return false;
    }
    // que está arriba y pesa lo mismo lo dice el servidor al apuntarlo: nunca se da por subido sin su «ok» (contesta los noes con un 200)
    async function apuntar(x) {
      let r; try { r = await o.servidor.rpc('mesa_archivos_apuntar', { archivos: [{ sha256: x.sha256, tam: x.tam, almacen: x.almacen, ruta: x.ruta, clientes: x.clientes || [] }] }); } catch (e) { return e && e.status >= 500 ? 'falla' : 'luego'; }
      if (!r || r.ok !== true || !Array.isArray(r.archivos)) return r && r.error && ['permiso', 'sesion', 'verificacion'].includes(r.error.codigo) ? 'luego' : 'falla';   // la sesión es de todas; lo demás, de esta
      const f = r.archivos.find(y => y && y.sha256 === x.sha256);
      if (f && f.ok === true) { malas = 0; RACHA.clear(); exitos++; return 'ok'; }
      return f && ['no_esta', 'peso', 'forma'].includes(f.codigo) ? f.codigo : 'falla';
    }
    async function trasApuntar(e, r, x) {
      if (r === 'ok') { await fuera(e, x.almacen === 'mesa' ? 'tal' : e.donde ? 'subidos' : 'estaban'); return true; }   // donde: la subió este Mac, aunque se cortara
      return r === 'peso' || r === 'forma' ? queda(e, r) : r === 'luego' ? todas() : r === 'falla' ? falla(e) : luego(e);
    }
    async function subir(e, x) {   // true: los bytes están arriba
      const P = o.partes && o.partes(); if (!P) return todas();
      u = { ruta: x.ruta, tipo: x.tipo, peso: x.tam, blob: x.blob, enviado: 0, donde: e.donde && e.sha === x.sha256 ? e.donde : null };
      uE = e; const m = mem(e); let dudoso = !!u.donde, vueltas = 0, trozos = 0;
      const olvida = async () => { u.donde = null; dudoso = false; delete e.donde; await A.ponerOriginal(e, { donde: null, sha: null }); };
      try {
        for (;;) {
          if (!sigue(e)) return false;
          try {
            if (!u.donde) { if (m.creadas >= ORIGINAL.veces) return queda(e, 'llega'); u.enviado = 0; u.donde = await P.crear(u); m.creadas++; e.donde = u.donde; e.sha = x.sha256; await A.ponerOriginal(e, { donde: u.donde, sha: x.sha256 }); }
            else if (dudoso) { u.enviado = await P.mirar(u); dudoso = false; }
            if (u.enviado >= u.peso) return true;
            if (++trozos % 4 === 0) {                        // borrada o cambiada a mitad: no se sigue subiendo
              let y = x; try { y = await o.original(e); } catch (err) { /* se verá al leer el trozo */ }
              if (!y || (y.sha256 && y.sha256 !== x.sha256)) { P.quitar({ donde: u.donde }); await olvida(); if (y) return luego(e); await fuera(e); return false; }
            }
            let buf; try { buf = await P.trozo(u); } catch (err) { return ilegible(e); }
            if (!sigue(e)) return false;
            const de = u.enviado; u.enviado = await P.mandar(u, buf); marca(u.enviado - de); malas = 0; RACHA.clear(); m.fallos = 0; toca();   // ni `vueltas` ni `creadas`: una que falla siempre más adelante no puede repetirse sin fin
          } catch (err) {
            if (corte || !o.puede() || parado(e)) return false;   // se cortó a propósito: sigue por donde iba al volver
            if (err && err.existe) return true;             // ya estaba, o acabó y su respuesta no llegó: lo dirá el servidor al apuntarla
            if (err && err.grande) return queda(e, 'tope');
            if (err && err.sesion) return todas();
            if (err && err.caducada) { await olvida(); if (++vueltas > 2) return luego(e); continue; }
            if (err && err.dudoso) { dudoso = true; if (++vueltas > 2) { await olvida(); return luego(e); } continue; }   // no se ponen de acuerdo en por dónde va: desde el principio
            if (err && (err.estado === 400 || err.estado === 415)) {
              if (!u.donde && SESION_RX.test(String(err.message))) return todas();   // un permiso o la sesión, dicho con un 400: es de todas
              if (u.donde) { await olvida(); return luego(e); }              // empezada: esa subida no vale, desde el principio
              return ++m.noes >= ORIGINAL.veces ? queda(e, 'forma') : luego(e);   // al crearla: no la admite, dicho seis veces
            }
            if (err && err.estado >= 500) { if (u.donde && ++m.fallos >= 3) { m.fallos = 0; await olvida(); } return falla(e); }
            return err && (err.red || err.fatal) ? todas() : luego(e);     // sin red o sin dónde guardarla; o algo suyo (el servidor la tiene ocupada…)
          }
        }
      } finally { u = null; uE = null; toca(); }
    }
    async function una(e) {
      hito = R.ahora();
      let x; try { x = await o.original(e); } catch (err) { return ilegible(e); }
      if (!sigue(e)) return false;
      if (!x) { await fuera(e); return true; }
      if (x.espera) { const m = mem(e); m.desde = R.ahora() + Math.min(300000, ORIGINAL.espera * ++m.n); return false; }
      if (!x.ruta) return queda(e, 'forma');
      if (x.almacen === 'originales' && x.tam > ORIGINAL.tope) return queda(e, 'tope');
      let r = await apuntar(x);                             // lo primero: puede estar ya arriba (la misma foto dos veces, otro aparato)
      if (r === 'no_esta' && x.si_no) { x = { ...x, ...x.si_no }; if (!x.ruta) return queda(e, 'forma'); r = await apuntar(x); }   // decía que subió tal cual y no está: entera
      if (r !== 'no_esta' || x.almacen !== 'originales') return trasApuntar(e, r, x);
      if (!(await subir(e, x))) return false;
      const r2 = await apuntar(x);
      if (r2 === 'no_esta') {                                // decía que estaba entera y no está: desde el principio, y como mucho tres veces
        if (e.donde) { delete e.donde; await A.ponerOriginal(e, { donde: null, sha: null }); }
        if (++mem(e).enteras >= 3) return queda(e, 'llega');
      }
      return trasApuntar(e, r2, x);
    }
    async function vuelta() {
      if (sucia) await leer();
      for (const e of lista.slice()) {
        if (!sigue(0) || R.ahora() < proximo) return;
        const m = mem(e); if (m.parada || m.desde > R.ahora() || parado(e)) continue;
        if (e.g && !(o.partes && o.partes())) continue;     // sin partes.js no puede subir: ni se pregunta por ella ni le cuenta
        await una(e);
        if (sucia) return;                                  // entró otra foto: se lee la cola otra vez
      }
      if (enMarcha() && !lista.some(e => e.m && !mem(e).parada) && sigue(0) && R.ahora() >= proximo) await acabar();
    }
    const faltan = () => lista.reduce((n, e) => n + ((e.g || e.m) && !mem(e).parada && !parado(e) ? 1 : 0), 0);

    // ---------- la mudanza de las que ya estaban (D-1072 a D-1076) ----------
    const enMarcha = () => !!(MU && !MU.fin && !MU.parada);
    const marca = n => { const t = R.ahora(), dt = t - hito; hito = t; if (n > 0 && dt > 0) { RITMO.push([n, dt]); if (RITMO.length > 60) RITMO.shift(); } };
    // lo que el servidor sabe de esas huellas, de 500 en 500 (admite mil por llamada); un «no» es un error, nunca «no está ninguna»
    async function verArriba(shas) {
      const out = new Map(), l = [...new Set(shas)];
      for (let i = 0; i < l.length; i += 500) {
        const r = await o.servidor.rpc('mesa_archivos_ver', { huellas: l.slice(i, i + 500) });
        if (!r || r.ok !== true || !Array.isArray(r.archivos)) throw new Error((r && r.error && (r.error.mensaje || r.error.codigo)) || 'respuesta sin «ok»');
        for (const f of r.archivos) out.set(f.sha256, f);
      }
      return out;
    }
    const entera = (f, x) => !!f && f.arriba === true && f.tam === x.p;   // apuntada, en su almacén y con el mismo peso
    const sinOriginal = c => { const n = { reducidas: 0, copias: 0, apartadas: 0, porBajar: 0 }, q = { reducida: 'reducidas', copia: 'copias', apartada: 'apartadas', porBajar: 'porBajar' }; for (const x of c) if (q[x.clase]) n[q[x.clase]]++; return n; };
    // Recorre las fotos de aquí, salta las que ya están arriba y deja las demás en la cola. La que estaba a medias sigue, no empieza otra
    function mudar() {
      if (!empieza) empieza = (async () => {
        if (!o.puede()) return { error: 'esta ventana no tiene la Mesa' };
        if (sucia) await leer();
        if (MU && !MU.fin) { if (MU.parada) await seguir(); return { ok: true, seguia: true, ...estado() }; }
        const c = await o.censo(), de = c.filter(x => x.clase === 'original'), filas = await verArriba(de.filter(x => x.sha).map(x => x.sha));
        if (!o.puede()) return { error: 'esta ventana no tiene la Mesa' };
        const n = { tal: 0, estaban: 0 }, van = de.filter(x => { const f = x.sha && filas.get(x.sha); if (!entera(f, x)) return true; n[f.almacen === 'mesa' ? 'tal' : 'estaban']++; return false; });
        await A.encolarOriginales(van.map(x => ({ k: x.k, g: x.g, p: x.p, t: R.ahora() })), { desde: R.ahora(), total: de.length, subidos: 0, peso: 0, ...n, sin: sinOriginal(c), parada: 0, fin: 0 });
        MEM.clear(); RACHA.clear(); RITMO.length = 0; proximo = 0; malas = 0; await leer();   // la cabecera y la cola, a la vez: con una sin la otra parecería acabada
        return { ok: true, encoladas: van.length, ...estado() };
      })().finally(() => { empieza = null; });
      return empieza;
    }
    async function parar() {
      if (!enMarcha()) return false;
      MU = { ...MU, parada: R.ahora() }; if (u && uE && uE.m && o.partes()) o.partes().cortar(u); toca();
      MU = await A.ponerMudanza({ parada: MU.parada }); toca(); return true;
    }
    async function seguir() { if (!MU || MU.fin || !MU.parada) return false; MU = await A.ponerMudanza({ parada: 0 }); proximo = 0; toca(); return true; }
    // Cada original de aquí, mirado arriba: apuntado, en su almacén y con su peso. Solo lee; cada foto de aquí cae en una sola cuenta
    async function comprobar() {
      const c = await o.censo(), de = c.filter(x => x.clase === 'original');
      const out = { fotos: c.length, aqui: de.length, originales: 0, mesa: 0, faltan: 0, sueltas: 0, porque: {}, sin: sinOriginal(c), otros: c.filter(x => x.clase === 'otro').length, muestra: [] };
      const falta = (x, q) => { out.faltan++; out.porque[q] = (out.porque[q] || 0) + 1; if (out.muestra.length < 10) out.muestra.push(x.k + ' (' + q + ')'); };
      for (const x of de) { if (!o.puede()) throw new Error('esta ventana ya no tiene la Mesa'); if (!x.sha) try { x.sha = await o.huella(x.k); } catch (e) { x.sha = null; } }
      const cola = new Map((await A.originales()).map(e => [String(e.k), e]));   // la de ahora, tras el censo: una que acaba de entrar está en ella
      const filas = await verArriba(de.filter(x => x.sha).map(x => x.sha));
      for (const x of de) {
        const f = x.sha && filas.get(x.sha), e = cola.get(String(x.k));
        if (entera(f, x)) out[f.almacen === 'mesa' ? 'mesa' : 'originales']++;
        else { if (!e) out.sueltas++; falta(x, e ? mem(e).parada || e.dicho || 'cola' : !x.sha ? 'lee' : f ? 'peso' : 'no_consta'); }   // sueltas: ni arriba ni en la cola
      }
      return { ...out, verde: out.faltan === 0 };
    }
    async function acabar() {
      let c; try { c = await comprobar(); } catch (e) { todas(); return; }   // sin respuesta no se da por acabada: se vuelve a mirar
      if (!enMarcha()) return;
      MU = await A.ponerMudanza({ fin: R.ahora(), sin: c.sin, cuenta: c }); toca(); if (o.acaba) o.acaba(estado());
    }
    // lo que se enseña. hechos: los que están arriba; otras: se borraron o se cambiaron entretanto (la nueva sube con las nuevas)
    function estado() {
      if (!MU) return null;
      const m = lista.filter(e => e.m), q = m.filter(e => !mem(e).parada), falta = q.reduce((n, e) => n + (e.g ? e.p || 0 : 0), 0) - (u && uE && uE.m ? u.enviado : 0);
      const b = RITMO.reduce((n, x) => n + x[0], 0), ms = RITMO.reduce((n, x) => n + x[1], 0), sube = MU.subidos + MU.estaban + MU.tal;
      return { total: MU.total, hechos: MU.total - m.length, quedan: q.length, fallan: m.length - q.length, subidos: MU.subidos, estaban: MU.estaban, tal: MU.tal, otras: MU.total - m.length - sube, peso: MU.peso, falta: Math.max(0, falta),
        segundos: RITMO.length >= 5 && ms >= 10000 && b ? Math.round(Math.max(0, falta) / b * ms / 1000) : null, parada: MU.parada || 0, desde: MU.desde, fin: MU.fin || 0, sin: MU.sin, cuenta: MU.cuenta || null };
    }
    return {
      // cada segundo, con el pulso de la nube
      tic: () => {
        if (!o.puede()) { sinMesa = true; if (va) { corte = true; if (u && o.partes()) o.partes().cortar(u); } else if (sucia || R.ahora() - leido >= ORIGINAL.mira) return leer().catch(() => {}); return Promise.resolve(); }
        if (sinMesa) { sinMesa = false; sucia = true; }       // mientras no la tuvo, otra ventana pudo meter fotos o subirlas
        if (va) return va;
        if (!sucia && ((!lista.length && !enMarcha()) || R.ahora() < proximo)) return Promise.resolve();
        corte = false;
        va = vuelta().catch(() => { proximo = R.ahora() + ORIGINAL.reintento[0]; }).finally(() => { va = null; });
        return va;
      },
      entra: () => { sucia = true; },                       // una foto nueva dejó su entrada
      ya: () => { proximo = 0; malas = 0; for (const m of MEM.values()) { m.desde = 0; m.n = 0; } },   // volvió la red, o subió un registro
      cortar: () => { corte = true; if (u && o.partes()) o.partes().cortar(u); },
      faltan, mudar, parar, seguir, comprobar, mudanza: estado,
      info: () => ({ leida, faltan: faltan(), esperan: lista.filter(e => !mem(e).parada).length, quedan: lista.filter(e => mem(e).parada).map(e => ({ a: e.a, k: e.k, codigo: mem(e).parada })), subiendo: u ? { enviado: u.enviado, peso: u.peso } : null, va: !!va }),
      quieta: async () => { while (va) await va; }
    };
  }

  // ================= traer un original (varios-aparatos · lote 11, D-1092) =================
  // Un aparato que de una foto solo tiene su copia de 2560 px pide el original cuando le hace falta (programar, descargar, ampliar,
  // aplicar un diseño): pregunta dónde está de verdad, lo baja (a trozos si no cabe en uno), comprueba que es él por su peso y su huella, y
  // lo presta. Nunca se guarda: el mismo vale para todos mientras alguien lo tenga cogido, o dos minutos, y después se suelta. Sin DOM.
  // Una red que no corta pero no da nada (`mudo`) se repite una vez como mucho: cada intento ya ha esperado lo suyo (PRESTA.pregunta, PRESTA.calla).
  // o: { reloj: {ahora, esperar}, servidor: {rpc}, pide({almacen, ruta, desde, hasta, entero, llega(bytes)}) → {estado, blob}, huella(blob) → sha256, puede() → '' | por qué no, trozo?() }
  const PRESTA = Object.freeze({ trozo: 8 * 1048576, reintento: Object.freeze([1000, 3000]), aLaVez: 2, guarda: 120000, tope: 160 * 1048576, sinRed: 10000, pregunta: 10000, calla: 20000 });
  // por qué no llega, para ponerlo detrás de dos puntos
  const NO_TRAE = Object.freeze({ red: 'sin conexión', falta: 'aún no está en la nube, sigue en el aparato donde entró la foto', huella: 'lo que ha llegado de la nube no es ese original', cortado: 'llega cortado de la nube',
    sesion: 'la sesión no vale, entra otra vez en la Mesa', servidor: 'la nube no contesta', mira: 'esta ventana solo mira', apagada: 'este navegador no está conectado a la nube', aqui: 'este navegador no ha podido con él' });
  function prestar(o) {
    const R = o.reloj, VAN = new Map(), TIENE = new Map(), ESPERA = []; let van = 0, sinRed = -Infinity, bajados = 0;
    const no = (codigo, mas) => Object.assign(new Error(NO_TRAE[codigo]), { codigo, original: true }, mas || {});
    const deError = e => (e && e.original ? e.codigo : e && (e.codigo === 'sesion' || e.status === 401 || e.status === 403) ? 'sesion' : e && e.status >= 400 ? 'servidor' : 'red');
    // repetirlo arregla un corte, no un «no está». Sin red desde hace nada, una sola vez: diez fotos no esperan diez veces
    async function insiste(fn) {
      for (let i = 0; ; i++) {
        let c, mudo = false; const t0 = R.ahora();   // desde que empieza: una red muda tarda en rendirse
        try { const r = await fn(); sinRed = -Infinity; return r; } catch (e) { c = deError(e); mudo = !!(e && e.mudo); }
        const fija = c === 'falta' || c === 'huella', veces = c === 'red' && t0 - sinRed < PRESTA.sinRed ? 0 : c === 'sesion' || mudo ? 1 : PRESTA.reintento.length;
        if (fija || i >= veces) { if (c === 'red') sinRed = R.ahora(); throw no(c); }
        await R.esperar(PRESTA.reintento[i]);
      }
    }
    // dónde está, según el servidor: un «no» es un error, nunca «no está»
    async function donde(ref) {
      const r = await Promise.race([o.servidor.rpc('mesa_archivos_ver', { huellas: [ref.sha256] }), R.esperar(PRESTA.pregunta).then(() => { throw Object.assign(new Error('sin respuesta'), { mudo: true }); })]);
      if (!r || r.ok !== true || !Array.isArray(r.archivos)) { const c = (r && r.error) || {}; throw no(c.http === 401 || c.http === 403 || c.codigo === 'sesion' ? 'sesion' : 'servidor'); }
      const f = r.archivos.find(x => x && x.sha256 === ref.sha256);
      if (!f || f.arriba !== true) throw no('falta');
      if (f.tam !== ref.tam || !['originales', 'mesa'].includes(f.almacen) || !/^(?:[a-z]+\/)?[0-9a-f]{64}\.[a-z0-9]{2,5}$/.test(String(f.ruta))) throw no('huella');
      return f;
    }
    async function trozo(f, desde, hasta, tam, llega) {
      const r = await o.pide({ almacen: f.almacen, ruta: f.ruta, desde, hasta, entero: !desde && hasta === tam, llega }), n = (r && r.estado) || 0;
      if (n === 200 || n === 206) {
        const b = n === 200 && r.blob.size === tam && hasta - desde !== tam ? r.blob.slice(desde, hasta) : r.blob;   // no hizo caso del trozo y lo mandó entero
        if (b.size !== hasta - desde) throw no('cortado');
        return b;
      }
      throw n === 404 ? no('falta') : n === 416 ? no('huella') : Object.assign(new Error('error ' + n), { status: n });
    }
    async function baja(ref, oyen) {
      if (van >= PRESTA.aLaVez) await new Promise(r => ESPERA.push(r)); else van++;
      try {
        const f = await insiste(() => donde(ref)), paso = (o.trozo && o.trozo()) || PRESTA.trozo, l = []; let va = 0;
        const di = n => { const x = n >= ref.tam ? 1 : Math.min(0.99, Math.round(100 * n / ref.tam) / 100); if (x === va) return; va = x; for (const g of oyen) { try { g(x); } catch (e) { /* quien mira no lo para */ } } };   // de uno en uno por ciento
        for (let d = 0; d < ref.tam; d += paso) {
          const h = Math.min(ref.tam, d + paso); l.push(await insiste(() => trozo(f, d, h, ref.tam, n => di(d + n)))); di(h);
        }
        const b = new Blob(l, { type: ref.tipo || '' });
        if (b.size !== ref.tam || (await o.huella(b)) !== ref.sha256) throw no('huella');
        bajados++; return b;
      } finally { const s = ESPERA.shift(); if (s) s(); else van--; }
    }
    // lo prestado: fuerte, dos minutos y hasta un tope; después, solo si alguien lo tiene todavía
    function suelta() {
      let n = 0; const t = R.ahora();
      [...TIENE.values()].filter(x => x.b).sort((x, y) => y.t - x.t).forEach((x, i) => { n += x.b.size; if (t - x.t >= PRESTA.guarda || (i && n > PRESTA.tope)) x.b = null; });
      for (const [k, x] of TIENE) if (!x.b && !(x.debil && x.debil.deref())) TIENE.delete(k);
    }
    function presta(sha, b) {
      const x = TIENE.get(sha) || {}; x.b = b; x.t = R.ahora(); if (!x.debil && typeof WeakRef === 'function') x.debil = new WeakRef(b);
      TIENE.set(sha, x); suelta(); R.esperar(PRESTA.guarda + 50).then(suelta); return b;
    }
    // ref: la del original ({sha256, tam, tipo}); avanza(0 a 1), con cada trozo
    async function original(ref, avanza) {
      if (!ref || !/^[0-9a-f]{64}$/.test(String(ref.sha256)) || !(ref.tam > 0)) throw no('falta');
      const x = TIENE.get(ref.sha256), ya = x && (x.b || (x.debil && x.debil.deref())); if (ya) return presta(ref.sha256, ya);
      const por = o.puede(); if (por) throw no(por);
      let v = VAN.get(ref.sha256);
      if (!v) {
        v = { oyen: new Set() }; VAN.set(ref.sha256, v);
        v.p = baja(ref, v.oyen).then(b => presta(ref.sha256, b)).finally(() => VAN.delete(ref.sha256));
      }
      if (avanza) v.oyen.add(avanza);
      return v.p;
    }
    return { original, suelta: () => { TIENE.clear(); }, red: () => { sinRed = -Infinity; }, info: () => ({ van: VAN.size, prestados: [...TIENE.values()].filter(x => x.b).length, bajados }) };
  }

  G.NubeNucleo = { version: VERSION, crear, serializar, unir, igual, esRef, esBlob, esAviso, refsDe, TOPES, TIEMPOS, originales, ORIGINAL, prestar, PRESTA, NO_TRAE };
  if (!G.MESA || !G.document) return;
  // ================= el pegamento (la Mesa) =================
  const M = G.MESA, X = () => M._in, D = G.document;
  // the Mesa on the iPhone (movil.html, <html data-movil>, D-268): it looks, takes the Mesa to write and lets it go; no shell
  const MOVIL_G = !!(D.documentElement && D.documentElement.hasAttribute('data-movil'));
  if (M.nube && M.nube._off) { try { M.nube._off(); } catch (e) { /* una versión anterior ya no está */ } }
  const lsG = k => { try { return G.localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const lsS = (k, v) => { try { if (v == null) G.localStorage.removeItem(k); else G.localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ACTIVA = 'mesa-nube', DISP_K = 'mesa-nube-dispositivo', TRAER = 'mesa-nube-traer', VERIF = 'mesa-nube-verificar';
  const OFF = [], on = (t, ty, f, o) => { t.addEventListener(ty, f, o); OFF.push(() => t.removeEventListener(ty, f, o)); };

  // ---------- este navegador: un dispositivo ----------
  // Un id por perfil de navegador (localStorage, por origen), legible: «mac-claude-9f86d0818…» → «Mac · app Claude (9f86)».
  const SO = { mac: 'Mac', win: 'Windows', ios: 'iPhone o iPad', iphone: 'iPhone', android: 'Android', linux: 'Linux', eq: 'Ordenador' };
  const NAV = { claude: 'app Claude', chrome: 'Chrome', safari: 'Safari', firefox: 'Firefox', edge: 'Edge', nav: 'navegador', inicio: 'pantalla de inicio' };
  // the iPhone's own (D-268): «iPhone · pantalla de inicio» opened from its icon, «iPhone · Safari» in Safari (each keeps its own data)
  const deInicio = () => { try { return G.navigator.standalone === true || !!(G.matchMedia && G.matchMedia('(display-mode: standalone)').matches); } catch (e) { return false; } };
  function dispositivo() {
    let d = lsG(DISP_K);
    if (!/^[A-Za-z0-9_-]{8,64}$/.test(d)) {
      const ua = (G.navigator && G.navigator.userAgent) || '';
      const iph = /iPhone|iPod/.test(ua) || (MOVIL_G && !/iPad|Macintosh|Windows|Android|Linux/.test(ua));
      const so = iph ? 'iphone' : /iPad/.test(ua) ? 'ios' : /Mac/.test(ua) ? 'mac' : /Windows/.test(ua) ? 'win' : /Android/.test(ua) ? 'android' : /Linux/.test(ua) ? 'linux' : 'eq';
      const nav = iph ? (deInicio() ? 'inicio' : 'safari') : /Claude\//.test(ua) ? 'claude' : /Edg\//.test(ua) ? 'edge' : /Firefox\//.test(ua) ? 'firefox' : /Chrome\//.test(ua) ? 'chrome' : /Safari\//.test(ua) ? 'safari' : 'nav';
      d = `${so}-${nav}-${hex(G.crypto.getRandomValues(new Uint8Array(8)))}`; lsS(DISP_K, d);
    }
    return d;
  }
  let DISP_ = null; const DISP0 = () => DISP_ || (DISP_ = dispositivo());
  function nombreDe(id) {
    const otro = MOVIL_G ? 'otro aparato' : 'otro ordenador';   // the phone never says «ordenador» by hand (D-268)
    if (!id) return otro;
    const yo = lsG(DISP_K) || DISP_;
    const m = /^([a-z]+)-([a-z]+)-([0-9a-f]{4})/.exec(String(id));
    if (id === yo) return m && (m[1] === 'mac' || m[1] === 'iphone') ? `Este ${SO[m[1]]} · ${NAV[m[2]] || m[2]}` : `Este ${MOVIL_G ? 'aparato' : 'ordenador'}${m ? ' · ' + (NAV[m[2]] || m[2]) : ''}`;
    return m ? `${SO[m[1]] || (MOVIL_G ? 'Aparato' : 'Ordenador')} · ${NAV[m[2]] || m[2]} (${m[3]})` : `${otro} (${String(id).slice(0, 8)})`;
  }
  // Un aparato por su id (D-298): «Safari · Mac»; este, «Safari · este Mac». Su trozo de id va solo al título (dos iguales).
  function aparatoDe(id) {
    const m = /^([a-z]+)-([a-z]+)-([0-9a-f]{4})/.exec(String(id || '')), yo = lsG(DISP_K) || DISP_;
    if (!m) return { txt: nombreDe(id), corto: String(id || '').slice(0, 8), movil: false };
    const nav = NAV[m[2]] || m[2], so = SO[m[1]] || (MOVIL_G ? 'Aparato' : 'Ordenador');
    return { txt: `${nav.charAt(0).toUpperCase() + nav.slice(1)} · ${id === yo ? 'este ' + so : so}`, corto: m[3], movil: m[1] === 'iphone' || m[1] === 'ios' || m[1] === 'android' };
  }
  // «hoy a las 10:12», «ayer a las 10:12», «el 19 nov a las 10:12» (hora de Madrid)
  const cuandoLargo = iso => { try { const d = X().localDay(iso), h = X().localTime(iso), hoy = X().hoy(), ayer = X().localDay(new Date(Date.parse(hoy + 'T12:00:00Z') - 864e5).toISOString()); return `${d === hoy ? 'hoy' : d === ayer ? 'ayer' : 'el ' + X().fmtDate(d, true)} a las ${h}`; } catch (e) { return ''; } };
  const aparatoLargo = f => [aparatoDe(f.dispositivo).txt, cuandoLargo(f.hora)].filter(Boolean).join(' · ');
  const cuando = iso => { try { const d = X().localDay(iso), h = X().localTime(iso); return (d === X().hoy() ? '' : X().fmtDate(d) + ' ') + (h || ''); } catch (e) { return ''; } };
  const cuandoCorto = iso => { try { const d = X().localDay(iso), h = X().localTime(iso); return d === X().hoy() ? esc(h) : `${esc(X().fmtDate(d, true))}<br>${esc(h)}`; } catch (e) { return ''; } };
  // «desde las 10:02» hoy; «desde el mié, 18 nov a las 23:17» otro día (hora de Madrid)
  const desde = iso => { try { const d = X().localDay(iso), h = X().localTime(iso); return d === X().hoy() ? `desde las ${h}` : `desde el ${X().fmtDate(d)}${h ? ' a las ' + h : ''}`; } catch (e) { return ''; } };

  // ---------- encendida o apagada ----------
  // Apagada salvo que Claude la active en este navegador (MESA.nube.activar, con el OK de Kevin): en la Mesa publicada contra el
  // proyecto real; en una copia de este Mac (127.0.0.1), contra el de `mesa-web-proyecto`, nunca el real (como web.js).
  const sb = () => (X().supa ? X().supa() : null);
  const encendida = () => lsG(ACTIVA) === '1' && !!sb();
  X().NUBE.activa = encendida();
  let N = null, ESTADO = { fase: 'apagada' }, pulso = 0, AVS = [], OR = null;   // OR: la cola de los originales (D-1063), solo en el Mac
  // the phone's effects (D-268): its pause is its lock (M._in.movil.turno), nothing reloads (what came down is read again), and the
  // face hears each state; the write in flight goes first (the core's queue)
  const CARA = new Set();
  const aCara = (t, d) => { for (const f of CARA) { try { f(t, d); } catch (e) { /* a face that fails doesn't stop the cloud */ } } };
  const efectosMovil = base => ({ ...base,
    pausar: async info => { X().movil.turno(false); if (info && info.motivo === 'vieja') { const f = X().movil.alVersion; if (f) f(); } aCara('pausa', info || {}); },
    congelar: async () => { X().movil.turno(false); },
    recargar: () => { X().movil.releer().then(() => aCara('releido', {}), () => {}); },
    tomada: async () => { X().movil.turno(true); aCara('tomada', {}); },
    soltada: async () => { X().movil.turno(false); aCara('soltada', {}); },
    releido: async n => { await X().movil.releer(); aCara('releido', { n }); },
    antesDeSoltar: () => X().movil.esperar(),
    avance: (h, t) => { try { if (base.avance) base.avance(h, t); } catch (e) { /* la entrada */ } aCara('bajando', { h, t }); },   // lo que baja, también al monograma de la cara (D-271, punto 10)
    estado: e => { ESTADO = e; aCara('estado', e); if ((e.avisos || 0) !== AVS.length && N) N.avisos().then(l => { AVS = l; aCara('avisos', { n: l.length }); }, () => {}); } });   // no desk chip nor its code dialog: the face draws both
  // the editor's changes not applied, said in the beat (lot 5, D-567: the device that asks for the Mesa asks Kevin first)
  const edAqui = () => !!(X().xfer && X().xfer.edPendiente && X().xfer.edPendiente());
  // reloading after taking the Mesa (D-254): the window that looked opens again where it was (lot 5, D-566)
  const recarga = () => { if (X() && X().recargar) X().recargar(); else G.location.reload(); };   // the Mesa's own, said first (D-821)
  const alVolver = f => { const F = X() && X().finanzas; if (F && F.alVolver) F.alVolver(f); else f(); };   // with Finanzas in front, when the Mesa is back: what is being written there would be lost (D-821)
  const recargar = () => alVolver(() => { try { if (X().vvGuardarVista) X().vvGuardarVista(); } catch (e) { /* */ } try { recarga(); } catch (e) { /* */ } });
  // what Finanzas asks for (D-847): the core applies it, one more operation; at the end of a round its avisos and, on the phone, the screen
  const efBuzon = { buzon: p => X().movil.buzon(p), delante: () => D.visibilityState === 'visible',
    buzonFin: async () => { await X().movil.buzonFin(); if (MOVIL_G) { await X().movil.releer(); aCara('releido', {}); } } };
  function nucleo() {
    if (N) return N;
    const c = sb();
    N = G.NubeNucleo.crear({
      servidor: { rpc: (fn, args) => c.rpc(fn, args) },
      almacen: X().nubeAlmacen,
      reloj: { ahora: () => Date.now(), esperar: ms => new Promise(r => setTimeout(r, ms)) },
      dispositivo: DISP0(), app: M.version, archivo: archivoHook, ceder: () => new Promise(r => setTimeout(r, 0)), movil: MOVIL_G, mirando: () => !!X().mira,   // D-555
      cambios: MOVIL_G ? null : G.NubeCambios,   // the shadow (D-1024): the Mac only
      efectos: (MOVIL_G ? efectosMovil : x => x)({ pausar, congelar: () => X().pausaNube(null), recargar, ...(MOVIL_G ? {} : { editor: edAqui }), estado: e => { const antes = ESTADO && ESTADO.fase; ESTADO = e; pintar(); if (e.fase === 'sin_codigo' && antes !== 'sin_codigo' && M.entrada) M.entrada.pedirCodigo(); },   // solo al pasar a «falta el código» («Más tarde» se respeta)
        ...efBuzon,
        avance: (h, t) => { if (M.entrada && M.entrada.avance) M.entrada.avance(h, t); },
        sesionCerrada: () => { if (M.entrada && M.entrada.sesionCerrada) M.entrada.sesionCerrada(); } })   // D-298
    });
    X().NUBE.alApuntar = () => N.cambio();
    OR = nuevaCola();
    // the avisos (D-471, D-472, D-474): the list up (with the turn), what Zernio said and this iPhone's subscription, by RPC
    const avR = async (fn, args) => { try { const r = await c.rpc(fn, { dispositivo: DISP0(), app: M.version, ...args }); return r && typeof r === 'object' ? r : { ok: false, error: { codigo: 'respuesta' } }; } catch (e) { return { ok: false, error: { codigo: 'red', mensaje: String((e && e.message) || e) } }; } };
    X().NUBE.avisosPoner = L => { const t = N.estado().turno; return t == null ? Promise.resolve({ ok: false, error: { codigo: 'turno' } }) : avR('mesa_avisos_poner', { turno: t, lista: L, huella: L.huella }); };
    X().NUBE.zernioEventos = desde => avR('mesa_zernio_eventos', { desde: +desde || 0 });
    X().NUBE.avisosAparato = o => avR('mesa_avisos_aparato', { endpoint: o.endpoint, p256dh: o.p256dh || null, auth: o.auth || null, quitar: !!o.quitar });
    X().NUBE.avisosClave = () => avR('mesa_avisos_clave', {});
    X().NUBE.avisosProbar = endpoint => avR('mesa_avisos_probar', { endpoint });
    return N;
  }
  function arrancarPulso() {
    clearInterval(pulso);
    pulso = setInterval(() => { if (N && (!X().locked || MOVIL_G)) N.tic().catch(() => { /* lo dice su estado */ }); ticOriginales(); }, 1000);   // the phone is «locked» while it looks: its pulse goes on (D-268)
  }
  // M.boot lo llama antes de leer nada (mesa.js, nubeAbrir): primero bajar, después dibujar
  // the phone (D-268): open looking; then look at once (the face already drew what it has), every 10 s with the screen in front (D-271),
  // on coming back and with the network back; going away with the Mesa, let it go. Never traerResto nor verificarOriginales: each
  // thing comes down when it is seen, and the phone never keeps an original to check.
  const MIRAR_MS = 10000;   // a change from the desk shows up on the phone without leaving the app (D-271, point 5); never in the background
  let mirarT = 0, DORMIDA = false, OYENDO = false;
  const mirarYa = () => { if (N && !DORMIDA && D.visibilityState === 'visible') N.mirar().then(r => { if (r && r.traido) lsS(TRAER, null); return N.buzonMirar(r); }).catch(() => { /* its state says it */ }); };   // and what Finanzas left (D-848)
  const soltarYa = () => { if (N && !DORMIDA) N.pedirIrse().catch(() => { /* the next time */ }); };
  async function abrirMovil(traer) {
    const r = await nucleo().abrir({ traer });
    if (r.modo === 'vacia') {
      lsS(ACTIVA, null); lsS(TRAER, null); X().NUBE.activa = false; X().NUBE.alApuntar = null; N = null; ESTADO = { fase: 'apagada' };
      X().toast('Tu Mesa aún no está en el servidor: se sube desde el escritorio.', { error: true });
      return { modo: 'local', motivo: 'vacia' };
    }
    if (traer && r.traido) lsS(TRAER, null);
    if (r.modo === 'vieja') { const f = X().movil.alVersion; if (f) f(); }
    arrancarPulso();
    clearInterval(mirarT); mirarT = setInterval(mirarYa, MIRAR_MS);
    if (!OYENDO) { OYENDO = true; on(D, 'visibilitychange', () => { if (D.visibilityState === 'visible') mirarYa(); else soltarYa(); }); on(G, 'pageshow', mirarYa); on(G, 'online', mirarYa); on(G, 'pagehide', soltarYa); }
    if (!r.traido && r.modo === 'mirando') setTimeout(mirarYa, 0);
    AVS = await nucleo().avisos().catch(() => []);
    return r;
  }
  async function abrir(op = {}) {
    const traer = lsG(TRAER) === '1';
    if (MOVIL_G) return abrirMovil(traer);
    const r = await nucleo().abrir({ traer: traer && !op.mirar, mirar: !!op.mirar });
    if (r.modo === 'vacia') {   // arriba no hay Mesa todavía: este navegador se queda como estaba, apagado (nada subió ni se apartó)
      lsS(ACTIVA, null); lsS(TRAER, null); X().NUBE.activa = false; X().NUBE.alApuntar = null; N = null; ESTADO = { fase: 'apagada' };
      trasArmazon(() => X().toast('Tu Mesa aún no está en el servidor: se sube desde el ordenador principal. Este navegador sigue como estaba.', { error: true }));
      return { modo: 'local', motivo: 'vacia' };
    }
    if (traer && (r.modo === 'turno' || r.traido)) { lsS(TRAER, null); lsS(VERIF, '1'); }   // traída (también en pausa: otro ordenador la tiene, D-262)
    if (traer && r.modo === 'local') {   // traer tu Mesa necesita conexión: no se deja escribir sobre una Mesa a medio traer
      X().pausaNube(capa('Tu Mesa aún no ha llegado', '<p>Para traerla hace falta conexión. Recarga cuando vuelva: lo de este navegador sigue apartado y sin tocar.</p>', '<button type="button" class="btn" data-nube="recargar">Recargar</button>'));
      arrancarPulso(); return r;
    }
    if (r.modo === 'pausada') await Promise.race([nucleo().mirar().then(trasMirarMac, () => null), dormir(8000)]);   // looks (lot 5, D-565): what changed comes down before drawing (mesa.js, nubeMira)
    else if (r.modo === 'vieja') pausar({ motivo: 'vieja' });
    arrancarPulso(); mirarMacEmpezar();
    AVS = await nucleo().avisos().catch(() => []);   // el núcleo y la página cuentan los mismos
    if (r.modo === 'turno') setTimeout(() => { traerResto().catch(() => {}); if (lsG(VERIF) === '1') verificarOriginales().catch(() => {}); }, 1500);
    return r;
  }
  // the Mac that looks through the cloud (lot 5, D-565): the window with the tab's lock comes down every 10 s in front, on coming back
  // and with the network back (never in the background, never while asking for the Mesa); mesa.js paints what came down
  let mirarMacT = 0, USANDO = false;
  function trasMirarMac(r) {
    if (r && r.traido) lsS(TRAER, null);   // brought whole by a look (its first coming down had stopped): done (review 2 of lot 5, A)
    if (!r || r.error || r.ocupado || !X().nubeQuien) return r;
    const va = r.pide && r.pide.dispositivo && !r.pide.tuyo ? r.pide.dispositivo : '';   // free, and someone asked: it's on its way to them (just ceded; dos-aparatos, step 5)
    X().nubeQuien(r.tuyo ? '' : (r.tiene && r.tiene.dispositivo) ? nombreDe(r.tiene.dispositivo) : va ? nombreDe(va) : '');
    return r;
  }
  function mirarMac(pedida) {   // pedida: a window of this browser in front asked for it (mesa.js, «vv-baja»): also with this one behind
    if (MOVIL_G || !N || USANDO || (D.visibilityState !== 'visible' && !pedida) || !(X().bajaAqui && X().bajaAqui())) return Promise.resolve(null);
    return N.mirar().then(trasMirarMac, () => null);
  }
  function mirarMacEmpezar() {
    if (MOVIL_G || mirarMacT) return;
    mirarMacT = setInterval(mirarMac, MIRAR_MS);
    on(D, 'visibilitychange', () => { if (D.visibilityState === 'visible') mirarMac(); }); on(G, 'pageshow', () => mirarMac()); on(G, 'online', () => mirarMac());
  }
  function trasArmazon(f) { const t0 = Date.now(), t = setInterval(() => { if (X().shellReady() || Date.now() - t0 > 30000) { clearInterval(t); try { f(); } catch (e) { /* */ } } }, 100); }


  // ================= lote 4: las fotos (D-259) =================
  // Subir: un registro sube cuando sus archivos ya están en el almacén privado `mesa` (archivoHook, que el núcleo llama por
  // cada Blob al serializar). La foto de un registro de `files` de más de 2560 px sube como copia de trabajo (hecha en el worker,
  // nunca guardada aquí); lo demás, tal cual. La cola sale del diario: lo que no subió vuelve a pedirse en la siguiente vuelta.
  // Bajar (en otro aparato): la miniatura al verse, la foto al pedirla (getBlob), lo pequeño (sesiones, tareas, PDF) por detrás.
  const FOTOS_V = '1.1', LARGO = 2560, MAX_ARCHIVO = 25 * 1048576, PAR_SUBIR = 3, PAR_BAJAR = 4;
  const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'image/heif': 'heif', 'application/pdf': 'pdf' };
  const errA = (m, codigo) => Object.assign(new Error(m), { codigo });
  let ALM_TEST = null; const AL = () => ALM_TEST || sb();   // el almacén de archivos (la batería pone uno de mentira: nunca la red)
  const dormir = ms => new Promise(r => setTimeout(r, ms));
  const mb = n => (Math.round(n / 1e5) / 10).toLocaleString('es-ES');
  // ---- el worker (si no se puede, lo mismo en el hilo principal) ----
  let WK = null, wkN = 0; const WKP = new Map();
  function wk() {
    if (WK !== null) return WK;
    try {
      WK = new Worker('nube-fotos.js?v=' + FOTOS_V);
      WK.onmessage = e => { const p = WKP.get(e.data && e.data.id); if (!p) return; WKP.delete(e.data.id); if (e.data.error) p.rej(new Error(e.data.error)); else p.res(e.data); };
      WK.onerror = () => { WKP.forEach(p => p.rej(new Error('el worker de las fotos falló'))); WKP.clear(); try { WK.terminate(); } catch (e) { /* */ } WK = false; };
    } catch (e) { WK = false; }
    return WK;
  }
  async function enHilo(m) {   // lo mismo que nube-fotos.js, sin worker
    const huella = async b => hex(await G.crypto.subtle.digest('SHA-256', await b.arrayBuffer()));
    if (m.op === 'huella') return { sha256: await huella(m.blob) };
    const bmp = await G.createImageBitmap(m.blob, { imageOrientation: 'from-image' });
    const cw = Math.max(1, Math.round(bmp.width * Math.min(1, LARGO / Math.max(bmp.width, bmp.height)))), ch = Math.max(1, Math.round(bmp.height * cw / bmp.width));
    const alfa = /^image\/(png|webp)$/.test(m.blob.type || ''), t = alfa ? 'image/webp' : 'image/jpeg';   // con transparencia, en WebP (o PNG): sin fondo blanco
    const c = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(cw, ch) : Object.assign(D.createElement('canvas'), { width: cw, height: ch }), x = c.getContext('2d');
    if (!alfa) { x.fillStyle = '#fff'; x.fillRect(0, 0, cw, ch); } x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, cw, ch); bmp.close();
    const out = c.convertToBlob ? await c.convertToBlob({ type: t, quality: 0.9 }) : await new Promise(r => c.toBlob(r, t, 0.9));
    return { copia: out, w: cw, h: ch, sha256: await huella(out) };
  }
  // como mucho 2 a la vez en el worker (cada una lee entera una foto de hasta 30 MB): la mudanza pide 40 huellas de golpe
  let wkVan = 0; const WKQ = [];
  const wkTurno = prisa => (wkVan < 2 ? (wkVan++, Promise.resolve()) : new Promise(r => (prisa ? WKQ.unshift(r) : WKQ.push(r))));
  const wkSuelta = () => { const f = WKQ.shift(); if (f) f(); else wkVan--; };
  async function trabajo(m, prisa) {
    await wkTurno(prisa);
    try {
      const w = wk(); if (!w) return await enHilo(m);
      return await new Promise((res, rej) => { const id = ++wkN; WKP.set(id, { res, rej }); w.postMessage({ ...m, id }); }).catch(e => (WK === false ? enHilo(m) : Promise.reject(e)));
    } finally { wkSuelta(); }
  }
  // ---- el registro de lo que ya está arriba (almacén `nube`: 'h' huellas de aquí, 's' originales subidos) ----
  const HU = new Map(), SUBIDOS = new Map(), HP = new Map(), FALLOS = new Map(); let REG = null;
  const registro = () => REG || (REG = X().nubeAlmacen.registro().then(r => { r.h.forEach(([[a, k, ruta], x]) => HU.set(a + '\u0001' + k + '\u0001' + ruta, x)); r.s.forEach(([sha, x]) => SUBIDOS.set(sha, x)); }, e => { REG = null; throw e; }));
  async function huellaLocal(a, k, ruta, b) {
    const c = a + '\u0001' + k + '\u0001' + ruta, x = HU.get(c), fecha = typeof b.lastModified === 'number' ? b.lastModified : null;
    if (x && x.tam === b.size && x.tipo === (b.type || '') && x.fecha === fecha) return x.sha256;
    const ck = c + '\u0001' + b.size + '\u0001' + (b.type || '') + '\u0001' + fecha;
    if (!HP.has(ck)) HP.set(ck, (async () => {
      const { sha256 } = await trabajo({ op: 'huella', blob: b }), y = { tam: b.size, tipo: b.type || '', fecha, sha256 };
      HU.set(c, y); await X().nubeAlmacen.ponerHuella(a, k, ruta, y).catch(() => { /* la próxima vez se rehace */ });
      return sha256;
    })().finally(() => HP.delete(ck)));
    return HP.get(ck);
  }
  const necesitaCopia = (a, k, ruta, b, v) => a === 'files' && ruta === 'el valor.blob' && !!v && !v.design && !v.logo && !/^past:/.test(String(k))
    && /^image\//.test(b.type || '') && (Math.max(+v.w || 0, +v.h || 0) > LARGO || b.size > 24e6);
  // ---- la cola de subida ----
  const COLA = new Map(); let activos = 0;
  const FOTOS = { subidas: 0, bajadas: 0, error: '' };
  const fotosEnCola = () => { let n = 0; for (const j of COLA.values()) if (j.foto) n++; return n; };
  function encolar(sha, a, b, copia, v, foto) {
    const ck = sha + (copia ? '|c' : ''); let j = COLA.get(ck); if (j) return j;
    j = { sha, ck, a, blob: b, copia, foto, w: v && +v.w, h: v && +v.h }; j.promesa = new Promise((res, rej) => { j.res = res; j.rej = rej; }); j.promesa.catch(() => { /* lo mira quien espera */ });
    COLA.set(ck, j); correr(); pintar(); return j;
  }
  function correr() { for (const j of COLA.values()) { if (activos >= PAR_SUBIR) break; if (j.va) continue; j.va = true; activos++; subirUno(j).finally(() => { activos--; COLA.delete(j.ck); correr(); pintar(); }); } }
  async function subirArchivo(ruta, cuerpo, tipo) {
    for (let i = 0; ; i++) {
      try { await AL().subir('mesa', ruta, cuerpo, tipo); return; }
      catch (e) {
        const red = !e.status || e.status >= 500 || e.status === 408 || e.status === 429 || e.status === 401 || e.status === 403 || e.codigo === 'sesion' || e.codigo === 'red' || /jwt|unauthori|token|signature|row-level security/i.test(String(e.message || ''));   // la sesión o los permisos: se reintenta; nunca se aparta la foto por eso
        if (!red) throw errA(`el almacén no lo admite (${e.status}${e.message ? ': ' + String(e.message).slice(0, 120) : ''})`, 'archivo');
        if (i >= 4) throw errA(e.message || 'sin conexión', 'red');
        await dormir([2000, 5000, 10000, 20000][i]);
      }
    }
  }
  async function subirUno(j) {
    try {
      let cuerpo = j.blob, tipo = j.blob.type || '', sha = j.sha, trab = null;
      if (j.copia) {
        try { const r = await trabajo({ op: 'copia', blob: j.blob, w: j.w, h: j.h }); cuerpo = r.copia; tipo = r.copia.type || 'image/jpeg'; sha = r.sha256; trab = { sha256: sha, tam: cuerpo.size, tipo, w: r.w, h: r.h }; }
        catch (e) { if (!(EXT[tipo] && j.blob.size <= MAX_ARCHIVO)) throw errA('no se puede leer para hacer su copia de 2560 px', 'archivo'); }   // sin poder decodificarla (p. ej. HEIC), tal cual si cabe
      }
      if (!EXT[tipo]) throw errA(`un archivo ${tipo || 'sin tipo'} no se puede subir`, 'archivo');
      if (cuerpo.size > MAX_ARCHIVO) throw errA(`pesa ${mb(cuerpo.size)} MB; el tope de un archivo es 25 MB`, 'archivo');
      const ruta = `${j.a}/${sha}.${EXT[tipo]}`;
      await subirArchivo(ruta, cuerpo, tipo);
      const x = { ruta, ...(trab ? { trabajo: trab } : {}) };
      SUBIDOS.set(j.sha, x); await X().nubeAlmacen.ponerSubido(j.sha, x).catch(() => { /* se vuelve a ver al subir */ });
      FOTOS.subidas++; FOTOS.error = ''; j.res({ sha256: j.sha, ...x });
      if (N && N.archivosListos) N.archivosListos();
      if (OR) OR.ya();   // su original ya puede ir (o apuntarse, si subió tal cual)
    } catch (e) {
      if (e.codigo === 'archivo') FALLOS.set(j.ck, e); else FOTOS.error = e.message || 'sin conexión';
      j.rej(e.codigo ? e : errA(e.message || String(e), 'red'));
    }
  }
  // El núcleo, por cada Blob de un registro que sube: {sha256, ruta, trabajo?} si sus bytes ya están arriba; si no, a la cola
  // y null (o, con esperar, cuando suban). Un archivo que el almacén no admite lanza «archivo» (el registro va aparte).
  async function archivoHook(a, k, ruta, b, { esperar, valor } = {}) {
    await registro();
    const sha = await huellaLocal(a, k, ruta, b);
    const s0 = SUBIDOS.get(sha); if (s0) return { sha256: sha, ...s0 };
    const cp = necesitaCopia(a, k, ruta, b, valor), ck = sha + (cp ? '|c' : '');
    if (FALLOS.has(ck)) throw FALLOS.get(ck);
    const j = encolar(sha, a, b, cp, valor, (a === 'files' && ruta === 'el valor.blob' && !(valor && (valor.design || valor.logo))) || (a === 'tfotos' && ruta === 'el valor.blob'));
    return esperar ? j.promesa : null;
  }
  // ---- los originales (D-1063 a D-1068): cada foto que entra sube también entera, al almacén `originales`, por partes y por detrás ----
  const EXT_ORIGINAL = ['jpg', 'png', 'webp'];   // lo que admite el almacén
  // la entrada en la cola de una foto que entra, o null si no es un original de aquí: un diseño, un logo, una ya reducida, una copia
  function entradaOriginal(a, k, v) {
    const b = v && v.blob;
    if (a !== 'files' || !(b instanceof Blob) || v.design || v.logo || v.reduced || v.copia || /^past:/.test(String(k)) || !/^image\//.test(b.type || '')) return null;
    return { t: Date.now(), ...(necesitaCopia(a, k, 'el valor.blob', b, v) ? { g: 1 } : {}) };   // g: va entera; la que sube tal cual solo se apunta
  }
  X().NUBE.original = (a, k, v) => (X().NUBE.activa && !MOVIL_G ? entradaOriginal(a, k, v) : null);
  X().NUBE.alEntrar = () => { if (OR) OR.entra(); };
  const clientesDe = (k, v) => { const c = v.de || (/^(?:perfil|kit)-(.+)-[0-9a-z]+$/.exec(String(k)) || [])[1]; return typeof c === 'string' && c && c.length <= 80 ? [c] : []; };
  const CON_FOTO = new Set();   // las que tienen su foto arriba: solo de esas se dice
  async function originalDe({ a, k }) {
    await registro();
    const v = await X().idbGet(a, k); if (!entradaOriginal(a, k, v)) return null;   // borrada, o ya no es un original
    const b = v.blob, sha = await huellaLocal(a, k, 'el valor.blob', b), s = SUBIDOS.get(sha);
    if (s) CON_FOTO.add(k); else CON_FOTO.delete(k);
    // su foto va primero: la que sube tal cual, para apuntarla; la grande, mientras su copia esté por subir (si no se pudo hacer, su original sube igual)
    const ext = EXT[b.type], grande = necesitaCopia(a, k, 'el valor.blob', b, v), entero = { almacen: 'originales', ruta: EXT_ORIGINAL.includes(ext) ? `${sha}.${ext}` : null };
    if (!s && (!grande || !FALLOS.has(sha + '|c')) && await X().nubeAlmacen.enDiario(a, k)) return { espera: true };
    const x = { blob: b, sha256: sha, tam: b.size, tipo: b.type, clientes: clientesDe(k, v) };
    if (s ? !s.trabajo : !grande && ext) return { ...x, almacen: 'mesa', ruta: s ? s.ruta : `${a}/${sha}.${ext}`, si_no: entero };   // sin nada por subir y sin constar aquí: se mira donde tendría que estar y, si no está, va entera (D-1074)
    return { ...x, ...entero };
  }
  let PARTES_O = null;
  const partesO = () => PARTES_O || (G.MesaPartes ? (PARTES_O = G.MesaPartes.crear({ almacen: 'originales', que: 'los originales', token: () => (ALM_TEST ? Promise.resolve('de-prueba') : sb().token()),
    proyecto: () => (ALM_TEST ? ALM_TEST.proyecto || null : sb() && X().proyectoWeb ? X().proyectoWeb() : null), trozo: () => (ALM_TEST && ALM_TEST.trozo) || 0,
    red: (url, op) => (ALM_TEST ? (ALM_TEST.red ? ALM_TEST.red(url, op) : Promise.reject(new Error('sin red: una prueba'))) : G.fetch(url, op)) })) : null);   // la batería, nunca la red
  const nMil = n => n.toLocaleString('es-ES', { useGrouping: 'always' });   // «1.468», también con cuatro cifras
  const nOrig = n => `${nMil(n)} ${n === 1 ? 'original' : 'originales'}`;
  const QUEDA = { tope: 'pesa más de lo que admite la nube', forma: 'su tipo de archivo no lo admite la nube', peso: 'en la nube hay otro con su nombre y otro peso', llega: 'la nube no termina de guardarlo', lee: 'no se puede leer su archivo' };
  const nuevaCola = () => (MOVIL_G ? null : G.NubeNucleo.originales({
    almacen: X().nubeAlmacen, reloj: { ahora: () => Date.now() }, servidor: { rpc: (fn, args) => (N_RPC || sb()).rpc(fn, args) }, partes: partesO, original: originalDe,
    // solo la ventana que tiene la Mesa y con la nube en marcha (D-555); ceder la Mesa no espera a un original: se corta y sigue al volver
    puede: () => !!N && X().NUBE.activa && N.conTurno() && !X().locked && !X().mira && !X().NUBE.pausa && (ESTADO.fase === 'guardado' || ESTADO.fase === 'subiendo'),
    libre: () => !COLA.size && !TODO,   // las fotos del trabajo, delante
    cambia: () => pintar(),
    dice: (e, codigo) => { const x = M.files && M.files[e.k]; X().toast(`El original de ${x && x.name ? `«${x.name}»` : 'una foto'} se queda solo en este Mac: ${QUEDA[codigo]}.${CON_FOTO.has(e.k) ? ' La foto está en la nube.' : ''}`, { ms: 9000 }); },
    censo: censoOriginales, huella: async k => { const v = await X().idbGet('files', k); return huellaLocal('files', k, 'el valor.blob', v.blob); },
    acaba: m => X().toast(`${resumenMudanza(m)}${noAparecen(m)}${m.fallan ? ` ${nOrig(m.fallan)} ${m.fallan === 1 ? 'se queda' : 'se quedan'} solo en este Mac: mira «Nube».` : ''}`, { ms: 12000 })
  }));
  let N_RPC = null, FASE_O = '';
  function ticOriginales() {
    if (!OR) return;
    if (ESTADO.fase !== FASE_O) { if (FASE_O && FASE_O !== 'subiendo' && FASE_O !== 'guardado') OR.ya(); FASE_O = ESTADO.fase; }   // volvió la red o la sesión: sin esperar más
    OR.tic();
  }
  // La mudanza de los que ya estaban aquí (D-1072 a D-1076): `MESA.nube.mudarOriginales()`. Nada de la Mesa la empieza: solo quien la escribe.
  // Una vez empezada sigue sola, también tras recargar, hasta acabar o hasta «Parar».
  // Cada registro de `files`, en una sola clase: con su original aquí; o sin él (entró reducida, solo la copia de trabajo, apartada por no
  // cuadrar su huella, o arriba tal cual y sin bajar); o no es una foto suya (un diseño, un logo, la tira del mes anterior)
  async function censoOriginales() {
    await registro();
    const ap = new Set((await X().nubeAlmacen.sinSubir()).filter(x => x.a === 'files' && x.motivo === 'huella').map(x => String(x.k)));
    return X().nubeAlmacen.fotosDe((k, v) => {
      const b = v && v.blob, e = entradaOriginal('files', k, v);
      if (e) { const h = HU.get('files\u0001' + k + '\u0001el valor.blob'), vale = h && h.tam === b.size && h.tipo === (b.type || '') && h.fecha === (typeof b.lastModified === 'number' ? b.lastModified : null); return { clase: 'original', g: e.g || 0, p: b.size, sha: vale ? h.sha256 : null }; }
      if (!v || v.design || v.logo || /^past:/.test(String(k))) return { clase: 'otro' };
      const ref = X().esRefNube(b);
      return { clase: ap.has(String(k)) ? 'apartada' : v.reduced ? 'reducida' : v.copia || (ref && b.trabajo) ? 'copia' : ref ? 'porBajar' : 'otro' };
    });
  }
  const puedeMudar = () => (MOVIL_G ? 'solo en el Mac' : !X().NUBE.activa || !N || !OR ? 'la nube no está encendida en este navegador' : X().mira || !N.conTurno() ? 'esta ventana solo mira: lo hace la ventana con el turno' : '');
  async function mudarOriginales() {
    const no = puedeMudar(); if (no) return { error: no };
    try { return await OR.mudar(); } catch (e) { return { error: (e && e.message) || String(e) }; }
  }
  // «3.204,5 MB» no dice nada: GB con una cifra desde 1 GB
  const pesoDe = n => (n >= 1e9 ? `${(n / 1e9).toLocaleString('es-ES', { maximumFractionDigits: 1 })} GB` : `${Math.max(1, Math.round(n / 1e6)).toLocaleString('es-ES')} MB`);
  // cuánto queda, en redondo; nada si aún no se ha medido
  function quedaTiempo(s) {
    if (s == null) return '';
    const m = s / 60; if (m < 1) return 'queda menos de 1 min';
    if (m < 55) { const n = m < 10 ? Math.ceil(m) : Math.round(m / 5) * 5; return n === 1 ? 'queda 1 min' : `quedan unos ${n} min`; }
    const h = Math.round(m / 30) / 2; return h <= 1 ? 'queda 1 h' : h === 1.5 ? 'queda 1 h y media' : `quedan unas ${Math.round(h)} h`;
  }
  // la línea de estado: cuántos van de cuántos y, si cabe, cuánto queda. null si no hay mudanza en marcha
  function lineaMudanza(m) {
    if (!m || m.fin) return null;
    if (!m.quedan) return m.parada ? null : 'Comprobando los originales';
    const van = `${nMil(m.hechos)} de ${nMil(m.total)}`; const corta = X().anchura && X().anchura.util() <= 1100;   // ahí la línea mide 200 px
    if (m.parada) return corta ? `En pausa: ${van}` : `Originales en pausa: ${van}`;
    const t = corta ? '' : quedaTiempo(m.segundos); return `Originales: ${van}${t ? ' · ' + t : ''}`;
  }
  // los que la comprobación no encontró arriba ni estaban en la cola: los de la cola ya se dicen aparte, y pueden subir después
  const sueltasDe = m => (m.cuenta && m.cuenta.sueltas) || 0;
  const noAparecen = m => { const n = sueltasDe(m); return n ? ` Al comprobarlo, ${nMil(n)} no ${n === 1 ? 'aparece' : 'aparecen'} arriba.` : ''; };
  function resumenMudanza(m) {
    const ya = m.estaban + m.tal; if (!m.subidos && !ya) return m.fallan ? 'Ningún original ha podido subir.' : 'No había originales que subir.';
    return `${m.fallan || sueltasDe(m) ? 'De tus originales, ' : 'Tus originales están en la nube: '}${[m.subidos ? `${nMil(m.subidos)} ${m.subidos === 1 ? 'subió' : 'subieron'} ahora` : '', ya ? `${nMil(ya)} ya ${ya === 1 ? 'estaba' : 'estaban'}` : ''].filter(Boolean).join(' y ')}.`;
  }
  // ---- bajar ----
  let bajando = 0; const ESPERAN = [], BAJ = new Map();
  const turnoBajar = prisa => (bajando < PAR_BAJAR ? (bajando++, Promise.resolve()) : new Promise(r => (prisa ? ESPERAN.unshift(r) : ESPERAN.push(r))));   // la foto que se abre pasa delante de las miniaturas
  const soltarBajar = () => { const f = ESPERAN.shift(); if (f) f(); else bajando--; };
  function bajarArchivo(ref, prisa) {
    if (!ref || !ref.ruta || !AL() || !X().NUBE.activa) return Promise.reject(new Error('esta foto aún no ha llegado a este ordenador'));
    if (BAJ.has(ref.ruta)) return BAJ.get(ref.ruta);
    const p = (async () => {
      await turnoBajar(prisa);
      try {
        let b = null;
        for (let i = 0; ; i++) {
          try { b = await AL().archivo('mesa', ref.ruta); break; }
          catch (e) { if (i >= 2 || (e.status && e.status < 500 && e.status !== 408 && e.status !== 429)) throw new Error(e.status === 0 || !e.status ? 'sin conexión: esta foto aún no ha llegado' : 'no se pudo bajar (' + e.status + ')'); await dormir(1500 * (i + 1)); }
        }
        const t = ref.trabajo ? ref.trabajo.tipo : ref.tipo, esperado = ref.trabajo ? ref.trabajo.sha256 : ref.sha256;
        const out = !ref.trabajo && ref.nombre ? new File([b], ref.nombre, { type: t, lastModified: +ref.fecha || 0 }) : b.type === t ? b : new Blob([b], { type: t });
        if ((await trabajo({ op: 'huella', blob: out }, prisa)).sha256 !== esperado) throw new Error('lo que llegó no coincide con su huella');
        FOTOS.bajadas++; return out;
      } finally { soltarBajar(); }
    })();
    BAJ.set(ref.ruta, p); p.then(() => BAJ.delete(ref.ruta), () => BAJ.delete(ref.ruta));
    return p;
  }
  const MINIS = new Map();
  // the photos coming down on the phone, counted for its monogram (D-271, point 10): one event per change, never on the desk
  const BAJAN = { pend: 0, hechas: 0 };
  const avisarBajan = () => { try { D.dispatchEvent(new CustomEvent('mesa-bajan-fotos', { detail: { pend: BAJAN.pend, hechas: BAJAN.hechas } })); } catch (e) { /* */ } if (!BAJAN.pend) BAJAN.hechas = 0; };
  const contarBajada = async p => { if (!MOVIL_G) return p; BAJAN.pend++; avisarBajan(); try { return await p; } finally { BAJAN.pend--; BAJAN.hechas++; avisarBajan(); } };
  function pedirMini(id) {   // true: a new ask began (D-457: the open month pauses its own asks)
    if (!X().NUBE.activa || MINIS.has(id)) return false;
    MINIS.set(id, (async () => {
      const rec = await X().idbGet('files', id); const ref = rec && rec.thumb;
      if (!X().esRefNube(ref) || !ref.ruta) return;
      const b = await contarBajada(bajarArchivo(ref)), n = await X().nubeAlmacen.ponerArchivo('files', id, 'el valor.thumb', ref.sha256, b, null);
      if (n) X().fotoLlego(id, (await X().idbGet('files', id)) || n);   // releído: un Blob en disco, no el de la red en memoria
    })().catch(() => { /* se vuelve a pedir la próxima vez que se vea */ }).finally(() => MINIS.delete(id)));
    return true;
  }
  // A thumbnail that is here but can't be read any more (WebKit, D-1213): it comes down again and takes its place. It is asked when its
  // <img> is left grey: at most 3 times each, and none if it isn't up there (the grey stays, as always)
  const REPON = new Map();
  function reponerMini(id) {
    if (!X().NUBE.activa || MINIS.has(id) || (REPON.get(id) || 0) >= 3) return false;
    REPON.set(id, (REPON.get(id) || 0) + 1);
    MINIS.set(id, (async () => {
      const rec = await X().idbGet('files', id), t = rec && rec.thumb, falta = X().esRefNube(t); if (!falta && !(t instanceof Blob)) return;
      if (!falta && await t.arrayBuffer().then(x => x.byteLength === t.size, () => false)) { if (MOVIL_G) X().fotoLlego(id, { ...rec, blob: undefined }); return; }   // what is stored can be read: on the phone, the one in memory was the old one
      const ref = falta ? t : await X().nubeAlmacen.refDe('files', id, 'el valor.thumb', t, rec, true); if (!ref || !ref.ruta) return;
      const b = await contarBajada(bajarArchivo(ref)); if (!falta && b.size !== t.size) return;   // another photo's
      const n = await X().nubeAlmacen.ponerArchivo('files', id, 'el valor.thumb', ref.sha256, b, null, falta ? null : t);
      if (n) X().fotoLlego(id, (await X().idbGet('files', id)) || n);
    })().catch(() => { /* the next time it is left grey */ }).finally(() => MINIS.delete(id)));
    return true;
  }
  // the photo of a task or a session on the phone (D-271, point 1): it comes down when it is seen, one at a time (never all at once,
  // never traerResto, D-268): the 1.600 px photo (`blob`; the 160 px `mini` is not enough at 3×, and sesiones.js wants the `blob`).
  // What is already here is given as it is; the same photo asked twice is one download. Without the cloud or on a failure: null.
  const RUTA_FOTO = { tareas: /^el valor\.fotos\[\d+\]\.blob$/, tfotos: /^el valor\.blob$/ };   // the core's paths (refsCon)
  const FOTOS_ARCH = new Map(); let unaFoto = Promise.resolve();
  const enRutaV = (v, ruta) => { let x = v; for (const p of String(ruta).replace(/^el valor/, '').match(/[^.[\]]+/g) || []) { if (x == null || typeof x !== 'object') return undefined; x = x[/^\d+$/.test(p) && Array.isArray(x) ? +p : p]; } return x; };
  function archivoFoto(a, k, ruta) {
    if (!RUTA_FOTO[a] || !RUTA_FOTO[a].test(String(ruta))) return Promise.resolve(null);
    const c = a + '\u0001' + k + '\u0001' + ruta;
    if (FOTOS_ARCH.has(c)) return FOTOS_ARCH.get(c);
    const p = (async () => {
      const r = enRutaV(await X().idbGet(a, k).catch(() => null), ruta);
      if (r instanceof Blob) return r;
      if (!X().esRefNube(r) || !r.ruta || !X().NUBE.activa) return null;
      const antes = unaFoto; let suelta = () => {}; unaFoto = new Promise(res => { suelta = res; });   // one at a time
      try {
        const b = await contarBajada((async () => { await antes; return bajarArchivo(r); })());   // counted from the queue: the monogram sees all that waits
        if (!(await X().nubeAlmacen.ponerArchivo(a, k, ruta, r.sha256, b, null))) return null;   // the record changed meanwhile
        const r2 = enRutaV(await X().idbGet(a, k), ruta);   // read again: a Blob on disk, not the one from the network
        if (r2 instanceof Blob) {   // it is already up: when its record goes up again (a task marked done), it goes as its reference, never uploaded again
          await registro().catch(() => null);
          const y = { tam: r2.size, tipo: r2.type || '', fecha: typeof r2.lastModified === 'number' ? r2.lastModified : null, sha256: r.sha256 };
          HU.set(c, y); SUBIDOS.set(r.sha256, { ruta: r.ruta });
          await X().nubeAlmacen.ponerHuella(a, k, ruta, y).catch(() => null); await X().nubeAlmacen.ponerSubido(r.sha256, { ruta: r.ruta }).catch(() => null);
        }
        try { D.dispatchEvent(new CustomEvent('mesa-archivo-llego', { detail: { a, k, ruta } })); } catch (e) { /* */ }
        return r2 instanceof Blob ? r2 : null;
      } finally { suelta(); }
    })().catch(() => null);
    FOTOS_ARCH.set(c, p); p.then(() => FOTOS_ARCH.delete(c));
    return p;
  }
  // un Blob de aquí que es el original de esa huella (la misma foto bajo otro id, p. ej. llevada a otro post en el otro ordenador)
  async function originalAqui(sha, tam, tipo) {
    await registro();
    for (const [c, x] of HU) {
      if (x.sha256 !== sha || x.tam !== tam || (x.tipo || '') !== (tipo || '')) continue;
      const [a, k, ruta] = c.split('\u0001'); if (a !== 'files' || ruta !== 'el valor.blob') continue;
      const r = await X().idbGet('files', k).catch(() => null);
      if (r && r.blob instanceof Blob && !r.copia && r.blob.size === tam) return r.blob;
    }
    return null;
  }
  const FOTOS_EN = new Map();
  function traerFoto(id) {
    if (FOTOS_EN.has(id)) return FOTOS_EN.get(id);
    const p = (async () => {
      const rec = await X().idbGet('files', id), ref = rec && rec.blob;
      if (!X().esRefNube(ref)) return rec && rec.blob;
      const o = await originalAqui(ref.sha256, ref.tam, ref.tipo);
      if (o) { const n = await X().nubeAlmacen.ponerArchivo('files', id, 'el valor.blob', ref.sha256, o, null); const r2 = n ? (await X().idbGet('files', id)) || n : null; if (r2) { X().fotoLlego(id, r2); return r2.blob; } }
      const b = await bajarArchivo(ref, true), n = await X().nubeAlmacen.ponerArchivo('files', id, 'el valor.blob', ref.sha256, b, ref.trabajo ? { w: ref.trabajo.w, h: ref.trabajo.h } : null);
      const r2 = n ? (await X().idbGet('files', id)) || n : null;   // releído: un Blob en disco, no el de la red en memoria
      if (r2) X().fotoLlego(id, r2);
      if (r2 && X().esRefNube(r2.thumb)) pedirMini(id);   // its thumbnail could no longer be read: it comes down again (D-1213)
      return r2 ? r2.blob : b;
    })();
    FOTOS_EN.set(id, p); p.then(() => FOTOS_EN.delete(id), () => FOTOS_EN.delete(id));
    return p;
  }
  // lo pequeño (fotos de sesiones y de tareas, PDF de facturas), por detrás al abrir: hay pocos y sus módulos los leen enteros
  let RESTO = null;
  function traerResto() {
    if (X().mira) return Promise.resolve(0);   // only the window with the turn talks to the cloud (D-555)
    if (RESTO) return RESTO;
    RESTO = (async () => {
      let n = 0;
      for (const a of ['tfotos', 'tareas', 'cfacturas', 'files']) {
        if (X().mira) break;   // the window went to look meanwhile: the one with the turn brings the rest (D-555)
        let l = await X().nubeAlmacen.refsPendientes(a, a === 'files' ? 'past:' : null).catch(() => []);   // de las fotos, solo las miniaturas del mes anterior
        if (a === 'files') l = l.filter(([k]) => /^past:/.test(String(k)));   // de las fotos, solo las miniaturas del mes anterior (las demás, al verse)
        await Promise.all(l.map(async ([k, ruta, ref]) => { try { if (X().mira) return; const b = await bajarArchivo(ref); if (X().mira) return; const r = await X().nubeAlmacen.ponerArchivo(a, k, ruta, ref.sha256, b, null); if (r) { n++; if (a === 'files' && X().pastLlego) X().pastLlego(String(k).slice(5), await X().idbGet('files', k)); } } catch (e) { /* la próxima vez */ } }));
      }
      if (n) { try { D.dispatchEvent(new CustomEvent('mesa-tareas')); D.dispatchEvent(new CustomEvent('mesa-nube-fotos')); const b = new BroadcastChannel('mesa-personal'); b.postMessage({ t: 'tareas' }); b.close(); } catch (e) { /* */ } }
      return n;
    })().finally(() => { RESTO = null; });
    return RESTO;
  }
  // Tras «Entrar y traer tu Mesa»: cada Blob de aquí que se quedó por tener el tamaño y el tipo de su referencia tiene que tener
  // también su huella; si no, lo de aquí se aparta («antes») y vuelve lo de arriba.
  // Cada Blob que se quedó aquí por tener el tamaño y el tipo de la referencia bajada (al traer la Mesa, o un original importado
  // sobre una copia) se compara con la huella de arriba en ese mismo sitio. Solo si no coincide: lo de aquí se aparta (una vez por
  // registro, sin pisar nada ya apartado) y vuelve lo de arriba. Lo que tiene cambios de aquí en el diario no se toca: sube.
  async function verificarOriginales() {
    if (X().mira) return 0;   // only the window with the turn talks to the cloud (D-555)
    let malos = 0, pendiente = false;
    const enRuta = (v, ruta) => { let x = v; for (const p of String(ruta).replace(/^el valor/, '').match(/[^.[\]]+/g) || []) { if (x == null || typeof x !== 'object') return undefined; x = x[/^\d+$/.test(p) && Array.isArray(x) ? +p : p]; } return x; };
    for (const a of ['files', 'tfotos', 'cfacturas', 'tareas']) {
      const arriba = await X().nubeAlmacen.refsArriba(a), porClave = new Map();
      for (const [k, ruta, b] of await X().nubeAlmacen.blobsDe(a)) { const s = arriba.get(k); if (s && s[ruta]) { if (!porClave.has(k)) porClave.set(k, []); porClave.get(k).push([ruta, b, s[ruta]]); } }
      for (const [k, l] of porClave) {
        if (X().mira) { pendiente = true; break; }   // the window went to look meanwhile: checked again on the next opening with the turn (D-555)
        const mal = [];
        for (const [ruta, b, sha] of l) { let h; try { h = await huellaLocal(a, k, ruta, b); } catch (e) { pendiente = true; continue; } if (h !== sha) mal.push(ruta); }
        if (!mal.length || (await X().nubeAlmacen.enDiario(a, k))) continue;   // con cambios de aquí por subir: no se toca
        const f = N && N.traerFila ? await N.traerFila(a, k) : null;
        if (!f) { pendiente = true; continue; }   // sin respuesta: se vuelve a comprobar al abrir
        if (f.borrado) continue;
        const [L] = await X().nubeAlmacen.leerVarios([[a, k]]);   // lo de aquí, como sube (sin la marca)
        let v = await X().idbGet(a, k); if (!v) continue;
        if (X().mira) { pendiente = true; break; }   // it went to look while asking: nothing set aside nor written here (D-555, second review)
        if (!(await X().nubeAlmacen.yaApartado(a, k))) await X().nubeAlmacen.apartar([{ a, k, v: null, motivo: 'huella' }]);   // lo de aquí, guardado aparte una vez
        for (const ruta of mal) { const r = enRuta(f.valor, ruta); if (r) v = X().nubeAlmacen.ponerEnRuta(v, ruta, { ...r }); }   // solo los sitios que no coinciden vuelven a la referencia de arriba
        await X().nubeAlmacen.aplicar({ escribir: [{ a, k, v: f.version, o: f.orden, b: false, valor: v }], saltar: [], aparte: [], refs: [] });
        if (a === 'files' && M.files[k]) {   // lo que la Mesa abierta sabe de esa foto: otra vez arriba (sin cambiar su miniatura a la vista)
          const r2 = await X().idbGet(a, k), o = M.files[k];
          if (r2 && X().esRefNube(r2.blob)) { o.pendiente = true; if (r2.blob.trabajo) o.copia = { w: r2.blob.trabajo.w, h: r2.blob.trabajo.h, falta: true }; delete M.blobs[k]; }
        }
        void L; malos++;
      }
    }
    if (malos) { try { D.dispatchEvent(new CustomEvent('mesa-tareas')); D.dispatchEvent(new CustomEvent('mesa-nube-fotos')); const b = new BroadcastChannel('mesa-personal'); b.postMessage({ t: 'tareas' }); b.close(); } catch (e) { /* */ } }
    if (!pendiente && !X().mira) lsS(VERIF, null);
    return malos;
  }
  X().NUBE.pedirMini = id => pedirMini(id);
  X().NUBE.reponerMini = id => reponerMini(id);
  X().NUBE.repintar = () => pintar();
  X().NUBE.huellaDe = b => trabajo({ op: 'huella', blob: b }).then(r => r.sha256);
  // ---- el original de una foto de la que aquí solo está su copia (varios-aparatos · lote 11, D-1092): se presta, no se guarda ----
  // Sin caché (`no-store`): el navegador se quedaría con él en el disco. Una ventana que mira pide a la nube solo si es la que baja (D-555)
  // Se corta tras un rato sin recibir nada (PRESTA.calla), nunca por lo que tarde: una red lenta acaba
  async function pideOriginal({ almacen, ruta, desde, hasta, entero, llega }) {
    const p = ALM_TEST ? ALM_TEST.proyecto || null : X().proyectoWeb ? X().proyectoWeb() : null; if (!p) throw new Error('sin proyecto');
    const ctl = new AbortController(); let t = 0, calla; const mudo = new Promise((_, no) => { calla = () => { no(Object.assign(new Error('sin respuesta'), { mudo: true })); ctl.abort(); }; }), vive = () => { clearTimeout(t); t = setTimeout(calla, (ALM_TEST && ALM_TEST.calla) || PRESTA.calla); }, o = p2 => Promise.race([p2, mudo]);
    mudo.catch(() => {}); vive();
    try {
      const tk = ALM_TEST ? 'de-prueba' : await o(sb().token()); vive();
      const op = { headers: { apikey: p.publica, Authorization: 'Bearer ' + tk, ...(entero ? {} : { Range: `bytes=${desde}-${hasta - 1}` }) }, cache: 'no-store', signal: ctl.signal }, url = `${p.url}/storage/v1/object/authenticated/${almacen}/${ruta}`;
      const r = await o(ALM_TEST ? (ALM_TEST.red ? ALM_TEST.red(url, op) : Promise.reject(new Error('sin red: una prueba'))) : G.fetch(url, op)); vive();
      if (r.ok) {
        if (!r.body || !r.body.getReader) return { estado: r.status, blob: await o(r.blob()) };
        const lee = r.body.getReader(), l = []; let n = 0;
        for (;;) { const x = await o(lee.read()); if (x.done) break; vive(); l.push(x.value); n += x.value.byteLength; if (llega) llega(n); }
        return { estado: r.status, blob: new Blob(l) };
      }
      let j = null; try { j = JSON.parse(await o(r.text())); } catch (e) { /* no es JSON */ }
      return { estado: j && [401, 403, 404].includes(+j.statusCode) ? +j.statusCode : r.status };   // uno que no está contesta 400 con su 404 dentro
    } finally { clearTimeout(t); }
  }
  let TR = null;
  const trO = () => TR || (TR = prestar({ reloj: { ahora: () => Date.now(), esperar: dormir }, servidor: { rpc: (fn, a) => (N_RPC || sb()).rpc(fn, a) }, pide: pideOriginal, huella: b => trabajo({ op: 'huella', blob: b }, true).then(r => r.sha256),
    trozo: () => (ALM_TEST && ALM_TEST.trozoBaja) || 0,
    puede: () => (!X().NUBE.activa || !AL() ? 'apagada' : X().mira && !(X().bajaAqui && X().bajaAqui()) ? 'mira' : !ALM_TEST && G.navigator && G.navigator.onLine === false ? 'red' : '') }));
  on(G, 'online', () => { if (TR) TR.red(); });
  async function traerOriginal(id, avanza) {
    try { return await traeOriginal(id, avanza); }
    catch (e) { throw e && e.original ? e : Object.assign(new Error(NO_TRAE.aqui), { codigo: 'aqui', original: true, causa: e }); }   // sin memoria, sin worker, sin disco: también es «no ha llegado»
  }
  async function traeOriginal(id, avanza) {
    const rec = await X().idbGet('files', id), ref = rec && (rec.copia && rec.copia.ref ? rec.copia.ref : X().esRefNube(rec.blob) ? rec.blob : null);
    if (!ref) { if (rec && rec.blob instanceof Blob) return rec.blob; throw Object.assign(new Error(NO_TRAE.falta), { codigo: 'falta', original: true }); }
    return (await originalAqui(ref.sha256, ref.tam, ref.tipo)) || trO().original(ref, avanza);   // aquí mismo, bajo otra foto: no se pide
  }
  X().NUBE.traerFoto = id => traerFoto(id);
  X().NUBE.traerOriginal = (id, avanza) => traerOriginal(id, avanza);

  // ---------- la pausa: otro ordenador tiene la Mesa ----------
  const capa = (h, p, botones) => `<div class="card dlg nubedlg"><h3>${h}</h3>${p}<div class="form"><div class="row">${botones}</div></div></div>`;
  // Since lot 5 (D-565) another device's Mesa doesn't cover this window: it looks («mira», mesa.js), the face says «Mirando · en uso
  // en <device>» and «Usar aquí»; only the device that cedes shows its notice while it uploads. A newer version keeps its cover.
  async function pausar(info) {
    X().NUBE.modo = info && info.motivo === 'vieja' ? 'vieja' : 'pausada';
    if (info && info.motivo === 'vieja') return X().pausaNube(capa('Hay una versión nueva de la Mesa', `<p>Otro ordenador usa una versión más nueva: esta se ha pausado para no pisar sus datos. Recárgala para seguir: lo guardado no se pierde.</p>`, '<button type="button" class="btn" data-nube="recargar">Recargar</button>'));
    const quien = nombreDe(info && info.dispositivo);
    try { await X().nubeCerrar(); } catch (e) { /* it looks all the same (review of lot 5, B5) */ }   // what changes closes and what was written goes in, while the turn is still here (the editor's changes not applied, lost: it says so)
    if (info && info.motivo === 'cede' && !(X().shellReady && X().shellReady())) return X().nubeMira(quien);   // ceding before the page is drawn: no notice to hold, it looks (review of lot 5, A3)
    if (info && info.motivo === 'cede') { const nf = fotosEnCola(); return X().nubeCapa(capa(`La Mesa pasa a ${esc(quien)}`, `<p class="nubeesp" data-cede="1"><span>Subiendo lo último que hiciste aquí${nf ? ` (${nf} ${nf === 1 ? 'foto' : 'fotos'})` : ''}…</span></p>`, '')); }   // then it looks (pintar)
    X().nubeMira(quien);
    const no = OR ? OR.faltan() : 0;
    X().toast(`La Mesa se abrió en ${quien}: esta ventana mira.${no ? ` ${no === 1 ? 'Falta' : 'Faltan'} ${nOrig(no)} por subir: ${no === 1 ? 'sigue' : 'siguen'} al volver aquí.` : ''}`);
  }
  const capaFuera = () => { const r = X().root && X().root(), lk = r && r.querySelector('.nubelock'); if (lk && !lk.querySelector('[data-cede]') && X().NUBE.modo !== 'vieja') X().nubeCapa(null); };
  async function usarAqui(op) {
    if (USANDO) return;
    const t = ESTADO.tiene || {}, quien = esc(nombreDe(t.dispositivo));
    USANDO = true;
    let r;
    try {
      X().nubeCapa(capa(`Pidiendo la Mesa a ${quien}`, `<p class="nubeesp">Esperando a que suba sus cambios y la suelte…</p>`, ''));
      r = await nucleo().usarAqui(op || {});
    } catch (e) { r = { error: String((e && e.message) || e) }; }   // the notice never stays (review of lot 5, A8)
    finally { USANDO = false; }
    if (r.hecho) return;   // it reloads (recargar), back where it was
    if (r.espera) {
      const e = r.espera, n = +e.cola || 0, h = e.latido ? desde(e.latido) : '';
      return X().nubeCapa(capa(`${esc(nombreDe(e.dispositivo))} no contesta`, `<p>No contesta${h ? ' ' + esc(h) : ''}; tenía ${n} ${n === 1 ? 'cambio' : 'cambios'} sin subir. Si la usas aquí, esos cambios se quedan en ese ordenador, en «Quedó sin subir».</p>`,
        `<button type="button" class="btn2" data-nube="cancelar">Cancelar</button><button type="button" class="btn2" data-nube="esperar">Esperar más</button><button type="button" class="btn" data-nube="forzar" data-visto="${esc(e.turno)}">Usarla aquí</button>`));
    }
    capaFuera();
    if (r.error !== 'parada' && r.error !== 'cancelado' && r.error !== 'ocupado') X().toast(r.error === 'sin_conexion' ? X().caida('pedir') : `No se ha podido pedir la Mesa (${r.error}). Vuelve a intentarlo.`, { error: true });
  }
  async function forzar(visto) {
    if (USANDO) return;
    USANDO = true;
    let r;
    try { X().nubeCapa(capa('Usando la Mesa aquí', '<p class="nubeesp">Un momento…</p>', '')); r = await nucleo().forzar(+visto); }
    catch (e) { r = { error: String((e && e.message) || e) }; }
    finally { USANDO = false; }
    if (r.otraVez) return usarAqui();
    if (r.hecho) return;
    capaFuera();
    X().toast(`No se ha podido usar la Mesa aquí (${r.error || 'sin respuesta'}). Vuelve a intentarlo.`, { error: true });
  }
  function cancelar() { capaFuera(); if (N && N.seguir) N.seguir(); }   // «Cancelar» of «no contesta»: back to looking (lot 5)

  // ---------- el estado, a la vista y discreto, en la cabecera ----------
  const enOtro = e => !!(e.tiene && e.tiene.dispositivo && e.tiene.dispositivo !== DISP0());   // la tiene otro aparato, no otra ventana de este navegador (que sigue subiendo los suyos)
  function chipTexto(e) {
    const q = e.sinSubir ? ` · ${e.sinSubir} sin subir` : '', nf = fotosEnCola(), no = OR ? OR.faltan() : 0, mu = OR ? OR.mudanza() : null, lm = lineaMudanza(mu), pa = !!(lm && mu.parada && !no);   // no: los originales que faltan (D-1067), detrás de las fotos y de los cambios; lm: los de la mudanza (D-1075)
    const orig = () => (lm && !mu.parada ? lm : `Subiendo ${nOrig(no)}`);
    if (TODO && (e.fase === 'subiendo' || e.fase === 'guardado')) return ['sube', `Subiendo todo · ${(TODO.hechos || 0).toLocaleString('es-ES')} de ${(TODO.total || 0).toLocaleString('es-ES')}`, q];
    switch (e.fase) {
      case 'guardado': return [e.cola || nf || no || (lm && !mu.parada) ? 'sube' : pa ? 'pausa' : 'ok', nf ? `Subiendo ${nf} ${nf === 1 ? 'foto' : 'fotos'}` : e.cola ? `${e.cola} ${e.cola === 1 ? 'cambio' : 'cambios'} por subir` : no || (lm && !mu.parada) ? orig() : pa ? lm : 'En la nube', q];   // nunca «guardado» sin estarlo (y no dos «Guardado» en la cabecera)
      case 'subiendo': return ['sube', nf ? `Subiendo ${nf} ${nf === 1 ? 'foto' : 'fotos'}` : no && !e.cola ? orig() : 'Subiendo…', q];   // el mismo texto en las dos fases: no parpadea
      case 'bajando': case 'abriendo': return ['sube', 'Bajando…', ''];
      case 'sin_conexion': return ['off', `${X().caida('cola')} · ${e.cola || !no ? `${e.cola} ${e.cola === 1 ? 'cambio' : 'cambios'}` : nOrig(no)} en cola`, q];   // la red o el servidor (D-683)
      case 'pausada': return X().mira && !MOVIL_G ? (e.sinSubir ? ['aviso', `${e.sinSubir} sin subir`, ''] : e.mirarMal ? ['aviso', 'No baja lo nuevo', ''] : no && enOtro(e) ? ['pausa', no === 1 ? 'Falta 1 original' : `Faltan ${nOrig(no)}`, ''] : ['ok', 'Mirando', '']) : ['pausa', `Pausada: abierta en ${nombreDe(e.tiene && e.tiene.dispositivo)}`, q];   // looking: the face says who has it (lot 5)
      case 'esperando': return ['sube', `Esperando a ${nombreDe(e.tiene && e.tiene.dispositivo)}…`, ''];
      case 'recargar': return ['aviso', 'Recarga para bajar lo último', q];
      case 'vieja': return ['aviso', 'Versión vieja: recarga', ''];
      case 'sin_sesion': return ['off', entradaActiva() ? 'Nube: entra otra vez' : 'Nube: entra con tu correo', q];
      case 'sin_codigo': return ['aviso', 'Nube: falta el código de tu app', q];
      case 'otra_cuenta': return ['aviso', 'Nube: esta cuenta no es la tuya', ''];
      default: return null;
    }
  }
  let PINTADO = '', PANEL = '', PINTADO_EL = null, TODO = null;
  // «Entrar y traer tu Mesa» (lote 4): en un navegador sin la nube, con proyecto (nunca en «Vista cliente»: lo oculta su CSS)
  const entradaActiva = () => !!(M.entrada && M.entrada.modo && M.entrada.modo !== 'sin_proyecto');
  const conTraer = () => !X().NUBE.activa && !!sb() && !lsG(TRAER) && !entradaActiva();   // con la entrada (D-262) no hay botón: se trae al entrar
  const conTraerCab = () => conTraer() && !((X().CL || []).length);   // en la cabecera solo en un navegador sin Mesa; con datos, en ⇅
  X().NUBE.traerHTML = () => (conTraer() ? '<div class="xtodo"><p><b>Tu Mesa del servidor.</b> Tráela a este navegador: lo que tenga aquí se aparta, no se sube ni se borra.</p><div class="form"><div class="row"><button type="button" class="btn2" data-nube="traer">Entrar y traer tu Mesa</button></div></div></div>' : '');
  function pintar() {
    const r = X().root && X().root(); if (!r) return;
    if (X().NUBE.activa || conTraerCab()) estilar();
    const b = r.querySelector('.appbar .nubest');
    if (b) {
      const t = X().NUBE.activa ? chipTexto(ESTADO) : conTraerCab() ? ['traer', 'Entrar y traer tu Mesa', ''] : null, k = t ? (ESTADO.sinSubir && X().NUBE.activa ? 'aviso' : t[0]) : '', txt = t ? t[1] + t[2] : '';
      const firma = k + '|' + txt;
      if (firma !== PINTADO || b !== PINTADO_EL || b.hidden !== !t) {   // solo si cambia: el pulso de cada segundo no toca el DOM
        PINTADO = firma; PINTADO_EL = b; b.hidden = !t;
        if (t) {
          b.dataset.k = k;
          b.innerHTML = `<span class="nubest-t">${esc(t[1])}</span>${t[2] ? `<span class="nubest-q">${esc(t[2])}</span>` : ''}`;
          b.title = k === 'traer' ? 'Entra con tu correo y trae aquí tu Mesa del servidor: lo que este navegador tenga se aparta, no se sube.' : `${txt}. Este navegador: ${nombreDe(DISP0())}. Pulsa para ver el estado${ESTADO.sinSubir ? ' y lo que quedó sin subir' : ''}.`;
          b.setAttribute('aria-label', k === 'traer' ? 'Entrar y traer tu Mesa' : 'Nube: ' + txt);
          if (k === 'traer') b.dataset.nube = 'traer'; else b.dataset.nube = 'panel';
        }
      }
    }
    // el panel abierto, solo si cambia lo que enseña (y sin perder dónde estaba la lista)
    const dl = r.querySelector('.detail[data-dlg="nube"]:not([hidden])'), pf = firmaPanel(ESTADO);
    if (dl) {
      const mp = dl.querySelector('[data-mudanza] > span'), p = mp && OR ? mudanzaPartes(ESTADO) : null, tt = dl.querySelector('[data-nubetxt]'), tx = tt && chipTexto(ESTADO);
      if (p && mp.textContent !== p.t) mp.textContent = p.t; if (tx && tt.textContent !== tx[1]) tt.textContent = tx[1];   // los números que corren, sin volver a pintar
      const ae = D.activeElement, suyo = !!(ae && ae.dataset && /^originales-/.test(ae.dataset.nube || ''));
      if (pf !== PANEL && (suyo || !dl.contains(ae))) panel(true).then(() => { if (!suyo) return; const b = dl.querySelector('[data-nube^="originales-"]') || dl.querySelector('.form [data-act="close"]'); if (b) b.focus(); });
    }
    // la Mesa ya pasó a otro (tras subir lo último): su aviso, con «Usar aquí»
    const lk = r.querySelector('.nubelock');
    const esp = lk && ESTADO.fase === 'subiendo' && lk.querySelector('.nubeesp[data-cede]');   // al ceder: cuántas fotos quedan, al día
    if (esp) { const nf = fotosEnCola(); esp.firstChild.textContent = `Subiendo lo último que hiciste aquí${nf ? ` (${nf} ${nf === 1 ? 'foto' : 'fotos'})` : ''}…`; }
    if (X().NUBE.activa && !MOVIL_G && ESTADO.fase === 'pausada' && !USANDO) {   // lot 5 (D-565): the device that ceded looks, once all is up; and who has it, said
      const quien = ESTADO.tiene && ESTADO.tiene.dispositivo ? nombreDe(ESTADO.tiene.dispositivo) : '';
      const otraTapa = !!r.querySelector('.lock:not(.nubelock):not(.vv-preg)');   // a newer version's cover (mesa.js versionNueva): it stays (review 2 of lot 5, B)
      if (!otraTapa && ((lk && lk.querySelector('[data-cede]')) || (X().NUBE.pausa && !X().mira && X().NUBE.modo !== 'vieja' && X().nubeMira))) X().nubeMira(quien);
      else if (X().bajaAqui && X().bajaAqui() && !lk && X().nubeQuien) X().nubeQuien(quien);
    }
    // un aviso de actividad nuevo, en la página personal en esta misma sesión
    if (X().NUBE.activa && (ESTADO.avisos || 0) !== AVS.length && !releyendo) { releyendo = true; X().nubeAlmacen.avisos().then(l => { AVS = l; releyendo = false; if (M.personal && M.personal.abierta && M.personal.abierta()) M.personal.render(); }, () => { releyendo = false; }); }
  }
  let releyendo = false;

  // ---------- el panel: estado y «quedó sin subir» ----------
  const ALM = { boards: 'Tablero', clients: 'Cliente', bandejas: 'Bandeja', files: 'Foto', tareas: 'Tarea o nota', tfotos: 'Foto de una sesión', avisos: 'Avisos', cobros: 'Factura', cfacturas: 'PDF de una factura', meses: 'Por qué y cómo fue', ubicaciones: 'Ubicación', entregas: 'Entrega', acuerdos: 'Acuerdo', paquetes: 'Paquete', estilos: 'Estilo', enviados: 'Lo enviado a la web', campanas: 'Campaña' };
  const MOTIVO = { ilegible: 'sus fotos no se pueden leer en este navegador', masivo: 'un vaciado lo borraría arriba: «Subir encima» confirma el borrado', borrado_arriba: 'otro ordenador lo borró, pero sus fotos solo están aquí', pendiente: 'la copia de una recarga, de antes de lo que llegó', turno: 'la Mesa pasó a otro ordenador antes de subirlo', choque: 'otro ordenador lo cambió antes', bajada: 'al abrir llegó otra versión del servidor', tope: 'pasa del tope de un registro', forma: 'no se puede subir', texto: 'tiene un texto que el servidor no admite', cede: 'no se pudo subir antes de pasar la Mesa', antes: 'lo tenía este navegador antes de traer tu Mesa; no se ha subido', huella: 'el mismo tamaño que arriba, pero no es la misma foto: vuelve la de arriba', archivo: 'un archivo que el servidor no admite' };
  function etiqueta(x) {
    const v = x.valor || {}, cl = id => ((X().CL || []).find(c => c.id === id) || {}).name || id;
    let t = '';
    if (x.a === 'boards') { const m = /^(.+)-(\d{4}-\d{2})$/.exec(String(x.k)); t = m ? `${cl(m[1])} · ${X().monthLabel ? X().monthLabel(m[2]) : m[2]}` : x.k; }
    else if (x.a === 'clients') t = v.name || x.k;
    else if (x.a === 'bandejas') t = cl(x.k);
    else if (x.a === 'files') t = v.name || x.k;
    else if (x.a === 'tareas') t = v.txt ? String(v.txt).slice(0, 60) : x.k;
    else if (x.a === 'cobros') t = v.factura || v.periodo || x.k;
    else if (x.a === 'meses') t = String(x.k).replace('|', ' · ');
    else if (x.a === 'entregas') t = v.que || x.k;   // D-290
    else if (x.a === 'ubicaciones') t = v.nombre || x.k;
    else if (x.a === 'campanas') t = v.nombre || x.k;   // D-391: its name, not its id
    else if (x.a === 'avisos') t = x.k === 'ajustes' ? 'qué avisa' : String(v.ref || x.k).split('|')[0];   // D-471
    else t = x.k;
    return `${ALM[x.a] || x.a} «${t}»`;
  }
  const firmaPanel = e => [e.fase, e.cola, e.sinSubir, e.error, e.alDia, OR ? OR.faltan() : 0, OR ? OR.info().quedan.length : 0, OR ? (p => (p ? p.k + p.boton : ''))(mudanzaPartes(e)) : ''].join('|');
  // los originales, en el panel (D-1067): cuántos faltan y qué pasa con ellos; y los que se quedan solo aquí, por qué
  function originalesHTML(e) {
    if (!OR) return '';
    const no = OR.faltan(), l = OR.info().quedan, por = [...new Set(l.map(x => QUEDA[x.codigo] || x.codigo))].join('; '), otro = X().mira && enOtro(e);
    const mp = mudanzaPartes(e);
    return mudanzaHTML(mp) + (!(mp && mp.k === 'va') && no && !(X().mira && !otro) ? `<p class="nubep">Cada foto que entra sube también entera: ${no === 1 ? 'falta' : 'faltan'} ${nOrig(no)}. ${otro ? 'Siguen cuando la Mesa vuelva a este Mac.' : 'Si cierras la Mesa, siguen al volver.'}</p>` : '')
      + (l.length ? `<p class="nubep">${nOrig(l.length)} ${l.length === 1 ? 'se queda' : 'se quedan'} solo en este Mac: ${esc(por)}.${l.every(x => CON_FOTO.has(x.k)) ? (l.length === 1 ? ' La foto está en la nube.' : ' Las fotos están en la nube.') : ''}</p>` : '');
  }
  // la mudanza, en el panel (D-1075): cuánto falta, con «Parar» o «Seguir» donde se puede; y al acabar, un mes, qué pasó con cada una.
  // {k: 'va'|'fin', t, boton}. Mientras va solo cambia su texto, sin volver a pintar el panel: un clic en «Parar» nunca cae en el aire
  function mudanzaPartes(e) {
    const m = OR && OR.mudanza(), otro = X().mira && enOtro(e); if (!m || (X().mira && !otro)) return null;
    if (!m.fin) {
      const fal = m.quedan ? `: ${m.quedan === 1 ? 'falta' : 'faltan'} ${nOrig(m.quedan)}${m.falta >= 1e6 ? ` (${pesoDe(m.falta)})` : ''}` : '', lleva = !X().mira && N && N.conTurno();
      const que = otro ? ' Siguen cuando la Mesa vuelva a este Mac.' : m.parada ? ' Están en pausa.' : e.fase === 'sin_conexion' ? ' Siguen solos cuando vuelva la conexión.' : ' Van por detrás de tu trabajo y, si cierras la Mesa, siguen al volver.';
      return { k: 'va', t: `Las fotos que ya tenías suben también enteras${fal}.${que}`, boton: !lleva ? '' : m.parada ? 'seguir' : 'parar' };
    }
    if (Date.now() - m.fin > 30 * 864e5) return null;
    const x = m.sin || {}, sin = [[x.reducidas, 'entró ya reducida', 'entraron ya reducidas'], [x.copias, 'es solo la copia de trabajo', 'son solo la copia de trabajo'], [x.apartadas, 'está apartada', 'están apartadas'], [x.porBajar, 'está en la nube sin bajar', 'están en la nube sin bajar']].filter(y => y[0]);
    const n = sin.reduce((t, y) => t + y[0], 0);
    return { k: 'fin', boton: '', t: `${resumenMudanza(m)}${noAparecen(m)}${n ? ` De ${n === 1 ? 'una foto' : `${nMil(n)} fotos`} no hay original en este Mac: ${sin.map(y => `${nMil(y[0])} ${y[0] === 1 ? y[1] : y[2]}`).join(', ')}.` : ''}` };
  }
  const mudanzaHTML = p => (p ? `<p class="nubep" data-mudanza="${p.k}"><span>${esc(p.t)}</span>${p.boton ? ` <button type="button" class="lnk" data-nube="originales-${p.boton}">${p.boton === 'parar' ? 'Parar' : 'Seguir'}</button>` : ''}</p>` : '');
  async function pausaMudanza(para) {
    const no = puedeMudar(); if (no) return { error: no };
    let r; try { r = await (para ? OR.parar() : OR.seguir()); } catch (e) { X().toast('No se ha podido. Inténtalo otra vez.', { error: true }); return { error: (e && e.message) || String(e) }; }
    pintar();
    return { ok: !!r, ...OR.mudanza() };
  }
  async function panel(repintar) {
    const n = N && N.conTurno && N.conTurno(), l = await X().nubeAlmacen.sinSubir().catch(() => []);
    const e = ESTADO, t = chipTexto(e) || ['', 'Apagada', ''];
    const filas = l.map(x => `<li class="nubefila"><div><b>${esc(etiqueta(x))}</b><span>${esc(MOTIVO[x.motivo] || x.motivo)}${x.mensaje ? ': ' + esc(x.mensaje) : ''}${x.de ? ' · ' + esc(nombreDe(x.de)) : ''}${x.t ? ' · ' + esc(cuando(new Date(x.t).toISOString())) : ''}</span></div>`
      + (n && e.alDia ? `<span class="nubeacc"><button type="button" class="lnk" data-nube="descartar" data-a="${esc(x.a)}" data-k="${esc(x.k)}">Descartar</button><button type="button" class="lnk" data-nube="encima" data-a="${esc(x.a)}" data-k="${esc(x.k)}">Subir encima</button></span>` : '') + '</li>').join('');
    PANEL = firmaPanel(e);
    const falta = e.fase === 'sin_conexion' ? ' Para subirlo o descartarlo, espera a tener conexión.' : e.fase === 'recargar' || e.fase === 'vieja' ? ' Para subirlo o descartarlo, recarga antes.' : ' Para subirlo o descartarlo, usa antes la Mesa aquí.';
    const html = `<button class="x" data-act="close" aria-label="Cerrar">×</button><h3>Nube</h3>
      <p class="nubep"><b data-nubetxt>${esc(t[1])}</b>${e.cola && e.fase !== 'sin_conexion' ? ` · ${e.cola} ${e.cola === 1 ? 'cambio' : 'cambios'} en cola` : ''}. Este navegador: ${esc(nombreDe(DISP0()))}.${e.error ? ' Último error: ' + esc(e.error) + '.' : ''}</p>
      ${originalesHTML(e)}${l.length ? `<h4 class="nubeh">Quedó sin subir <span>${l.length}</span></h4><p class="nubep">Lo hiciste aquí y no llegó al servidor. «Subir encima» lo sube sobre lo que hay allí (lo de allí queda en su historial); «Descartar» deja lo del servidor.${n && e.alDia ? '' : falta}</p><ul class="nubel">${filas}</ul>` : ''}
      <div class="form"><div class="row">${l.length > 1 && n && e.alDia ? '<button type="button" class="btn2" data-nube="descartar-todo">Descartar todo</button><button type="button" class="btn2" data-nube="encima-todo">Subir todo encima</button>' : ''}${e.fase === 'sin_sesion' ? '<button type="button" class="btn" data-nube="entrar">Entrar</button>' : e.fase === 'recargar' || e.fase === 'vieja' ? '<button type="button" class="btn" data-nube="recargar">Recargar</button>' : '<button type="button" class="btn" data-act="close">Cerrar</button>'}</div></div>`;
    if (repintar) { const d = X().root().querySelector('.detail[data-dlg="nube"] .card'); if (d) { const ul = d.querySelector('.nubel'), y = ul ? ul.scrollTop : 0; d.innerHTML = html; const u2 = d.querySelector('.nubel'); if (u2) u2.scrollTop = y; } return; }
    X().showDialog('nube', html);
  }
  async function reconciliar(que, todo, b) {
    const l = await X().nubeAlmacen.sinSubir(), claves = todo ? l.map(x => [x.a, x.k]) : [[b.dataset.a, b.dataset.k]];
    const solos = ['bajada', 'masivo', 'borrado_arriba', 'pendiente', 'antes', 'huella'], c2 = todo ? l.filter(x => !solos.includes(x.motivo)).map(x => [x.a, x.k]) : claves;   // esos, de uno en uno
    if (todo) claves.splice(0, claves.length, ...c2);
    if (!claves.length) { X().toast('Lo que queda se sube de uno en uno: míralo antes en la lista.'); return; }
    let r;
    try { r = que === 'encima' ? await nucleo().subirEncima(claves) : await nucleo().descartar(claves); }
    catch (e) { r = { error: String((e && e.message) || e) }; }
    if (r && r.error) X().toast('No se ha podido: ' + r.error + '. Recarga la Mesa.', { error: true });
  }

  // ---------- los avisos de actividad, en «Avisos» de la página personal (D-257) ----------
  const FN = { mesa_bajar: 'leer la Mesa', mesa_escribir: 'escribir en la Mesa', mesa_actividad: 'leer la actividad', mesa_turno_ver: 'mirar el turno', mesa_turno_pedir: 'pedir la Mesa', mesa_turno_reclamar: 'tomar la Mesa', mesa_turno_latido: 'mantener la Mesa', mesa_turno_soltar: 'soltar la Mesa' };
  // la guardia de LaLiga (D-483): los nombres, los mismos que los avisos del iPhone y los correos (servidor/mesa.sql)
  const GNOM = { portal: 'el portal', mesa: 'la Mesa', nube: 'la nube de la Mesa', r2: 'el almacén de fotos de Zernio', zernio: 'zernio.com' };
  const GQUE = { portal: 'tus clientes no abren su web', mesa: 'la Mesa no abre en el navegador', nube: 'no van la nube de la Mesa, el iPhone ni el portal',
    r2: 'solo frena el camino de antes, desde este Mac', zernio: 'solo frena lo de este Mac: su web y las cifras de «Cómo fue»' };   // D-489: «programa» goes through the server (D-488); only what goes from this Mac stops (startZernio, tools/zernio.mjs and its «resumen»). Only «Avisos» says it: the server never sends these two at once (servidor/mesa.sql keeps its words, unused)
  const yJunto = l => { const x = l.filter(s => typeof s === 'string' && s).map(s => s.slice(0, 40)).slice(0, 10); return x.length < 2 ? (x[0] || '') : x.slice(0, -1).join(', ') + ' y ' + x[x.length - 1]; };
  // «las 16:00» (o «a las 16:00») si es hoy; si no, «el 29 nov a las 16:00»: va detrás de «desde» o de «la última vez,»
  const horaG = (iso, a = false) => { try { const d = X().localDay(iso), h = X().localTime(iso); if (!h) return ''; return d === X().hoy() ? `${a ? 'a ' : ''}las ${h}` : `el ${X().fmtDate(d, true)} a las ${h}`; } catch (e) { return ''; } };
  const durG = (a, b) => {
    const m = Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / 60000));
    if (!Number.isFinite(m)) return '';
    if (m < 60) return `${m} min`;
    const h = Math.floor(m / 60), r = m % 60, dd = Math.floor(h / 24);
    if (dd) return `${dd} ${dd === 1 ? 'día' : 'días'}${h % 24 ? ` y ${h % 24} h` : ''}`;
    return `${h} h${r ? ` ${r} min` : ''}`;
  };
  function avisoTexto(f) {
    const d = f.detalle || {}, quien = f.dispositivo ? nombreDe(f.dispositivo) : '';
    if (f.tipo === 'ajeno') return ['Una cuenta que no es la tuya intentó entrar en la Mesa', `quiso ${FN[d.funcion] || d.funcion || 'algo'}; el servidor lo rechazó`];
    if (f.tipo === 'ajeno_tope') return ['Muchas llamadas de cuentas que no son la tuya', `${d.en_un_minuto || 'más de 60'} en un minuto; todas rechazadas`];
    if (f.tipo === 'dispositivo_nuevo') return [d.vuelve ? 'Volvió un aparato que no reconociste' : 'La Mesa se abrió en un aparato nuevo', aparatoLargo(f)];   // an iPhone too (D-268); which one and when, and one you didn't recognise coming back (D-298)
    // the portal's accounts (D-278): who (the member's name and its clients, never an email) and the device as «browser · system»
    const cuenta = [d.nombre, Array.isArray(d.clientes) ? d.clientes.join(', ') : ''].filter(Boolean).join(' · ');
    if (f.tipo === 'portal_aparato_nuevo') return [d.primera ? 'Primera entrada en el portal' : 'El portal se abrió en un aparato nuevo', [cuenta, d.aparato].filter(Boolean).join(' · ')];
    if (f.tipo === 'portal_no_miembro') return ['Entró en el portal una cuenta que no es de ningún cliente', d.aparato || ''];
    if (f.tipo === 'portal_codigos') return ['Muchos códigos pedidos para un correo', [d.dueno ? 'tu cuenta' : cuenta, `${+d.n || 5} en la última hora`].filter(Boolean).join(' · ')];
    if (f.tipo === 'portal_fallo') return ['El registro del portal falló', 'la entrada no se paró por esto'];
    if (f.tipo === 'avisos_aparato') return ['Un aparato nuevo recibe tus avisos', quien || 'si no es tu iPhone, cierra sus sesiones'];   // D-476
    // la guardia de LaLiga del servidor (D-483): un bloqueo que empieza o acaba y cuando no puede mirar; nunca una IP
    if (f.tipo === 'laliga' || f.tipo === 'laliga_fin') {
      const s = GNOM[d.servicio] || 'un servicio', ops = yJunto(Array.isArray(d.operadores) ? d.operadores : []);
      if (f.tipo === 'laliga') return [`Bloqueo de LaLiga: ${s}`, [GQUE[d.servicio] || '', ops, d.desde ? 'desde ' + horaG(d.desde) : ''].filter(Boolean).join(' · ')];
      return [`Terminó el bloqueo: ${s}`, [ops, d.desde && d.hasta ? 'duró ' + durG(d.desde, d.hasta) : ''].filter(Boolean).join(' · ')];
    }
    if (f.tipo === 'guardia_ciega') return ['No puedo mirar los bloqueos de LaLiga', d.desde ? (d.fuente === 'forma' ? 'hayahora cambió la forma de sus datos' : 'hayahora no contesta') + ' desde ' + horaG(d.desde) : ''];
    if (f.tipo === 'guardia_vuelve') return ['Vuelvo a mirar los bloqueos de LaLiga', d.desde ? 'estuve sin mirar desde ' + horaG(d.desde) : ''];
    if (f.tipo === 'guardia_parada') return ['La guardia de LaLiga lleva 3 h sin mirar', d.ultima ? 'la última vez, ' + horaG(d.ultima, true) : ''];
    if (f.tipo === 'guardia_correo') return ['No puedo mandarte los correos de la guardia', d.paso ? `el buzón falla en «${String(d.paso).slice(0, 60)}»` : 'el buzón falla'];
    // el borrado de los vídeos viejos de los reels (D-597, D-603): solo si falla; se intenta otra vez en la pasada siguiente
    if (f.tipo === 'videos_fallo') {
      const PASO = { lista: 'no pude leer qué borrar', almacen: 'el almacén no los borró', base: 'no pude apuntar lo borrado' };
      return ['No se borraron los vídeos viejos de los reels', [PASO[d.paso] || '', +d.pendientes ? `${+d.pendientes} sin borrar` : '', 'se intenta otra vez mañana a las 04:00'].filter(Boolean).join(' · ')];
    }
    const PL = { files: ['foto', 'fotos'], boards: ['tablero', 'tableros'], clients: ['cliente', 'clientes'], bandejas: ['bandeja', 'bandejas'], tareas: ['tarea o nota', 'tareas o notas'], tfotos: ['foto de sesión', 'fotos de sesiones'], cobros: ['factura', 'facturas'], entregas: ['entrega', 'entregas'], cfacturas: ['PDF', 'PDF'], meses: ['mes', 'meses'], ubicaciones: ['ubicación', 'ubicaciones'], acuerdos: ['acuerdo', 'acuerdos'], paquetes: ['paquete', 'paquetes'], estilos: ['estilo', 'estilos'], enviados: ['envío a la web', 'envíos a la web'], campanas: ['campaña', 'campañas'] };
    if (f.tipo === 'borrado_masivo') return [`Se borraron ${+d.cuantos || 'muchos'} registros de una vez`, [Object.entries(d.almacenes || {}).map(([a, n]) => `${+n || 0} ${PL[a] ? PL[a][+n === 1 ? 0 : 1] : a}`).join(', '), quien].filter(Boolean).join(' · ')];
    const POR = { tope: 'era demasiado grande', forma: 'venía mal formado', turno: 'llegó sin el turno', turno_cambiado: 'el turno había cambiado', app: 'venía de una versión vieja de la Mesa', permiso: 'sin permiso', cursor: 'de otra copia del servidor', sesion: 'de una sesión cerrada' };
    return ['El servidor rechazó un lote', [POR[d.codigo] || (d.codigo ? 'código ' + d.codigo : ''), quien].filter(Boolean).join(' · ')];
  }
  function avisosHTML() {
    if (!X().NUBE.activa || !AVS.length) return '';
    const mas = AVS.length > 8 ? `<p class="pp-sub nubemas">y ${AVS.length - 8} más: «Visto» en estos para ver los siguientes</p>` : '';
    const srv = N && N.conVistos ? N.conVistos() !== false : true;   // el servidor guarda «Es mío» (esquema 6); hasta saberlo, sí
    const yo = lsG(DISP_K) || DISP_;
    const l = AVS.slice(-8).reverse().map(f => { const [t, x] = avisoTexto(f), ap = f.tipo === 'dispositivo_nuevo' && !!f.dispositivo && srv, a = ap ? aparatoDe(f.dispositivo) : null;
      const fin = ap && f.dispositivo === yo ? `<span class="nubeacc"><span class="nubeotro">Confírmalo desde otro aparato</span><button type="button" class="lnk nubeaqui" data-nube="visto" data-id="${esc(f.id)}" aria-label="Ocultar aquí: ${esc(x)}">Ocultar aquí</button></span>`   // un aparato nunca se confirma a sí mismo (D-298); «Ocultar aquí» solo lo quita en este (el servidor no apunta un «Visto» de aparato nuevo)
        : ap ? `<span class="nubeacc"><button type="button" class="btn2 nubemio" data-nube="mio" data-id="${esc(f.id)}" aria-label="Es mío: ${esc(x)}">Es mío</button><button type="button" class="lnk nubeajeno" data-nube="ajeno" data-id="${esc(f.id)}" aria-label="No lo reconozco: ${esc(x)}">No lo reconozco</button></span>`
        : `<button type="button" class="lnk nubevisto" data-nube="visto" data-id="${esc(f.id)}" aria-label="Marcar como visto: ${esc(t)}">Visto</button>`;
      return `<div class="pp-av nubeav${ap ? ' ap' : ''}" data-av="${esc(f.id)}" title="${esc(t + (x ? ' · ' + x : '') + (a ? ' · ' + a.corto : ''))}"><span class="pp-avs"></span><span class="pp-cu">${cuandoCorto(f.hora)}</span><span class="pp-afoto vacia nubeico${ap ? (a.movil ? ' apmovil' : ' apmac') : ''}" aria-hidden="true"></span><span class="pp-nm"><b>${esc(t)}</b></span><span class="pp-est">${esc(x)}</span>${fin}</div>`; }).join('');
    return `<section class="pp-grupo" data-cat="nube"><h3 class="pp-gt">Nube <span>${AVS.length}</span></h3><div class="pp-lista">${l}${mas}</div></section>`;
  }
  async function visto(id) {
    await nucleo().marcarVisto(isNaN(+id) ? id : +id);
    AVS = await X().nubeAlmacen.avisos().catch(() => AVS);
    if (M.personal && M.personal.abierta && M.personal.abierta()) M.personal.render();
  }
  // un aparato nuevo (D-298): «Es mío» se guarda en el servidor y el aviso se va en todos; si no se puede, se queda y lo dice
  const porQue = r => (r && r.mensaje) || ({ sin_conexion: 'sin conexión', sin_sesion: 'tu sesión se cerró', sin_aparato: 'ese aviso ya no está' })[r && r.error] || (r && r.error) || 'inténtalo otra vez';
  async function mio(id, b) {
    const fila = b && b.closest('.nubeav'), bs = fila ? [...fila.querySelectorAll('button')] : [];
    bs.forEach(x => { x.disabled = true; });
    const r = await nucleo().aparato(+id, true).catch(e => ({ error: String((e && e.message) || e) }));
    if (r && r.ok) X().toast('Apuntado en todos tus aparatos.');
    else if (r && r.error === 'viejo') await nucleo().marcarVisto(+id);   // un servidor de antes: «Visto» aquí, como hasta la 4.48
    else { bs.forEach(x => { x.disabled = false; }); X().toast('No se pudo: ' + porQue(r) + '.', { error: true }); return; }
    AVS = await X().nubeAlmacen.avisos().catch(() => AVS);
    if (M.personal && M.personal.abierta && M.personal.abierta()) M.personal.render();
  }
  function ajeno(id) {
    const f = AVS.find(x => String(x.id) === String(id)); if (!f) return;
    X().showDialog('nubeajeno', `<button class="x" data-act="close" aria-label="Cerrar">×</button><h3>¿No lo reconoces?</h3><p class="nubep"><b>${esc(aparatoLargo(f))}</b>. Se cerrará la Mesa en todos tus aparatos, también en este, y tendrás que entrar otra vez con tu contraseña y el código de tu app. Lo que otro aparato tenga sin subir se queda en él. Al volver a entrar, te propondrá cambiar la contraseña.</p><p class="ferr" role="alert" hidden></p>`
      + `<div class="row"><button type="button" class="btn2" data-act="close">Cancelar</button><button type="button" class="btn danger" data-nube="ajeno-si" data-id="${esc(f.id)}">Cerrar todas las sesiones</button></div>`);
    setTimeout(() => { const c = D.querySelector('.detail[data-dlg="nubeajeno"] .row .btn2'); if (c) c.focus(); }, 0);   // lo seguro, con el foco
  }
  async function ajenoSi(id, b) {
    const d = b.closest('.detail'), p = d && d.querySelector('.ferr'), bs = d ? [...d.querySelectorAll('button')] : [];
    bs.forEach(x => { x.disabled = true; });
    try { if (M.flush) await M.flush(); } catch (e) { /* lo de aquí está a salvo en el diario */ }
    const r = await nucleo().aparato(+id, false).catch(e => ({ error: String((e && e.message) || e) }));
    if (r && r.ok) {
      lsS('mesa-cambiar-clave', '1');   // al volver a entrar, la entrada propone cambiar la contraseña
      if (M.entrada && M.entrada.sesionCerrada) M.entrada.sesionCerrada({ propia: true });
      return;
    }
    bs.forEach(x => { x.disabled = false; });
    const duda = r && r.error === 'sin_conexion';   // la respuesta pudo perderse con las sesiones ya cerradas: la siguiente llamada lo dirá («sesion»)
    if (duda) lsS('mesa-cambiar-clave', '1');
    if (p) { p.hidden = false; p.textContent = r && r.error === 'viejo' ? 'El servidor aún no puede cerrar las sesiones desde aquí: no se ha cerrado nada.' : duda ? 'Sin conexión: no se sabe si se cerraron. Vuelve a intentarlo.' : `No se pudo: ${porQue(r)}. No se ha cerrado nada.`; }
  }


  // ---------- «Entrar y traer tu Mesa» (lote 4, D-259): un ordenador que no es el primero se enciende sin Claude ----------
  // Entra con el correo (la misma sesión que «Web del cliente»), mira que arriba haya una Mesa, cuenta lo que este navegador ya
  // tiene y, con su sí, enciende la nube en modo «traer»: al recargar, lo de aquí se aparta (no sube ni se borra) y se baja todo.
  function dlgTraer(paso, correo, error) {
    const er = error ? `<p class="ferr" role="alert">${esc(error)}</p>` : '<p class="ferr" role="alert" hidden></p>';
    if (paso === 'codigo') return X().showDialog('nube', `<button class="x" data-act="close" aria-label="Cerrar">×</button><h3>Mira tu correo</h3>
      <form class="form" data-nubeform="codigo" autocomplete="off"><p class="nubep">Si ${esc(correo)} tiene acceso, te llega un código de 6 cifras. Vale 10 minutos.</p>
      <input type="hidden" name="correo" value="${esc(correo)}"><label for="nube-cod">Código</label><input id="nube-cod" name="codigo" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="8" required>
      ${er}<div class="row"><button type="button" class="btn2" data-nube="traer">Usar otro correo</button><button type="submit" class="btn">Entrar</button></div></form>`);
    X().showDialog('nube', `<button class="x" data-act="close" aria-label="Cerrar">×</button><h3>Entrar y traer tu Mesa</h3>
      <form class="form" data-nubeform="correo" autocomplete="off"><p class="nubep">Trae a este navegador la Mesa que guardas en el servidor. Entra con tu correo.</p>
      <label for="nube-correo">Correo</label><input id="nube-correo" name="correo" type="text" inputmode="email" autocomplete="email" maxlength="120" required>
      ${er}<div class="row"><button type="submit" class="btn">Enviarme el código</button></div></form>`);
  }
  async function traerPaso2() {
    const c = sb(); if (!c) return;
    let r;
    try { r = await c.rpc('mesa_turno_ver', { dispositivo: DISP0() }); }
    catch (e) { return X().showDialog('nube', capaDlg('No se ha podido mirar el servidor', `<p class="nubep">${esc(e && e.status === 0 ? 'Sin conexión.' : (e && e.message) || 'Error')} Vuelve a intentarlo.</p>`, '<button type="button" class="btn" data-act="close">Cerrar</button>')); }
    if (!r || r.ok !== true) return X().showDialog('nube', capaDlg('Esta cuenta no es la de tu Mesa', '<p class="nubep">Has entrado, pero el servidor no la reconoce como la dueña de la Mesa.</p>', '<button type="button" class="btn" data-act="close">Cerrar</button>'));
    if (!(r.orden > 0)) return X().showDialog('nube', capaDlg('Tu Mesa aún no está en el servidor', '<p class="nubep">Se sube desde el ordenador principal (la mudanza). Este navegador sigue como estaba.</p>', '<button type="button" class="btn" data-act="close">Cerrar</button>'));
    const nC = (X().CL || []).length, nF = (await X().nubeAlmacen.claves('files').catch(() => [])).length, nT = (await X().nubeAlmacen.claves('tareas').catch(() => [])).length;
    const hay = nC + nF + nT > 0, que = [nC && `${nC} ${nC === 1 ? 'cliente' : 'clientes'}`, nF && `${nF.toLocaleString('es-ES')} ${nF === 1 ? 'foto' : 'fotos'}`, nT && `${nT} ${nT === 1 ? 'tarea o nota' : 'tareas y notas'}`].filter(Boolean).join(', ');
    const enOtro = r.tiene && r.tiene.dispositivo ? `<p class="nubep">Ahora está abierta en ${esc(nombreDe(r.tiene.dispositivo))}: al traerla, la pedirás aquí y ese ordenador subirá lo suyo y se pausará.</p>` : '';
    setTimeout(() => { const b = D.querySelector('.detail:not([hidden]) [data-nube="traer-si"]'); if (b) b.focus(); }, 0);
    X().showDialog('nube', capaDlg('Traer tu Mesa aquí', (hay ? `<p class="nubep">Este navegador ya tiene una Mesa (${esc(que)}). <b>Lo de aquí se aparta</b>: no se sube ni se borra, y queda en «Nube → Quedó sin subir» para mirarlo. Las fotos que sean las mismas que arriba se quedan como originales.</p>` : '<p class="nubep">Se baja tu Mesa entera; las fotos, cuando las veas.</p>') + enOtro,
      '<button type="button" class="btn2" data-act="close">Cancelar</button><button type="button" class="btn" data-nube="traer-si">Traer tu Mesa</button>'));
  }
  const capaDlg = (h, p, botones) => `<button class="x" data-act="close" aria-label="Cerrar">×</button><h3>${h}</h3>${p}<div class="form"><div class="row">${botones}</div></div>`;
  async function alEnviarTraer(e) {
    const f = e.target.closest && e.target.closest('form[data-nubeform]'); if (!f) return;
    e.preventDefault(); e.stopPropagation();
    const c = sb(), err = f.querySelector('.ferr'), btn = f.querySelector('button[type=submit]');
    const mal = m => { m = String(m || 'No se pudo').trim(); m = m[0].toUpperCase() + m.slice(1); if (!/[.!?]$/.test(m)) m += '.'; err.textContent = m; err.hidden = false; btn.disabled = false; };
    if (!c) return mal('Esta Mesa no tiene servidor.');
    btn.disabled = true; err.hidden = true;
    try {
      if (f.dataset.nubeform === 'correo') {
        const correo = f.correo.value.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return mal('Ese correo no parece bien escrito.');
        await c.pedirCodigo(correo); dlgTraer('codigo', correo);
      } else { await c.verificarCodigo(f.correo.value, f.codigo.value); await traerPaso2(); }
    } catch (x) { mal(x.message || String(x)); }
  }
  function traerEmpezar() { const c = sb(); if (!c) return; if (c.usuario()) traerPaso2(); else dlgTraer(); }
  async function traerSi() {
    if (X().NUBE.activa) return;
    lsS(TRAER, '1'); lsS(ACTIVA, '1');
    try { if (M.flush) await M.flush(); } catch (e) { /* */ }
    recarga();
  }

  // ---------- clics ----------
  function alClic(e) {
    const b = e.target.closest && e.target.closest('[data-nube]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const a = b.dataset.nube;
    // a window that only looks («mira», varias ventanas lote 3, D-555) writes nothing here nor on the server: «Visto», a device's
    // answer, «quedó sin subir» and bringing the Mesa wait for the window with the turn. Taking the turn (usar, esperar, forzar) goes on
    if (X().mira && /^(visto|mio|ajeno|ajeno-si|encima|descartar|encima-todo|descartar-todo|traer|traer-si|originales-parar|originales-seguir)$/.test(a)) return;
    if (a === 'panel') { if (ESTADO.fase === 'sin_codigo' && M.entrada) M.entrada.pedirCodigo(); else panel(); }
    else if (a === 'usar') usarAqui();
    else if (a === 'esperar') usarAqui({ esperar: true });   // «Esperar más»: the 20 s, also with the other quiet (D-268)
    else if (a === 'forzar') forzar(b.dataset.visto);
    else if (a === 'cancelar') cancelar();
    else if (a === 'recargar') recarga();
    else if (a === 'entrar') { if (entradaActiva()) recarga(); else if (M.web && M.web.entrar) M.web.entrar(); }
    else if (a === 'visto') visto(b.dataset.id);
    else if (a === 'mio') mio(b.dataset.id, b);
    else if (a === 'ajeno') ajeno(b.dataset.id);
    else if (a === 'ajeno-si') ajenoSi(b.dataset.id, b);
    else if (a === 'encima' || a === 'descartar') reconciliar(a, false, b);
    else if (a === 'originales-parar' || a === 'originales-seguir') pausaMudanza(a === 'originales-parar');
    else if (a === 'encima-todo') reconciliar('encima', true, b);
    else if (a === 'descartar-todo') reconciliar('descartar', true, b);
    else if (a === 'traer') traerEmpezar();
    else if (a === 'traer-si') traerSi();
  }
  on(D, 'click', alClic, true);
  on(D, 'submit', alEnviarTraer, true);

  // ---------- window.MESA.nube (para Claude) ----------
  M.nube = {
    version: VERSION,
    // lo que Finanzas pide (D-847): ahora mismo, sin esperar a la siguiente mirada; solo con la Mesa cogida
    buzon: () => (N && X().NUBE.activa && !X().mira ? N.buzon() : Promise.resolve({ hechas: 0, dichas: 0 })),
    // Enciende la nube en este navegador y recarga: al abrir, primero baja (con el OK de Kevin en la Mesa real).
    activar: async (op = {}) => {
      if (!sb()) return { error: 'sin proyecto: en una copia de este Mac, pon mesa-web-proyecto (el de pruebas)' };
      if (!sb().usuario()) return { error: 'sin sesión: entra antes con «Web del cliente»' };
      // el primer ordenador (la mudanza) sube lo suyo; uno que nunca bajó nada, con arriba ya una Mesa, la trae (lote 4)
      if (!op.primero) {
        let r = null; try { r = await sb().rpc('mesa_turno_ver', { dispositivo: DISP0() }); } catch (e) { return { error: 'sin conexión con el servidor' }; }
        const m = await X().nubeAlmacen.meta().catch(() => ({}));
        if (r && r.ok && r.orden > 0 && !(m.cursor > 0)) return { error: 'arriba ya hay una Mesa y este navegador nunca bajó nada: usa «Entrar y traer tu Mesa» (o activar({primero: true}) si de verdad es el ordenador de la mudanza)' };
      }
      lsS(ACTIVA, '1'); try { if (M.flush) await M.flush(); } catch (e) { /* */ }
      setTimeout(() => recarga(), 50);
      return { ok: true, recargando: true, dispositivo: DISP0() };
    },
    // La apaga: sube lo que pueda, suelta el turno y deja de hacer nada; el diario sigue apuntando (D-250).
    desactivar: async () => {
      clearInterval(pulso); clearInterval(mirarMacT); mirarMacT = 0; if (N) await N.parar();
      if (OR) OR.cortar(); OR = null;
      lsS(ACTIVA, null); X().NUBE.activa = false; X().NUBE.alApuntar = null; ESTADO = { fase: 'apagada' }; pintar();
      return { ok: true };
    },
    // La mudanza (lote 5, D-259): sube todos los almacenes (no solo el diario), se puede cortar y repetir; con su avance en la
    // cabecera. Después, comprobar(): solo un resumen.
    subirTodo: async () => {
      if (!X().NUBE.activa || !N) return { error: 'la nube no está encendida en este navegador' };
      if (X().mira) return { error: 'esta ventana solo mira: lo hace la ventana con el turno' };   // D-555
      TODO = { hechos: 0, total: 0 }; pintar();
      try { return await N.subirTodo({ progreso: p => { TODO = p; pintar(); } }); }
      finally { TODO = null; pintar(); }
    },
    comprobar: async () => {
      if (!X().NUBE.activa || !N) return { error: 'la nube no está encendida en este navegador' };
      if (X().mira) return { error: 'esta ventana solo mira: lo hace la ventana con el turno' };   // D-555
      const r = await N.comprobar({ rutas: async () => { const s = new Set(); for (const a of ['files', 'tfotos', 'cfacturas', 'tareas']) for (const n of await AL().listar('mesa', a)) s.add(a + '/' + n); return s; } });
      return MOVIL_G ? r : { ...r, originales: await M.nube.comprobarOriginales() };   // y cada original de aquí, entero arriba (D-1076): aparte, su «verde» es suyo
    },
    // The shadow (D-1025): what the Mac would send as changes, compared with what it sends. Only counts, kept between reloads
    sombra: async () => {
      if (!X().NUBE.activa || !N) return { error: 'la nube no está encendida en este navegador' };
      if (!N.sombra) return { error: 'aquí no se calcula: solo en el Mac' };
      const r = await N.sombra(), f = t => (t == null ? null : new Date(t).toISOString());
      return { ...r, desde: f(r.desde), siembra: r.siembra && { ...r.siembra, fin: f(r.siembra.fin) } };
    },
    fotos: () => ({ enCola: COLA.size, fotos: fotosEnCola(), subidas: FOTOS.subidas, bajadas: FOTOS.bajadas, error: FOTOS.error, fallos: FALLOS.size, porque: [...new Set([...FALLOS.values()].map(e => e.message))].slice(0, 3) }),
    // The originals (D-1063): how many are left to go up whole, those that stay only here and why, and the one going up
    originales: () => (OR ? { ...OR.info(), motivos: QUEDA } : { error: MOVIL_G ? 'solo en el Mac' : 'la nube no está encendida en este navegador' }),
    // la mudanza de los que ya estaban (D-1072): empezarla o seguirla; cómo va; pararla y seguirla; y mirar cada original de aquí arriba (solo lee)
    mudarOriginales, mudanza: () => (OR ? OR.mudanza() : null), pararOriginales: () => pausaMudanza(true), seguirOriginales: () => pausaMudanza(false),
    comprobarOriginales: async () => { const no = puedeMudar(); if (no) return { verde: false, error: no }; try { return await OR.comprobar(); } catch (e) { return { verde: false, error: (e && e.message) || String(e) }; } },
    _originales: () => OR, _ticOriginales: () => ticOriginales(), _tiempo: quedaTiempo,   // la batería
    _traerResto: () => traerResto(), _verificar: () => verificarOriginales(), _traer: () => traerEmpezar(), _copia: (blob, w, h) => trabajo({ op: 'copia', blob, w, h }),
    estado: async () => {
      const e = N ? N.estado() : { fase: 'apagada' };
      return { activa: X().NUBE.activa, dispositivo: X().NUBE.activa ? DISP0() : lsG(DISP_K) || null, nombre: X().NUBE.activa ? nombreDe(DISP0()) : null, modo: X().NUBE.modo, ...e,
        sinSubirLista: (await X().nubeAlmacen.sinSubir().catch(() => [])).map(x => ({ almacen: x.a, clave: x.k, motivo: x.motivo, mensaje: x.mensaje, borrado: x.borrado })), avisos: AVS.length };
    },
    avisosHTML, avisosTit: () => (X().NUBE.activa ? AVS.slice().reverse().map(f => avisoTexto(f)[0]) : []), avisos: () => AVS.slice(), avisosN: () => (X().NUBE.activa ? AVS.length : 0), nombreDe,
    // the phone (D-268): look, take the Mesa, let it go, force it without reloading; its face hears every state and change
    mirar: () => (N && !DORMIDA ? N.mirar() : Promise.resolve({ error: 'apagada' })), tomar: op => (N && !DORMIDA ? N.tomar(op) : Promise.resolve({ error: DORMIDA ? 'dormida' : 'apagada' })),
    soltar: () => (N && !DORMIDA ? N.soltar() : Promise.resolve(DORMIDA ? { error: 'dormida' } : { hecho: true })), retener: v => { if (N && !DORMIDA) N.retener(v); },
    forzarAqui: visto => (N && !DORMIDA ? N.forzar(+visto) : Promise.resolve({ error: DORMIDA ? 'dormida' : 'apagada' })),   // a sleeping tab touches nothing (review 2, point 7)
    subirEncima: claves => (N && !DORMIDA ? N.subirEncima(claves) : Promise.resolve({ error: DORMIDA ? 'dormida' : 'apagada' })), descartar: claves => (N && !DORMIDA ? N.descartar(claves) : Promise.resolve({ error: DORMIDA ? 'dormida' : 'apagada' })),
    archivo: (a, k, ruta) => archivoFoto(a, k, ruta),   // a task's or a session's photo, when the phone shows it (D-271)
    sinSubir: () => X().nubeAlmacen.sinSubir(), estadoYa: () => (N ? N.estado() : { fase: 'apagada' }), conTurno: () => !!(N && N.conTurno()),
    alEstado: f => { CARA.add(f); return () => CARA.delete(f); },
    _dormir: () => { DORMIDA = true; clearInterval(pulso); clearInterval(mirarT); if (N && N.dormir) N.dormir(); },   // another tab of this phone took over: this one does nothing more (it never lets the Mesa go: it is the same device)
    _abrir: abrir, _nucleo: () => N, _panel: panel,
    // varias ventanas, lot 5 (D-566, D-567): «Usar aquí» from the window that looks; whose editor has changes not applied; one look
    _usar: () => usarAqui(),
    _editorOtro: async () => { if (!N || !N.ver) return null; const r = await N.ver(); const t = r && !r.tuyo && r.tiene; return t && t.editor === true ? { dispositivo: t.dispositivo, nombre: nombreDe(t.dispositivo) } : null; },
    _mirarMac: pedida => mirarMac(!!pedida), _cancelar: () => cancelar(),
    // solo para la batería: el estado pintado, los avisos releídos y un núcleo con un servidor de mentira (nunca la red)
    _estado: e => { ESTADO = { cola: 0, sinSubir: 0, ...e }; estilar(); pintar(); },
    _releerAvisos: async () => { AVS = await X().nubeAlmacen.avisos().catch(() => []); estilar(); return AVS.length; },
    _con: (servidor, almacenamiento) => { N = null; ALM_TEST = almacenamiento || null; const c = { rpc: servidor.rpc }; N = G.NubeNucleo.crear({ servidor: c, almacen: X().nubeAlmacen, reloj: { ahora: () => Date.now(), esperar: ms => new Promise(r => setTimeout(r, ms)) }, dispositivo: DISP0(), app: M.version, archivo: archivoHook, movil: MOVIL_G, mirando: () => !!X().mira, cambios: MOVIL_G ? null : G.NubeCambios, efectos: (MOVIL_G ? efectosMovil : x => x)({ ...efBuzon, pausar, ...(MOVIL_G ? {} : { editor: edAqui }), recargar: () => alVolver(() => { try { if (X().vvGuardarVista) X().vvGuardarVista(); } catch (e) { /* */ } N._recargas = (N._recargas || 0) + 1; }), estado: e => { ESTADO = e; pintar(); }, sesionCerrada: () => { if (M.entrada && M.entrada.sesionCerrada) M.entrada.sesionCerrada(); } }) }); X().NUBE.alApuntar = () => N.cambio(); N_RPC = c; PARTES_O = null; FASE_O = ''; OR = nuevaCola(); return N; },
    _trae: () => trO(),   // para las pruebas: lo prestado (D-1092)
    _soltar: () => { clearInterval(pulso); clearInterval(mirarT); clearInterval(mirarMacT); mirarMacT = 0; FOTOS_ARCH.clear(); unaFoto = Promise.resolve(); N = null; OR = null; N_RPC = null; PARTES_O = null; TR = null; ALM_TEST = null; X().NUBE.alApuntar = null; ESTADO = { fase: 'apagada' }; COLA.clear(); FALLOS.clear(); HU.clear(); SUBIDOS.clear(); CON_FOTO.clear(); REG = null; pintar(); },
    _off: () => { OFF.splice(0).forEach(f => f()); clearInterval(pulso); clearInterval(mirarMacT); mirarMacT = 0; }
  };
  if (X().NUBE.activa) { sb().alCambiar(u => { const n = sb().nivel && sb().nivel(); if (u && N && (ESTADO.fase === 'sin_sesion' || (ESTADO.fase === 'sin_codigo' && n && n.aal === 'aal2'))) N.reintentar(); }); if (!MOVIL_G) trasArmazon(() => pintar()); }
  else if (conTraer() && !MOVIL_G) trasArmazon(() => pintar());   // (solo se ve en la cabecera si este navegador no tiene Mesa; el móvil no tiene cabecera)
  function estilar() { if (!D.getElementById('mesa-nube-css')) X().estilo('mesa-nube-css', ESTILO); }
  (G.MESA_CARGA = G.MESA_CARGA || {}).nube = 'ok';
  const ICO = d => `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.33' stroke-linecap='round' stroke-linejoin='round'%3E${d.replace(/<path d='/g, "%3Cpath vector-effect='non-scaling-stroke' d='").replace(/'\/>/g, "'/%3E").replace(/<circle /g, "%3Ccircle vector-effect='non-scaling-stroke' ").replace(/<line /g, "%3Cline vector-effect='non-scaling-stroke' ")}%3C/svg%3E")`;
  const I_TRAER = ICO("<path d='M12 13v8l-4-4'/><path d='m12 21 4-4'/><path d='M4.393 15.269A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.436 8.284'/>");
  const I_OK = ICO("<path d='m17 15-5.5 5.5L9 18'/><path d='M5 17.743A7 7 0 1 1 15.71 10h1.79a4.5 4.5 0 0 1 1.5 8.742'/>");
  const I_SUBE = ICO("<path d='M12 13v8'/><path d='M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242'/><path d='m8 17 4-4 4 4'/>");
  const I_OFF = ICO("<path d='m2 2 20 20'/><path d='M5.782 5.782A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.307-.193'/><path d='M21.532 16.5A4.5 4.5 0 0 0 17.5 10h-1.79A7.008 7.008 0 0 0 10 5.07'/>");
  const I_PAUSA = ICO("<circle cx='12' cy='12' r='10'/><line x1='10' x2='10' y1='15' y2='9'/><line x1='14' x2='14' y1='15' y2='9'/>");
  const I_ALERTA = ICO("<path d='m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3'/><path d='M12 9v4'/><path d='M12 17h.01'/>");
  const I_PORTATIL = ICO("<path d='M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16'/>");   // Lucide laptop
  const I_MOVIL = ICO("<rect width='14' height='20' x='5' y='2' rx='2' ry='2'/><path d='M12 18h.01'/>");   // Lucide smartphone
  const I_ESCUDO = ICO("<path d='M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z'/><path d='M12 8v4'/><path d='M12 16h.01'/>");
  const ESTILO = `#mesa .nubest{flex:none;align-self:center;display:inline-flex;align-items:center;gap:6px;height:28px;max-width:340px;margin:0 2px 0 4px;padding:0 10px 0 8px;border:0;border-radius:var(--r-pill);background:none;color:var(--mute);font:inherit;font-size:12px;white-space:nowrap;cursor:pointer;transition:background var(--d1) ease-out,color var(--d1) ease-out}
#mesa .nubest[hidden]{display:none}
#mesa .nubest:hover{background:var(--bg-2);color:var(--ink)}#mesa .nubest:active{transform:scale(.97)}
#mesa .nubest::before{content:'';flex:none;width:14px;height:14px;background:currentColor;-webkit-mask:${I_OK} center/contain no-repeat;mask:${I_OK} center/contain no-repeat}
#mesa .nubest[data-k="sube"]::before{-webkit-mask-image:${I_SUBE};mask-image:${I_SUBE}}
#mesa .nubest[data-k="off"]::before{-webkit-mask-image:${I_OFF};mask-image:${I_OFF}}
#mesa .nubest[data-k="traer"]::before{-webkit-mask-image:${I_TRAER};mask-image:${I_TRAER}}
#mesa .nubest[data-k="traer"]{color:var(--ink-2)}
#mesa .nubest[data-k="pausa"]::before{-webkit-mask-image:${I_PAUSA};mask-image:${I_PAUSA}}
#mesa .nubest:is([data-k="off"],[data-k="pausa"],[data-k="aviso"]){color:var(--ink-2)}
#mesa .nubest[data-k="aviso"]::before{background:var(--chg);-webkit-mask-image:${I_ALERTA};mask-image:${I_ALERTA}}
#mesa .detail[data-dlg="nube"]{z-index:21}
#mesa .nubest .nubest-t{overflow:hidden;text-overflow:ellipsis}#mesa .nubest .nubest-q{color:var(--red);font-weight:400}
@media (max-width:1100px){#mesa .nubest{max-width:200px}#mesa .nubest[data-k="ok"] .nubest-t{display:none}#mesa .nubest[data-k="ok"]{padding:0 8px}}
@media (max-width:760px){#mesa .nubest:not([data-k="traer"]) .nubest-t{display:none}#mesa .nubest{padding:0 8px}}
@media (prefers-reduced-motion:reduce){#mesa .nubest:active{transform:none}}
#mesa .nubedlg .nubeesp{color:var(--mute)}
#mesa .dlg .nubep{margin:0 0 12px;color:var(--mute);font-size:13px;line-height:1.5}#mesa .dlg .nubep b{color:var(--ink);font-weight:400}
#mesa .dlg .nubeh{margin:4px 0 6px;font-size:13px;font-weight:800;display:flex;gap:8px;align-items:center;letter-spacing:-.02em}#mesa .dlg .nubeh span{color:var(--red)}
#mesa .dlg .nubel{list-style:none;margin:0 0 12px;padding:0;max-height:300px;overflow:auto;display:flex;flex-direction:column;border-top:1px solid var(--line)}
#mesa .nubefila{display:flex;align-items:center;gap:12px;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line);font-size:13px}
#mesa .nubefila div{display:flex;flex-direction:column;gap:2px;min-width:0}#mesa .nubefila b{font-weight:400;color:var(--ink);overflow-wrap:anywhere}#mesa .nubefila span{color:var(--mute);font-size:12px}
#mesa .nubeacc{display:flex;gap:12px;flex:none}#mesa .nubeacc .lnk{font-size:12px;min-height:32px}
#mesa .pp-av.nubeav{display:grid;grid-template-columns:42px 20px minmax(0,1fr) auto;column-gap:8px;row-gap:0;background:var(--chg-soft);cursor:default}
#mesa .pp-av.nubeav .pp-avs{display:none}#mesa .pp-av.nubeav :is(.pp-cu,.pp-afoto){grid-row:1 / span 2;align-self:center}#mesa .pp-av.nubeav .pp-afoto{width:20px}#mesa .pp-av.nubeav :is(.pp-nm,.pp-est){grid-column:3;white-space:normal}#mesa .pp-av.nubeav .pp-nm{font-size:13.5px}#mesa .pp-av.nubeav .pp-nm b{font-weight:400}#mesa .pp-av.nubeav .pp-est{font-size:12.5px;color:var(--ink-2)}#mesa .pp-av.nubeav .pp-cu{font-size:12.5px;line-height:1.25}#mesa .nubemas{margin:6px 10px 0}
#mesa .pp-av.nubeav .nubevisto{grid-column:4;grid-row:1 / span 2;font-size:12px;min-height:32px;padding:4px 6px}
#mesa .pp-av.nubeav .pp-cu{color:var(--chg);font-weight:400}
#mesa .nubeico::before{content:'';width:16px;height:16px;background:var(--chg);-webkit-mask:${I_ESCUDO} center/contain no-repeat;mask:${I_ESCUDO} center/contain no-repeat}
#mesa .nubeico.apmac::before{-webkit-mask-image:${I_PORTATIL};mask-image:${I_PORTATIL}}#mesa .nubeico.apmovil::before{-webkit-mask-image:${I_MOVIL};mask-image:${I_MOVIL}}
#mesa .pp-av.nubeav.ap{grid-template-columns:42px 20px minmax(0,1fr);padding-bottom:9px}
#mesa .pp-av.nubeav .nubeacc{grid-column:3;grid-row:3;display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;margin-top:7px}
#mesa .pp-av.nubeav .nubemio{min-height:28px;padding:0 12px;font-size:12px}
#mesa .pp-av.nubeav .nubeajeno{min-height:28px;padding:4px 2px;font-size:12px;color:var(--red)}
#mesa .pp-av.nubeav .nubeotro{font-size:12px;color:var(--mute)}#mesa .pp-av.nubeav .nubeaqui{min-height:28px;padding:4px 2px;font-size:12px}
#mesa .detail .btn.danger{background:var(--red);color:var(--bg) !important}#mesa .detail .btn.danger:hover:not(:disabled){background:color-mix(in srgb,var(--red) 86%,var(--ink))}`;
})(typeof window !== 'undefined' ? window : globalThis);
