// avisos.js · la fila «Aviso» del escritorio (D-475). Junto a la fecha de cada cosa, su aviso, y un globo para cambiarlo: como su
// tipo, o su propio aviso con las seis opciones (1 h, 3 h, 1 día, 1 semana, 1 mes antes y personalizado), varias a la vez. Solo se
// dibuja y se llama: las reglas, los textos y los momentos son del núcleo (M.avisos, mesa.js). El aviso llega solo al iPhone.
// Se carga en async: sin él, la fila no sale (quien la pone pregunta por M.avisosUI).
(function () {
  'use strict';
  const M = window.MESA; if (!M || !M.avisos) return;
  const VERSION = '1.0';
  const A = () => M.avisos;
  const TIPO = { pub: 'las publicaciones', his: 'las historias', ses: 'las sesiones', tar: 'las tareas', ent: 'las entregas', cmp: 'las campañas', cob: 'los cobros' };
  const OPC = [['1h', '1 h antes'], ['3h', '3 h antes'], ['1d', '1 día antes'], ['1s', '1 semana antes'], ['1m', '1 mes antes']];
  const UNI = [['m', 'minutos'], ['h', 'horas'], ['d', 'días'], ['s', 'semanas']];
  const CAMPANA = '<svg class="av-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/></svg>';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const raiz = () => (M._in && M._in.root && M._in.root()) || document.getElementById('mesa');
  const MADF = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const momento = t => { const p = Object.fromEntries(MADF.formatToParts(new Date(t)).map(x => [x.type, x.value])); return `${p.weekday.replace('.', '')} ${p.day} ${p.month.replace('.', '')} · ${p.hour}:${p.minute}`.replace(/^./, c => c.toUpperCase()); };
  // what the row says: its own, or its kind's (on or off)
  function valor(ref, tipo) {
    const p = A().propio(ref); if (p) return A().texto(p);
    const t = A().ajustes().tipos[tipo]; return `Como ${TIPO[tipo] || 'su tipo'} · ${t && t.on ? A().texto(t.cuando) : 'apagado'}`;
  }
  // the row, for a host to put under its date (its text stays up to date by itself)
  function fila(ref, tipo, fecha, o = {}) {
    if (!ref || !TIPO[tipo]) return '';
    if (o.chip) return `<button type="button" class="av-fila av-chip${o.cls ? ' ' + esc(o.cls) : ''}" data-av-ref="${esc(ref)}" data-av-tipo="${esc(tipo)}" data-av-fecha="${esc(fecha || '')}" aria-haspopup="dialog" title="Aviso">${CAMPANA}<span class="av-v">${esc(valor(ref, tipo))}</span></button>`;
    return `<button type="button" class="av-fila${o.cls ? ' ' + esc(o.cls) : ''}" data-av-ref="${esc(ref)}" data-av-tipo="${esc(tipo)}" data-av-fecha="${esc(fecha || '')}" aria-haspopup="dialog">`
      + `<span class="av-k">Aviso</span><span class="av-v">${esc(valor(ref, tipo))}</span></button>`;
  }
  function alDia() { if (G && !(G.de && G.de.isConnected)) cerrar(false);   // what it hung from was drawn again (B6)
    document.querySelectorAll('#mesa .av-fila[data-av-ref]').forEach(b => { const v = b.querySelector('.av-v'), t = valor(b.dataset.avRef, b.dataset.avTipo); if (v && v.textContent !== t) v.textContent = t; }); }
  document.addEventListener('mesa-avisos', alDia);

  // ---------- the popover ----------
  let G = null;   // {pop, de, ref, tipo, fecha, propio, l (its list), pz (the custom one)}
  function cerrar(volver) {
    if (!G) return; const g = G; G = null;
    g.pop.remove(); document.removeEventListener('pointerdown', fuera, true); document.removeEventListener('keydown', tecla, true);
    if (volver && g.de && g.de.isConnected) g.de.focus();
  }
  const fuera = e => { if (G && !G.pop.contains(e.target) && e.target !== G.de && !(G.de && G.de.contains(e.target)) && !(e.target.closest && e.target.closest('.mx-pop'))) cerrar(false); };   // a list of its own selects hangs outside it (controles.js: revisión funcional, A3)
  const tecla = e => { if (G && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrar(true); } };
  const pzDe = l => (l || []).find(c => typeof c === 'object') || null;
  function dibujar() {
    const g = G; if (!g) return;
    const t = A().ajustes().tipos[g.tipo], tipoTxt = t && t.on ? A().texto(t.cuando) : 'apagado', pz = g.pz;
    const marca = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
    const cuandoDe = c => { if (!g.fecha) return ''; const m = A().momentos(g.fecha, [c])[0]; return Number.isFinite(m) ? `<span class="av-cu">${esc(momento(m))}</span>` : ''; };
    const op = (k, txt) => { const on = g.l.includes(k); return `<button type="button" class="av-op" role="checkbox" aria-checked="${on}" data-av-op="${k}"><span class="av-ck">${marca}</span><span class="av-ot">${esc(txt)}${on ? cuandoDe(k) : ''}</span></button>`; };
    g.pop.innerHTML = `<h3 class="av-h">Aviso</h3><div class="av-g" role="radiogroup" aria-label="Aviso">`
      + `<button type="button" role="radio" class="av-rd" aria-checked="${!g.propio}" data-av-modo="tipo"><span class="av-ot">Como ${esc(TIPO[g.tipo])}<span class="av-cu">${esc(tipoTxt)}</span></span><span class="av-mk">${marca}</span></button>`
      + `<button type="button" role="radio" class="av-rd" aria-checked="${g.propio}" data-av-modo="propio"><span class="av-ot">Su propio aviso</span><span class="av-mk">${marca}</span></button></div>`
      + (g.propio ? `<div class="av-g">${OPC.map(([k, t]) => op(k, t)).join('')}`
        + `<button type="button" class="av-op" role="checkbox" aria-checked="${!!pz}" data-av-op="pz"><span class="av-ck">${marca}</span><span class="av-ot">Personalizado${pz ? cuandoDe(pz) : ''}</span></button>`
        + (pz ? `<div class="av-pz"><input type="number" min="1" max="999" step="1" value="${pz.n}" aria-label="Cuántos" data-av-pz="n"><select aria-label="Unidad" data-av-pz="u">${UNI.map(([k, t]) => `<option value="${k}"${pz.u === k ? ' selected' : ''}>${t}</option>`).join('')}</select>`
          + (pz.u === 'd' || pz.u === 's' ? `<span>antes, a las</span><input type="time" value="${esc(pz.h || '')}" aria-label="Hora" data-av-pz="h">` : '<span>antes</span>') + '</div>' : '')
        + '</div>' : '')
      + `<div class="av-pie"><span class="av-sol">Llega solo a tu iPhone.</span><button type="button" class="btn" data-av-listo>Listo</button></div>`;
    if (M.controles && M.controles.mejorar) M.controles.mejorar(g.pop);
    colocar();
  }
  function colocar() {
    const g = G; if (!g) return; const a = g.de.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight, m = 8;
    const w = g.pop.offsetWidth, h = g.pop.offsetHeight, abajo = vh - a.bottom - m;
    g.pop.style.left = Math.round(Math.min(Math.max(m, a.left), vw - m - w)) + 'px';
    g.pop.style.top = Math.round(h <= abajo || a.top < h ? Math.min(a.bottom + 6, vh - m - h) : a.top - 6 - h) + 'px';
  }
  function abrir(b) {
    cerrar(false);
    const ref = b.dataset.avRef, tipo = b.dataset.avTipo, p = A().propio(ref);
    const pop = document.createElement('div'); pop.className = 'av-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Aviso');
    raiz().append(pop);
    G = { pop, de: b, ref, tipo, fecha: b.dataset.avFecha || '', propio: !!p, l: (p || []).filter(c => typeof c === 'string'), pz: pzDe(p) };
    dibujar(); requestAnimationFrame(() => pop.classList.add('on'));
    document.addEventListener('pointerdown', fuera, true); document.addEventListener('keydown', tecla, true);
    const f = pop.querySelector('[aria-checked="true"]'); if (f) f.focus();
    pop.addEventListener('click', clic); pop.addEventListener('change', cambio);
  }
  function clic(e) {
    const g = G; if (!g) return;
    const r = e.target.closest('[data-av-modo]'), o = e.target.closest('[data-av-op]'), ok = e.target.closest('[data-av-listo]');
    if (r) { g.propio = r.dataset.avModo === 'propio'; dibujar(); const n = g.pop.querySelector(`[data-av-modo="${r.dataset.avModo}"]`); if (n) n.focus(); return; }
    if (o) {
      const k = o.dataset.avOp;
      if (k === 'pz') g.pz = g.pz ? null : { n: 2, u: 'd', h: '18:00' };
      else g.l = g.l.includes(k) ? g.l.filter(x => x !== k) : [...g.l, k];
      dibujar(); const n = g.pop.querySelector(`[data-av-op="${k}"]`); if (n) n.focus(); return;
    }
    if (ok) guardar();
  }
  function cambio(e) {
    const g = G, k = e.target.dataset && e.target.dataset.avPz; if (!g || !k || !g.pz) return;
    if (k === 'n') { const n = Math.round(+e.target.value); if (n >= 1 && n <= 999) g.pz = { ...g.pz, n }; }
    else if (k === 'u') { g.pz = { ...g.pz, u: e.target.value }; if (g.pz.u === 'm' || g.pz.u === 'h') delete g.pz.h; else if (!g.pz.h) g.pz.h = '18:00'; dibujar(); }
    else if (k === 'h') { if (/^\d\d:\d\d$/.test(e.target.value)) g.pz = { ...g.pz, h: e.target.value }; else { const pz = { ...g.pz }; delete pz.h; g.pz = pz; } }
  }
  async function guardar() {
    const g = G; if (!g) return;
    const l = g.propio ? [...OPC.map(([k]) => k).filter(k => g.l.includes(k)), ...(g.pz ? [g.pz] : [])] : null;
    const r = await A().cosa(g.ref, l);
    if (!r || !r.ok) { if (M._in && M._in.toast) M._in.toast(r && r.error === 'sin turno' ? 'La Mesa está abierta en otro sitio: el aviso no se guardó.' : 'No se pudo guardar el aviso.', { error: true }); return; }
    cerrar(true); alDia();
  }
  // caught first and kept: the host under it (a task's card writes with a click, D-209) never sees it
  const deFila = e => e.target && e.target.closest && e.target.closest('#mesa .av-fila[data-av-ref]');
  ['pointerdown', 'mousedown'].forEach(t => document.addEventListener(t, e => { if (deFila(e)) e.stopPropagation(); }, true));
  document.addEventListener('click', e => { const b = deFila(e); if (!b) return; e.preventDefault(); e.stopPropagation(); if (G && G.de === b) cerrar(false); else abrir(b); }, true);

  const CSS = `#mesa .av-fila{display:flex;align-items:baseline;gap:10px;width:100%;min-height:32px;margin:4px 0 0;padding:4px 8px;border:0;border-radius:var(--r-sm);background:none;color:var(--ink-2);font:inherit;font-size:13px;text-align:left;cursor:pointer}
#mesa .av-fila:hover{background:var(--bg-2)}#mesa .av-fila:focus-visible{outline:2px solid var(--focus);outline-offset:1px}
#mesa .av-fila .av-k{flex:none;color:var(--mute)}#mesa .av-fila .av-v{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#mesa .av-fila.av-chip{width:auto;max-width:260px;margin:0;align-items:center;gap:6px}#mesa .av-fila.av-chip .av-ic{flex:none;width:14px;height:14px;color:var(--mute)}
#mesa .av-pop{position:fixed;z-index:85;box-sizing:border-box;width:300px;max-width:calc(100vw - 16px);padding:12px;background:var(--panel-2);color:var(--ink);border:1px solid var(--line2);border-radius:var(--r-md);box-shadow:var(--shadow-lg);font:13px/1.35 var(--font);opacity:0;transition:opacity var(--d2) var(--ease)}
#mesa .av-pop.on{opacity:1}
#mesa .av-pop .av-h{margin:0 0 8px;font-size:15px;font-weight:800;letter-spacing:-.01em}
#mesa .av-pop .av-g{border:1px solid var(--line2);border-radius:var(--r-sm);overflow:hidden;margin-bottom:8px}
#mesa .av-pop :is(.av-rd,.av-op){display:flex;align-items:center;gap:10px;width:100%;min-height:36px;padding:6px 10px;border:0;background:none;color:var(--ink);font:inherit;text-align:left;cursor:pointer}
#mesa .av-pop :is(.av-rd,.av-op)+:is(.av-rd,.av-op){border-top:1px solid var(--line2)}
#mesa .av-pop :is(.av-rd,.av-op):hover{background:var(--bg-2)}#mesa .av-pop :is(.av-rd,.av-op):focus-visible{outline:2px solid var(--focus);outline-offset:-2px}
#mesa .av-pop .av-ot{flex:1;min-width:0}#mesa .av-pop .av-cu{display:block;color:var(--mute);font-size:12px}
#mesa .av-pop .av-mk{flex:none;width:16px;height:16px;color:var(--acc-ink);visibility:hidden}#mesa .av-pop .av-rd[aria-checked="true"] .av-mk{visibility:visible}
#mesa .av-pop .av-ck{flex:none;display:grid;place-items:center;width:16px;height:16px;border-radius:4px;box-shadow:inset 0 0 0 1.5px var(--line-strong)}
#mesa .av-pop .av-ck svg{width:12px;height:12px;opacity:0}#mesa .av-pop .av-op[aria-checked="true"] .av-ck{background:var(--ink);box-shadow:none;color:var(--on-ink)}#mesa .av-pop .av-op[aria-checked="true"] .av-ck svg{opacity:1}
#mesa .av-pop .av-mk svg{width:16px;height:16px}
#mesa .av-pop .av-pz{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:4px 10px 10px 36px;border-top:1px solid var(--line2);color:var(--mute)}
#mesa .av-pop .av-pz input[type=number]{width:56px}
#mesa .av-pop .av-pie{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:4px}#mesa .av-pop .av-sol{color:var(--mute);font-size:12px}
@media (prefers-reduced-motion:reduce){#mesa .av-pop{transition:none}}`;
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  M.avisosUI = { version: VERSION, fila, valor, abrir: b => abrir(b), cerrar: () => cerrar(false), abierto: () => !!G };
  alDia();
  (window.MESA_CARGA = window.MESA_CARGA || {}).avisos = 'ok';   // D-115 (B2)
})();
