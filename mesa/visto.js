// v1 · 3e8dc28bd15ff7bc6836ebbb0c96a667c0a70b958ccd7e19465321a5d97e9b13
// visto.js · lo que se ve al confirmar algo: la ventana se recoge dentro del botón que se pulsó, que se hace un círculo con su visto y se apaga. No guarda, no cierra y no espera a
// nadie: lo de verdad lo hace la app en el acto, y esto es una copia que se dibuja encima, que ni se pulsa, ni se enfoca, ni se lee.
//
// ES UNA PIEZA COMÚN A DOS APPS, como `rueda.js`. Manda la copia de la app donde nació (`app/visto.js`); la de la otra se saca de ella, byte a byte, y no se toca a mano. La primera
// línea lleva su versión y el sha256 de todo lo que va debajo, y la prueba de cada app que la tenga lo recalcula. La otra copia es pública: aquí no va ningún dato de nadie.
//
//   v = prepara({ hoja, velo, boton, en, quita, va, quieto })   al pulsar, antes de apagar el botón: apunta cómo es. No dibuja nada
//       `hoja` y `velo`, la ventana y lo que oscurece detrás (sin ventana, nada) · `en`, dónde se dibuja · `quita`, las clases que la copia no puede llevar («abierta»)
//       `va`, cómo se va hoy la ventana, para `arriba`: { transform, opacity, ms, curva } · `quieto`, «reducir movimiento»
//   v.tapa()       justo antes de cerrar la de verdad: pone su copia encima, igual y quieta. La app cierra la suya y la esconde en la misma tarea
//   v.ya(forma)    está confirmado: empieza, y lanza `uv-confirma` en el documento. 'larga', 'corta', 'arriba' (un botón de texto: el visto en su sitio) o 'sola' (sin `tapa`: solo el botón)
//   v.quitar()     si falló o sobra: se va en 0,1 s. Sola, si pasan 0,4 s de `tapa` sin `ya`
//   v.sale         la promesa de que ya se está yendo (ahí sale el mensaje de abajo) · v.fin, la de que no queda nada · v.sitio(), dónde está el círculo · v.viva()
(function () {
  'use strict';
  const D = document, RECTA = 'cubic-bezier(.33,1,.68,1)', SUBE = 'cubic-bezier(.23,1,.32,1)', PASA = 'cubic-bezier(.77,0,.175,1)', CORTE = 100, PLAZO = 400;
  const FORMAS = {
    larga: { t: 620, curva: 'cubic-bezier(.195,1,.31,1)', traza: 300, pausa: 200, va: 340 },
    corta: { t: 290, curva: SUBE, traza: 170, pausa: 70, va: 150 },
    arriba: { t: 170, curva: SUBE, traza: 170, pausa: 70, va: 340 },
    sola: { t: 320, curva: PASA, traza: 220, pausa: 420, va: 300, sube: 220, copia: 150 },
  };
  const px = n => n.toFixed(2) + 'px', pon = (n, s) => { for (const k in s) n.style.setProperty(k, s[k]); return n; };
  const caja = (s, html = '') => { const n = pon(D.createElement('div'), { position: 'absolute', margin: '0', 'pointer-events': 'none', ...s }); n.innerHTML = html; return n; };
  const transparente = c => c === 'transparent' || /^\w+a\(.*,\s*0(\.0+)?\)$|\/\s*0(\.0+)?%?\)$/.test(c);

  // Una copia igual: lo escrito en los campos y lo bajado que está no los copia el navegador. Sin `id`, sin `name` (dos botones de opción con el mismo se quitan la marca) y sin papel
  function copiar(n) {
    const c = n.cloneNode(true), de = [n, ...n.querySelectorAll('*')], a = [c, ...c.querySelectorAll('*')], bajan = [];
    de.forEach((x, i) => {
      const y = a[i]; if ('value' in x && /^(INPUT|TEXTAREA|SELECT)$/.test(x.tagName) && x.type !== 'file') { y.removeAttribute('name'); y.value = x.value; if ('checked' in x) y.checked = x.checked; }
      if (x.scrollTop || x.scrollLeft) bajan.push([y, x.scrollLeft, x.scrollTop]); for (const k of ['id', 'name', 'autofocus', 'role', 'aria-modal', 'aria-live']) y.removeAttribute(k);
    });
    return { c, de: x => a[de.indexOf(x)], baja() { for (const [y, l, t] of bajan) { y.scrollLeft = l; y.scrollTop = t; } } };
  }

  function prepara({ hoja = null, velo = null, boton, en = D.body, quita = [], va = null, quieto = false }) {
    const s = getComputedStyle(boton), r0 = boton.getBoundingClientRect(), fondo = s.backgroundColor, soloTexto = transparente(fondo) && s.backgroundImage === 'none';
    // Cómo era al pulsarlo: después se apaga, cambia de palabra o se va
    const b = { w: boton.offsetWidth, h: boton.offsetHeight, r: r0, html: boton.innerHTML, letra: s.color, fondo: soloTexto ? s.color : fondo, radio: Math.min(parseFloat(s.borderTopLeftRadius) || 0, boton.offsetHeight / 2), soloTexto,
      texto: { color: s.color, 'font-family': s.fontFamily, 'font-size': s.fontSize, 'font-weight': s.fontWeight, 'font-style': s.fontStyle, 'letter-spacing': s.letterSpacing, 'font-feature-settings': s.fontFeatureSettings, 'font-variant-numeric': s.fontVariantNumeric, 'text-transform': s.textTransform, 'white-space': s.whiteSpace, padding: `0 ${s.paddingRight} 0 ${s.paddingLeft}` } };
    let capa = null, grupo = null, sitio = null, piezas = null, puesta = false, confirmada = false, acabada = false, relojes = [], dicho, hecho, tira = 0;
    const sale = new Promise(f => { dicho = f; }), fin = new Promise(f => { hecho = f; }), R = b.h / 2, luego = (ms, f) => relojes.push(setTimeout(f, ms));
    const mueve = (n, k, o) => n.animate(k, { fill: 'both', easing: 'ease', ...o });
    const acaba = () => { if (acabada) return; acabada = true; relojes.forEach(clearTimeout); cancelAnimationFrame(tira); removeEventListener('resize', gira); if (capa) capa.remove(); dicho(); hecho(); };
    const ancho = innerWidth, gira = () => { if (innerWidth !== ancho) acaba(); };   // girar el iPhone: nada estaría en su sitio

    // La capa, con los mismos padres que la ventana (las reglas de su hoja de estilos cuelgan de ellos), y encima de la suya: lo que se abra después va por encima
    function monta() {
      const padres = []; if (hoja && en.contains(hoja)) for (let n = hoja.parentElement; n && n !== en; n = n.parentElement) padres.push(n);
      const de = padres[padres.length - 1]; let dentro = null;
      for (const n of padres.length ? [...padres].reverse() : [D.createElement('div')]) {
        const c = n.cloneNode(false); c.removeAttribute('id'); c.classList.remove(...quita); c.style.cssText = ''; if (!capa) capa = c; else { pon(c, { display: 'contents' }); dentro.append(c); } dentro = c;
      }
      pon(capa, { position: 'fixed', inset: '0', margin: '0', padding: '0', display: 'block', width: 'auto', height: 'auto', overflow: 'hidden', background: 'none', opacity: '1', visibility: 'visible', transform: 'none', transition: 'none', animation: 'none', 'pointer-events': 'none', 'z-index': de ? getComputedStyle(de).zIndex : '20' });
      capa.setAttribute('data-visto', ''); capa.setAttribute('aria-hidden', 'true'); capa.inert = true;
      if (de) de.after(capa); else en.append(capa); addEventListener('resize', gira);
      const o = capa.getBoundingClientRect(); return { dentro, x: o.left, y: o.top };
    }
    // El botón que se dibuja: su fondo, su palabra y el visto. `cx` y `cy`, su centro; `hay`, si sigue estando (si no, el círculo sale solo)
    function dibuja(cx, cy, hay, palabra = true) {
      const lado = Math.max(15, Math.min(25, b.h * .52)), solo = b.soloTexto || !hay, w = hay ? b.w : b.h;
      const bot = caja({ left: px(cx - w / 2), top: px(cy - R), width: px(w), height: px(b.h) }), cu = caja({ inset: '0', display: 'grid', 'place-items': 'center', background: solo ? 'none' : b.fondo }), di = caja({ left: px(w / 2 - R), top: '0', width: px(b.h), height: px(b.h), 'border-radius': '50%', background: b.fondo, opacity: '0' });
      const tx = pon(D.createElement('span'), { 'grid-area': '1/1', 'line-height': '1.3', 'text-align': 'center', ...b.texto }), vi = pon(D.createElement('span'), { 'grid-area': '1/1', display: 'grid', opacity: '0', color: b.soloTexto ? '#FFF' : b.letra });
      if (hay && palabra) tx.innerHTML = b.html;
      vi.innerHTML = `<svg viewBox="0 0 24 24" width="${lado}" height="${lado}" style="display:block;width:${lado}px;height:${lado}px;fill:none;stroke:currentColor;stroke-width:${lado < 20 ? 3.2 : 3};stroke-linecap:round;stroke-linejoin:round"><path d="m5 12.5 4.5 4.5L19 7.5" pathLength="1" style="stroke-dasharray:1;stroke-dashoffset:1"/></svg>`;
      cu.append(tx, vi); bot.append(di, cu); return { bot, cu, di, tx, vi, tr: vi.querySelector('path'), w, solo };
    }
    const entero = p => `inset(0px 0px 0px 0px round ${px(b.radio)})`, redondo = p => `inset(0px ${px(p.w / 2 - R)} 0px ${px(p.w / 2 - R)} round ${px(R)})`;
    const traza = (p, cuando, ms) => { mueve(p.vi, { opacity: [0, 1] }, { delay: cuando, duration: 1 }); mueve(p.tr, { strokeDashoffset: [1, 0] }, { delay: cuando, duration: ms, easing: RECTA }); };
    const cambia = p => { mueve(p.tx, { opacity: [1, 0] }, { duration: 120 }); p.tr.style.strokeDashoffset = '0'; mueve(p.vi, { opacity: [0, 1] }, { duration: 120 }); if (p.solo && forma !== 'arriba') mueve(p.di, { opacity: [0, 1] }, { duration: 120 }); else if (forma !== 'arriba') mueve(p.cu, { clipPath: [redondo(p), redondo(p)] }, { duration: 1 }); };   // «reducir movimiento»: la palabra se cambia por el visto
    let forma = '';

    const v = {
      sale, fin, viva: () => !acabada, sitio: () => sitio,
      tapa() {
        if (puesta || acabada || !hoja) return; if (innerWidth !== ancho) return acaba(); puesta = true;
        const m = monta(), h = hoja.getBoundingClientRect(), hs = getComputedStyle(hoja), r = boton.isConnected && boton.offsetWidth ? boton.getBoundingClientRect() : null;
        const ve = r && r.top + r.height / 2 > h.top && r.top + r.height / 2 < h.bottom, w = hoja.offsetWidth, al = hoja.offsetHeight, l = h.left + (h.width - w) / 2 - m.x, t = h.top + (h.height - al) / 2 - m.y;
        const cx = ve ? r.left + r.width / 2 - m.x : l + w / 2, cy = ve ? r.top + r.height / 2 - m.y : t + al - R - Math.max(14, parseFloat(hs.paddingBottom) || 0), aqui = { left: px(l), top: px(t), width: px(w), height: px(al), 'box-sizing': 'border-box', 'border-radius': hs.borderRadius };
        const k = copiar(hoja), c = k.c, suyo = ve && k.de(boton), borde = ['top', 'right', 'bottom', 'left'].map(x => parseFloat(hs.getPropertyValue(`border-${x}-width`)) || 0);
        pon(c, { ...aqui, position: 'absolute', right: 'auto', bottom: 'auto', margin: '0', 'min-width': '0', 'min-height': '0', 'max-width': 'none', 'max-height': 'none', transform: 'none', scale: 'none', transition: 'none', animation: 'none', opacity: '1', visibility: 'visible', overflow: 'hidden', background: 'none', 'border-color': 'transparent', 'box-shadow': 'none', 'will-change': 'auto' });
        if (suyo) { suyo.style.visibility = 'hidden'; }
        // La tela: el borde y, dentro, el fondo. Van aparte de lo escrito, que se apaga antes
        const tela = caja({ ...aqui, background: hs.borderTopWidth !== '0px' ? hs.borderTopColor : 'none' }), fon = caja({ inset: '0', background: hs.backgroundColor, 'border-radius': hs.borderRadius }), som = caja({ ...aqui, 'box-shadow': hs.boxShadow });
        tela.append(fon); const liso = `inset(${borde.map(px).join(' ')} round ${hs.borderRadius})`; fon.style.clipPath = liso;
        const osc = velo && caja({ inset: '0', background: getComputedStyle(velo).backgroundColor, opacity: getComputedStyle(velo).opacity });
        grupo = caja({ inset: '0', 'transform-origin': `${px(l + w / 2)} ${px(t + al / 2)}` }); const p = dibuja(cx, cy, !!ve); p.cu.style.clipPath = entero(p);
        grupo.append(som, tela, c, p.bot); if (osc) m.dentro.append(osc); m.dentro.append(grupo); k.baja();
        sitio = { left: cx + m.x - R, right: cx + m.x + R, top: cy + m.y - R, bottom: cy + m.y + R }; piezas = { p, osc, som, tela, fon, c, liso, borde, l, t, w, al, cx, cy, radio: hs.borderRadius };
        luego(PLAZO, () => { if (!confirmada) v.quitar(); });
      },
      ya(cual) {
        if (acabada || confirmada) return; if (innerWidth !== ancho) return acaba(); confirmada = true; forma = cual; const F = FORMAS[forma];
        D.dispatchEvent(new CustomEvent('uv-confirma'));
        if (forma === 'sola') return suelta(F); if (!puesta) return acaba();
        const { p, osc, som, tela, fon, c, liso, borde, l, t, w, al, cx, cy, radio } = piezas, T = F.t, Q = T + F.pausa, en1 = (n, k, o) => mueve(n, k, o);
        if (forma === 'arriba') {   // el visto, en el sitio de la palabra; la ventana se va como siempre, con él dentro
          p.vi.style.color = b.letra; const s = va || { transform: 'none', opacity: 0, ms: 200, curva: 'ease-out' };
          if (quieto) { cambia(p); en1(grupo, { opacity: [1, 0] }, { delay: Q, duration: 160 }); if (osc) en1(osc, { opacity: [osc.style.opacity, 0] }, { delay: Q, duration: 160 }); luego(Q + 80, dicho); return luego(Q + 180, acaba); }
          en1(p.tx, { transform: ['none', `translateY(${px(-R - 10)})`] }, { duration: 240, easing: SUBE }); traza(p, 0, F.traza);
          en1(grupo, { transform: ['none', s.transform], opacity: [1, s.opacity === undefined ? 1 : s.opacity] }, { delay: Q, duration: s.ms, easing: s.curva }); if (osc) en1(osc, { opacity: [osc.style.opacity, 0] }, { delay: Q, duration: Math.min(280, s.ms) });
          luego(Q + s.ms * .5, dicho); return luego(Q + s.ms + 20, acaba);
        }
        if (quieto) { for (const n of [c, tela, som, osc]) if (n) en1(n, { opacity: [n.style.opacity || 1, 0] }, { duration: 160 }); cambia(p); }
        else {
          const cierre = { duration: T, easing: F.curva }, hueco = n => `inset(${px(cy - R - t + n)} ${px(l + w - cx - R + n)} ${px(t + al - cy - R + n)} ${px(cx - R - l + n)} round ${px(R)})`;   // un poco menos que el botón: no asoma por detrás
          if (som) en1(som, { opacity: [1, 0] }, { duration: 140 }); en1(tela, { clipPath: [`inset(0px 0px 0px 0px round ${radio})`, hueco(1)] }, cierre); en1(fon, { clipPath: [liso, hueco(1 + borde[0])] }, cierre); en1(c, { clipPath: [liso, hueco(1 + borde[0])] }, cierre); en1(c, { opacity: [1, 0] }, { duration: 150 });
          en1(p.tx, { transform: ['none', `translateY(${px(-R - 14)})`] }, { duration: 240, easing: SUBE }); if (p.solo) en1(p.di, { opacity: [0, 1] }, { duration: 150 }); else en1(p.cu, { clipPath: [entero(p), redondo(p)] }, cierre);
          traza(p, T - F.traza, F.traza); if (osc) en1(osc, { opacity: [osc.style.opacity, 0] }, { duration: Q, easing: F.curva }); en1(tela, { opacity: [1, 0] }, { delay: T, duration: 1 });   // la página ya está clara cuando el visto se va: al final solo cambia una cosa
          en1(p.bot, { transform: ['none', 'scale(.92)'] }, { delay: Q, duration: F.va, easing: SUBE });
        }
        en1(p.bot, { opacity: [1, 0] }, { delay: Q, duration: F.va }); luego(Q + F.va * .5, dicho); luego(Q + F.va + 20, acaba);
      },
      quitar() {
        if (acabada) return; dicho(); if (!capa) return acaba(); confirmada = true; relojes.forEach(clearTimeout); relojes = [];
        mueve(capa, { opacity: [getComputedStyle(capa).opacity, 0] }, { duration: CORTE }); luego(CORTE, acaba);
      },
    };

    // Solo el botón. El de verdad sigue debajo y se puede pulsar; si ya no está, el visto va en su copia. Si la página o la ventana se mueven, va con él
    function suelta(F) {
      const r = boton.isConnected && boton.offsetWidth ? boton.getBoundingClientRect() : null, x = r || b.r, m = monta(), cx = x.left + x.width / 2 - m.x, cy = x.top + x.height / 2 - m.y, p = dibuja(cx, cy, true), T = F.t, Q = T + F.pausa;
      p.cu.style.clipPath = entero(p); m.dentro.append(p.bot); sitio = { left: cx + m.x - R, right: cx + m.x + R, top: cy + m.y - R, bottom: cy + m.y + R };
      if (quieto) cambia(p); else { mueve(p.tx, { transform: ['none', `translateY(${px(-R - 14)})`] }, { duration: 240, easing: SUBE }); if (p.solo) mueve(p.di, { opacity: [0, 1] }, { duration: 150 }); else mueve(p.cu, { clipPath: [entero(p), redondo(p)] }, { duration: T, easing: F.curva }); traza(p, T - F.traza, F.traza); }
      const desde = performance.now(), irse = () => { relojes.forEach(clearTimeout); const q = Math.max(0, T - (performance.now() - desde)); mueve(p.bot, { opacity: [1, 0] }, { delay: q, duration: F.copia }); luego(q + F.copia * .5, dicho); luego(q + F.copia + 20, acaba); };   // con el visto ya dibujado
      if (!r) return irse();
      const tapa = ms => boton.animate([{ opacity: 0 }, { opacity: 0 }], { duration: ms }); let tapado = tapa(Q + 60), era = r; fin.then(() => tapado.cancel());
      const mira = () => {
        if (acabada) return; if (!boton.isConnected) { irse(); return; } const a = boton.getBoundingClientRect(); if (Math.abs(a.left - era.left) > .5 || Math.abs(a.top - era.top) > .5) { era = a; p.bot.style.translate = `${px(a.left + a.width / 2 - m.x - cx)} ${px(a.top + a.height / 2 - m.y - cy)}`; }
        tira = requestAnimationFrame(mira);
      }; tira = requestAnimationFrame(mira);
      luego(Q, () => {   // la palabra que tenga ahora: puede ser otra
        const z = getComputedStyle(boton); tapado.cancel(); const op = z.opacity, color = z.color; tapado = tapa(F.va + 20); pon(p.tx, { color }); p.tx.innerHTML = boton.innerHTML;
        if (quieto) { mueve(p.vi, { opacity: [1, 0] }, { duration: 120 }); mueve(p.tx, { opacity: [0, 1] }, { duration: 120 }); if (!p.solo) mueve(p.cu, { clipPath: [entero(p), entero(p)] }, { duration: 1 }); else mueve(p.di, { opacity: [1, 0] }, { duration: 120 }); }
        else { mueve(p.vi, { transform: ['none', `translateY(${px(-R - 14)})`] }, { duration: F.sube, easing: SUBE }); mueve(p.tx, { transform: [`translateY(${px(R + 14)})`, 'none'] }, { duration: F.va, easing: SUBE }); if (p.solo) mueve(p.di, { opacity: [1, 0] }, { duration: 150 }); else mueve(p.cu, { clipPath: [redondo(p), entero(p)] }, { duration: F.va, easing: SUBE }); }
        mueve(p.bot, { opacity: [1, op] }, { duration: F.va });
      });
      luego(Q + F.sube * .5, dicho); luego(Q + F.va + 20, acaba);
    }
    return v;
  }

  window.VistoComun = { version: 1, prepara };
})();
