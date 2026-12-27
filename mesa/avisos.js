// avisos.js · la fila «Aviso» del escritorio (D-475). Junto a la fecha de cada cosa, su aviso, y un globo para cambiarlo: como su
// tipo, o su propio aviso con sus opciones (1 h, 3 h, 1 día, 1 semana, 1 mes antes y personalizado; en una tarea, también a su hora,
// D-856), varias a la vez, hasta seis. Solo se
// dibuja y se llama: las reglas, los textos y los momentos son del núcleo (M.avisos, mesa.js). El aviso llega solo al iPhone.
// Se carga en async: sin él, la fila no sale (quien la pone pregunta por M.avisosUI).
// 1.2 (D-588): la campana de algo que aún no existe (el campo «Nueva tarea» del Mac): el mismo globo, que devuelve lo elegido a
// quien la pone sin escribir nada; quien la pone lo guarda al crear la cosa. Sin elegir, lo de su tipo, en gris.
(function () {
  'use strict';
  const M = window.MESA; if (!M || !M.avisos) return;
  const VERSION = '1.8';   // 1.8: several «Personalizado» of one thing, each in its row, and none lost (D-859). 1.7: a task's «A su hora» («Ese día» without one), from the core with the rest of the options; six at most, as the iPhone (D-856, D-857). 1.6: colocar, for when Finanzas' bar folds (D-817). 1.5: placed and measured inside the Mesa's own width (D-813, D-814). 1.3: a post's and a story's «como su tipo» says what would reach that one, «falta programar» or «al publicarse» (D-647); «las campañas» and «las facturas», as the iPhone's pages. 1.2: the bell of something not made yet, its choice kept by its host (campana, D-588). 1.1: the number of «Personalizado», a field of the Mesa (D-573)
  const A = () => M.avisos;
  const TIPO = { pub: 'las publicaciones', his: 'las historias', ses: 'las sesiones', tar: 'las tareas', ent: 'las entregas', cmp: 'las campañas', cob: 'las facturas' };   // as the iPhone's pages (D-646)
  const opc = g => A().opciones(g.tipo, g.l), MAX = 6;   // what its kind offers, and how many at once (the core refuses more: M.avisos.cosa)
  const cuenta = g => g.l.length + (g.pz ? 1 : 0) + g.otros.filter(o => o.on).length;
  const UNI = [['m', 'minutos'], ['h', 'horas'], ['d', 'días'], ['s', 'semanas']];
  const CAMPANA = '<svg class="av-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/></svg>';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const raiz = () => (M._in && M._in.root && M._in.root()) || document.getElementById('mesa');
  const MADF = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const momento = t => { const p = Object.fromEntries(MADF.formatToParts(new Date(t)).map(x => [x.type, x.value])); return `${p.weekday.replace('.', '')} ${p.day} ${p.month.replace('.', '')} · ${p.hour}:${p.minute}`.replace(/^./, c => c.toUpperCase()); };
  // a post and a story (D-645, D-647): what would reach this one by its kind, «falta programar» while it isn't scheduled, «al publicarse»
  // once it is, from the core (M.avisos.como, programada); never «N antes»
  const ph = (tipo, ref) => ((tipo === 'pub' || tipo === 'his') && A().como ? A().como(tipo, !!(ref && A().programada(ref)), { ref }) : null);   // a reel, by its ref (revisión estética, M1)
  // what the row says: its own, or its kind's (on or off)
  function valorP(p, tipo, ref, fecha) {
    if (p) return A().texto(p, fecha);
    const c = ph(tipo, ref); if (c) return `Como ${TIPO[tipo]} · ${c.texto}`;
    const t = A().ajustes().tipos[tipo]; return `Como ${TIPO[tipo] || 'su tipo'} · ${t && t.on ? A().texto(t.cuando, fecha) : 'apagado'}`;
  }
  // the chip's, short (revisión estética, M3): «El día antes, 18:00 +1», «Sin aviso»; the whole of it, in its title
  function cortoP(p, tipo, ref, fecha) {
    if (p) return p.length ? A().corto(p, fecha) : 'Sin aviso';
    const c = ph(tipo, ref); if (c) return c.on ? c.corto : 'Sin aviso';
    const t = A().ajustes().tipos[tipo]; return t && t.on && t.cuando.length ? A().corto(t.cuando, fecha) : 'Sin aviso';
  }
  const valor = (ref, tipo, fecha) => valorP(A().propio(ref), tipo, ref, fecha), corto = (ref, tipo, fecha) => cortoP(A().propio(ref), tipo, ref, fecha);
  // a bell of something not made yet (D-588): what its host keeps, by its name ({lista: () => its own list or nothing, poner: l => …})
  const ELIGE = new Map();
  const elige = b => (b && b.dataset.avElegir ? ELIGE.get(b.dataset.avElegir) || null : null);
  const propioDe = b => { const e = elige(b); if (!b.dataset.avElegir) return A().propio(b.dataset.avRef); const l = e && e.lista(); return Array.isArray(l) ? l : null; };
  const texto = b => b.classList.contains('av-chip') ? cortoP(propioDe(b), b.dataset.avTipo, b.dataset.avRef, b.dataset.avFecha) : valorP(propioDe(b), b.dataset.avTipo, b.dataset.avRef, b.dataset.avFecha);
  // the row, for a host to put under its date (its text stays up to date by itself)
  function fila(ref, tipo, fecha, o = {}) {
    if (!ref || !TIPO[tipo] || (fecha && A().paso(fecha))) return '';   // what already passed: its aviso can't arrive (revisión estética, M5)
    const v = valor(ref, tipo, fecha), tit = ` title="${esc('Aviso: ' + v)}"`;
    if (o.chip) return `<button type="button" class="av-fila av-chip${o.cls ? ' ' + esc(o.cls) : ''}" data-av-ref="${esc(ref)}" data-av-tipo="${esc(tipo)}" data-av-fecha="${esc(fecha || '')}" aria-haspopup="dialog" aria-label="${esc('Aviso: ' + v)}"${tit}>${CAMPANA}<span class="av-v">${esc(corto(ref, tipo, fecha))}</span></button>`;
    return `<button type="button" class="av-fila${o.cls ? ' ' + esc(o.cls) : ''}" data-av-ref="${esc(ref)}" data-av-tipo="${esc(tipo)}" data-av-fecha="${esc(fecha || '')}" aria-haspopup="dialog"${tit}>`
      + `<span class="av-k">Aviso</span><span class="av-v">${esc(v)}</span></button>`;
  }
  // the bell of something not made yet (D-588): the chip, with what its host keeps by the name n (o.lista, o.poner); o.attrs, more of
  // its host's; its date, to say when each would arrive
  function campana(n, tipo, fecha, o = {}) {
    if (!n || !TIPO[tipo] || !fecha || A().paso(fecha) || typeof o.lista !== 'function' || typeof o.poner !== 'function') return '';
    ELIGE.set(n, { lista: o.lista, poner: o.poner });
    const l = o.lista(), p = Array.isArray(l) ? l : null, v = valorP(p, tipo, null, fecha);
    return `<button type="button" class="av-fila av-chip av-elige${p ? '' : ' av-de-tipo'}${o.cls ? ' ' + esc(o.cls) : ''}" data-av-elegir="${esc(n)}" data-av-tipo="${esc(tipo)}" data-av-fecha="${esc(fecha)}"${o.attrs ? ' ' + o.attrs : ''} aria-haspopup="dialog" aria-label="${esc('Aviso: ' + v)}" title="${esc('Aviso: ' + v)}">${CAMPANA}<span class="av-v">${esc(cortoP(p, tipo, null, fecha))}</span></button>`;
  }
  function alDia() { if (G && !(G.de && G.de.isConnected)) salir();   // what it hung from was drawn again (B6): closes keeping what changed (segunda ronda, B6)
    document.querySelectorAll('#mesa .av-fila[data-av-ref], #mesa .av-fila[data-av-elegir]').forEach(b => {
      const p = propioDe(b), v = b.querySelector('.av-v'), t = texto(b), w = 'Aviso: ' + valorP(p, b.dataset.avTipo, b.dataset.avRef, b.dataset.avFecha);
      if (v && v.textContent !== t) v.textContent = t; if (b.title !== w) b.title = w; if (b.hasAttribute('aria-label') && b.getAttribute('aria-label') !== w) b.setAttribute('aria-label', w);
      if (b.dataset.avElegir) b.classList.toggle('av-de-tipo', !p);
    }); }
  document.addEventListener('mesa-avisos', alDia);

  // ---------- the popover ----------
  let G = null;   // {pop, de, ref, tipo, fecha, propio, l (its list), pz (the custom one)}
  function cerrar(volver) {
    if (!G) return; const g = G; G = null;
    g.pop.remove(); document.removeEventListener('pointerdown', fuera, true); document.removeEventListener('keydown', tecla, true); document.removeEventListener('focusin', foco, true);
    if (volver && g.de && g.de.isConnected) g.de.focus();
  }
  // outside it (a click, or the focus going elsewhere with Tab) it closes keeping what changed, like a popover of macOS; Esc throws it
  // away (revisión estética, M6, B3). A list of its own selects hangs outside it (controles.js: revisión funcional, A3)
  const suyo = t => !!(G && t && (G.pop.contains(t) || t === G.de || (G.de && G.de.contains(t)) || (t.closest && t.closest('.mx-pop'))));
  const salir = () => { const g = G; if (!g) return; const n = g.pop.querySelector('[data-av-pz="n"]'); if (n) cambio({ target: n });   // a number typed and not yet left: kept too (D-475, revisión funcional del lote 1)
    cerrar(false); guardar(g, false); };
  const fuera = e => { if (G && !suyo(e.target)) salir(); };
  const foco = e => { if (G && e.target !== document.body && !suyo(e.target)) salir(); };
  const tecla = e => {
    if (!G) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrar(true); return; }
    const r = e.target && e.target.closest && e.target.closest('.av-pop [role="radio"]');   // the arrows between its two (B3)
    if (r && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault(); e.stopPropagation(); G.propio = !G.propio; dibujar();
      const n = G.pop.querySelector(`[data-av-modo="${G.propio ? 'propio' : 'tipo'}"]`); if (n) n.focus();
    }
  };
  const pzDe = l => (l || []).find(c => typeof c === 'object') || null;
  // more than one of its own (the iPhone makes them): the first in «Personalizado», the rest each in its row, as there; none is lost (D-859)
  const otrosDe = l => (l || []).filter(c => typeof c === 'object').slice(1).map(c => ({ c, on: true }));
  function dibujar() {
    const g = G; if (!g) return;
    const t = A().ajustes().tipos[g.tipo], c = ph(g.tipo, g.ref), pz = g.pz, lleno = cuenta(g) >= MAX;
    const tipoTxt = c ? (c.on ? c.largo : 'apagado') : t && t.on ? A().texto(t.cuando, g.fecha) : 'apagado';   // «Falta programar: 2 días y 2 h antes», in its own line as the others' «El día antes…» (D-647; revisión estética, B5)
    const marca = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
    const cuandoDe = c => { if (!g.fecha) return ''; const m = A().momentos(g.fecha, [c])[0]; return Number.isFinite(m) ? `<span class="av-cu">${esc(momento(m))}</span>` : ''; };
    const op = (k, txt) => { const on = g.l.includes(k); return `<button type="button" class="av-op" role="checkbox" aria-checked="${on}" data-av-op="${k}"${lleno && !on ? ' disabled' : ''}><span class="av-ck">${marca}</span><span class="av-ot">${esc(txt)}${on ? cuandoDe(k) : ''}</span></button>`; };
    const otro = (o, i) => `<button type="button" class="av-op" role="checkbox" aria-checked="${o.on}" data-av-op="o${i}"${lleno && !o.on ? ' disabled' : ''}><span class="av-ck">${marca}</span><span class="av-ot">${esc(A().texto1(o.c, g.fecha))}${o.on ? cuandoDe(o.c) : ''}</span></button>`;
    g.pop.innerHTML = `<h3 class="av-h">Aviso</h3><div class="av-g" role="radiogroup" aria-label="Aviso">`
      + `<button type="button" role="radio" class="av-rd" aria-checked="${!g.propio}" data-av-modo="tipo"><span class="av-ot">Como ${esc(TIPO[g.tipo])}<span class="av-cu">${esc(tipoTxt)}</span></span><span class="av-mk">${marca}</span></button>`
      + `<button type="button" role="radio" class="av-rd" aria-checked="${g.propio}" data-av-modo="propio"><span class="av-ot">Su propio aviso</span><span class="av-mk">${marca}</span></button></div>`
      + (g.propio ? `<div class="av-g">${opc(g).map(k => op(k, A().texto1(k, g.fecha))).join('')}${g.otros.map(otro).join('')}`
        + `<button type="button" class="av-op" role="checkbox" aria-checked="${!!pz}" data-av-op="pz"${lleno && !pz ? ' disabled' : ''}><span class="av-ck">${marca}</span><span class="av-ot">Personalizado${pz ? cuandoDe(pz) : ''}</span></button>`
        + (pz ? `<div class="av-pz"><input type="text" class="av-n" role="spinbutton" aria-valuemin="1" aria-valuemax="999" aria-valuenow="${pz.n}" inputmode="numeric" maxlength="3" autocomplete="off" spellcheck="false" value="${pz.n}" aria-label="Cuántos" data-av-pz="n"><select aria-label="Unidad" data-av-pz="u">${UNI.map(([k, t]) => `<option value="${k}"${pz.u === k ? ' selected' : ''}>${t}</option>`).join('')}</select>`
          + (pz.u === 'd' || pz.u === 's' ? `<span class="av-pzh"><span>antes, a las</span><input type="time" value="${esc(pz.h || '')}" aria-label="Hora" data-av-pz="h"></span>` : '<span>antes</span>') + '</div>' : '')
        + `</div>${lleno ? '<p class="av-max">Como mucho 6.</p>' : ''}` : '')
      + `<div class="av-pie"><span class="av-sol">Llega solo a tu iPhone.</span><button type="button" class="btn" data-av-listo>Listo</button></div>`;
    if (M.controles && M.controles.mejorar) M.controles.mejorar(g.pop);
    colocar();
  }
  function colocar() {
    const g = G; if (!g) return; const a = g.de.getBoundingClientRect(), izq = M._in.anchura.barra(), vw = document.documentElement.clientWidth, vh = window.innerHeight, m = 8;
    const w = g.pop.offsetWidth, h = g.pop.offsetHeight, abajo = vh - a.bottom - m;
    if (g.arriba == null) g.arriba = !(h <= abajo || a.top < h);   // its side, chosen when it opens and kept: what was pressed stays under the pointer (revisión estética, B2)
    g.pop.style.left = Math.round(Math.min(Math.max(izq + m, a.left), vw - m - w)) + 'px';
    g.pop.style.top = Math.round(g.arriba ? Math.max(m, a.top - 6 - h) : Math.max(m, Math.min(a.bottom + 6, vh - m - h))) + 'px';
  }
  function abrir(b) {
    cerrar(false);
    const ref = b.dataset.avRef || null, tipo = b.dataset.avTipo, p = propioDe(b);
    const pop = document.createElement('div'); pop.className = 'av-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Aviso');
    raiz().append(pop);
    G = { pop, de: b, ref, elige: elige(b), tipo, fecha: b.dataset.avFecha || '', propio: !!p, l: (p || []).filter(c => typeof c === 'string'), pz: pzDe(p), otros: otrosDe(p), arriba: null };
    G.l0 = JSON.stringify(lista(G));   // what it had: unchanged, nothing is written
    dibujar(); requestAnimationFrame(() => pop.classList.add('on'));
    document.addEventListener('pointerdown', fuera, true); document.addEventListener('keydown', tecla, true); document.addEventListener('focusin', foco, true);
    const f = pop.querySelector('[aria-checked="true"]'); if (f) f.focus();
    pop.addEventListener('click', clic); pop.addEventListener('change', cambio); pop.addEventListener('input', cifras); pop.addEventListener('keydown', flechas);
  }
  // the number of «Personalizado», a field of the Mesa (D-573; it was the browser's number field, with its arrows): digits only, and ↑ ↓
  // go up and down between 1 and 999, as the browser's did; what is kept, on «change» as before (an empty or out of range value, nothing)
  const esN = t => !!(t && t.dataset && t.dataset.avPz === 'n');
  function cifras(e) { const t = e.target; if (!esN(t) || t.readOnly) return; const v = t.value.replace(/\D/g, '').slice(0, 3); if (v !== t.value) t.value = v; }
  function flechas(e) {
    const t = e.target; if (!esN(t) || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault(); if (t.readOnly) return;   // in a window that only looks, as the browser's field in read only
    const n = parseInt(t.value, 10), v = Number.isFinite(n) ? Math.min(999, Math.max(1, n + (e.key === 'ArrowUp' ? 1 : -1))) : 1;
    if (String(v) !== t.value) { t.value = String(v); t.dispatchEvent(new Event('change', { bubbles: true })); }
  }
  function clic(e) {
    const g = G; if (!g) return;
    const r = e.target.closest('[data-av-modo]'), o = e.target.closest('[data-av-op]'), ok = e.target.closest('[data-av-listo]');
    if (r) { g.propio = r.dataset.avModo === 'propio'; dibujar(); const n = g.pop.querySelector(`[data-av-modo="${r.dataset.avModo}"]`); if (n) n.focus(); return; }
    if (o) {
      if (o.disabled) return;   // Safari gives the click of what is inside a button that is off (D-857)
      const k = o.dataset.avOp;
      if (k === 'pz') g.pz = g.pz ? null : { n: 2, u: 'd', h: '18:00' };
      else if (/^o\d+$/.test(k)) { const x = g.otros[+k.slice(1)]; if (x) x.on = !x.on; }
      else g.l = g.l.includes(k) ? g.l.filter(x => x !== k) : [...g.l, k];
      dibujar(); const n = g.pop.querySelector(`[data-av-op="${k}"]`); if (n) n.focus(); return;
    }
    if (ok) guardar(g, true);
  }
  function cambio(e) {
    const g = G, k = e.target.dataset && e.target.dataset.avPz; if (!g || !k || !g.pz) return;
    if (k === 'n') { const n = Math.round(+e.target.value); if (n >= 1 && n <= 999) g.pz = { ...g.pz, n }; e.target.value = String(g.pz.n);   // as kept («007» is 7); empty or out of range: back to what it has, as the Mesa's fields
      e.target.setAttribute('aria-valuenow', String(g.pz.n)); cuandoPz(g); }
    else if (k === 'u') { g.pz = { ...g.pz, u: e.target.value }; if (g.pz.u === 'm' || g.pz.u === 'h') delete g.pz.h; else if (!g.pz.h) g.pz.h = '18:00'; dibujar(); }
    else if (k === 'h') { if (/^\d\d:\d\d$/.test(e.target.value)) g.pz = { ...g.pz, h: e.target.value }; else { const pz = { ...g.pz }; delete pz.h; g.pz = pz; } cuandoPz(g); }
  }
  // its «when» under «Personalizado» follows the number and the hour as they change (only that text: the focus stays where it is)
  function cuandoPz(g) { const cu = g.pop.querySelector('[data-av-op="pz"] .av-cu'); if (!cu || !g.fecha) return; const m = A().momentos(g.fecha, [g.pz])[0]; if (Number.isFinite(m)) cu.textContent = momento(m); }
  const lista = g => g.propio ? [...opc(g).filter(k => g.l.includes(k)), ...(g.pz ? [g.pz] : []), ...g.otros.filter(o => o.on).map(o => o.c)] : null;
  // «Listo» (volver: the focus back to its row) or outside it (already closed); unchanged, nothing is written
  async function guardar(g = G, volver = true) {
    if (!g) return;
    const l = lista(g);
    if (JSON.stringify(l) === g.l0) { if (G === g) cerrar(volver); return; }
    if (g.elige) { if (G === g) cerrar(volver); g.elige.poner(l); alDia(); return; }   // nothing made yet: what was chosen goes back to its host, nothing is written (D-588)
    const r = await A().cosa(g.ref, l);
    if (!r || !r.ok) { if (M._in && M._in.toast) M._in.toast(r && r.error === 'sin turno' ? 'La Mesa está abierta en otro sitio: el aviso no se guardó.' : 'No se pudo guardar el aviso.', { error: true }); return; }
    if (G === g) cerrar(volver); alDia();
  }
  // caught first and kept: the host under it (a task's card writes with a click, D-209) never sees it
  const deFila = e => e.target && e.target.closest && e.target.closest('#mesa .av-fila[data-av-ref], #mesa .av-fila[data-av-elegir]');
  ['pointerdown', 'mousedown'].forEach(t => document.addEventListener(t, e => { if (deFila(e)) e.stopPropagation(); }, true));
  document.addEventListener('click', e => { const b = deFila(e); if (!b) return; e.preventDefault(); e.stopPropagation(); if (G && G.de === b) salir(); else abrir(b); }, true);   // its own row again: closes keeping what changed (M6)

  // its defaults in :where(): a host's own class (the chip of a session, .pp-hj-chip) always wins, loaded before or after (revisión estética, M4)
  const CSS = `#mesa :where(.av-fila){display:flex;align-items:baseline;gap:10px;box-sizing:border-box;width:calc(100% + 16px);min-height:32px;margin:4px -8px 0;padding:4px 8px;border:0;border-radius:var(--r-sm);background:none;color:var(--ink-2);font:inherit;font-size:13px;text-align:left;cursor:pointer}
#mesa :where(.av-fila):hover{background:var(--bg-2)}#mesa .av-fila:focus-visible{outline:2px solid var(--focus);outline-offset:1px}
#mesa .av-fila .av-k{flex:none;color:var(--mute)}#mesa .av-fila .av-v{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#mesa :where(.av-fila.av-chip){width:auto;max-width:260px;margin:0;align-items:center;gap:6px}#mesa .av-fila.av-chip .av-ic{flex:none;width:14px;height:14px;color:var(--mute)}
#mesa .pp-cm :where(.av-chip){min-height:28px;margin-left:-8px;font-size:inherit}
#mesa .av-fila.av-elige{color:var(--acc-ink)}#mesa .av-fila.av-elige .av-ic{color:currentColor}#mesa .av-fila.av-elige.av-de-tipo{color:var(--mute)}   /* a bell of something not made yet: its own, in accent; its kind's, in grey (D-588, as the iPhone's, D-581) */#mesa .pp-cm+.pp-cm:has(>.av-fila){margin-top:4px}`   /* the text in line with its column (revisión estética, B1) */ + `
#mesa .av-pop{position:fixed;z-index:85;box-sizing:border-box;width:300px;max-width:calc((100vw - var(--md-barra, 0px)) - 16px);max-height:calc(100vh - 16px);overflow:auto;padding:12px;background:var(--panel-2);color:var(--ink);border:1px solid var(--line2);border-radius:var(--r-md);box-shadow:var(--shadow-lg);font:13px/1.35 var(--font);opacity:0;transition:opacity var(--d2) var(--ease)}
#mesa .av-pop.on{opacity:1}
#mesa .av-pop .av-h{margin:0 0 8px;font-size:15px;font-weight:800;letter-spacing:-.02em}
#mesa .av-pop .av-g{border:1px solid var(--line2);border-radius:var(--r-sm);overflow:hidden;margin-bottom:8px}
#mesa .av-pop :is(.av-rd,.av-op){display:flex;align-items:center;gap:10px;width:100%;min-height:36px;padding:6px 10px;border:0;background:none;color:var(--ink);font:inherit;text-align:left;cursor:pointer}
#mesa .av-pop :is(.av-rd,.av-op)+:is(.av-rd,.av-op){border-top:1px solid var(--line2)}
#mesa .av-pop :is(.av-rd,.av-op):hover{background:var(--bg-2)}#mesa .av-pop :is(.av-rd,.av-op):focus-visible{outline:2px solid var(--focus);outline-offset:-2px}
#mesa .av-pop .av-op:disabled{color:var(--mute);cursor:default;background:none}#mesa .av-pop .av-op:disabled .av-ck{opacity:.5}#mesa .av-pop .av-max{margin:0 0 8px;color:var(--mute);font-size:12px}
#mesa .av-pop .av-ot{flex:1;min-width:0}#mesa .av-pop .av-cu{display:block;color:var(--mute);font-size:12px}
#mesa .av-pop .av-mk{flex:none;width:16px;height:16px;color:var(--acc-ink);visibility:hidden}#mesa .av-pop .av-rd[aria-checked="true"] .av-mk{visibility:visible}
#mesa .av-pop .av-ck{flex:none;display:grid;place-items:center;width:16px;height:16px;border-radius:4px;box-shadow:inset 0 0 0 1.5px var(--line-strong)}
#mesa .av-pop .av-ck svg{width:12px;height:12px;opacity:0}#mesa .av-pop .av-op[aria-checked="true"] .av-ck{background:var(--ink);box-shadow:none;color:var(--on-ink)}#mesa .av-pop .av-op[aria-checked="true"] .av-ck svg{opacity:1}
#mesa .av-pop .av-mk svg{width:16px;height:16px}
#mesa .av-pop .av-pz{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:4px 10px 10px 36px;border-top:1px solid var(--line2);color:var(--mute)}
#mesa .av-pop .av-pz .av-n{flex:none;box-sizing:border-box;width:52px;height:32px;min-height:32px;margin:0;padding:0 10px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--panel-2);color:var(--ink);font:400 12.5px var(--font);font-variant-numeric:tabular-nums;letter-spacing:normal;outline:0;transition:border-color var(--d1) ease-out,box-shadow var(--d1) ease-out}
#mesa .av-pop .av-pz .av-pzh{display:inline-flex;align-items:center;gap:6px}   /* «antes, a las» never apart from its hour */
#mesa .av-pop .av-pz .av-n:hover{border-color:var(--line-strong)}
#mesa .av-pop .av-pz .av-n:focus{border-color:var(--ink);box-shadow:0 0 0 3px var(--ring)}`   /* as «días» and the hour beside it (controles.js, D-135, D-136) */ + `
#mesa .av-pop .av-pie{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:4px}#mesa .av-pop .av-sol{color:var(--mute);font-size:12px}
@media (prefers-reduced-motion:reduce){#mesa .av-pop{transition:none}}`;
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  M.avisosUI = { version: VERSION, fila, valor, campana, alDia, abrir: b => abrir(b), cerrar: () => cerrar(false), abierto: () => !!G, colocar: () => colocar() };   // alDia: the core asks for it when a post changes under its row (revisión funcional, M3)
  alDia();
  (window.MESA_CARGA = window.MESA_CARGA || {}).avisos = 'ok';   // D-115 (B2)
})();
