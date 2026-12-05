// Informe — Mesa de trabajo · v1.0 (D-240)
// In the vista cliente, the why of the month the calendar shows (the tab «Por qué este calendario») and how the month before
// it went («Cómo fue <mes>», under «Tus pagos» in the right column), from what Claude loads with MESA.informe (D-238); the
// client never writes them. Both follow the calendar's month. Without data: «En camino» for a month after the last one with
// data (or, for the summary, a month not over yet); nothing for an earlier month without it, nor for a client that has none.
// If this file doesn't load, the vista cliente is the one of the 4.26.
(function informeBoot() {
  'use strict';
  const M = window.MESA = window.MESA || {};
  const VERSION = '1.5';   // 1.5: in the globo, the amount of an invoice of several months in grey in the months that aren't its own (D-611). 1.4: «Por qué» and the month's payment in the month bar, with their globo (D-577 to D-579). 1.3: the fourth figure, the followers with their rise in people, when the month has them (D-430). 1.2: the chart without the month in a post's name (D-415). 1.1: «Ver más en Zernio» right under the title of «Cómo fue» (D-294)
  const I = () => M._in, D = () => M._in.mes;
  if (M.informeUI && M.informeUI._off) { try { M.informeUI._off(); } catch (e) { /* */ } }
  const OFF = [];
  const on = (t, ty, f, o) => { t.addEventListener(ty, f, o); OFF.push(() => t.removeEventListener(ty, f, o)); };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hoy = () => I().hoy();

  // ---------- words and figures (Spain's format: «18,4 mil», «+12 %») ----------
  const MESES = () => D().MESES;
  const nomMes = m => MESES()[+m.slice(5, 7) - 1] || '';
  const mesTxt = m => nomMes(m) + (m.slice(0, 4) !== hoy().slice(0, 4) ? ' ' + m.slice(0, 4) : '');   // «octubre», «diciembre 2025»
  const may = t => t.charAt(0).toUpperCase() + t.slice(1);
  const antes = m => { let [y, mo] = m.split('-').map(Number); mo--; if (!mo) { mo = 12; y--; } return y + '-' + String(mo).padStart(2, '0'); };
  const num = (n, o) => Number(n).toLocaleString('es-ES', o);
  const cifra = n => n >= 999950 ? num(n / 1e6, { maximumFractionDigits: 1 }) + ' mill.' : n >= 1000 ? num(n / 1000, { maximumFractionDigits: 1 }) + ' mil' : num(n);   // never «1000 mil»
  const exacta = n => num(n);   // «1400», «11.200» (the RAE: no point with four figures)
  const corto = d => +d.slice(8, 10) + ' ' + nomMes(d).slice(0, 3);   // «3 oct»
  // the change against the month before: its text, its kind (sube / baja / igual / sin) and what it says in full
  function cambio(v, a, mAnt) {
    if (a == null) return { t: 'sin datos de ' + nomMes(mAnt), k: 'sin', l: `Sin datos de ${nomMes(mAnt)} para comparar` };
    if (a === 0) return v ? { t: 'frente a 0', k: 'sin', l: `En ${nomMes(mAnt)}, 0` } : { t: 'igual', k: 'igual', l: `Igual que en ${nomMes(mAnt)}` };
    const p = Math.round((v - a) / a * 100);
    if (!p) return { t: 'igual', k: 'igual', l: `Igual que en ${nomMes(mAnt)} (${exacta(a)})` };
    return { t: (p > 0 ? '+' : '−') + num(Math.abs(p)) + ' %', k: p > 0 ? 'sube' : 'baja', l: `${p > 0 ? '+' : '−'}${num(Math.abs(p))} % frente a ${nomMes(mAnt)} (${exacta(a)})` };
  }
  // the followers' change (D-430): in people («+38»), not in %, which with a small account says little
  function cambioSeg(v, a, mAnt) {
    if (a == null) return { t: 'sin datos de ' + nomMes(mAnt), k: 'sin', l: `Sin datos de ${nomMes(mAnt)} para comparar` };
    const n = v - a, uno = Math.abs(n) === 1 ? 'seguidor' : 'seguidores';
    if (!n) return { t: 'igual', k: 'igual', l: `Igual que en ${nomMes(mAnt)} (${exacta(a)})` };
    return { t: (n > 0 ? '+' : '−') + exacta(Math.abs(n)), k: n > 0 ? 'sube' : 'baja', l: `${n > 0 ? '+' : '−'}${exacta(Math.abs(n))} ${uno} frente a ${nomMes(mAnt)} (${exacta(a)})` };
  }

  // ---------- icons (Lucide, the mesa's stroke, D-168) ----------
  const RELOJ_ARENA = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/></svg>';
  const camino = x => `<div class="if-camino">${RELOJ_ARENA}<p><b>En camino</b>${esc(x)}</p></div>`;

  // what a client has: the last month with a why and the last with a summary
  function datos(cli) {
    const l = D().deCliente(cli);
    let pq = '', rs = ''; l.forEach(r => { if (r.porque && r.mes > pq) pq = r.mes; if (r.resumen && r.mes > rs) rs = r.mes; });
    return { pq, rs };
  }
  const listo = () => { const d = I() && I().mes; return !!(d && d.listo() && !d.mal()); };   // read (a failed reading is not «no data»)
  // what each part drew, kept until the months change (here or in another tab) or the day does: a redraw without changes
  // composes nothing again
  let gen = 0; const MEMO = new Map();
  const memo = (k, f) => (ctx) => { const cli = ctx && ctx.cliente, m = ctx && ctx.mes; if (!cli || !m || !listo()) return '';
    const key = `${k}|${gen}|${hoy()}|${cli}|${m}|${metricas(cli)}`; if (MEMO.has(key)) return MEMO.get(key); if (MEMO.size > 60) MEMO.clear(); const h = f(ctx); MEMO.set(key, h); return h; };

  // the client's link of its metrics in Zernio (D-292), only https: «Ver más en Zernio» right under the title (D-294)
  const metricas = cli => { const c = (I().CL || []).find(x => x.id === cli), u = c && c.metricas; return u && I().metricasOk && I().metricasOk(u) && /^https:\/\//.test(u) ? u : ''; };
  const EXT = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>';
  const zernio = cli => { const u = metricas(cli); return u ? `<a class="if-zernio" href="${esc(u)}" target="_blank" rel="noopener noreferrer">Ver más en Zernio${EXT}</a>` : ''; };

  // ---------- the tab «Por qué este calendario» ----------
  function porqueHTML(ctx) {
    const cli = ctx && ctx.cliente, m = ctx && ctx.mes; if (!cli || !m || !listo()) return '';
    const r = D().get(cli, m);
    if (r && r.porque) return `<div class="if-pq">${r.porque.partes.map(p => `<p><b>${esc(p.t)}${/[.:?!]$/.test(p.t) ? '' : '.'}</b> ${esc(p.x)}</p>`).join('')}</div>`;
    const { pq } = datos(cli);
    return pq && m > pq ? camino(`El porqué de ${nomMes(m)} llega con su calendario.`) : '';
  }

  // ---------- «Cómo fue <mes anterior>» in the right column ----------
  // each post's reach as columns in date order: one series in the neutral --barra, the best in the accent with its name and
  // figure written (emphasis); a title per column, the chart's aria-label and a table for screen readers (dataviz)
  function grafica(res, mes) {
    const sm = (mes >= '2027-01' ? I().sinMesMano : I().sinMes) || (x => x), P = res.posts.map(p => (typeof p.nombre === 'string' && sm(p.nombre) !== p.nombre ? { ...p, nombre: sm(p.nombre) } : p)), n = P.length; if (!n) return '';   // never a post's month (D-415)
    const max = Math.max(1, ...P.map(p => p.alcance)), best = P.reduce((a, p, i) => p.alcance > P[a].alcance ? i : a, 0);
    const alto = v => v ? Math.max(2, v / max * 100) : 0;   // % of the plot; a post with reach shows at least 2 px
    // the best's label: centred over its column if it fits in the chart (320 px at least), else from the column's edge with
    // more room, cut to fit (width estimated per letter at 12 px, capitals wider)
    const ancho = t => [...t].reduce((a, ch) => a + (/[A-ZÁÉÍÓÚÑ@MW]/.test(ch) ? 9 : /[\s.,·]/.test(ch) ? 3.5 : 6.8), 0);
    const W = 320, band = W / n, bw = Math.min(24, band - 4), cx = (best + 0.5) * band, bi = cx - bw / 2, bd = cx + bw / 2, fig = ' · ' + cifra(P[best].alcance);
    let nom = P[best].nombre.length > 26 ? P[best].nombre.slice(0, 25).trimEnd() + '…' : P[best].nombre, lado = 'medio';
    if (cx - ancho(nom + fig) / 2 < 0 || cx + ancho(nom + fig) / 2 > W) {
      lado = W - bi >= bd ? 'ini' : 'fin'; const sitio = lado === 'ini' ? W - bi : bd;
      while (nom.length > 1 && ancho(nom + fig) > sitio) nom = nom.slice(0, -2).trimEnd() + '…';
    }
    const cols = P.map((p, i) => {
      const h = alto(p.alcance), tit = `${p.nombre} · ${p.tipo} · ${corto(p.fecha)} · ${exacta(p.alcance)} de alcance`;
      const lab = i === best ? `<b class="if-v ${lado}">${esc(nom)} · ${esc(cifra(p.alcance))}</b>` : '';
      const fecha = i === 0 || i === n - 1 ? `<em class="if-d ${n === 1 ? 'medio' : i ? 'fin' : 'ini'}">${esc(corto(p.fecha))}</em>` : '';
      return `<span class="if-c${i === best ? ' top' : ''}" title="${esc(tit)}"><i style="height:${h.toFixed(1)}%">${lab}${fecha}</i></span>`;
    }).join('');
    const aria = `Alcance de cada publicación de ${nomMes(mes)}, ${n === 1 ? 'una publicación' : n + ' publicaciones'}; la de más alcance, ${P[best].nombre}, con ${exacta(P[best].alcance)}`;
    const tabla = `<div class="if-sr"><table><caption>Alcance de cada publicación de ${esc(nomMes(mes))}</caption><thead><tr><th>Publicación</th><th>Tipo</th><th>Fecha</th><th>Alcance</th></tr></thead><tbody>${P.map(p => `<tr><td>${esc(p.nombre)}</td><td>${esc(p.tipo)}</td><td>${esc(corto(p.fecha))}</td><td>${esc(exacta(p.alcance))}</td></tr>`).join('')}</tbody></table></div>`;   // in a box: a table ignores width:1px
    // HTML, not SVG: the columns keep their 24 px and the letters their 12 px at any width (an SVG would scale them); the best's
    // label and the first and last dates hang from their column, so they follow it
    const medio = n > 40 ? 0.5 : n > 24 ? 1 : 2;   // half the gap between columns: 4 px, less with many (they never vanish)
    return `<h3 class="if-sub">Alcance de cada publicación</h3><div class="if-ch" role="img" aria-label="${esc(aria)}"><div class="if-cols" style="--g:${medio}px">${cols}</div></div>${tabla}`;
  }
  function tiposHTML(res) {
    const T = res.tipos || []; if (!T.length) return '';
    const max = Math.max(1, ...T.map(t => t.alcance));
    return `<h3 class="if-sub">Alcance medio por tipo</h3><div class="if-tp">${T.map(t => `<span>${esc(t.tipo)}</span><i style="--w:${Math.max(t.alcance ? 1 : 0, t.alcance / max * 100).toFixed(1)}%" title="${esc(`${t.tipo}: ${exacta(t.alcance)} de alcance medio`)}"></i><em>${esc(cifra(t.alcance))}</em>`).join('')}</div>`;
  }
  const NOMBRES = { alcance: 'Alcance', interacciones: 'Interacciones', guardados: 'Guardados', publicaciones: 'Publicaciones', seguidores: 'Seguidores' };
  function comoFueHTML(ctx) {
    const cli = ctx && ctx.cliente, m = ctx && ctx.mes; if (!cli || !m || !listo()) return '';
    const { rs } = datos(cli); if (!rs) return '';             // a client without any summary sees nothing new
    const p = antes(m), r = D().get(cli, p), h = hoy().slice(0, 7);
    const cab = x => `<h2 class="if-h">Cómo fue ${esc(mesTxt(p))}${x ? ` <span>${x}</span>` : ''}</h2>${zernio(cli)}`;
    if (!(r && r.resumen)) {
      if (p >= h) return `<div class="if-cf">${cab('')}${camino(`${may(nomMes(p))} aún no ha terminado: el resumen llega los primeros días de ${nomMes(m)}.`)}</div>`;
      if (p > rs) return `<div class="if-cf">${cab('')}${camino(`El resumen de ${nomMes(p)} llega en unos días.`)}</div>`;
      return '';
    }
    const res = r.resumen, c = res.cifras, ant = antes(p), npub = c.publicaciones.valor;
    // the fourth, its followers when the month has them (D-430; a month loaded before, «Publicaciones»: never an empty figure)
    const fichas = ['alcance', 'interacciones', 'guardados', c.seguidores ? 'seguidores' : 'publicaciones'].map(k => {
      const v = c[k].valor, seg = k === 'seguidores', d = (seg ? cambioSeg : cambio)(v, c[k].anterior, ant);
      return `<div class="if-f"><span>${NOMBRES[k]}</span><b title="${esc(exacta(v))}">${esc(seg ? exacta(v) : cifra(v))}</b><i class="${d.k}" title="${esc(d.l)}">${esc(d.t)}</i></div>`;
    }).join('');
    const frente = MESES_OK(c) ? `<p class="if-fr0">Frente a ${esc(nomMes(ant))}</p>` : '';
    return `<div class="if-cf">${cab(npub === 1 ? '1 publicación' : `${esc(num(npub))} publicaciones`)}<div class="if-fs">${fichas}</div>${frente}${grafica(res, p)}${tiposHTML(res)}<p class="if-frase">${esc(res.frase)}</p></div>`;
  }
  const MESES_OK = c => Object.values(c).some(x => x.anterior != null);

  // ---------- the month bar: «Por qué» and its payment, with their globo (D-577 to D-579) ----------
  // Kevin's, never the client's: hidden in «Vista cliente». A node of its own behind the months' header, hung from the bar
  // (absolute: the header keeps its place and its centre, D-323); where it doesn't fit whole, without the date, and then one round
  // button. In a «Solo contenido» page, at the start of its bar, for this month. It only reads: the payments from the core's rule
  // (cob.pagosMes) in «Cobros»'s words (cobrosUI.delMes), the why and «Cómo fue» from the months' store
  const svgI = p => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${p}</svg>`;
  const IC_EURO = svgI('<path d="M4 10h12"/><path d="M4 14h9"/><path d="M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2"/>');
  const IC_TEXTO = svgI('<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>');
  const GAP = 12, GAP_ANCHO = 28, AIRE = 12;              // from the months to «Por qué»: 28 if it fits whole with it, if not 12 (the bar's own); AIRE, kept free before «Feed / Historias»
  const B = { el: null, sig: '', vis: null, pill: null, anchos: null, raf: 0, g: null, gp: false, abre: null, leer: false, vigia: 0, t: 0, h: '', css: false, gw: 0 };
  const mesCorto = m => nomMes(m).slice(0, 3) + (m.slice(0, 4) !== hoy().slice(0, 4) ? ' ' + m.slice(0, 4) : '');   // «sep», «dic 2025»
  const pagos = (cli, m) => (M.cobrosUI && M.cobrosUI.delMes ? M.cobrosUI.delMes(cli, m) : undefined);   // undefined: cobros.js isn't here
  // what the bar shows: a board's active month, or this month in a «Solo contenido» page (D-579)
  function quien() {
    const X = I(); if (!X || !X.root || !X.root()) return null;
    const S = X.S;
    if (S) { const cli = S.client || X.curClient, m = (X.mesActivo && X.mesActivo.lee()) || S.month; return cli && /^\d{4}-\d{2}$/.test(m || '') ? { cli, m, cont: false } : null; }
    const cc = X.contCli && X.contCli(); return cc ? { cli: cc, m: hoy().slice(0, 7), cont: true } : null;
  }
  const pqDe = (cli, m) => { const r = listo() ? D().get(cli, m) : null; return r && r.porque && r.porque.partes && r.porque.partes.length ? r.porque : null; };
  function barraNodo() {
    if (!B.css) return null;                             // not before its style is in (it would show unstyled in the bar's flow)
    if (B.el) return B.el;
    const n = B.el = document.createElement('div');
    n.className = 'ifb ifb-sin'; n.setAttribute('role', 'group'); n.setAttribute('aria-label', 'Por qué y pagos'); n.hidden = true;
    n.innerHTML = '<span class="ifb-mes" hidden></span><button type="button" class="mchip ghost ifb-pq" aria-haspopup="dialog" aria-expanded="false" hidden>Por qué</button>'
      + '<button type="button" class="mchip ifb-pago" aria-haspopup="dialog" aria-expanded="false" hidden><span class="ifb-d" aria-hidden="true"></span><span class="ifb-t"></span><span class="ifb-f"></span></button>'
      + '<button type="button" class="mchip ifb-mini" aria-haspopup="dialog" aria-expanded="false"></button>';
    n.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || !n.contains(b)) return;
      e.preventDefault();
      if (B.g && B.abre === b) { cerrar(); return; }   // its own button again: closes
      abrir(b);
    });
    return n;
  }
  function barraPintar() {
    const n = B.el; if (!n || !n.isConnected) { if (B.g) cerrar(true); return; }
    const X = I(), r = X.root(), cliente = r.classList.contains('client'), v = quien();
    if (B.g && (cliente || !v || !B.vis || v.cli !== B.vis.cli || v.m !== B.vis.m)) cerrar(true);   // another month or client, or «Vista cliente»: it goes
    let pq = false, pill = null;
    if (v && !cliente) {
      pq = v.cont ? !!pqDe(v.cli, v.m) : true;           // a board: always (its globo says when there's none); a page without months, only with one
      const p = pagos(v.cli, v.m);
      if (p && p.mal) pill = { cls: 'gris', t: 'Pagos sin leer', corto: '', title: 'No se pudieron leer los pagos: recarga la página' };   // never «no payments»
      else if (p && p.algo && p.pastilla) pill = p.pastilla;
    }
    const sig = JSON.stringify([v && v.cli, v && v.m, v && v.cont, cliente, pq, pill]);
    B.vis = v; B.pill = pill;
    if (B.g) B.gp = true;                                  // the globo, drawn again in the next frame (it reads its size)
    if (sig === B.sig) { pedir(); return; }
    B.sig = sig; B.anchos = null; n.classList.add('ifb-mueve');   // see-through until it's placed again (never a frame where it was, with its new text); it keeps its focus
    const bq = n.querySelector('.ifb-pq'), bp = n.querySelector('.ifb-pago'), bm = n.querySelector('.ifb-mini');
    n.hidden = !v || cliente || (!pq && !pill);
    n.classList.toggle('ifb-cont', !!(v && v.cont));
    bq.hidden = !pq;
    bp.hidden = !pill;
    const mes = v ? nomMes(v.m) : '', bmes = n.querySelector('.ifb-mes');
    bmes.hidden = !(v && v.cont); bmes.textContent = v && v.cont ? may(mes) : '';   // a page without months says which one it is (D-579)
    if (pill) {
      bp.className = 'mchip ifb-pago ifb-' + pill.cls;
      bp.querySelector('.ifb-t').textContent = pill.t;
      bp.querySelector('.ifb-f').textContent = pill.corto ? ' · ' + pill.corto : '';
      const txt = pill.t + (pill.corto ? ' · ' + pill.corto : '');
      bp.setAttribute('aria-label', `Pago de ${mes}: ${txt}`); bp.title = pill.title || `Pago de ${mes}: ${txt}`;
    }
    bq.title = v ? `Por qué de ${mes}` : '';
    bm.className = 'mchip ifb-mini' + (pill ? ' ifb-' + pill.cls : '');
    bm.innerHTML = pill ? IC_EURO : IC_TEXTO;
    const lm = pill ? `Por qué y pagos de ${mes}: ${pill.t}${pill.corto ? ' · ' + pill.corto : ''}` : `Por qué de ${mes}`;
    bm.setAttribute('aria-label', lm); bm.title = lm;
    pedir();
  }
  function pedir() {
    if (!B.raf) B.raf = requestAnimationFrame(() => {
      B.raf = 0; try { barraColocar(); } catch (e) { /* the bar goes on without it */ }
      if (B.g && B.gp) { B.gp = false; try { globoPintar(); } catch (e) { /* */ } }
    });
  }
  // its widths in each size, read once for what it shows (never in renderBar: in the next frame)
  function anchos(n) {
    if (B.anchos) return B.anchos;
    const ant = n.className, w = {};
    n.classList.remove('ifb-fila', 'corta', 'mini');
    w.entero = n.offsetWidth; n.classList.add('corta'); w.corta = n.offsetWidth; n.classList.remove('corta'); n.classList.add('mini'); w.mini = n.offsetWidth;
    n.className = ant;
    return w.entero > 0 ? (B.anchos = w) : w;             // never kept from a bar that isn't shown
  }
  function barraColocar() {
    const n = B.el; if (!n || !n.isConnected || n.hidden) { if (B.g && (!n || !n.isConnected || n.hidden)) cerrar(true); return; }
    if (!n.offsetParent) return;                          // its bar isn't shown (the personal page): measured when it is
    n.classList.remove('ifb-mueve');
    if (n.classList.contains('ifb-cont')) { n.classList.remove('ifb-sin', 'corta', 'mini', 'ifb-fila'); if (B.g) globoColocar(); return; }   // in the flow of its bar
    const bar = n.parentElement, cab = bar && bar.querySelector(':scope > .mescab'), inn = cab && cab.firstElementChild;
    if (!cab || cab.hidden || !inn) { n.classList.add('ifb-sin'); return; }
    // where the months end as laid out (their translateX from the style: never a transition's frame) and where their place ends
    const tx = parseFloat((/translateX\(([-\d.]+)px\)/.exec(inn.style.transform || '') || [])[1]) || 0;
    const fin = inn.offsetLeft + tx + inn.offsetWidth, lim = cab.offsetLeft + cab.offsetWidth, libre = lim - fin - AIRE, sitio = libre - GAP;
    const W = anchos(n), modo = W.entero <= sitio ? '' : W.corta <= sitio ? 'corta' : W.mini <= sitio ? 'mini' : 'ifb-fila';
    const gap = !modo && W.entero <= libre - GAP_ANCHO ? GAP_ANCHO : GAP;   // apart from the months, as in Kevin's drawing, when there's room
    for (const k of ['corta', 'mini', 'ifb-fila']) n.classList.toggle(k, k === modo);
    if (modo === 'ifb-fila') { n.style.left = ''; n.style.top = ''; }   // not even the button fits (a very narrow window): its own line, under the bar's
    else {
      const l = Math.round(fin + gap) + 'px', t = Math.round(inn.offsetTop + (inn.offsetHeight - n.offsetHeight) / 2) + 'px';
      if (n.style.left !== l) n.style.left = l; if (n.style.top !== t) n.style.top = t;
    }
    n.classList.remove('ifb-sin');
    if (B.g) globoColocar();
  }

  // the globo: the month's why (five lines, «Leer todo»), its payments with the two months before and how the month before went
  function abrir(b) {
    const X = I(), r = X.root(), v = quien(); if (!v || r.classList.contains('client')) return;
    const nuevo = !B.g;
    if (nuevo) {
      const g = B.g = document.createElement('div'); g.className = 'ifg'; g.setAttribute('role', 'dialog'); g.tabIndex = -1; B.h = '';
      r.append(g);
      g.addEventListener('click', e => { const m = e.target.closest('.ifg-mas'); if (m) { e.preventDefault(); B.leer = true; globoPintar(); const p = g.querySelector('.ifg-pqs'); if (p) { p.tabIndex = -1; p.focus({ preventScroll: true }); } } });
      B.leer = false; B.t = Date.now();
      clearInterval(B.vigia); B.vigia = setInterval(vigia, 400);
    }
    if (B.abre && B.abre !== b) B.abre.setAttribute('aria-expanded', 'false');
    B.abre = b; b.setAttribute('aria-expanded', 'true');
    B.vis = v; globoPintar();
    if (nuevo) { const g = B.g; requestAnimationFrame(() => { if (B.g === g) g.classList.add('on'); }); g.focus({ preventScroll: true }); }
  }
  function cerrar(ya) {
    clearInterval(B.vigia); B.vigia = 0;
    const g = B.g, b = B.abre; B.g = null; B.abre = null; B.leer = false; if (!g) return;
    if (b) b.setAttribute('aria-expanded', 'false');
    g.classList.add('ifg-fuera'); g.removeAttribute('role');   // on its way out: nothing finds it, nothing reaches it
    if (ya || matchMedia('(prefers-reduced-motion: reduce)').matches) g.remove(); else { g.classList.remove('on'); setTimeout(() => g.remove(), 200); }
    const f = document.activeElement, dentro = !f || f === document.body || g.contains(f);
    const volver = () => { const a = document.activeElement; if (b && b.isConnected && (!a || a === document.body || a === b || g.contains(a)) && b.offsetParent) { try { b.focus({ preventScroll: true }); } catch (e) { /* */ } } };   // back to who opened it (not if the focus went elsewhere)
    if (dentro) { if (ya) requestAnimationFrame(volver); else volver(); }   // closed by itself (from the bar's drawing): no layout read there
  }
  function vigia() {   // it closes when its bar goes (the personal page, another client) or «Vista cliente» comes
    const n = B.el, r = I() && I().root && I().root();
    if (!B.g) { clearInterval(B.vigia); B.vigia = 0; return; }
    if (!n || !n.isConnected || n.hidden || !n.offsetParent || (r && r.classList.contains('client'))) cerrar(true);
  }
  function globoPintar() {
    const g = B.g, v = B.vis; if (!g || !v) return;
    const mes = nomMes(v.m), partes = [];
    // the why
    const pq = pqDe(v.cli, v.m);
    if (pq) {
      const tit = t => `${esc(t)}${/[.:?!]$/.test(t) ? '' : '.'}`;
      const cuerpo = B.leer ? `<div class="if-pq ifg-pqs">${pq.partes.map(p => `<p><b>${tit(p.t)}</b> ${esc(p.x)}</p>`).join('')}</div>`
        : `<p class="ifg-pq ifg-pqs">${pq.partes.map(p => esc(p.x)).join(' ')}</p><button type="button" class="ifg-mas" hidden>Leer todo</button>`;   // folded, its text alone (as in Kevin's drawing); whole, with its labels
      partes.push(`<section><h3>Por qué de ${esc(mes)}</h3>${cuerpo}</section>`);
    } else if (!v.cont) {
      const d = I().mes, txt = !d || !d.listo() ? 'Leyendo…' : d.mal() ? 'No se pudo leer el porqué: recarga la página.' : `${may(mes)} aún no tiene porqué.`;
      partes.push(`<section><h3>Por qué de ${esc(mes)}</h3><p class="ifg-nada">${esc(txt)}</p></section>`);
    }
    // the payments: this month and the two before, the current one in bold
    const p0 = pagos(v.cli, v.m);
    if (p0 === null) partes.push('<section><h3>Pagos</h3><p class="ifg-nada">Leyendo…</p></section>');
    else if (p0 && p0.mal) partes.push('<section><h3>Pagos</h3><p class="ifg-nada">No se pudieron leer los pagos: recarga la página.</p></section>');
    else if (p0 && p0.algo) {
      const ms = [antes(antes(v.m)), antes(v.m), v.m], filas = [];
      for (const mm of ms) {
        const p = mm === v.m ? p0 : pagos(v.cli, mm), l = (p && p.filas) || [], cl = mm === v.m ? ' ifg-hoy' : '', gr = mm === ms[0] ? '' : ' ifg-g';   // ifg-g: the first row of a month, a little apart
        if (!l.length) { filas.push(`<span class="ifg-m${cl}${gr}">${esc(mesCorto(mm))}</span><span class="ifg-e${cl}${gr}">Sin factura</span><span class="ifg-i${gr}"></span>`); continue; }
        l.forEach((f, i) => {   // «Cobrada · 3 sep», «Pendiente · vence el 16 nov», «Retrasada 8 días · venció el 4 nov»; red only when late
          const g = i ? '' : gr;
          filas.push(`<span class="ifg-m${cl}${g}">${i ? '' : esc(mesCorto(mm))}</span><span class="ifg-e${f.cls === 'tarde' ? ' ifg-tarde' : ''}${cl}${g}">${esc(f.t + (f.f ? ' · ' + f.f : ''))}</span><span class="ifg-i${f.otro ? ' ifg-otro' : ''}${g}">${esc(f.imp || '')}</span>${f.que ? `<span class="ifg-q">${esc(f.que)}</span>` : ''}`);
        });
      }
      partes.push(`<section><h3>Pagos</h3><div class="ifg-pg">${filas.join('')}</div></section>`);
    }
    // how the month before went: one line of its four figures
    const ant = antes(v.m), rs = listo() ? D().get(v.cli, ant) : null;
    if (rs && rs.resumen && rs.resumen.cifras) {
      const c = rs.resumen.cifras, ks = ['alcance', 'interacciones', 'guardados', c.seguidores ? 'seguidores' : 'publicaciones'].filter(k => c[k]);
      partes.push(`<section><h3>Cómo fue ${esc(mesTxt(ant))}</h3><p class="ifg-cf">${ks.map(k => `<span><b title="${esc(exacta(c[k].valor))}">${esc(k === 'seguidores' ? exacta(c[k].valor) : cifra(c[k].valor))}</b>${NOMBRES[k]}</span>`).join('')}</p></section>`);
    }
    g.setAttribute('aria-label', `Por qué y pagos de ${mes}`);
    const h = partes.join('') || `<p class="ifg-nada">Nada de ${esc(mes)} todavía.</p>`;
    if (B.h !== h) {
      B.h = h;
      const foco = document.activeElement && g.contains(document.activeElement) && document.activeElement !== g ? (document.activeElement.classList.contains('ifg-mas') ? '.ifg-mas' : '.ifg-pqs') : null;
      g.innerHTML = h;
      corte(g); B.gw = g.offsetWidth;
      if (foco) { let e = g.querySelector(foco) || g; if (e.hidden) e = g; if (e !== g && foco === '.ifg-pqs') e.tabIndex = -1; try { e.focus({ preventScroll: true }); } catch (x) { /* */ } }   // its text, focusable as when «Leer todo» opened it; «Leer todo» gone, the globo
    }
    globoColocar();
  }
  // «Leer todo» only when its text is cut; its last line fades (no «…» after its full stop)
  function corte(g) { const mas = g.querySelector('.ifg-mas'), pp = g.querySelector('p.ifg-pq'); if (mas && pp) { const c = pp.scrollHeight > pp.clientHeight + 1; mas.hidden = !c; pp.classList.toggle('ifg-corte', c); } }
  function globoColocar() {
    const g = B.g, a = B.abre; if (!g) return;
    if (g.offsetWidth !== B.gw) { B.gw = g.offsetWidth; corte(g); }   // a narrower window: it may be cut now (or no longer)
    const r = B.el && B.el.isConnected && B.el.offsetParent ? B.el.getBoundingClientRect() : a && a.isConnected ? a.getBoundingClientRect() : null; if (!r) return;   // from the group, whichever opened it
    const W0 = g.offsetWidth, m = 8;
    let x = r.left; if (x + W0 > innerWidth - m) x = Math.max(m, innerWidth - m - W0);
    // under the group, with its own scroll if it doesn't fit; above only if there's more room there: never over what opens it
    const bajo = innerHeight - m - (r.bottom + 6), sobre = r.top - 6 - m, arriba = bajo < 200 && sobre > bajo;
    const alto = Math.max(80, Math.min(560, arriba ? sobre : bajo)) + 'px'; if (g.style.maxHeight !== alto) g.style.maxHeight = alto;
    const H0 = g.offsetHeight, y = arriba ? r.top - 6 - H0 : r.bottom + 6;
    g.style.transformOrigin = (arriba ? 'bottom ' : 'top ') + (x + W0 / 2 < r.left + r.width / 2 ? 'right' : 'left');
    const l = Math.round(x) + 'px', t = Math.round(y) + 'px'; if (g.style.left !== l) g.style.left = l; if (g.style.top !== t) g.style.top = t;
  }
  // Esc and Tab while it's up; a click outside closes it and does nothing else (as the day's window, D-390); a right click closes it
  const parar = e => { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); };
  let trag = 0;
  function fuera(e) {
    if (!B.g) return;
    if (B.g.contains(e.target) || (B.el && B.el.contains(e.target))) return;   // its own buttons toggle with their click
    if (e.button === 2 || (e.button === 0 && e.ctrlKey)) { cerrar(true); return; }
    if (e.button > 0) return;
    cerrar(); trag = Date.now(); parar(e);
  }
  function clicFuera(e) { if (trag && Date.now() - trag < 500) { trag = 0; parar(e); } }
  function tecla(e) {
    if (!B.g) return;
    const f = document.activeElement; if (f && f !== document.body && !B.g.contains(f) && !(B.el && B.el.contains(f))) return;
    if (e.key === 'Escape') { parar(e); cerrar(); return; }
    if (e.key === 'Tab') {   // the focus stays in the globo while it's up
      const f = [...B.g.querySelectorAll('button:not([hidden]), a[href]')]; e.preventDefault();
      if (!f.length) { B.g.focus({ preventScroll: true }); return; }
      const i = f.indexOf(document.activeElement); f[(i + (e.shiftKey ? -1 : 1) + f.length + (i < 0 && e.shiftKey ? 1 : 0)) % f.length].focus({ preventScroll: true });
    }
  }
  const mover = () => { if (B.g) globoColocar(); };

  // ---------- drawing again ----------
  function pintar() { gen++; const r = I() && I().root && I().root(); if (r && r.classList.contains('client') && I().vc) I().vc.pintar(); barraPintar(); }
  let mesHoy = null;
  function alMinuto() { const h = hoy().slice(0, 7); if (mesHoy && h !== mesHoy) pintar(); else barraPintar(); mesHoy = h; }   // a new month in Madrid: «En camino» may change; a payment's day, every minute

  // ---------- mounting ----------
  let listoP = null;
  const esperar = () => listoP || (listoP = new Promise((res, rej) => { const t0 = Date.now(), t = setInterval(() => { if (I() && I().mes && I().vc && I().estilo) { clearInterval(t); res(); } else if (Date.now() - t0 > 30000) { clearInterval(t); rej(new Error('mesa.js sin meses')); } }, 50); }));
  M.informeUI = {
    version: VERSION,
    porque: memo('pq', porqueHTML), comoFue: memo('cf', comoFueHTML),
    barraNodo, barraPintar, barraColocar,                    // the month bar (D-577, D-579): mesa.js hangs the node and calls these
    globo: () => (B.g ? { mes: B.vis && B.vis.m, cliente: B.vis && B.vis.cli, leer: B.leer } : null), cerrarGlobo: () => cerrar(true),
    _off: () => { OFF.splice(0).forEach(f => f()); cerrar(true); if (B.el) { B.el.remove(); B.el = null; } if (I() && I().vc) { I().vc.quitar('pestana', 'porque'); I().vc.quitar('lado', 'comofue'); } }
  };
  esperar().then(() => {
    I().estilo('mesa-if-css', ESTILO); B.css = true;
    on(document, 'mesa-meses', pintar);
    on(document, 'mesa-cobros', barraPintar);               // a payment changed (here or, mirando, in another window: D-549)
    on(window, 'pointerdown', fuera, true); on(window, 'click', clicFuera, true); on(window, 'keydown', tecla, true);
    on(window, 'resize', mover); on(window, 'scroll', mover, true);
    const t = setInterval(alMinuto, 60000); OFF.push(() => clearInterval(t)); mesHoy = hoy().slice(0, 7);
    I().vc.poner('pestana', { id: 'porque', orden: 10, titulo: 'Por qué este calendario', html: M.informeUI.porque });
    I().vc.poner('lado', { id: 'comofue', orden: 20, html: M.informeUI.comoFue });
    if (I().shellReady && I().shellReady() && I().renderBar) { try { I().renderBar(); } catch (e) { /* */ } }   // loaded after the bar was drawn: it hangs its node now
    pintar();
  }).catch(() => { (window.MESA_CARGA = window.MESA_CARGA || {}).informe = 'fallo'; });   // a mesa.js without 'meses' (an old cached one): the vista cliente of the 4.26

  // ---------- style (the mesa's tokens; light and dark come with them) ----------
  const ESTILO = `
#mesa{--barra:#998F85;--barra-top:var(--acc);--barra-top-hov:var(--acc-hover)}
:root[data-theme="dark"] #mesa,#mesa[data-theme="dark"]{--barra:#726960;--barra-top:var(--acc-ink);--barra-top-hov:color-mix(in srgb,var(--acc-ink) 80%,var(--ink))}
#mesa .if-pq{display:flex;flex-direction:column;gap:10px;max-width:62ch;margin:0;font-size:14px;line-height:1.5;color:var(--ink-2)}
#mesa .if-pq p{margin:0}#mesa .if-pq b{font-weight:600;color:var(--ink)}
#mesa .if-camino{display:flex;gap:12px;align-items:flex-start;padding:14px 16px;border-radius:var(--r-md);background:var(--bg);color:var(--ink-2);font-size:14px;line-height:1.5}
#mesa .if-camino svg{width:20px;height:20px;flex:none;margin-top:1px;fill:none;stroke:currentColor;color:var(--mute);stroke-width:var(--i-trazo);stroke-linecap:round;stroke-linejoin:round}
#mesa .if-camino svg *{vector-effect:non-scaling-stroke}
#mesa .if-camino p{margin:0}#mesa .if-camino b{display:block;font-weight:600;color:var(--ink)}
#mesa .if-cf{color:var(--ink)}
#mesa .if-h{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 10px;margin:0 0 12px;font-size:17px;font-weight:800;letter-spacing:-.01em}
#mesa .if-h span{font-size:13px;font-weight:400;letter-spacing:0;color:var(--mute)}
#mesa .if-zernio{display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:0 12px;margin:-4px 0 14px;border-radius:var(--r-pill);background:var(--acc-soft);color:var(--acc-ink);font-size:14px;font-weight:600;text-decoration:none;transition:background var(--d1) ease-out}
#mesa .if-zernio:hover{background:color-mix(in srgb,var(--acc-soft),var(--acc) 12%)}
#mesa .if-zernio:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
#mesa .if-zernio svg{width:15px;height:15px;flex:none;fill:none;stroke:currentColor;stroke-width:var(--i-trazo);stroke-linecap:round;stroke-linejoin:round}#mesa .if-zernio svg *{vector-effect:non-scaling-stroke}
#mesa .if-fs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
#mesa .if-f{display:flex;flex-direction:column;gap:2px;min-width:0;padding:10px 12px;border-radius:var(--r-sm);background:var(--bg)}
#mesa .if-f span{font-size:12px;color:var(--mute)}
#mesa .if-f b{font-size:22px;font-weight:800;line-height:1.15;letter-spacing:-.02em;color:var(--ink)}
#mesa .if-f i{font-style:normal;font-size:12px;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#mesa .if-f i.sube{color:var(--ok)}#mesa .if-f i.baja{color:var(--red)}
#mesa .if-fr0{margin:10px 0 0;font-size:13px;color:var(--mute)}
#mesa .if-sub{margin:14px 0 6px;font-size:13px;font-weight:600;color:var(--ink)}
#mesa .if-ch{position:relative;padding-bottom:20px}
#mesa .if-cols{display:flex;align-items:stretch;height:144px;padding-top:24px;box-sizing:border-box;border-bottom:1px solid var(--line)}
#mesa .if-c{position:relative;flex:1 1 0;min-width:0;display:flex;align-items:flex-end;justify-content:center;padding:0 var(--g)}#mesa .if-c:first-child{padding-left:0}#mesa .if-c:last-child{padding-right:0}   /* the gap is part of each column's target */
#mesa .if-c i{position:relative;display:block;width:100%;max-width:24px;border-radius:4px 4px 0 0;background:var(--barra);transition:background var(--d1) ease-out}
#mesa .if-c.top i{background:var(--barra-top)}
#mesa .if-c:hover i{background:var(--ink-2)}#mesa .if-c.top:hover i{background:var(--barra-top-hov)}
#mesa .if-v,#mesa .if-d{position:absolute;white-space:nowrap;font-size:12px;font-style:normal;line-height:1;pointer-events:none}
#mesa .if-v{bottom:calc(100% + 6px);font-weight:600;color:var(--ink)}
#mesa .if-d{top:calc(100% + 6px);color:var(--mute)}
#mesa .if-v.medio,#mesa .if-d.medio{left:50%;transform:translateX(-50%)}#mesa .if-v.ini,#mesa .if-d.ini{left:0}#mesa .if-v.fin,#mesa .if-d.fin{right:0}
#mesa .if-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0}
#mesa .if-tp{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:0 10px;max-width:460px;font-size:13px;color:var(--ink-2)}
#mesa .if-tp i{position:relative;display:block;height:24px}
#mesa .if-tp i::before{content:'';position:absolute;top:7px;bottom:7px;left:0;width:var(--w);border-radius:0 4px 4px 0;background:var(--barra);transition:background var(--d1) ease-out}   /* the whole track is its target */
#mesa .if-tp i:hover::before{background:var(--ink-2)}
#mesa .if-tp em{font-style:normal;text-align:right;color:var(--ink)}
#mesa .if-frase{margin:14px 0 0;font-size:14px;line-height:1.5;color:var(--ink-2);max-width:62ch}
@media (prefers-reduced-motion:reduce){#mesa .if-c i,#mesa .if-tp i::before{transition:none}}
#mesa .bar{position:relative}
#mesa .bar>.mescab+.ifb+.spacer{display:none}
#mesa .ifb{position:absolute;left:0;top:0;z-index:1;display:flex;align-items:center;gap:10px;white-space:nowrap}
#mesa .ifb[hidden],#mesa .ifb [hidden]{display:none}
#mesa .ifb.ifb-sin{visibility:hidden}#mesa .ifb.ifb-mueve{opacity:0}
#mesa .ifb.ifb-cont{position:static;margin-left:10px}
#mesa .ifb.ifb-fila{position:static;order:99;flex:0 0 100%}
#mesa .ifb .ifb-mini{display:none;width:32px;padding:0;justify-content:center}
#mesa .ifb.mini .ifb-pq,#mesa .ifb.mini .ifb-pago{display:none}
#mesa .ifb.mini .ifb-mini{display:inline-flex}
#mesa .ifb.corta .ifb-f{display:none}
#mesa .ifb .ifb-pago{gap:0}#mesa .ifb .ifb-f{white-space:pre}
#mesa .ifb .ifb-mes{margin-right:4px;font-size:13px;font-weight:600;color:var(--ink)}
#mesa .ifb svg{width:15px;height:15px;flex:none;fill:none;stroke:currentColor;stroke-width:var(--i-trazo);stroke-linecap:round;stroke-linejoin:round}#mesa .ifb svg *{vector-effect:non-scaling-stroke}
#mesa .ifb .ifb-pago{font-weight:400;color:var(--ink)}
#mesa .ifb .ifb-d{width:7px;height:7px;margin-right:7px;flex:none;border-radius:50%;background:var(--mute)}
#mesa .ifb .ifb-gris{color:var(--ink-2)}
#mesa .ifb .ifb-pend{background:var(--chg-soft);border-color:transparent}#mesa .ifb .ifb-pend .ifb-d{background:var(--chg)}#mesa .ifb .ifb-mini.ifb-pend{color:var(--chg)}
#mesa .ifb .ifb-pend:hover{background:color-mix(in srgb,var(--chg-soft),var(--chg) 12%);border-color:transparent}
#mesa .ifb .ifb-tarde{background:var(--red-soft);border-color:transparent}#mesa .ifb .ifb-tarde .ifb-d{background:var(--red)}#mesa .ifb .ifb-mini.ifb-tarde{color:var(--red)}
#mesa .ifb .ifb-tarde:hover{background:color-mix(in srgb,var(--red-soft),var(--red) 12%);border-color:transparent}
#mesa .ifb button:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
#mesa .ifb button[aria-expanded="true"]{background:var(--bg-2);border-color:var(--line-strong)}#mesa .ifb .ifb-pq[aria-expanded="true"]{border-color:transparent;color:var(--ink)}
#mesa .ifb .ifb-pend[aria-expanded="true"]{background:color-mix(in srgb,var(--chg-soft),var(--chg) 12%)}#mesa .ifb .ifb-tarde[aria-expanded="true"]{background:color-mix(in srgb,var(--red-soft),var(--red) 12%)}
#mesa.client .ifb,#mesa.client .ifg{display:none}
#mesa .ifg{position:fixed;z-index:6;width:min(440px,calc(100vw - 16px));max-height:min(560px,calc(100vh - 16px));overflow:auto;box-sizing:border-box;padding:16px 20px 18px;border-radius:var(--r-md);background:var(--panel-2);border:1px solid var(--line2);box-shadow:var(--shadow-lg);color:var(--ink);font-size:14px;line-height:1.5;opacity:0;transform:scale(.97);transform-origin:top left;transition:opacity var(--d2) var(--ease),transform var(--d2) var(--ease)}
#mesa .ifg.on{opacity:1;transform:none}#mesa .ifg.ifg-fuera{pointer-events:none}
#mesa .ifg:focus{outline:none}
#mesa .ifg section+section{margin-top:16px}
#mesa .ifg h3{margin:0 0 6px;font-size:13px;font-weight:400;color:var(--mute);text-wrap:balance}
#mesa .ifg .if-pq{gap:8px;max-width:none}
#mesa .ifg-pq{margin:0;color:var(--ink);max-height:7.5em;overflow:hidden;text-wrap:pretty}
#mesa .ifg-pq.ifg-corte{-webkit-mask-image:linear-gradient(#000 calc(100% - 1.5em),transparent);mask-image:linear-gradient(#000 calc(100% - 1.5em),transparent)}
#mesa .ifg-pq b{font-weight:600;color:var(--ink)}
#mesa .ifg-pqs:focus{outline:none}
#mesa .ifg-mas{display:inline-flex;align-items:center;min-height:28px;margin:2px 0 -6px;padding:0;border:0;background:none;color:var(--acc-ink);font:inherit;font-size:13px;font-weight:600;cursor:pointer}
#mesa .ifg-mas:hover{text-decoration:underline;text-underline-offset:3px}
#mesa .ifg-mas:focus-visible{outline:2px solid var(--focus);outline-offset:2px;border-radius:4px}
#mesa .ifg-nada{margin:0;color:var(--mute);text-wrap:pretty}
#mesa .ifg-pg{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 14px;align-items:baseline}
#mesa .ifg-m{grid-column:1;color:var(--mute)}
#mesa .ifg-e{grid-column:2;color:var(--ink-2);min-width:0}
#mesa .ifg-i{grid-column:3;color:var(--ink-2);text-align:right;white-space:nowrap}
#mesa .ifg-i.ifg-otro{color:var(--mute)}
#mesa .ifg-pg .ifg-g{margin-top:8px}
#mesa .ifg-q{grid-column:2 / 4;margin:-4px 0 2px;color:var(--mute);font-size:13px;text-wrap:pretty}
#mesa .ifg-e.ifg-tarde{color:var(--red)}
#mesa .ifg-e.ifg-hoy{font-weight:600;color:var(--ink)}#mesa .ifg-e.ifg-hoy.ifg-tarde{color:var(--red)}
#mesa .ifg-cf{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0 12px;margin:0;font-size:13px;line-height:1.35;color:var(--mute)}
#mesa .ifg-cf span{display:flex;flex-direction:column;min-width:0}
#mesa .ifg-cf b{font-size:15px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media (max-width:720px){#mesa .ifb .ifb-mini{width:30px}#mesa .ifb.ifb-cont{margin-left:14px}}
@media (prefers-reduced-motion:reduce){#mesa .ifg{transition:none;transform:none}}
`;
  (window.MESA_CARGA = window.MESA_CARGA || {}).informe = 'ok';
})();
