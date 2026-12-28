// v2 · 74b324925e402c6b2d5bc8f7200febfa6a21fc14b0ea9393d497b5eaa8d1e8a4
// rueda.js · una columna que gira y se para en una opción: desplazamiento nativo con imán, así que la inercia es la del aparato. Solo la columna: la
// hoja, la banda, los colores y las medidas son de quien la usa. No usa nada de la app: lo que necesita se le pasa.
//
// ES UNA PIEZA COMÚN A DOS APPS. Manda la copia de la app donde nació (`app/rueda.js`); la de la otra se saca de ella, byte a byte, y no se toca a mano. La
// primera línea lleva su versión y el sha256 de todo lo que va debajo, y la prueba de cada app que la tenga lo recalcula: si cambias algo, sube la versión,
// pon la huella nueva y lleva el archivo a la otra. La otra copia es pública: aquí no va ningún dato de nadie.
(function () {
  'use strict';
  const D = document, esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const OPACIDAD = [1, .7, .42, .2, .1], ESCALA = [1, .93, .84, .75, .7];
  const entre = (t, d) => { const i = Math.min(3, Math.floor(d)), f = Math.min(1, d - i); return t[i] + (t[i + 1] - t[i]) * f; };
  const opcion = x => (typeof x === 'string' ? { v: x, txt: x } : Array.isArray(x) ? { v: x[0], txt: x[1] } : x);

  // { nombre, opciones, valor, alMover, quieto, suelo }. Una opción: 'texto', [valor, texto] o { v, txt, nueva, antes }; `antes`, HTML ya escapado que va
  // delante del texto y no se lee en voz alta. `quieto()`: si hay que ir sin movimiento. `suelo()`: la letra mínima, en px; 0, los nombres no se encogen.
  // Quien la usa: `colocar(valor)` con la rueda ya en la página, y `medir()` cuando cambie de tamaño o llegue la letra. Con un valor que no está, o
  // fuera de la página, se queda en la primera opción. Su CSS: el alto de la fila en `--fila`; la letra, `min(la suya, var(--tope, 100px))`;
  // `[role="option"]>span`, el texto; y `.r-dos`, el que va en dos líneas.
  function columna({ nombre, opciones, valor, alMover = () => {}, quieto = () => false, suelo = () => 0 }) {
    const el = D.createElement('div'); el.className = 'rcol'; el.setAttribute('role', 'listbox'); el.tabIndex = 0; el.setAttribute('aria-label', nombre);
    let ops = [], H = 40, sel = -1, destino = null, raf = 0, t = 0;
    const tope = i => Math.max(0, Math.min(ops.length - 1, i));
    const ahora = () => tope(Math.round(el.scrollTop / H));
    const alto = () => (el.children[0] && el.children[0].offsetHeight) || parseFloat(getComputedStyle(el).getPropertyValue('--fila')) || 40;
    // El tope de cada nombre: la letra más grande con la que cabe en una línea en la negrita de la elegida. Si es menos que el suelo, el suelo y dos líneas
    function topes() {
      const min = suelo(), filas = [...el.children], poner = (f, px, dos) => { if (px) f.style.setProperty('--tope', px + 'px'); else f.style.removeProperty('--tope'); f.classList.toggle('r-dos', dos); };
      if (!min || !filas.length) return filas.forEach(f => poner(f, 0, false));
      const sonda = D.createElement('span'); Object.assign(sonda.style, { position: 'absolute', top: 0, left: 0, width: 0, height: 0, overflow: 'hidden', display: 'grid', justifyItems: 'start', visibility: 'hidden', whiteSpace: 'nowrap', fontSize: '100px', fontWeight: 600 });
      for (const x of ops) sonda.appendChild(D.createElement('span')).textContent = x.txt; el.appendChild(sonda);
      const n = (e, ...k) => { const g = getComputedStyle(e); return k.reduce((a, p) => a + (parseFloat(g[p]) || 0), 0); }, fila = filas[0], texto = f => f.lastElementChild;
      const libre = fila.clientWidth - n(fila, 'paddingLeft', 'paddingRight') - n(texto(fila), 'paddingLeft', 'paddingRight'), con = el.querySelector('.r-antes'), mas = con ? n(con, 'marginLeft', 'marginRight') + n(fila, 'columnGap') : 0;
      const px = filas.map((f, i) => Math.floor((libre - (f.children[1] ? f.children[0].offsetWidth + mas : 0)) / Math.max(1, sonda.children[i].offsetWidth) * 1000) / 10);
      sonda.remove(); filas.forEach((f, i) => poner(f, Math.max(min, px[i]), px[i] < min));
    }
    function marcar() {
      if (el.children[0] && el.children[0].offsetHeight && el.children[0].offsetHeight !== H) return c.medir();   // al girar, el aviso de desplazarse puede llegar antes que el del giro
      const y = el.scrollTop / H, i = ops.length ? ahora() : -1;
      [...el.children].forEach((s, j) => { const d = Math.abs(j - y); s.style.opacity = entre(OPACIDAD, Math.min(4, d)).toFixed(3); s.style.transform = `scale(${entre(ESCALA, Math.min(4, d)).toFixed(3)})`; });
      if (i === sel) return; const era = el.children[sel]; if (era) { era.classList.remove('sel'); era.setAttribute('aria-selected', 'false'); }
      sel = i; const s = el.children[i]; if (s) { s.classList.add('sel'); s.setAttribute('aria-selected', 'true'); el.setAttribute('aria-activedescendant', s.id); } else el.removeAttribute('aria-activedescendant');
      alMover();
    }
    const c = {
      el, nombre, opciones: () => ops,
      // lo que se ve; tras una flecha o un toque en una opción, a donde va, aunque aún se esté moviendo
      valor: () => { if (el.isConnected && alto() !== H) c.medir(); if (destino != null) { el.scrollTo({ top: destino * H, behavior: 'auto' }); destino = null; } marcar(); return ops[sel] ? ops[sel].v : null; },
      visto: () => (ops[sel] ? ops[sel].v : null),
      poner(l, v) {
        ops = l.map(opcion); sel = -1; destino = null; clearTimeout(t);
        const id = 'r' + Math.random().toString(36).slice(2, 8);
        el.innerHTML = ops.map((x, i) => `<div role="option" id="${id}-${i}" aria-selected="false" data-i="${i}"${x.nueva ? ' class="r-nueva"' : ''}>${x.antes ? `<i class="r-antes" aria-hidden="true">${x.antes}</i>` : ''}<span>${esc(x.txt)}</span></div>`).join('');
        if (el.isConnected) c.colocar(v);
      },
      colocar(v) { H = alto(); topes(); el.scrollTop = Math.max(0, ops.findIndex(x => x.v === v)) * H; sel = -1; marcar(); },
      ir(i, ya) { ya = ya || quieto(); destino = ya ? null : tope(i); el.scrollTo({ top: tope(i) * H, behavior: ya ? 'auto' : 'smooth' }); if (ya) marcar(); },
      mover: n => c.ir((destino == null ? ahora() : destino) + n),
      // el alto de la fila y los topes, otra vez, sin cambiar de opción: con la rueda en marcha, se para en la que iba
      medir() {
        if (!el.isConnected) return; const h = alto(); topes(); if (h === H) return;
        const i = destino == null ? sel : destino; H = h; destino = null; el.scrollTop = Math.max(0, i) * H; marcar();
      },
    };
    el.addEventListener('scroll', () => {
      if (!el.isConnected) return;   // una rueda ya quitada no cambia nada (lección 204)
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (el.isConnected) marcar(); });
      clearTimeout(t); t = setTimeout(() => { destino = null; if (el.isConnected) marcar(); }, 140);
    }, { passive: true });
    ['touchstart', 'wheel'].forEach(n => el.addEventListener(n, () => { destino = null; }, { passive: true }));   // la mueve la mano: manda lo que se ve
    // Dos toques seguidos en dos nombres vecinos: Safari los junta en uno doble y manda el segundo clic al primero. Vale el que había debajo del dedo o, en el hueco que
    // dejan al encoger, el más cercano. Dos en el mismo sitio son uno: la rueda ya se ha movido, y lo de ahí debajo es otra opción
    let dedo = null, doble = false; const mas = y => [...el.children].findIndex(f => { const b = f.getBoundingClientRect(); return Math.abs((b.top + b.bottom) / 2 - y) <= H / 2; });
    el.addEventListener('touchstart', e => {
      const p = (e.touches && e.touches[0]) || {}, s = e.target.closest('[data-i]'), ya = performance.now(); doble = !!(dedo && dedo.clic && ya - dedo.t < 350 && Math.hypot(p.clientX - dedo.x, p.clientY - dedo.y) < 14);
      if (!doble) dedo = { i: s ? +s.dataset.i : mas(p.clientY), t: ya, x: p.clientX, y: p.clientY };
    }, { passive: true });
    el.addEventListener('click', e => {
      const s = e.target.closest('[data-i]'), i = dedo && (doble || e.detail > 1) && performance.now() - dedo.t < 1000 ? dedo.i : s ? +s.dataset.i : -1;
      if (dedo) dedo.clic = true; doble = false; if (i >= 0) c.ir(i);
    });
    c.poner(opciones, valor);
    return c;
  }

  window.RuedaComun = { version: 2, columna, opcion };
})();
