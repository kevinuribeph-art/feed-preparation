// cambios.js · 1.1 · el motor de cambios (D-1002 a D-1007): qué cambió en un registro, campo a campo, y cómo se suma lo de varios
// aparatos sin perder nada. Puro: ni DOM, ni IndexedDB, ni red, ni la hora del aparato, ni `window.MESA`. Trabaja con cada registro
// en la forma en que viaja (`NubeNucleo.serializar`: JSON, y cada archivo, su referencia). Lo llama nube.js, en sombra: calcula y comprueba, y sube como siempre (D-1024).
// Se prueba en Node, sin red: `node tests/cambios.mjs`.
//
//   NubeCambios.diferencia(base, valor, almacen)          → [cambio, …]
//   NubeCambios.aplicar(valor, cambios)                   → { valor, choques }
//   NubeCambios.fusionar(base, local, remoto, almacen)    → { valor, choques }: lo remoto con lo de aquí encima
//   NubeCambios.insistir(choque)                          → [cambio, …]: «me quedo la mía», para uno de los de `fusionar`
//
// Un cambio es JSON: { r, de, a } y, si hace falta, algo más.
//   r    la ruta: una clave, {id} (el elemento con ese id de una lista) o {v} (ese valor en una lista de sueltos). [] es el registro
//   de   lo que había; si no está, no había nada (null es un valor como otro)
//   a    lo que queda; si no está, se quita
//   f    'sello' (una marca de hora: gana la más nueva), 'primera' (gana la más vieja) o 'sola' (la Mesa la recalcula: entra la última).
//        Ninguna pregunta
//   op   'orden' (de y a: los ids, en su orden) · 'grupo' (los campos k, que solo tienen sentido juntos) · 'hay' (una lista o un mapa
//        recién hecho: que esté o que no)
//   tras, ante   al meter en una lista: el de delante y el de detrás
//   m    cuántos de los que lo llevan, contando hacia arriba, son una lista o un mapa: si no están, es como si estuvieran vacíos
//   x    lo que no cuenta al comparar (lo que la Mesa recalcula dentro)
//   si   solo vale mientras su objeto siga en ese momento (su `v`) · p   el campo con el que un elemento cuelga de otro de su lista
// Un cambio entra si lo que vio sigue ahí; si ya está hecho, no hace nada; si hay otra cosa, es un choque y no se aplica: el cambio,
// con `hay` (lo que hay; si no está, nada) y, si ya no existe lo que lo llevaba, `falta`: cuántos pasos de su ruta siguen ahí. Lo que
// se le enseña a alguien sale de `fusionar`: ahí lo que ya no está viene entero, no solo el campo.
(function (G) {
  'use strict';
  const VERSION = '1.1';

  // ---------- las reglas de cada almacén ----------
  // Rutas con puntos: `[]`, el elemento de una lista por id; `*`, cualquier clave. Lo que no está aquí va campo a campo; una lista de
  // objetos con id, por id; cualquier otra lista, entera; y toda marca `at` o `…At` con una fecha dentro, como 'sello'.
  //   pieza    se cambia entera: media de aquí y media de allí daría algo que nadie ha visto
  //   mapa     sus claves son datos (una foto, un tipo de aviso): cada una por su lado, aunque el mapa no estuviera
  //   sueltas  una lista de ids sueltos: cada uno entra y sale por su lado
  //   sola     la recalcula la Mesa: nunca pregunta (en una lista por id, su orden)
  //   sello    gana la más nueva (en un registro o una pieza, la de su `at`)
  //   primera  gana la más vieja
  //   mientras lo que se sabe de una espera (`v`: cuál): sus horas valen mientras sea la misma; si es otra, entera, la última
  const REGLAS = {
    boards: {
      slots: 'sola', 'slots[].name': 'sola', 'slots[].notionName': 'sola', 'slots[].hold': 'sola', 'slots[].esperaCliente': 'mientras', 'slots[].esperaCliente.desde': 'primera', 'slots[].esperaCliente.enviada': 'primera', esperaDesde: 'sola', pasos: 'sola',
      'slots[].estado': 'pieza', 'slots[].caption': 'pieza', 'slots[].uploaded': 'pieza', 'slots[].video': 'pieza', 'slots[].ubicacion': 'pieza', 'slots[].guias': 'pieza',
      'slots[].design.out': 'sola', 'slots[].design.sig': 'sola', 'slots[].design.sigs': 'sola', 'slots[].design.acc': 'sola', 'slots[].design.avisos': 'sola', 'slots[].design.avisosPor': 'sola', 'slots[].design.known': 'sola',
      historias: 'sola', 'historias[].name': 'sola', 'historias[].zernio': 'pieza',
      crops: 'mapa', 'crops.*': 'pieza',
      prev: 'sola', 'prev[].name': 'sola', 'prev[].type': 'sola', 'prev[].date': 'sola', 'prev[].src': 'sola', 'prev[].base': 'sola', 'prev[].fmt': 'sola',
      tray: 'sueltas'
    },
    bandejas: { '': 'mapa', tray: 'sueltas', 'carpetas[].files': 'sueltas' },
    clients: { libre: 'mapa', 'libre.logos': 'sueltas', 'libre.historiasKit': 'sola', 'libre.historiasKitIds': 'sola', 'libre.plantillas[].comp': 'pieza', 'libre.plantillas[].historia': 'pieza', acuerdo: 'pieza', cuota: 'pieza', ubicaciones: 'sueltas' },
    tareas: {
      hecha: 'sello', entrega: 'mapa', 'sesion.apartados[].material.hechos': 'sueltas', 'sesion.apartados[].pestanas[].items[].fotos': 'sueltas', 'sesion.apartados[].grupos[].fotos': 'sueltas'
    },
    meses: { '': 'mapa', porque: 'pieza', resumen: 'pieza' },
    estilos: { secciones: 'mapa' },
    enviados: { '': 'sello' },   // lo último que se envió de cada publicación: manda el último envío, entero
    avisos: { '': 'mapa', auto: 'mapa', tipos: 'mapa', 'tipos.*': 'pieza' }
  };
  // Campos que solo tienen sentido juntos: si cambia uno, viajan todos. Por el sitio que los lleva ('', el registro)
  const ESTADO = ['estado', 'motivo'];
  const GRUPOS = {
    boards: {
      'slots[]': [['photos', 'libre', 'design']],                               // las diapositivas de una publicación van por la foto que las dibuja
      'historias[]': [['photos', 'libre'], ['date', 'postDate'], ['cancelada', 'porPost']]   // cuándo es, y a qué día de su publicación corresponde
    },
    clients: { '': [ESTADO] },
    cobros: { '': [['base', 'importe', 'iva']] },                               // el dinero de un cobro cuadra o no cuadra
    acuerdos: { '': [['base', 'desde', 'importe', 'iva', 'meses', 'pago']] },
    tareas: { '': [['cliente', 'clientes', 'personal'], ['fecha', 'fin', 'hora'], ESTADO] }   // de quién es · cuándo es
  };
  // Las listas en las que un elemento cuelga de otro por su id: el campo que lo dice (una carpeta dentro de otra)
  const CUELGAN = { bandejas: { 'carpetas[]': 'parent' } };
  // las rutas de `REGLAS` que no cuentan al comparar, vistas desde una de ellas: {'slots[]': ['name', …]}
  const MUDAS = {};
  function mudas(alm, ruta) {
    const c = MUDAS[alm] || (MUDAS[alm] = {});
    if (c[ruta]) return c[ruta];
    const t = REGLAS[alm] || {}, pre = ruta ? ruta + '.' : '';
    return (c[ruta] = Object.keys(t).filter(k => k && k !== ruta && k.startsWith(pre) && (t[k] === 'sola' || t[k] === 'sello' || t[k] === 'mientras')).map(k => k.slice(pre.length)));
  }

  // ---------- los valores ----------
  const de_ = (o, k) => tiene(o, k) ? o[k] : undefined;
  const tiene = (o, k) => Object.prototype.hasOwnProperty.call(o, k) && o[k] !== undefined;
  const esObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const esRef = x => esObj(x) && typeof x.__blob === 'string';
  const llano = x => esObj(x) && !esRef(x);
  const claves = o => Object.keys(o).filter(k => o[k] !== undefined);
  const vacio = x => Array.isArray(x) ? !x.length : !claves(x).length;
  const nada = x => x === undefined || (!!x && typeof x === 'object' && !esRef(x) && vacio(x));   // una lista o un objeto vacíos, y que no estén: lo mismo
  function pon(o, k, v) { if (k === '__proto__') Object.defineProperty(o, k, { value: v, enumerable: true, configurable: true, writable: true }); else o[k] = v; }
  function copia(x) {
    if (Array.isArray(x)) return x.map(e => e === undefined ? null : copia(e));
    if (!esObj(x)) return x;
    const p = Object.getPrototypeOf(x); if (p !== null && Object.getPrototypeOf(p) !== null) return x;   // un Blob, si lo hubiera: el mismo
    const o = {}; for (const k of claves(x)) pon(o, k, copia(x[k])); return o;
  }
  // el mismo valor, sin mirar el orden de las claves (jsonb las ordena)
  function igual(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return (a === undefined ? null : a) === (b === undefined ? null : b) && (a === undefined) === (b === undefined);
    if (Array.isArray(a)) { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (!igual(a[i] === undefined ? null : a[i], b[i] === undefined ? null : b[i])) return false; return true; }
    const ka = claves(a); if (ka.length !== claves(b).length) return false;
    for (const k of ka) if (!tiene(b, k) || !igual(a[k], b[k])) return false;
    return true;
  }
  // Una hora: un número (ms), un texto ISO o lo que lleva su `at`. Sin reloj: solo se leen las que ya vienen escritas
  const FECHA = /^\d{4}-\d\d-\d\dT\d\d:\d\d/;
  const hora = v => typeof v === 'number' ? v : typeof v === 'string' ? (FECHA.test(v) ? Date.parse(v) : NaN) : llano(v) ? hora(v.at) : NaN;
  const esMarca = (k, v) => /^at$|[a-z\d]At$/.test(k) && (v === null || v === '' || (!esObj(v) && !Number.isNaN(hora(v))));
  // El valor sin lo que no cuenta: sus marcas de hora, las rutas `x` (lo que la Mesa recalcula) y lo vacío. Un archivo, por su huella
  const tramos = x => (x || []).map(p => p.replace(/\[\]/g, '.[]').split('.'));
  function limpio(x, fuera) {
    const baja = k => fuera.filter(f => f.length > 1 && (f[0] === k || (f[0] === '*' && k !== '[]'))).map(f => f.slice(1));
    if (Array.isArray(x)) { const f = baja('[]'); return x.map(e => limpio(e, f)); }
    if (!esObj(x)) return x;
    if (esRef(x)) return { __blob: String(x.sha256 || '') };
    const o = {};
    for (const k of claves(x)) {
      if (esMarca(k, x[k]) || (fuera.some(f => f.length === 1 && (f[0] === k || f[0] === '*')) && !conId(x[k]))) continue;
      const v = limpio(x[k], baja(k)); if (!nada(v)) pon(o, k, v);
    }
    return o;
  }
  const mismo = (a, b, x) => igual(a, b) || (a !== undefined && b !== undefined && igual(limpio(a, tramos(x)), limpio(b, tramos(x))));

  // ---------- las listas ----------
  const txt = v => String(v);
  // de objetos con su id, sin repetir (vacía no lo es: lo dice la otra)
  function conId(l) {
    if (!Array.isArray(l) || !l.length) return false;
    const s = new Set();
    for (const e of l) { if (!llano(e) || (typeof e.id !== 'string' && typeof e.id !== 'number') || s.has(txt(e.id))) return false; s.add(txt(e.id)); }
    return true;
  }
  const deSueltos = l => Array.isArray(l) && l.every(e => typeof e === 'string' || typeof e === 'number') && new Set(l.map(txt)).size === l.length;
  // cómo se miran dos listas: 'id', 'v' (de sueltos) o nada (enteras). La que falta o está vacía va con la otra
  function clase(a, b, sueltas) {
    const la = a === undefined || (Array.isArray(a) && !a.length), lb = b === undefined || (Array.isArray(b) && !b.length);
    if (la && lb) return null;
    if (sueltas) return (la || deSueltos(a)) && (lb || deSueltos(b)) ? 'v' : null;
    return (la || conId(a)) && (lb || conId(b)) ? 'id' : null;
  }
  const suId = (e, t) => t === 'id' ? e.id : e;
  const paso = (e, t) => t === 'id' ? { id: e.id } : { v: e };

  // ---------- qué cambió ----------
  function diferencia(base, valor, almacen) {
    const T = REGLAS[almacen] || {}, quita = [], out = [];
    const hay = x => x !== undefined && x !== null;
    const B = hay(base) ? base : undefined, V = hay(valor) ? valor : undefined;
    const c = (r, de, a, mas) => {
      const o = { r }; if (de !== undefined) o.de = copia(de); if (a !== undefined) o.a = copia(a);
      return Object.assign(o, mas);
    };
    // un valor entero que cambia: con lo que no cuenta dentro, si lo hay
    const entero = (r, p, de, a, mas) => {
      const x = (llano(de) || Array.isArray(de)) ? mudas(almacen, p) : [];
      return c(r, de, a, x.length ? { x: x.slice(), ...mas } : mas);
    };
    if (B === undefined && V === undefined) return out;
    const muerto = v => !!v && v.borrado === true;                       // una lápida: el registro borrado que se queda para decirlo
    if (V === undefined || (B === undefined && T[''] !== 'mapa') || muerto(B) || muerto(V)
      || !llano(V) || (B !== undefined && !llano(B))) return igual(B, V) ? out : [entero([], '', B, V, T[''] === 'sello' || (muerto(B) && muerto(V)) ? { f: 'sello' } : null)];
    if (T[''] === 'sello') return igual(B, V) ? out : [entero([], '', B, V, { f: 'sello' })];
    objeto([], '', B || {}, V, B === undefined ? 1 : 0);
    if (B === undefined && !out.length) out.push({ r: [], op: 'hay', a: {} });
    return quita.concat(out);

    function objeto(r, p, b, v, m) {
      const G0 = (GRUPOS[almacen] || {})[p] || [], enGrupo = new Set();
      for (const k of G0) {
        k.forEach(q => enGrupo.add(q));
        if (k.every(q => igual(de_(b, q), de_(v, q)))) continue;
        const x = mudas(almacen, p).filter(z => k.includes(z.split('.')[0])), de = {}, a = {}; for (const q of k) { if (tiene(b, q)) de[q] = copia(b[q]); if (tiene(v, q)) a[q] = copia(v[q]); }
        out.push({ r, op: 'grupo', k: k.slice(), de, a, ...(m ? { m } : {}), ...(x.length ? { x } : {}) });
      }
      for (const k of new Set([...claves(b), ...claves(v)])) if (!enGrupo.has(k)) campo(r, p, k, de_(b, k), de_(v, k), m);
    }
    function campo(r, p, k, b, v, m) {
      if (igual(b, v)) return;
      const pre = p ? p + '.' : '', q = tiene(T, pre + k) ? pre + k : tiene(T, pre + '*') ? pre + '*' : pre + k, t = T[q], ruta = r.concat(k), mas = m ? { m } : null;
      if (t === 'sello' || (!t && (esMarca(k, b) || esMarca(k, v)) && !llano(b) && !llano(v) && !Array.isArray(b) && !Array.isArray(v))) { out.push(c(ruta, b, v, { f: 'sello', ...mas })); return; }
      if (t === 'mientras' && llano(v) && (b === undefined || (llano(b) && igual(b.v, v.v)))) {
        if (b === undefined) out.push({ r: ruta, op: 'hay', a: { v: v.v }, ...mas });
        for (const h of new Set([...claves(b || {}), ...claves(v)])) if (h !== 'v' && !igual(de_(b || {}, h), v[h])) out.push(c(ruta.concat(h), de_(b || {}, h), v[h], { f: T[q + '.' + h] || 'sello', si: v.v }));
        return;
      }
      if (t === 'mientras') { out.push(c(ruta, b, v, { f: 'sello', x: ['desde', 'enviada', 'recordado'], ...mas })); return; }   // solo si la espera sigue siendo la que vio
      const cl = clase(b, v, t === 'sueltas');
      if (cl) { lista(ruta, q, b, v, cl, t === 'sola', m); return; }
      if (t === 'sola') { out.push(c(ruta, b, v, { f: 'sola', ...mas })); return; }
      if (t === 'mapa' && (b === undefined || llano(b)) && (v === undefined || llano(v))) {
        objeto(ruta, q, b || {}, v || {}, m + 1);
        if (b === undefined && vacio(v)) out.push({ r: ruta, op: 'hay', a: {}, ...mas });
        if (v === undefined) out.push({ r: ruta, op: 'hay', de: {} });
        return;
      }
      if (llano(b) && llano(v) && (t !== 'pieza' || igual(sinMudas(b, q), sinMudas(v, q)))) { objeto(ruta, q, b, v, 0); return; }
      if (b === undefined && Array.isArray(v) && !v.length) { out.push({ r: ruta, op: 'hay', a: [], ...mas }); return; }
      if (v === undefined && Array.isArray(b) && !b.length) { out.push({ r: ruta, op: 'hay', de: [] }); return; }
      const e = entero(ruta, q, b, v, mas); if (v === undefined) quita.push(e); else out.push(e);
    }
    function sinMudas(v, q) { const x = mudas(almacen, q); return x.length || claves(v).some(k => esMarca(k, v[k])) ? limpio(v, tramos(x)) : v; }
    function lista(ruta, q, b, v, t, sola, m) {
      const lb = b || [], lv = v || [], enB = new Map(lb.map(e => [txt(suId(e, t)), e])), enV = new Map(lv.map(e => [txt(suId(e, t)), e])), p = q + '[]', cu = (CUELGAN[almacen] || {})[p];
      for (const e of lb) if (!enV.has(txt(suId(e, t)))) quita.push(entero(ruta.concat(paso(e, t)), p, e, undefined, { m: m + 1, ...(cu && !lv.some(z => z[cu] === e.id) ? { p: cu } : {}) }));
      const de = lb.filter(e => enV.has(txt(suId(e, t)))).map(e => suId(e, t)), a = lv.filter(e => enB.has(txt(suId(e, t)))).map(e => suId(e, t));
      if (!igual(de.map(txt), a.map(txt))) out.push({ r: ruta, op: 'orden', de, a, ...(sola ? { f: 'sola' } : {}), ...(m ? { m } : {}) });
      let ante = null; const antes = new Map();
      for (let i = lv.length - 1; i >= 0; i--) { const k = txt(suId(lv[i], t)); if (enB.has(k)) ante = suId(lv[i], t); else antes.set(k, ante); }
      lv.forEach((e, i) => {
        const k = txt(suId(e, t)); if (enB.has(k)) return;
        const x = t === 'id' ? mudas(almacen, p) : [];
        out.push(c(ruta.concat(paso(e, t)), undefined, e, { tras: i ? suId(lv[i - 1], t) : null, ante: antes.get(k), m: m + 1, ...(x.length ? { x: x.slice() } : {}), ...(cu && e[cu] != null && enV.has(txt(e[cu])) ? { p: cu } : {}) }));
      });
      if (t === 'id') for (const e of lv) {
        const o = enB.get(txt(e.id)); if (!o || igual(o, e)) continue;
        const r = ruta.concat(paso(e, t));
        const n = out.length; objeto(r, p, o, e, 0);
        if (cu && e[cu] != null && enV.has(txt(e[cu]))) for (const z of out.slice(n)) if (z.r.length === r.length + 1 && z.r[r.length] === cu) z.p = cu;
      }
      if (v === undefined) out.push({ r: ruta, op: 'hay', de: [] });
    }
  }

  // ---------- aplicarlos ----------
  function puesto(l, s) {
    if ('id' in s) { const k = txt(s.id); for (let i = 0; i < l.length; i++) { const e = l[i]; if (esObj(e) && (e.id === k || (typeof e.id === 'number' && txt(e.id) === k))) return i; } return -1; }
    const k = txt(s.v); for (let i = 0; i < l.length; i++) { const e = l[i]; if (e === k || (typeof e === 'number' && txt(e) === k)) return i; } return -1;
  }
  function aplicar(valor, cambios) {
    const raiz = { v: valor === undefined ? null : copia(valor) }, choques = [], movido = new Set(), cuelgan = [];
    for (const c of cambios || []) {
      const h = uno(raiz, c, movido); if (!h && c.p) cuelgan.push(c); if (!h || hueco(c)) continue;
      const { r, ...resto } = copia(c), o = { r, ...resto };
      if (h.hay !== undefined) o.hay = copia(h.hay); if (h.falta !== undefined) o.falta = h.falta;
      choques.push(o);
    }
    if (cuelgan.length) {
      for (const o of choques) if (!o.op && o.hay !== undefined && o.falta === undefined) o.antes = 1;
      descuelga(raiz.v, cuelgan, choques);
      for (const o of choques) if (o.antes) { delete o.antes; const h = en(raiz.v, o.r); if (h !== undefined) o.hay = copia(h); }   // lo que hay, tal como ha quedado
    }
    return { valor: raiz.v, choques };
  }
  // Lo que cuelga de algo que otro ha quitado vuelve al principio, a la vista. Y si uno mete A en B y otro B en A, el segundo pregunta
  function descuelga(v, cambios, choques) {
    const L = cambios.map(c => { const i = c.r.findIndex(esObj); return { c, i, id: c.r[i].id, l: en(v, c.r.slice(0, i)) }; }).filter(x => Array.isArray(x.l)).sort((x, y) => (y.c.r.length > y.i + 1) - (x.c.r.length > x.i + 1));   // primero, lo que se puede preguntar
    const esta = (l, z) => z == null ? undefined : l.find(e => llano(e) && txt(e.id) === txt(z));
    // de `yo` hacia arriba: el que cuelga de él, si subiendo se vuelve a él
    const vuelve = (l, p, yo, desde) => { const vistos = new Set(); let e = esta(l, desde); while (e && !vistos.has(e)) { if (esta(l, e[p]) === yo) return e; vistos.add(e); e = esta(l, e[p]); } };
    for (const { c, l, id } of L) for (const e of l) if (llano(e) && e[c.p] != null && (txt(e[c.p]) === txt(id) || txt(e.id) === txt(id)) && !esta(l, e[c.p])) e[c.p] = null;
    const fuera = [];
    for (let otra = true; otra;) {
      otra = false;
      for (const x of L) {
        const { c, l, i } = x, yo = esta(l, x.id); if (!yo || fuera.includes(x) || !(esta(l, yo[c.p]) === yo || vuelve(l, c.p, yo, yo[c.p]))) continue;
        yo[c.p] = c.r.length > i + 1 && esta(l, c.de) ? c.de : null; fuera.push(x); otra = true;
      }
    }
    for (const { c, l, i, id } of fuera) if (c.r.length > i + 1) {
      const yo = esta(l, id), e = vuelve(l, c.p, yo, c.a), o = { ...copia(c), hay: yo[c.p] };
      if (e) o.otra = { r: [...copia(c.r.slice(0, i)), { id: e.id }, c.p], de: e[c.p], a: null, f: 'sello' };
      choques.push(o);
    }
  }
  // uno que no dice nada nuevo (una hora, algo vacío, lo que la Mesa recalcula) no merece una pregunta
  const hueco = c => c.op === 'grupo' ? mismo(c.de, c.a, c.x) : !c.op && (nada(c.de) ? nada(c.a) : c.a !== undefined && mismo(c.de, c.a, c.x));
  // Uno: nada si ha entrado, ya estaba o no hay de qué preguntar; si choca, { hay, falta }
  function uno(raiz, c, movido) {
    const r = c.r || [], callado = c.f === 'sello' || c.f === 'sola' || c.f === 'primera', V = raiz.v;
    if (!r.length && c.op !== 'grupo' && c.op !== 'hay') {               // el registro entero
      if (V === null) { if (c.a !== undefined && c.de !== undefined && !callado) return { falta: 0 }; if (c.a !== undefined) raiz.v = copia(c.a); return null; }
      if (c.a !== undefined && igual(V, c.a)) return null;
      if (c.f === 'sello' || (V.borrado === true && c.a && c.a.borrado === true)) { if (igual(V, c.de) || (c.a !== undefined && nueva(c.a, V))) raiz.v = c.a === undefined ? null : copia(c.a); return null; }
      if (c.a !== undefined && mismo(V, c.a, c.x) && !(c.de !== undefined && mismo(V, c.de, c.x))) return null;
      if (c.de === undefined || !mismo(V, c.de, c.x)) return { hay: V };
      raiz.v = c.a === undefined ? null : copia(c.a); return null;
    }
    if (!r.length && c.op === 'hay') { if (V === null && c.a !== undefined) raiz.v = copia(c.a); return null; }
    const ult = c.op === 'grupo' ? r.length : r.length - 1, m = c.m || 0, sale = c.a === undefined && c.op !== 'grupo', quieto = callado || c.op === 'hay';
    if (sale && esObj(r[ult])) movido.add(JSON.stringify(r[ult]));       // si no llega a quitarlo él, ya no puede meterlo en otro sitio
    if (V !== null ? V.borrado === true : m <= ult) return quieto ? null : V === null ? { falta: 0 } : { hay: V, falta: 0 };
    if (V === null) { if (sale || c.op === 'orden') return null; raiz.v = {}; }
    // hasta lo que lleva el campo
    let p = raiz.v;
    for (let i = 0; i < ult; i++) {
      const s = r[i]; let sig;
      if (esObj(s)) { const j = Array.isArray(p) ? puesto(p, s) : -1; sig = j < 0 ? undefined : p[j]; }
      else if (llano(p)) {
        sig = tiene(p, s) ? p[s] : undefined;
        if (sig === undefined && i >= ult - m) { if (sale || c.op === 'orden') return null; sig = esObj(r[i + 1]) ? [] : {}; pon(p, s, sig); }
      }
      if (sig === undefined || sig === null || typeof sig !== 'object') return quieto ? null : { falta: i };
      p = sig;
    }
    if ('si' in c && (!llano(p) || !igual(p.v, c.si))) return null;       // de una espera que ya pasó
    if (c.op === 'grupo') {
      if (!llano(p)) return { falta: r.length };
      const parte = {}; for (const k of c.k) if (tiene(p, k)) parte[k] = p[k];
      if (igual(parte, c.a)) return null;
      if (!mismo(parte, c.de, c.x)) return mismo(parte, c.a, c.x) ? null : { hay: parte };
      for (const k of c.k) if (tiene(c.a, k)) pon(p, k, copia(c.a[k])); else delete p[k];
      return null;
    }
    const s = r[ult];
    if (esObj(s)) return enLista(p, s, c, movido);
    if (!llano(p)) return quieto ? null : { falta: ult };
    const hay = tiene(p, s) ? p[s] : undefined;
    if (c.op === 'hay') { if (c.a !== undefined) { if (hay === undefined) pon(p, s, copia(c.a)); } else if (hay && typeof hay === 'object' && !esRef(hay) && vacio(hay)) delete p[s]; return null; }
    if (c.op === 'orden') return Array.isArray(hay) ? ordena(p, s, hay, c) : null;
    if (igual(hay, c.a)) return null;
    if (c.f === 'sello' || c.f === 'primera') {
      if (igual(hay, c.de) || (c.x && mismo(hay, c.de, c.x)) || (c.a !== undefined && (hay === undefined || (c.f === 'sello' ? nueva(c.a, hay) : nueva(hay, c.a))))) poner(); return null;
    }
    if (c.f !== 'sola') {
      if (esRef(hay) && esRef(c.a) && hay.sha256 === c.a.sha256) { pon(p, s, { ...hay, ...copia(c.a) }); return null; }   // el mismo archivo, con algo más dicho de él
      const visto = c.de === undefined ? hay === undefined : hay === undefined ? nada(c.de) : mismo(hay, c.de, c.x);
      if (!visto) return c.a !== undefined && hay !== undefined && mismo(hay, c.a, c.x) ? null : c.a === undefined && hay === undefined ? null : { hay };
    }
    poner(); return null;
    function poner() { if (c.a === undefined) delete p[s]; else pon(p, s, copia(c.a)); }
  }
  // la más nueva de dos horas (o de dos cosas con su `at`); una que no se entiende no gana a ninguna
  function nueva(a, hay) { const x = hora(a), y = hora(hay); return Number.isNaN(x) ? false : Number.isNaN(y) || x > y; }

  function enLista(l, s, c, movido) {
    if (!Array.isArray(l)) return { falta: c.r.length - 1 };
    const j = puesto(l, s), hay = j < 0 ? undefined : l[j], k = JSON.stringify(s);
    if (c.a === undefined) {                                             // sale
      if (j < 0) return null;
      if (!mismo(hay, c.de, c.x)) return { hay };
      l.splice(j, 1); movido.delete(k); return null;
    }
    if (!('tras' in c)) {                                                // cambia entero
      if (j < 0) return { falta: c.r.length - 1 };
      if (igual(hay, c.a)) return null;
      if (!mismo(hay, c.de, c.x)) return mismo(hay, c.a, c.x) ? null : { hay };
      l[j] = copia(c.a); return null;
    }
    if (j >= 0) return mismo(hay, c.a, c.x) ? null : { hay };            // entra
    if ('id' in s && movido.has(k)) return {};                           // venía de otra lista de este registro y allí ha cambiado o ya no está: ni en las dos ni de vuelta
    const donde = v => v == null ? -1 : puesto(l, 'id' in s ? { id: v } : { v });
    let i = donde(c.tras), fin = donde(c.ante);
    if (c.tras != null && i < 0) i = fin >= 0 ? fin - 1 : l.length - 1;
    if (fin < 0) fin = c.ante == null ? l.length : i + 1;
    // entre los dos vecinos que vio puede haber algo de otro aparato: por orden de id, así da igual quién llegó antes
    let q = i + 1; const mio = txt('id' in s ? s.id : s.v);
    while (q < fin && txt(suId(l[q], 'id' in s ? 'id' : 'v')) < mio) q++;
    l.splice(q, 0, copia(c.a)); return null;
  }
  function ordena(p, s, l, c) {
    const id = e => txt(llano(e) ? e.id : e), hay = new Set(l.map(id)), son = new Set(c.a.map(txt)), esta = l.map(id).filter(k => son.has(k));
    const quiere = c.a.map(txt).filter(k => hay.has(k)), vio = c.de.map(txt).filter(k => hay.has(k) && son.has(k));
    if (igual(esta, quiere)) return null;
    if (c.f !== 'sola' && !igual(esta, vio)) return { hay: l.map(e => llano(e) ? e.id : e) };
    const cabeza = [], cola = new Map(); let u = cabeza;                 // lo que él no conoce sigue detrás del que lo llevaba
    for (const e of l) { if (son.has(id(e))) cola.set(id(e), u = [e]); else u.push(e); }
    p[s] = cabeza.concat(...quiere.map(k => cola.get(k))); return null;
  }

  // ---------- lo de aquí encima de lo que llega ----------
  function fusionar(base, local, remoto, almacen) {
    const { valor, choques } = aplicar(remoto, diferencia(base, local, almacen));
    // varios cambios dentro de algo que allí ya no está son un solo choque: lo de aquí, entero, frente a nada
    const out = [], vistos = new Set();
    for (const c of choques) {
      if (c.falta === undefined || (!c.r.length && c.op !== 'grupo')) { out.push(c); continue; }
      const o = { r: c.falta || !muertoOSin(c, remoto) ? c.r.slice(0, c.falta + 1) : [] }, k = JSON.stringify(o.r), de = en(base, o.r), a = en(local, o.r);
      if (vistos.has(k)) continue; vistos.add(k);
      if (de !== undefined) o.de = copia(de); if (a !== undefined) o.a = copia(a); if (c.hay !== undefined) o.hay = c.hay;
      o.falta = c.falta;
      const s = o.r[o.r.length - 1];
      if (esObj(s) && a !== undefined) {                                 // su sitio, por si vuelve a entrar
        const l = en(local, o.r.slice(0, -1)), i = puesto(l, s), q = e => e === undefined ? null : suId(e, 'id' in s ? 'id' : 'v');
        o.tras = q(l[i - 1]); o.ante = q(l[i + 1]); o.m = 1;
        const cu = (CUELGAN[almacen] || {})[o.r.reduce((t, z) => esObj(z) ? t + '[]' : t ? t + '.' + z : z, '')]; if (cu && llano(a) && a[cu] != null) o.p = cu;
      }
      out.push(o);
    }
    return { valor, choques: out };
  }
  // «Me quedo la mía», para un choque de `fusionar`: los cambios que la ponen encima de lo que había al preguntar. Si mientras tanto
  // ha vuelto a cambiar, chocan otra vez
  function insistir(choque) {
    const { hay, falta, otra, ...c } = copia(choque);
    if (otra) return [otra, c];
    if (falta !== undefined) {
      if (hay === undefined) { if (c.a === undefined) return []; delete c.de; return [c]; }
      return [{ ...c, de: hay }];                                        // un registro borrado, que ha dejado su lápida
    }
    if ('tras' in c && hay === undefined) return [c];
    delete c.tras; delete c.ante; delete c.de; if (hay !== undefined) c.de = hay;
    return [c];
  }
  const muertoOSin = (c, remoto) => remoto === undefined || remoto === null || remoto.borrado === true;
  function en(v, r) {
    let x = v === null ? undefined : v;
    for (const s of r) { if (x === undefined || x === null || typeof x !== 'object') return undefined; if (esObj(s)) { const j = Array.isArray(x) ? puesto(x, s) : -1; x = j < 0 ? undefined : x[j]; } else x = tiene(x, s) ? x[s] : undefined; }
    return x;
  }

  G.NubeCambios = Object.freeze({ version: VERSION, diferencia, aplicar, fusionar, insistir, reglas: REGLAS, grupos: GRUPOS });
  (G.MESA_CARGA = G.MESA_CARGA || {}).cambios = 'ok';   // D-115
})(typeof window !== 'undefined' ? window : globalThis);
