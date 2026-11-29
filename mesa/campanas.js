// Campañas — Mesa de trabajo · v1.0 (D-391)
// A client's campaigns: the line of each one at the top of its page and «Nueva campaña» (from «+ Nuevo» in a sporadic client's
// page). Its page, its «Vista cliente» and its face in the iPhone come with the rest of lot 4. The data lives in mesa.js
// (M._in.camp, the store 'campanas'): here nothing is kept. If this file doesn't load, the rest of the Mesa is as always.
(function campanasBoot() {
  'use strict';
  const M = window.MESA = window.MESA || {};
  const VERSION = '1.0';
  const I = () => M._in, K = () => M._in && M._in.camp, P = () => M.personal && M.personal._p;
  if (M.campanasUI && M.campanasUI._off) { try { M.campanasUI._off(); } catch (e) { /* */ } }
  const OFF = [];
  const on = (t, ty, f, o) => { t.addEventListener(ty, f, o); OFF.push(() => t.removeEventListener(ty, f, o)); };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hoy = () => I().hoy();
  const MS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const dia = f => f ? `${+f.slice(8)} ${MS[+f.slice(5, 7) - 1]}` : '';
  const dias = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);

  // ---------- icons (Lucide, the mesa's stroke, D-168) ----------
  const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${p}</svg>`;
  const IC = {
    campana: svg('<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/>'),
    chev: svg('<path d="m9 18 6-6-6-6"/>')
  };

  // ---------- its line on its client's page ----------
  // what is left: «faltan N días» up to its key day, then «en marcha», and «terminada» once its last date is gone (D-391)
  function falta(c) {
    const h = hoy(), t = K().tramo(c), a = c.ancla && c.ancla.fecha;
    if (t[1] < h) return { txt: 'terminada', acc: false };
    if (!a) return { txt: '', acc: false };
    const n = dias(h, a);
    return n > 1 ? { txt: `faltan ${n} días`, acc: true } : n === 1 ? { txt: 'mañana', acc: true } : n === 0 ? { txt: 'hoy', acc: true } : { txt: 'en marcha', acc: false };
  }
  const tramoTxt = c => { const [a, b] = K().tramo(c); return a === b ? dia(a) : `${dia(a)} – ${dia(b)}`; };
  const cuenta = c => { const l = c.entregables || [], n = l.length, k = l.filter(e => e.estado === 'hecho').length; return n ? `${n} ${n === 1 ? 'entregable' : 'entregables'}, ${k} ${k === 1 ? 'hecho' : 'hechos'}` : 'sin entregables'; };
  // one line per campaign at the top of its client's page (D-391): its name, its dates, what is left and its deliverables
  function lineasHTML(cli) {
    const X = K(); if (!X || !X.listo() || !cli) return '';
    const l = X.vivas(cli); if (!l.length) return '';
    const sep = '<span class="cmp-sep" aria-hidden="true">·</span>';
    return `<div class="cmp-lineas">${l.map(c => {
      const f = falta(c);
      return `<button type="button" class="cmp-linea${f.txt === 'terminada' ? ' terminada' : ''}" data-pp="ep-campana" data-cmp="${esc(c.id)}" title="Abrir la campaña"><span class="cmp-av">${IC.campana}</span><b>${esc(c.nombre)}</b><span>${esc(tramoTxt(c))}</span>`
        + (f.txt ? `${sep}<span${f.acc ? ' class="cmp-dato"' : ''}>${esc(f.txt)}</span>` : '') + `${sep}<span class="cmp-cu">${esc(cuenta(c))}</span><span class="cmp-chv">${IC.chev}</span></button>`;
    }).join('')}</div>`;
  }

  // ---------- «Nueva campaña» ----------
  // asks for the least (D-391): its name, its key day and its date (≈ when it isn't fixed yet); the rest, on its page
  function nueva(cli) {
    const X = I(); if (!X || !X.showDialog || !K() || !cli) return;
    X.showDialog('cmp-nueva', `<button class="x" data-act="close" aria-label="Cerrar">×</button><h3>Nueva campaña</h3><form class="form cmp-nf" autocomplete="off">`
      + `<label for="cmp-nf-nom">Nombre</label><input id="cmp-nf-nom" type="text" maxlength="80" placeholder="Ej.: Campaña de apertura" required>`
      + `<div class="cmp-nf-2"><div><label for="cmp-nf-dia">Su día clave</label><input id="cmp-nf-dia" type="text" maxlength="60" value="Apertura" required></div>`
      + `<div><label for="cmp-nf-fecha">Fecha</label><input id="cmp-nf-fecha" type="date" required></div></div>`
      + `<label class="cmp-nf-aprox"><input id="cmp-nf-aprox" type="checkbox"> La fecha es aproximada (≈)</label>`
      + `<p class="ferr" hidden></p><div class="row"><button type="submit" class="btn">Crear campaña</button></div></form>`);
    const det = X.root().querySelector('.detail'), f = det && det.querySelector('form.cmp-nf'); if (!f) return;
    if (M.controles && M.controles.mejorar) M.controles.mejorar(f);
    const err = f.querySelector('.ferr'), di = m => { err.textContent = m; err.hidden = !m; };
    f.addEventListener('submit', async ev => {
      ev.preventDefault();
      const nombre = f.querySelector('#cmp-nf-nom').value.trim(), diaClave = f.querySelector('#cmp-nf-dia').value.trim(), fecha = f.querySelector('#cmp-nf-fecha').value, aprox = f.querySelector('#cmp-nf-aprox').checked;
      if (!nombre) { di('Ponle un nombre.'); return; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) { di('Elige la fecha de su día clave.'); return; }
      const b = f.querySelector('[type="submit"]'); b.disabled = true;
      let r = null; try { r = await K().nueva({ cliente: cli, nombre, diaClave: diaClave || 'Apertura', fecha, aprox }); } catch (e) { di(String((e && e.message) || e)); b.disabled = false; return; }
      X.closeDetail();
      if (r && M.campanasUI.abrir) M.campanasUI.abrir(r.id);
    });
  }
  // its page: lot 4c (until then, a click on its line does nothing more)
  function abrir(id) { return !!(K() && K().get(id)); }

  // ---------- mounting ----------
  let listoP = null;
  const listo = () => listoP || (listoP = new Promise((res, rej) => { const t0 = Date.now(), t = setInterval(() => { if (I() && I().camp && I().estilo && I().showDialog) { clearInterval(t); res(); } else if (Date.now() - t0 > 30000) { clearInterval(t); rej(new Error('sin núcleo')); } }, 50); }));
  // its line follows its campaigns: the page of its client drawn again (in its place, D-223)
  const repintar = () => { const p = P(); if (p && p.st && p.st.esp && M.personal.abierta && M.personal.abierta()) p.pintar(); };
  M.campanasUI = {
    version: VERSION, lineasHTML, nueva, abrir, falta,
    _off: () => { OFF.splice(0).forEach(f => f()); }
  };
  listo().then(() => {
    on(document, 'mesa-campanas', repintar);
    I().estilo('mesa-cmp-css', ESTILO);
    repintar();
    (window.MESA_CARGA = window.MESA_CARGA || {}).campanas = 'ok';
  }).catch(() => { (window.MESA_CARGA = window.MESA_CARGA || {}).campanas = 'fallo'; });

  const ESTILO = `
#mesa .cmp-lineas{flex:none;display:flex;flex-direction:column;gap:8px;margin:0 0 12px}
#mesa .cmp-linea{display:flex;align-items:center;gap:10px;min-height:52px;padding:8px 16px;border:0;border-radius:var(--r-lg);background:var(--panel);font:inherit;font-size:13.5px;color:var(--mute);text-align:left;cursor:pointer;transition:background var(--d1) ease-out;min-width:0}
#mesa .cmp-linea:hover{background:var(--bg-3)}
#mesa .cmp-linea:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
#mesa .cmp-linea>*{flex:none;white-space:nowrap}
#mesa .cmp-linea b{font-size:15px;font-weight:800;letter-spacing:-.015em;color:var(--ink);min-width:0;overflow:hidden;text-overflow:ellipsis;flex:0 1 auto}
#mesa .cmp-linea .cmp-cu{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
#mesa .cmp-linea .cmp-dato{color:var(--acc-ink);font-weight:600}
#mesa .cmp-linea .cmp-chv{margin-left:auto;display:flex;color:var(--mute)}
#mesa .cmp-linea.terminada b{color:var(--ink-2)}
#mesa .cmp-av{width:32px;height:32px;border-radius:50%;background:var(--acc-soft);color:var(--acc-ink);display:flex;align-items:center;justify-content:center;flex:none}
#mesa .cmp-linea svg,#mesa .cmp-av svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:var(--i-trazo);stroke-linecap:round;stroke-linejoin:round}
#mesa .cmp-linea svg path{vector-effect:non-scaling-stroke}
#mesa .cmp-nf-2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 12px}
#mesa .cmp-nf-2 .mx-f{display:flex;width:100%}
#mesa .form .cmp-nf-aprox{display:flex;align-items:center;gap:8px;margin:12px 0 0;font-size:13px;font-weight:400;color:var(--ink-2);cursor:pointer}
@media (prefers-reduced-motion:reduce){#mesa .cmp-linea{transition:none}}
`;
})();
