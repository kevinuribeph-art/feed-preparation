'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---------- revisión estética (D-168 a D-174) ----------
  prueba('ES1', 'Iconos: un solo trazo visible (non-scaling, 1,33 px) en máscaras y SVG; Programado, Publicado y Cancelado con Lucide; separadores de la barra de pasos con icono; Por empezar, punto lleno sin aro (D-168)', async () => {
    await tablero([pub(1), pub(2), pub(3), pub(4)]);
    await hasta(() => M.calendario && q('.side > .cal .cleg .csep'), 4000, 'calendario.js');
    await porAprobar(['r1', 'r2'], 'es1');
    M.setEstado('r1', 'programado'); M.setEstado('r2', 'publicado'); M.setEstado('r3', 'cancelado');
    await espera(80);
    const raiz = W.getComputedStyle(q('#mesa'));
    for (const k of ['x', 'updown', 'chev', 'check', 'cal', 'clock', 'back', 'chev-r']) ok(/non-scaling-stroke/.test(raiz.getPropertyValue('--i-' + k)) && /stroke-width='1\.33'/.test(raiz.getPropertyValue('--i-' + k)), '--i-' + k + ' sin la regla de trazo');
    igual(raiz.getPropertyValue('--i-trazo').trim(), '1.33px', 'el trazo');
    const ico = id => q(`.side > .cal .chip[data-slot="${id}"] .cl > i:first-child`);
    const ds = id => [...ico(id).querySelectorAll('path:not(.h)')].map(p => p.getAttribute('d'));
    igual([ds('r1'), ds('r2'), ds('r3')], [['M20 6 9 17l-5-5'], ['M18 6 7 17l-5-5', 'm22 10-7.5 7.5L13 16'], ['M18 6 6 18', 'm6 6 12 12']], 'los trazados de Lucide');
    const p = W.getComputedStyle(ico('r1').querySelector('path:not(.h)'));
    igual([p.vectorEffect, p.strokeWidth], ['non-scaling-stroke', '1.33px'], 'el trazo de la marca');
    const sep = q('.side > .cal .cleg .csep');
    igual([sep.textContent, W.getComputedStyle(sep).fontSize], ['›', '0px'], 'el separador sigue siendo «›» oculto');
    ok(/url/.test(W.getComputedStyle(sep, '::before').webkitMaskImage), 'el separador no lleva el icono');
    const e = W.getComputedStyle(q('.side > .cal .cleg .e-empezar'));
    igual([e.boxShadow, e.backgroundColor], ['none', raiz.getPropertyValue('--st-empezar-aro').trim() === '#A39A90' ? 'rgb(163, 154, 144)' : e.backgroundColor], 'Por empezar con aro');
  });

  prueba('ES2', 'Glifos que pasan a icono: «+», ✓ de uso y su recuento, barra de tamaño, ⋯ y ? del editor, × de la tira, ✓ y atajo de sus menús; el texto se queda (D-169)', async () => {
    await tablero([pub(1), pub(2)]);
    await hasta(() => M.calendario && q('.side > .cal .cgrid'), 4000, 'calendario.js');   // Σ ya no está (D-229, AV8)
    const masc = (el, ps = '::before') => decodeURIComponent(W.getComputedStyle(el, ps).webkitMaskImage || '');
    const tam0 = el => W.getComputedStyle(el).fontSize === '0px';
    {   // «+ Hueco» ya no está en la barra: su «+» en el clic derecho del feed, también un icono (D-282)
      const g = q('.feed .grid'), r = g.getBoundingClientRect(); g.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: r.x + 5, clientY: r.y + 5, view: W })); await espera(20);
      const b = [...q('.cpmenu[aria-label="Feed"]').querySelectorAll('[role="menuitem"]')].find(x => /Hueco/.test(x.textContent)), i = b && b.querySelector('.i-mas');
      ok(b && b.textContent.trim() === '+ Hueco' && i && tam0(i) && /M5 12h14/.test(masc(i)), '«+ Hueco» del menú del feed sin el icono plus');
      tecla('Escape', { en: D.activeElement }); await espera(20);
    }
    const ti = qa('.tray .trayhead .ttam i'); ok(ti.length === 2 && ti.every(i => W.getComputedStyle(i).borderTopWidth === '0px' && /rect/.test(masc(i, null))), 'la barra de tamaño sigue con bordes');
    await poner('r1', [await foto('es2.jpg')]); await espera(80);
    await pulsar('.tray .tfil button[data-v="todas"]'); await espera(120);
    try {
      const tc = q('.tray .trayhead .tcount'); ok(/sin usar · \d+ ✓$/.test(tc.textContent.trim()) && tc.querySelector('.i-ck') && tam0(tc.querySelector('.i-ck')), 'el recuento sin el icono: ' + tc.innerHTML);
      const u = await hasta(() => q('.tray .titem.uso'), 2000, 'la foto usada en «Todas»');
      ok(/M20 6 9 17l-5-5/.test(masc(u)) && W.getComputedStyle(u, '::after').content === '""', 'el ✓ de uso no es el icono');
    } finally { await pulsar('.tray .tfil button[data-v="sin"]'); }
    await abrirEditor('r1');
    try {
      const mas = q('.lb .lb-mas > .lb-ib'), ayuda = q('.lb .lb-help'), add = q('.lb .lb-add');
      ok(mas.textContent === '⋯' && tam0(mas) && /cx='5'/.test(masc(mas)), '«⋯» del editor sin el icono');
      ok(ayuda.textContent === '?' && tam0(ayuda) && /M10 8h\.01/.test(masc(ayuda)), '«?» sin el icono keyboard');
      ok(add && add.textContent.trim() === '+ Diapositiva' && add.querySelector('.i-mas'), '«+ Diapositiva» sin el icono');
      igual(qa('.lb .lb-btns .btn2 .i-mas').length, 4, 'los cuatro «+» del panel');
      const del = q('.lb .lb-mv [data-lb="sl-del"]'); ok(del && tam0(del) && /M18 6 6 18/.test(masc(del)), 'el × de la tira');
      mas.click(); await espera(80);
      const marcada = q('.lb .lb-menu [aria-checked="true"]'), kb = q('.lb .lb-menu .lb-kb');
      ok(marcada && /M20 6 9 17l-5-5/.test(masc(marcada)), 'la opción marcada sin el icono check');
      ok(kb && kb.closest('button').getBoundingClientRect().right - kb.getBoundingClientRect().right <= 11, 'el atajo no va a la derecha');
      tecla('Escape');
    } finally { M.libre.cerrar(); }
  });

  prueba('ES3', 'Controles: todos los deslizadores como el de la bandeja; radio propio en los captions; desplegables, «+ Diapositiva» y campos de los diálogos a 32 px; los menús flotantes con el borde --line2 (D-170)', async () => {
    await tablero([pub(1)]);
    await hasta(() => M.calendario && M.libre && M.diseno, 4000, 'los módulos');
    const raiz = q('#mesa'), caja = D.createElement('div'); caja.style.cssText = 'position:fixed;left:0;top:0;width:300px'; raiz.append(caja);
    try {
      caja.innerHTML = '<label class="zoom"><input type="range"></label><label class="lb-rng"><input type="range"></label><div class="dz-velo"><input type="range"></div>'
        + '<div class="form"><input type="text"><input type="number"></div><div class="lb-list"><button class="btn2 lb-add">x</button></div><select class="lb-sel"></select><button class="mx-sel">x</button>'
        + '<input class="dz-in dz-serin"><input class="lb-askin"><div class="mx-pop"></div><div class="cpmenu"></div>';
      for (const i of caja.querySelectorAll('input[type=range]')) { const c = W.getComputedStyle(i); igual([c.appearance, c.height], ['none', '16px'], 'un deslizador del navegador en ' + i.parentElement.className); }
      for (const s of ['.form input[type=text]', '.form input[type=number]', '.lb-add', '.mx-sel', '.lb-askin']) igual(caja.querySelector(s).getBoundingClientRect().height, 32, 'el alto de ' + s);
      igual(W.getComputedStyle(caja.querySelector('.mx-pop')).borderTopColor, W.getComputedStyle(caja.querySelector('.cpmenu')).borderTopColor, 'los menús con bordes distintos');
    } finally { caja.remove(); }
    M._in.openDetail('r1', 0); await hasta(() => dialogo(), 2000, 'la ventana');
    const r = q('.detail .caplab input[type=radio]');
    if (r) { const c = W.getComputedStyle(r); igual([c.appearance, c.width], ['none', '15px'], 'el radio de los captions'); }
    M._in.closeDetail();
  });

  prueba('ES4', 'Estados: desactivado en dos reglas (texto e iconos sueltos en --faint; con fondo o borde a .4); al pasar como «.btn2» y al pulsar todos encogen; foco con contorno de 2 px a 2 px (D-171)', async () => {
    await tablero([pub(1)]);
    await hasta(() => M.calendario && M.libre && q('.side > .cal .cnav button'), 4000, 'los módulos');
    await abrirEditor('r1'); M.libre.cerrar(); await espera(60);   // el CSS del editor se pone al abrirlo la primera vez (como en ES5 y ES6)
    const raiz = q('#mesa'), caja = D.createElement('div'); caja.style.cssText = 'position:fixed;left:0;top:0'; raiz.append(caja);
    const faint = (() => { const x = D.createElement('i'); x.style.color = 'var(--faint)'; raiz.append(x); const c = W.getComputedStyle(x).color; x.remove(); return c; })();
    try {
      caja.innerHTML = '<button class="btn" disabled>a</button><button class="btn2" disabled>b</button><button class="mx-sel" disabled>c</button><span class="pacts"><button disabled>d</button></span>';
      const nav = q('.side > .cal .cnav button[data-cal="next"]'), antes = nav.disabled; nav.disabled = true;
      try { const c = W.getComputedStyle(nav); igual([c.color, c.opacity], [faint, '1'], 'desactivado de las flechas del calendario'); } finally { nav.disabled = antes; }
      for (const s of ['.btn', '.btn2', '.mx-sel', '.pacts button']) igual(W.getComputedStyle(caja.querySelector(s)).opacity, '0.4', 'desactivado de ' + s);
    } finally { caja.remove(); }
    const reglas = []; for (const sh of D.styleSheets) { let rs; try { rs = sh.cssRules; } catch (e) { continue; } const ir = l => { for (const r of l) { if (r.cssRules && !r.selectorText) ir(r.cssRules); else if (r.selectorText) reglas.push(r); } }; ir(rs); }
    const regla = (sel, prop) => { const r = reglas.find(x => x.selectorText.split(/,(?![^(]*\))/).map(z => z.trim()).includes(sel) && x.style.getPropertyValue(prop)); return r ? r.style.getPropertyValue(prop) : ''; };
    igual([regla('#mesa .lb-mv button:disabled', 'color'), regla('#mesa .lb-mv button:disabled', 'opacity')], ['var(--faint)', ''], 'desactivado de la tira del editor');
    for (const s of ['#mesa .lb-help:hover', '#mesa .cpaso.sig:hover']) igual([regla(s, 'background'), regla(s, 'border-color')], ['var(--bg)', 'var(--line-strong)'], 'al pasar por ' + s);   // el «+» de Historias y de los colores, sin borde desde D-174 (ES7)
    ok(reglas.some(r => /\.mchip/.test(r.selectorText) && /:active:not\(:disabled\)/.test(r.selectorText) && /\.lb-help/.test(r.selectorText) && r.style.transform === 'scale(0.97)'), 'al pulsar no encogen todos');
    for (const s of ['#mesa .mx-nav:focus-visible', '#mesa .lb-acc-h:focus-visible', '#mesa .pe-ed:focus-visible', '#mesa button.cpaso:focus-visible']) igual([regla(s, 'outline-offset'), regla(s, 'box-shadow')], ['2px', ''], 'el foco de ' + s);
  });

  prueba('ES5', 'Tipo: tamaños en la escala (pestañas 13, títulos del editor 20, horas de los chips 10,5), solo pesos que la letra tiene (400, 600, 800), cifras tabulares en los números (en las horas no, desde D-175) y la pantalla de carga en Mesa Grotesk (D-172)', async () => {
    await tablero([pub(1)]);
    await hasta(() => M.calendario && M.libre, 4000, 'los módulos');
    await abrirEditor('r1'); M.libre.cerrar(); await espera(60);   // el CSS del editor se pone al abrirlo la primera vez: sola, el título de prueba medía lo que un h3 cualquiera
    const raiz = q('#mesa'), caja = D.createElement('div'); caja.style.cssText = 'position:fixed;left:0;top:0'; raiz.append(caja);
    try {
      caja.innerHTML = '<button class="tab">a</button><div class="lb-ttl"><h3>b</h3></div><div class="chip"><span class="ct">13:00</span></div><div class="cday today"><span class="dn">20</span></div><div class="seg"><button>4:5</button></div>';
      const cs = s => W.getComputedStyle(caja.querySelector(s));
      igual([cs('.tab').fontSize, cs('.lb-ttl h3').fontSize, cs('.chip .ct').fontSize], ['13px', '20px', '10.5px'], 'los tamaños');
      igual([cs('.chip .ct').fontVariantNumeric, cs('.seg button').fontVariantNumeric], ['normal', 'normal'], 'las cifras (las horas y los formatos sin tabulares, D-175)');
      igual(cs('.cday.today .dn').fontWeight, '600', 'el peso de hoy');
    } finally { caja.remove(); }
    const malos = []; for (const sh of D.styleSheets) { let rs; try { rs = sh.cssRules; } catch (e) { continue; } const ir = l => { for (const r of l) { if (r.cssRules && !r.selectorText) ir(r.cssRules); else if (r.style && /#mesa/.test(r.selectorText) && /^(500|700)$/.test(r.style.getPropertyValue('font-weight')) && !/\.ig|\.hb\b|\.dz-ph i|\.uso::after/.test(r.selectorText)) malos.push(r.selectorText); } }; ir(rs); }
    igual(malos, [], 'reglas con pesos que la letra no tiene');
    const html = await (await W.fetch('index.html', { cache: 'no-store' })).text();
    ok(/@font-face\{font-family:"Mesa Grotesk"/.test(html) && /body>p\{font:13px/.test(html), 'la pantalla de carga sin Mesa Grotesk');
  });

  prueba('ES6', 'Movimiento: plegar la bandeja y el calendario (contenido y flecha) y los desplegables con los tokens de movimiento (D-173)', async () => {
    await tablero([pub(1)]);
    await hasta(() => M.calendario && M.libre, 4000, 'los módulos');
    await abrirEditor('r1'); M.libre.cerrar(); await espera(60);   // el CSS del editor se pone al abrirlo la primera vez
    const reglas = []; for (const sh of D.styleSheets) { let rs; try { rs = sh.cssRules; } catch (e) { continue; } const ir = (l, m) => { for (const r of l) { if (r.cssRules && !r.selectorText) ir(r.cssRules, m || /reduce/.test(r.conditionText || '')); else if (r.selectorText && !m) reglas.push(r); } }; ir(rs, false); }
    const de = (re, prop) => reglas.filter(r => re.test(r.selectorText) && r.style.getPropertyValue(prop)).map(r => r.style.getPropertyValue(prop));
    // con elementos de prueba: los atajos con var() no se leen por CSSOM (la ronda 1 de la revisión lo vio)
    if (W.matchMedia('(prefers-reduced-motion: reduce)').matches) throw new Error('con «Reducir movimiento» del sistema activado no se pueden medir las duraciones: desactívalo y vuelve a pasar ES6');
    const raiz = q('#mesa'), caja = D.createElement('div'); caja.style.cssText = 'position:fixed;left:-2000px;top:0'; raiz.append(caja);
    try {
      caja.innerHTML = '<div class="side"><aside class="tray fold tray-anim"><div class="tfil"></div></aside><section class="cal fold cal-anim"><div class="cleg"></div></section></div><button class="tfold"><svg></svg></button><button class="cfold"><svg></svg></button><button class="lb-trb"><svg></svg></button>';
      const dm = W.getComputedStyle(raiz).getPropertyValue('--d-m').trim().replace(/^\./, '0.');
      for (const s of ['.tray .tfil', '.cal .cleg']) { const c = W.getComputedStyle(caja.querySelector(s)); igual([c.animationDuration, c.animationTimingFunction], [dm, 'cubic-bezier(0.32, 0.72, 0, 1)'], 'plegar: ' + s); }
      for (const s of ['.tfold svg', '.cfold svg', '.lb-trb svg']) { const c = W.getComputedStyle(caja.querySelector(s)); igual([c.transitionDuration, c.transitionTimingFunction], [dm, 'cubic-bezier(0.32, 0.72, 0, 1)'], 'la flecha: ' + s); }
    } finally { caja.remove(); }
    ok(de(/^#mesa \.mx-pop\.fuera$/, 'transition').every(v => !/ease-in|\.14s/.test(v)) && de(/^#mesa \.mx-pop$/, 'transition').every(v => !/\.18s/.test(v)), 'los desplegables con duraciones propias');
  });

  prueba('ES7', '«N vencidas» subrayado solo al pasar; los «+» redondos de Historias y de los colores sin borde discontinuo; títulos equilibrados y textos sin palabras sueltas en las ventanas (D-174)', async () => {
    await tablero([pub(1)]);
    await hasta(() => M.calendario && M.hs, 4000, 'los módulos');
    const raiz = q('#mesa'), caja = D.createElement('div'); caja.style.cssText = 'position:fixed;left:0;top:0'; raiz.append(caja);
    try {
      caja.innerHTML = '<button class="cvenc">2 vencidas</button><button class="hv-add">+</button><div class="card"><h3>t</h3><p>p</p></div>';
      const cs = s => W.getComputedStyle(caja.querySelector(s));
      igual(cs('.cvenc').textDecorationLine, 'none', 'el subrayado fijo');
      igual(cs('.hv-add').borderTopColor, 'rgba(0, 0, 0, 0)', 'el borde discontinuo del «+»');
      const r = [...D.styleSheets].flatMap(sh => { try { return [...sh.cssRules]; } catch (e) { return []; } }).find(x => x.selectorText === '#mesa .hv-add:hover');
      ok(r && r.style.getPropertyValue('background') === 'var(--bg-3)' && !r.style.getPropertyValue('border-color'), 'al pasar por el «+», un fondo de un tono y sin borde');
      igual([cs('.card h3').textWrapStyle || cs('.card h3').textWrap, cs('.card p').textWrapStyle || cs('.card p').textWrap].map(v => String(v).replace('wrap ', '')), ['balance', 'pretty'], 'text-wrap');
    } finally { caja.remove(); }
  });

  prueba('ES8', 'Revisión independiente, ronda 1: el ✓ de uso no pasa por encima de la cabecera; «reducir movimiento» no encoge al pulsar; el título del editor no se parte; radio con contraste; «⋯» del editor y EDITAR no estrechan; --chev oscuro con la regla de trazo (D-168 a D-174)', async () => {
    await tablero([pub(1)]);
    await hasta(() => M.libre, 4000, 'libre.js');
    await abrirEditor('r1'); M.libre.cerrar(); await espera(60);   // el CSS del editor se pone al abrirlo la primera vez
    const raiz = q('#mesa'), caja = D.createElement('div'); caja.style.cssText = 'position:fixed;left:-2000px;top:0'; raiz.append(caja);
    try {
      caja.innerHTML = '<div class="titem uso"></div><div class="lb-ttl"><h3>Un nombre de publicación largo, larguísimo, que no cabe en la cabecera del editor ni a lo ancho</h3></div><span class="lb-mas"><button class="lb-ib">⋯</button></span><button class="btn pe-ed">Editar</button><label class="caplab"><input type="radio"></label>';
      igual(W.getComputedStyle(caja.querySelector('.titem'), '::before').zIndex, '1', 'el ✓ de uso por encima de la cabecera fija');
      const h = W.getComputedStyle(caja.querySelector('.lb-ttl h3')); ok(h.whiteSpace === 'nowrap' || h.textWrapMode === 'nowrap', 'el título del editor se parte en líneas');
      ok(caja.querySelector('.lb-ib').getBoundingClientRect().width >= 37, '«⋯» del editor estrecha');
      igual(W.getComputedStyle(caja.querySelector('.pe-ed')).paddingLeft, '19.5px', 'EDITAR sin el relleno que lo deja a su ancho de la 4.12');
      const mute = (() => { const x = D.createElement('i'); x.style.color = 'var(--mute)'; raiz.append(x); const c = W.getComputedStyle(x).color; x.remove(); return c; })();
      igual(W.getComputedStyle(caja.querySelector('.caplab input')).borderTopColor, mute, 'el aro del radio sin el contraste de --mute');
    } finally { caja.remove(); }
    const reglas = []; for (const sh of D.styleSheets) { let rs; try { rs = sh.cssRules; } catch (e) { continue; } const ir = (l, m) => { for (const r of l) { if (r.cssRules && !r.selectorText) ir(r.cssRules, m || /reduce/.test(r.conditionText || '')); else if (r.selectorText) reglas.push([r, m]); } }; ir(rs, false); }
    ok(reglas.some(([r, m]) => m && /\.mchip/.test(r.selectorText) && /\.lb-ib/.test(r.selectorText) && /\.pacts button/.test(r.selectorText) && /:active:not\(:disabled\)/.test(r.selectorText) && r.style.transform === 'none'), 'con «reducir movimiento» los botones siguen encogiendo');
    raiz.dataset.theme = 'dark';
    try { const c = W.getComputedStyle(raiz).getPropertyValue('--chev'); ok(/non-scaling-stroke/.test(c) && /A89C8F/i.test(c), 'el --chev oscuro sin la regla de trazo'); } finally { delete raiz.dataset.theme; }
  });

  // ---------- ajustes de la 4.13 (D-175, D-176) ----------
  prueba('AJ1', 'Pestañas de cliente: un píxel más de relleno a cada lado, para medir lo que medían con la letra de 13,5 px (D-175)', async () => {
    await tablero([pub(1)]);
    const nav = q('header.appbar nav.tabs'); ok(nav, 'sin las pestañas');
    const mide = (txt, cls, st) => { const b = D.createElement('button'); b.className = cls; b.textContent = txt; if (st) b.style.cssText = st; nav.append(b); const w = b.getBoundingClientRect().width; b.remove(); return w; };
    const fuera = [];
    for (const n of ['Marca', 'Café Sur', 'Estudio Norte']) for (const cls of ['tab', 'tab on']) {
      const ahora = mide(n, cls), antes = mide(n, cls, 'font-size:13.5px;padding:0 12px');   // como en la 4.12
      if (Math.abs(ahora - antes) > 1.5) fuera.push(`${n} (${cls}): ${ahora.toFixed(1)} frente a ${antes.toFixed(1)}`);
    }
    igual(fuera, [], 'pestañas que no miden lo de la 4.12');
  });

  prueba('AJ2', 'Doble clic en EDITAR: el segundo clic no es del editor (ni «+ Foto» ni nada de lo que haya debajo); un clic nuevo, uno de teclado y los dobles clics del editor sí (D-175)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('aj2a.jpg'), await foto('aj2b.jpg')]);
    await abrirEditor('r1');
    const r = q('.lb [data-lb="add"]').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    M.libre.cerrar(); await espera(50);
    const pulsa = (el, n) => {   // una pulsación del ratón entera, como la da el navegador (detail: el recuento de clics)
      const o = { bubbles: true, cancelable: true, composed: true, view: W, clientX: x, clientY: y, button: 0 }, pt = { pointerId: 1, pointerType: 'mouse', isPrimary: true };
      el.dispatchEvent(new W.PointerEvent('pointerdown', { ...o, ...pt, buttons: 1 })); el.dispatchEvent(new W.MouseEvent('mousedown', { ...o, buttons: 1, detail: n }));
      el.dispatchEvent(new W.PointerEvent('pointerup', { ...o, ...pt, buttons: 0 })); el.dispatchEvent(new W.MouseEvent('mouseup', { ...o, detail: n })); el.dispatchEvent(new W.MouseEvent('click', { ...o, detail: n }));
    };
    const add = () => q('.lb [data-lb="add"]');
    pulsa(D.body, 1);   // el clic que abre (en EDITAR), justo donde el editor tendrá «+ Foto»
    await abrirEditor('r1');
    try {
      pulsa(add(), 2);
      igual([ed().pick, ed().sel], [null, null], 'el segundo clic del doble clic llegó al editor');
      pulsa(add(), 1);
      igual(ed().pick && ed().pick.modo, 'add', 'un clic nuevo en «+ Foto» no lo abre');
    } finally { M.libre.cerrar(); }
    pulsa(D.body, 1); await abrirEditor('r1');
    try {
      add().dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 }));   // Intro o espacio en el botón
      igual(ed().pick && ed().pick.modo, 'add', 'un clic de teclado tras abrir con el ratón no llega');
    } finally { M.libre.cerrar(); }
    await abrirEditor('r1'); const rz = q('.lb .lb-zv').getBoundingClientRect(); M.libre.cerrar(); await espera(50);
    const o = { bubbles: true, cancelable: true, view: W, clientX: rz.left + 4, clientY: rz.top + 4, button: 0 };
    D.body.dispatchEvent(new W.PointerEvent('pointerdown', { ...o, pointerId: 1, pointerType: 'mouse', isPrimary: true, buttons: 1 }));   // abre con un clic justo donde estará el porcentaje
    await abrirEditor('r1');
    try {
      ed().zoom = 1.5; const zv = q('.lb .lb-zv');
      for (const n of [1, 2]) { zv.dispatchEvent(new W.PointerEvent('pointerdown', { ...o, pointerId: 1, pointerType: 'mouse', isPrimary: true, buttons: 1 })); zv.dispatchEvent(new W.MouseEvent('mousedown', { ...o, detail: n })); zv.dispatchEvent(new W.MouseEvent('mouseup', { ...o, detail: n })); zv.dispatchEvent(new W.MouseEvent('click', { ...o, detail: n })); }
      zv.dispatchEvent(new W.MouseEvent('dblclick', { ...o, detail: 2 }));
      igual(ed().zoom, 1, 'el doble clic en el porcentaje del zoom (D-145) no vuelve al 100 %');
    } finally { M.libre.cerrar(); }
  });

  prueba('AJ3', 'Horas sin cifras tabulares (chips del calendario y publicaciones de Historias); siguen en los números de diapositiva y en los días de Historias (D-175)', async () => {
    await tablero([pub(1)]);
    await poner('r1', [await foto('aj3.jpg')]);
    await hasta(() => M.calendario && M.hs && M.libre, 4000, 'los módulos');
    await abrirEditor('r1');   // la hoja de libre.js entra al abrirlo
    const caja = D.createElement('div'); caja.style.cssText = 'position:fixed;left:0;top:0'; q('#mesa').append(caja);
    try {
      caja.innerHTML = '<div class="chip"><span class="ct">13:00</span></div><button class="hv-post">13:00</button><div class="hv-dia"><b>20</b></div><div class="lb-n"><b>02</b></div>';
      const nv = s => W.getComputedStyle(caja.querySelector(s)).fontVariantNumeric;
      igual([nv('.chip .ct'), nv('.hv-post')], ['normal', 'normal'], 'las horas');
      igual([nv('.hv-dia b'), nv('.lb-n b')], ['tabular-nums', 'tabular-nums'], 'los días de Historias y los números de diapositiva');
    } finally { caja.remove(); M.libre.cerrar(); }
  });

  prueba('AJ4', '× de «Plantillas» del editor: icono de Lucide (x) con el carácter de texto; misma área pulsable (D-175; ▲ ▼ de «Capas», a su menú desde D-215)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('aj4.jpg')]);
    await abrirEditor('r1');
    const masc = el => decodeURIComponent(W.getComputedStyle(el, '::before').webkitMaskImage || '');
    const caja = D.createElement('div'); caja.style.cssText = 'position:fixed;left:0;top:0;width:300px'; q('#mesa').append(caja);
    try {
      caja.innerHTML = '<div class="lb-tp" style="width:120px;height:90px"><button type="button" data-lb="tpl-del">×</button></div>';
      const x = caja.querySelector('.lb-tp button');
      for (const [b, d, txt] of [[x, 'M18 6 6 18', '×']]) {
        const c = W.getComputedStyle(b), r = b.getBoundingClientRect();
        ok(c.fontSize === '0px' && masc(b).includes(d) && b.textContent === txt, txt + ' sin su icono o sin su texto');
        igual([r.width, r.height], [24, 24], 'el área pulsable de ' + txt);
      }
    } finally { caja.remove(); M.libre.cerrar(); }
  });

  prueba('AJ5', 'Sin petición de /favicon.ico en cada carga: la página dice su icono (D-176; desde D-265, el de la marca, ver IC1)', async () => {
    const html = await (await W.fetch('index.html', { cache: 'no-store' })).text();
    const hs = [...html.matchAll(/<link rel="icon"[^>]*href="([^"]+)"/g)].map(m => m[1]);
    ok(hs.length && hs.every(h => !/(^|\/)favicon\.ico$/.test(h)), 'index.html sin su icono o con /favicon.ico: ' + hs.join(', '));
  });

  prueba('AJ6', 'Campos de los diálogos con letra de 13 px, como el resto (D-176)', async () => {
    await tablero([pub(1)]);
    const caja = D.createElement('div'); caja.className = 'form'; caja.style.cssText = 'position:fixed;left:0;top:0;width:300px'; q('#mesa').append(caja);
    try {
      caja.innerHTML = '<input type="text" value="Nombre"><input type="number" value="12">';
      igual([...caja.querySelectorAll('input')].map(i => W.getComputedStyle(i).fontSize), ['13px', '13px'], 'la letra de los campos');
      igual([...caja.querySelectorAll('input')].map(i => i.getBoundingClientRect().height), [32, 32], 'el alto de los campos (D-170)');
    } finally { caja.remove(); }
  });

  prueba('AJ7', 'Foco de «N cambiadas», × de las pestañas de la bandeja, ▲▼× del diseñador y «?» del editor: el contorno de 2 px --focus a 2 px de D-171, sin ninguna regla que lo cambie (vigila; con Tab real ya era así en la 4.13) (D-176)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2, 'Carrusel')]);
    await poner('r1', [await foto('aj7.jpg')]);
    await abrirEditor('r1'); M.libre.cerrar();   // la hoja de libre.js
    await conKitPrueba(async () => {   // y la de diseno.js, que entra al abrir el diseñador
      await disenada('r2', [await foto('aj7b.jpg', 1080, 1350)], textos('AJ7', 'Portada'));
      M.diseno.abrir('r2'); await hasta(() => M.diseno.abierto(), 6000, 'el diseñador abierto');
      M.diseno.cerrar(); await hasta(() => !M.diseno.abierto(), 3000, 'cerrar el diseñador');
    });
    const caja = D.createElement('div'); caja.style.cssText = 'position:fixed;left:0;top:0'; q('#mesa').append(caja);
    try {
      caja.innerHTML = '<div class="stats"><button type="button" class="c" data-act="cambios">2 cambiadas</button></div><span class="cptab"><button type="button" class="cpx">×</button></span><span class="dz-mv"><button type="button" data-dz="up">▲</button><button type="button" data-dz="down">▼</button><button type="button" data-dz="del">×</button></span><button type="button" class="lb-help">?</button>';
      const els = [...caja.querySelectorAll('button')], reglas = [];
      for (const sh of D.styleSheets) { let rs; try { rs = sh.cssRules; } catch (e) { continue; } const ir = l => { for (const r of l) { if (r.cssRules && !r.selectorText) ir(r.cssRules); else if (r.selectorText && /:focus/.test(r.selectorText)) reglas.push(r); } }; ir(rs); }
      const malas = [];
      for (const r of reglas) for (const sel of r.selectorText.split(/,(?![^(]*\))/).map(x => x.trim())) {
        if (!/:focus(-visible)?(?![-\w])/.test(sel) || /::/.test(sel)) continue;
        const base = sel.replace(/:focus-visible|:focus(?![-\w])/g, ''); let m; try { m = els.filter(e => e.matches(base)); } catch (e) { continue; }
        const o = ['outline', 'outline-width', 'outline-color', 'outline-style', 'outline-offset', 'box-shadow'].map(k => r.style.getPropertyValue(k)).join('|');
        if (m.length && o !== '|||||' && !/^2px solid var\(--focus\)\|\|\|\|2px\|$/.test(o)) malas.push(sel + ' → ' + o);
      }
      igual(malas, [], 'reglas de foco que cambian el contorno de D-171');
      const g = reglas.find(r => r.selectorText === '#mesa :focus-visible'); ok(g && g.style.outline === '2px solid var(--focus)' && g.style.outlineOffset === '2px', 'sin la regla general del foco');
    } finally { caja.remove(); }
  });

  prueba('AJ8', '«Medidas exactas», como «Girar» (D-166): un doble clic en el campo elige el número entero y, al salir, el campo dice lo que tiene el elemento (un ancho por debajo del mínimo, décimas, vacío) (D-176)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('aj8.jpg')]);
    await abrirEditor('r1');
    try {
      accion('cap', { id: 'r0' });
      const sec = q('.lb-panel [data-pl="medidas"]'); ok(sec, 'sin la sección «Medidas exactas»');
      if (!sec.classList.contains('on')) { q('.lb-panel [data-pl="medidas"] .lb-acc-h').click(); await espera(500); }
      const campo = k => q(`.lb-panel input[data-lb="${k}"]`), f = () => lzeEl('r0');
      const pon = (c, v) => { c.value = v; c.dispatchEvent(new W.Event('input', { bubbles: true })); };
      const sale = c => c.dispatchEvent(new W.FocusEvent('focusout', { bubbles: true }));   // sin ventana, Chrome no avisa del blur
      for (const k of ['mx', 'man']) {
        const c = campo(k); c.focus(); lzeDbl(c);
        ok(D.execCommand('insertText', false, '7'), 'no se pudo teclear en ' + k);
        igual(c.value, '7', 'doble clic y teclear 7 en ' + k);
        sale(c);
      }
      const an = campo('man'); an.focus(); pon(an, '1');
      igual(Math.round(f().w * 1080), 4, 'el ancho mínimo del elemento');
      sale(an); igual(campo('man').value, '4', 'al salir, el campo dice el ancho que tiene');
      const x = campo('mx'); x.focus(); pon(x, '12.7'); sale(x);
      igual(campo('mx').value, '13', 'al salir, X en px enteros');
      const an1 = campo('man'); an1.focus(); pon(an1, '100'); sale(an1); igual(campo('man').value, '100', 'un ancho de 100');
      const an2 = campo('man'); an2.focus(); pon(an2, ''); sale(an2);   // vacío cuenta como 0, como en «Girar» (D-166)
      igual([campo('man').value, Math.round(f().w * 1080)], ['4', 4], 'al salir del ancho vacío');
    } finally { M.libre.cerrar(); }
  });

  prueba('AJ9', 'Un ⌘Z pulsado mientras sale «Dibujando en el formato nuevo…» (cambio de tipo de una publicación hecha en el editor) espera y deshace el cambio entero; ⇧⌘Z lo rehace con la imagen en el formato nuevo (D-176)', async () => {
    await tablero([pub(1, 'Foto')]);
    await poner('r1', [await foto('aj9.jpg')]);
    await abrirEditor('r1');
    accion('add-txt');
    await aplicarEditor();
    const viva = M._in.S.slots.find(x => x.id === 'r1'); viva.ubicacion = '100000000000001'; viva.etiquetas = ['aj9.prueba']; M._in.changed();   // con ubicación y etiquetas (D-124, D-130): no se pierden
    const fotos0 = slot('r1').photos.slice(), h0 = M._test.hist().undo, pers = () => [slot('r1').ubicacion, slot('r1').etiquetas];
    ok(slot('r1').libre, 'sin la imagen del editor');
    M._in.clearToasts();
    M._test.setType('r1', 'Reel');
    ok(/formato nuevo/.test(M.busyText || ''), 'no está dibujando al pulsar ⌘Z: ' + M.busyText);
    tecla('z', { meta: true, code: 'KeyZ' });
    await hasta(() => !M.busyText && !M.libre.aplicando(), 15000, 'que termine el dibujo');
    await espera(300);
    igual([slot('r1').type, slot('r1').photos], ['Foto', fotos0], 'tras el ⌘Z: el tipo y la imagen de antes');
    igual(M._test.hist().undo, h0, 'los pasos de ⌘Z tras deshacer');
    igual(pers(), ['100000000000001', ['aj9.prueba']], 'la ubicación y las etiquetas tras el ⌘Z');
    ok(!qa('.toasts .toast').some(t => /redibujad/.test(t.textContent)), 'sale el aviso del redibujo: ' + qa('.toasts .toast').map(t => t.textContent).join(' | '));
    tecla('z', { meta: true, shift: true, code: 'KeyZ' }); await espera(150);
    const s = slot('r1'), d = M.files[s.photos[0]];
    igual([s.type, d && Math.round(d.h / d.w * 100)], ['Reel', 178], 'tras ⇧⌘Z: Reel con la imagen en 9:16');
    igual(pers(), ['100000000000001', ['aj9.prueba']], 'la ubicación y las etiquetas tras ⇧⌘Z');
    tecla('z', { meta: true, code: 'KeyZ' }); await espera(150);
    igual([slot('r1').type, slot('r1').photos], ['Foto', fotos0], 'un ⌘Z más lo deshace otra vez');
  });

  prueba('AJ10', 'Un cambio hecho mientras sale «Dibujando en el formato nuevo…» y un ⌘Z: al terminar, ningún paso deja el tipo nuevo con la imagen en el formato viejo (D-176)', async () => {
    await tablero([pub(1, 'Foto')]);
    await poner('r1', [await foto('aj10.jpg')]);
    await abrirEditor('r1');
    accion('add-txt');
    await aplicarEditor();
    const fotos0 = slot('r1').photos.slice(), nota0 = slot('r1').note;
    M._test.setType('r1', 'Reel');
    ok(/formato nuevo/.test(M.busyText || ''), 'no está dibujando: ' + M.busyText);
    M._test.setNote('r1', 'Cambiada mientras se dibuja'); M._in.changed();   // otro paso, a mitad del dibujo (setNote guarda con retraso)
    tecla('z', { meta: true, code: 'KeyZ' });
    await hasta(() => !M.busyText && !M.libre.aplicando(), 15000, 'que termine el dibujo');
    await espera(300);
    const s = slot('r1'), d = M.files[s.photos[0]];
    igual([s.type, s.note, d && Math.round(d.h / d.w * 100)], ['Reel', nota0, 178], 'el ⌘Z deshace la nota; el reel sigue con su imagen en 9:16');
    tecla('z', { meta: true, code: 'KeyZ' }); await espera(150);
    igual([slot('r1').type, slot('r1').photos], ['Foto', fotos0], 'otro ⌘Z deshace el cambio de tipo con su imagen');
  });

  prueba('AJ12', 'Un ⌘Z tras un redibujo en el formato nuevo no borra la ubicación ni las etiquetas de la publicación (pasaba desde D-124 y D-130) (D-176)', async () => {
    await tablero([pub(1, 'Foto')]);
    await poner('r1', [await foto('aj12.jpg')]);
    await abrirEditor('r1');
    accion('add-txt');
    await aplicarEditor();
    const viva = M._in.S.slots.find(x => x.id === 'r1'); viva.ubicacion = '100000000000002'; viva.etiquetas = ['aj12.prueba']; viva.colaboradores = ['aj12.colab']; M._in.changed();
    const fotos0 = slot('r1').photos.slice(), pers = () => [slot('r1').ubicacion, slot('r1').etiquetas, slot('r1').colaboradores];
    M._test.setType('r1', 'Reel');
    await hasta(() => !M.busyText && !M.libre.aplicando(), 15000, 'que termine el dibujo');
    await espera(300);
    tecla('z', { meta: true, code: 'KeyZ' }); await espera(150);
    igual([slot('r1').type, slot('r1').photos], ['Foto', fotos0], 'un solo ⌘Z deshace el cambio de tipo con su imagen');
    igual(pers(), ['100000000000002', ['aj12.prueba'], ['aj12.colab']], 'la ubicación, las etiquetas y los colaboradores tras el ⌘Z');
  });

  prueba('AJ13', 'Volver a Foto (un paso) con otro paso y un ⌘Z mientras se dibuja: el ⌘Z deja la publicación con su imagen en su formato (D-176; al día a propósito: sin «En Notion: …», D-357, el cambio de tipo va por la ventana)', async () => {
    await tablero([pub(1, 'Foto')]);
    await poner('r1', [await foto('aj13.jpg')]);
    await abrirEditor('r1');
    accion('add-txt');
    await aplicarEditor();
    M._test.setType('r1', 'Reel');
    await hasta(() => !M.busyText && !M.libre.aplicando(), 15000, 'el primer dibujo'); await espera(300);
    M._in.setDate('r1', MES + '-05T12:00:00.000+01:00');
    const nota0 = slot('r1').note;
    M._in.openDetail('r1', 0);
    try {
      await hasta(() => dialogo(), 4000, 'la ventana');
      M._test.setType('r1', 'Foto');   // vuelve a Foto: dibuja en el formato nuevo
      ok(/formato nuevo/.test(M.busyText || '') && slot('r1').type === 'Foto', 'no está dibujando la Foto: ' + M.busyText + ' · ' + slot('r1').type);
      M._test.setNote('r1', 'Cambiada mientras se dibuja'); M._in.changed();
      tecla('z', { meta: true, code: 'KeyZ' });
      await hasta(() => !M.busyText && !M.libre.aplicando(), 15000, 'que termine el dibujo');
      await espera(300);
      const s = slot('r1'), d = M.files[s.photos[0]];
      igual([s.type, s.note, d && Math.round(d.h / d.w * 100)], ['Foto', nota0, 125], 'tras el ⌘Z: la Foto con su imagen en 4:5');
    } finally { M._in.closeDetail(); }
  });

  prueba('AJ14', 'Una carpeta creada (o fotos que llegan) mientras sale «Dibujando en el formato nuevo…», luego otro paso y un ⌘Z: el reel sigue con su imagen en 9:16 (D-176)', async () => {
    await tablero([pub(1, 'Foto')]);
    await poner('r1', [await foto('aj14.jpg')]);
    await abrirEditor('r1');
    accion('add-txt');
    await aplicarEditor();
    const nota0 = slot('r1').note;
    M._test.setType('r1', 'Reel');
    ok(/formato nuevo/.test(M.busyText || ''), 'no está dibujando: ' + M.busyText);
    const c = M.crearCarpeta('AJ14 carpeta'); ok(c && c.id, 'sin la carpeta: ' + json(c));   // no es un paso: entra en todos (D-069)
    M._test.setNote('r1', 'Cambiada mientras se dibuja'); M._in.changed();
    tecla('z', { meta: true, code: 'KeyZ' });
    await hasta(() => !M.busyText && !M.libre.aplicando(), 15000, 'que termine el dibujo');
    await espera(300);
    const s = slot('r1'), d = M.files[s.photos[0]];
    igual([s.type, s.note, d && Math.round(d.h / d.w * 100)], ['Reel', nota0, 178], 'tras el ⌘Z: la nota deshecha, el reel con su imagen en 9:16');
  });

  prueba('AJ15', 'Los pasos de antes del cambio de tipo no se tocan aunque tengan el mismo tipo y las mismas fotos (un reel que entonces no se redibujó) (D-176)', async () => {
    await tablero([pub(1, 'Foto')]);
    await poner('r1', [await foto('aj15.jpg')]);
    await abrirEditor('r1');
    accion('add-txt');
    await aplicarEditor();
    const p0 = slot('r1').photos.slice(), rd = M.libre.redibujar;
    M.libre.redibujar = null;   // sin redibujo, como con la subida a Notion o el diseñador en marcha
    try { M._test.setType('r1', 'Reel'); } finally { M.libre.redibujar = rd; }
    await espera(400);
    igual([slot('r1').type, slot('r1').photos], ['Reel', p0], 'el reel sin redibujar');
    M._test.setType('r1', 'Foto');
    await hasta(() => !M.busyText && !M.libre.aplicando(), 15000, 'el segundo cambio'); await espera(400);
    M._test.setType('r1', 'Reel');
    await hasta(() => !M.busyText && !M.libre.aplicando(), 15000, 'el dibujo'); await espera(400);
    ok(slot('r1').photos[0] !== p0[0], 'no se redibujó en el formato nuevo');
    tecla('z', { meta: true, code: 'KeyZ' }); await espera(200);
    igual([slot('r1').type, slot('r1').photos], ['Foto', p0], 'el primer ⌘Z');
    tecla('z', { meta: true, code: 'KeyZ' }); await espera(200);
    igual([slot('r1').type, slot('r1').photos], ['Reel', p0], 'el segundo ⌘Z: el paso de antes, como era');
  });

  prueba('AJ11', 'Los ⌘Z que esperan a un dibujo no actúan sobre otro tablero: si se abre otro mientras tanto, se descartan (D-176)', async () => {
    await tablero([pub(1, 'Foto')]);
    let fin; const dibujo = new Promise(r => { fin = r; });
    M._in.dibujoEspera('r1', dibujo, false);   // un dibujo de r1 que aún no ha terminado
    try {
      tecla('z', { meta: true, code: 'KeyZ' });   // espera a que termine
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [pub(1, 'Foto')], past: [], force: true });
      M._test.setNote('r1', 'Nota del otro tablero'); M._in.changed();
      const h0 = M._test.hist().undo;
      fin({ error: 'cambió mientras se dibujaba' }); await espera(50);
      igual([slot('r1').note, M._test.hist().undo], ['Nota del otro tablero', h0], 'el ⌘Z que esperaba actuó en el otro tablero');
      await M.open(`${CLIENTE}-${MES}`);
      let fin2; M._in.dibujoEspera('r1', new Promise(r => { fin2 = r; }), false);   // otro dibujo del primer tablero que aún no termina…
      await M.open(`${CLIENTE2}-${MES}`);
      M._test.setNote('r1', 'Otra nota'); M._in.changed();
      tecla('z', { meta: true, code: 'KeyZ' }); await espera(50);   // …y un ⌘Z en el otro: actúa allí, no se queda esperando
      fin2({ error: 'fin' }); await espera(50);
      igual(slot('r1').note, 'Nota del otro tablero', 'el ⌘Z en el tablero nuevo se quedó esperando al dibujo del otro');
    } finally { fin({ error: 'fin' }); }
  });

  // ---------- parte B de los ajustes (D-177, D-178) ----------
  prueba('AJ16', 'Panel del diseñador plegable como el del editor: una sección abierta a la vez (la primera vez «Texto», después la última, recordada), títulos de 21 px con su dato a la derecha, sin explicaciones a la vista (pasan al title) y «Restablecer ajustes» fuera, al final (D-177)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    W.localStorage.removeItem('mesa-dz-seccion');
    const abiertas = () => qa('.dz .dz-panel > .dz-acc.on').map(s => s.dataset.sec), h = k => q(`.dz .dz-acc[data-sec="${k}"] .dz-acc-h`);
    try {
      await conKitPrueba(async () => {
        await disenada('r1', [await foto('aj16a.jpg', 1080, 1350), await foto('aj16b.jpg', 1080, 1350)], textos('AJ16', 'Portada', 'Ficha'));
        M.diseno.abrir('r1'); await hasta(() => M.diseno.abierto() && q('.dz .dz-panel .dz-acc'), 6000, 'el diseñador con secciones plegables');
        try {
          igual(abiertas(), ['texto'], 'la abierta la primera vez');
          const secs = qa('.dz .dz-panel > .dz-sec');
          ok(secs.at(-1).dataset.sec === 'reset' && !secs.at(-1).classList.contains('dz-acc') && secs.slice(0, -1).every(x => x.classList.contains('dz-acc')), '«Restablecer ajustes» no queda fuera y al final: ' + secs.map(x => x.dataset.sec).join(','));
          igual(W.getComputedStyle(h('texto')).fontSize, '21px', 'el tamaño del título');
          h('pos').click(); igual([abiertas(), W.localStorage.getItem('mesa-dz-seccion')], [['pos'], 'pos'], 'abrir «Posición» cierra «Texto» y se recuerda');
          h('pos').click(); igual([abiertas(), W.localStorage.getItem('mesa-dz-seccion')], [[], '-'], 'un clic en la abierta la cierra');
          h('velo').click();
          igual(['diseno', 'tam', 'pos', 'color', 'velo'].map(k => q(`.dz .dz-acc[data-sec="${k}"] .dz-acc-s`).textContent), ['', '', '', '', ''], 'los títulos llevan dato (D-197)');
          ok(!/Intro = salto|vacío = el del kit|px, en todo el carrusel|desde la izquierda|desde la derecha|o suéltalas aquí|Elige la foto de esta diapositiva|9:16; en el perfil/.test(q('.dz .dz-panel').textContent), 'quedan explicaciones a la vista');
          ok(/Intro = salto de línea/.test(q('.dz #dz-f-titulo').title) && /suéltalas/.test(q('.dz [data-dz="addfotos"]').title), 'las explicaciones no pasaron al title');
        } finally { M.diseno.cerrar(); await hasta(() => !M.diseno.abierto(), 3000, 'cerrar el diseñador'); }
        M.diseno.abrir('r1'); await hasta(() => M.diseno.abierto() && q('.dz .dz-panel .dz-acc'), 6000, 'el diseñador otra vez');
        try { igual(abiertas(), ['velo'], 'al volver a abrirlo, la última abierta'); } finally { M.diseno.cerrar(); await hasta(() => !M.diseno.abierto(), 3000, 'cerrar el diseñador'); }
      });
    } finally { W.localStorage.removeItem('mesa-dz-seccion'); }
  });

  prueba('AJ22', 'El diseñador abre «Foto» cuando falta la foto de una diapositiva, también la de la portada (D-123), y «Texto» si la sección recordada no está en esa publicación (D-177)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2, 'Carrusel')]);
    const abiertas = () => qa('.dz .dz-panel > .dz-acc.on').map(s => s.dataset.sec);
    try {
      await conKitPrueba(async () => {
        await disenada('r1', [await foto('aj22a.jpg', 1080, 1350)], textos('AJ22', 'Portada', 'Ficha'), false);   // la ficha, sin foto
        W.localStorage.setItem('mesa-dz-seccion', 'pos');
        const r = await M.diseno.abrir('r1', { faltaFoto: true }); ok(r && r.ok, 'no abrió el diseñador: ' + json(r));   // por la API (D-193: «Editar» abre el editor en capas)
        await hasta(() => M.diseno.abierto() && q('.dz .dz-panel .dz-acc'), 6000, 'el diseñador');
        try { igual(abiertas(), ['foto'], 'falta una foto: la sección abierta'); } finally { M.diseno.cerrar(); await hasta(() => !M.diseno.abierto(), 3000, 'cerrar'); }
        W.localStorage.setItem('mesa-dz-seccion', 'una-que-no-esta');
        M.diseno.abrir('r1'); await hasta(() => M.diseno.abierto() && q('.dz .dz-panel .dz-acc'), 6000, 'el diseñador otra vez');
        try { igual(abiertas(), ['texto'], 'la recordada no está: «Texto»'); } finally { M.diseno.cerrar(); await hasta(() => !M.diseno.abierto(), 3000, 'cerrar'); }
        await disenada('r2', [], textos('AJ22b', 'Portada'), false);   // la portada, sin foto: el diseñador ya está en ella
        W.localStorage.setItem('mesa-dz-seccion', 'texto');
        const r2 = await M.diseno.abrir('r2', { faltaFoto: true }); ok(r2 && r2.ok, 'no abrió el diseñador en la portada sin foto: ' + json(r2));
        await hasta(() => M.diseno.abierto() && q('.dz .dz-panel .dz-acc'), 6000, 'el diseñador en la portada');
        try { igual(abiertas(), ['foto'], 'falta la foto de la portada: la sección abierta'); } finally { M.diseno.cerrar(); await hasta(() => !M.diseno.abierto(), 3000, 'cerrar'); }
      });
    } finally { W.localStorage.removeItem('mesa-dz-seccion'); }
  });

  prueba('AJ17', '«Elegir foto» del editor: sin «· de esta publicación y de la bandeja» y sin plegar (D-177)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('aj17.jpg')]);
    await abrirEditor('r1');
    try {
      accion('add'); await espera(50);
      const h = q('.lb .lb-panel h4'); ok(h, 'sin el título de «Elegir foto»');
      igual([h.textContent, !!q('.lb .lb-panel .lb-acc')], ['Añadir una foto', false], 'su título, sin plegar');
    } finally { M.libre.cerrar(); }
  });

  prueba('AJ18', '«+ Forma» del editor trae, tras Rectángulo, Círculo, Línea y Flecha, «Desliza →», «Barra de progreso», «Comillas», «Visto», «Aspa» y «Número en círculo» (D-178, D-179)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('aj18.jpg')]);
    await abrirEditor('r1');
    try {
      accion('formas');
      const m = await hasta(() => q('.lb .lb-cm:not([hidden]) [data-lb="add-forma"]') && q('.lb .lb-cm:not([hidden])'), 2000, 'el menú «+ Forma»');
      igual([...m.querySelectorAll('[role=menuitem]')].map(b => b.firstChild.textContent.trim()), ['Rectángulo', 'Círculo', 'Línea', 'Flecha', 'Desliza →', 'Barra de progreso', 'Comillas', 'Visto', 'Aspa', 'Número en círculo'], 'las entradas del menú');
      tecla('Escape');
    } finally { M.libre.cerrar(); }
  });

  prueba('AJ19', '«Desliza →» (texto con píldora, abajo a la derecha dentro del margen) y «Comillas» («“» con la fuente del titular y el acento del kit, arriba a la izquierda): textos de siempre, con colores del kit (D-178)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('aj19.jpg')]);
    await conKitPrueba(async () => {
      await abrirEditor('r1'); await hasta(() => ed().kit && ed().estilos.length, 4000, 'el kit en el editor');
      try {
        const E = ed(), m = E.margen, { W, H } = tam(), cerca = (a, b) => Math.abs(a - b) < 0.003;
        ok(m > 0 && E.kit, 'sin el kit de prueba');
        accion('add-desliza');
        const d = lzeEl(E.sel);
        igual([d.t, d.txt, !!d.pil, d.al], ['texto', 'Desliza →', true, 'der'], '«Desliza →»');
        ok(cerca(d.x + d.w, 1 - m) && cerca(d.y + d.h, 1 - m * W / H), `«Desliza →» no está abajo a la derecha, en el margen: ${json([d.x + d.w, d.y + d.h, 1 - m, 1 - m * W / H])}`);
        ok(['#ffffff', '#000000'].includes(d.color) && ['#ffffff', '#000000'].includes(d.pil.c), 'colores de «Desliza →» fuera de los básicos: ' + json([d.color, d.pil]));
        accion('add-comillas');
        const c = lzeEl(E.sel), st = E.estilos.find(x => x.k === 'titular');
        igual([c.t, c.txt, c.font && c.font.file, c.color, c.al], ['texto', '“', st && st.font.file, '#b2503a', 'izq'], 'las comillas: fuente del titular y acento del kit');
        ok(cerca(c.x, m) && cerca(c.y, m * W / H), 'las comillas no están arriba a la izquierda, en el margen');
      } finally { M.libre.cerrar(); }
    });
  });

  prueba('AJ20', '«Número en círculo»: un círculo en el acento del kit y su número centrado encima, agrupados y elegidos juntos; ⌘Z los quita en un paso y ⌘C / ⌘V hace otra pareja con su propio grupo (D-178)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('aj20.jpg')]);
    await conKitPrueba(async () => {
      await abrirEditor('r1'); await hasta(() => ed().kit && ed().estilos.length, 4000, 'el kit en el editor');
      try {
        const els = () => compDe(ed().i).els, n0 = els().length;
        accion('add-numc');
        const [c, t] = els().slice(-2);
        igual([c.t, c.forma, c.color, t.t, t.txt, !!c.g && c.g === t.g], ['forma', 'elipse', '#b2503a', 'texto', '1', true], 'el círculo y su número');
        ok(Math.abs(t.y + t.h / 2 - (c.y + c.h / 2)) < 0.002 && Math.abs(t.x + t.w / 2 - (c.x + c.w / 2)) < 0.002, 'el número no está centrado en el círculo');
        igual([ed().sel, ed().mas], [t.id, [c.id]], 'no quedan elegidos juntos');
        tecla('z', { meta: true, code: 'KeyZ' }); igual(els().length, n0, '⌘Z no los quita juntos');
        tecla('z', { meta: true, shift: true, code: 'KeyZ' }); igual(els().length, n0 + 2, '⇧⌘Z no los vuelve a poner');
        const [c2, t2] = els().slice(-2); ed().sel = t2.id; ed().mas = [c2.id];
        tecla('c', { meta: true, code: 'KeyC' }); tecla('v', { meta: true, code: 'KeyV' }); await espera(80);
        const gs = [...new Set(els().filter(e => e.g).map(e => e.g))];
        igual([els().length, gs.length, els().filter(e => e.g === gs[1]).map(e => e.t).sort()], [n0 + 4, 2, ['forma', 'texto']], 'pegar no hizo otra pareja con su grupo');
        // el número se escribe como cualquier texto: un doble clic lo elige solo a él (un clic sigue eligiendo el grupo)
        const tn = els().filter(e => e.t === 'texto' && e.g).at(-1), [x, y] = enLienzo(tn.x + tn.w / 2, tn.y + tn.h / 2);
        ed().cv.dispatchEvent(new W.MouseEvent('dblclick', { clientX: x, clientY: y, bubbles: true, cancelable: true })); await espera(80);
        igual([ed().sel, ed().mas], [tn.id, []], 'el doble clic en el número no lo deja solo a él');
        const ta = q('.lb .lb-panel textarea[data-lb="txt"]'); ok(ta && D.activeElement === ta, 'sin el campo para escribir el número');
        ta.value = '2'; ta.dispatchEvent(new W.Event('input', { bubbles: true }));
        igual([lzeEl(tn.id).txt, els().filter(e => e.g && e.g === lzeEl(tn.id).g).length], ['2', 2], 'el número escrito, sin salir de su grupo');
      } finally { M.libre.cerrar(); }
    });
  });

  prueba('AJ21', 'Las tres piezas viajan: plantilla («Todo») a otra diapositiva, «Aplicar» a la casilla y exportar / importar, con sus textos, colores, píldora y grupo (D-178)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('aj21a.jpg'), await foto('aj21b.jpg')]);
    const firma = els => { const gs = els.filter(e => e.g), par = gs.length === 2 && gs[0].g === gs[1].g;   // el círculo y su número, en el mismo grupo
      return els.filter(e => e.txt === 'Desliza →' || e.txt === '“' || e.g).map(e => [e.t, e.forma || e.txt, e.color, e.pil ? e.pil.c : null, e.g ? (par ? 'g' : 'g suelto') : '']).sort((a, b) => json(a) < json(b) ? -1 : 1); };
    let f0;
    await conKitPrueba(async () => { try {
      await abrirEditor('r1'); await hasta(() => ed().kit && ed().estilos.length, 4000, 'el kit en el editor');
      accion('add-desliza'); accion('add-comillas'); accion('add-numc');
      f0 = firma(compDe(0).els); igual(f0.length, 4, 'las cuatro piezas');
      ed().sel = null; ed().mas = [];
      const tp = await guardarPlant();
      accion('sl', { i: 1 }); await hasta(() => ed().i === 1, 3000, 'la diapositiva 2');
      aplicarPlant(tp, 'todo'); await hasta(() => firma(compDe(1).els).length, 4000, 'la plantilla en la diapositiva 2');
      igual(firma(compDe(1).els), f0, 'la plantilla «Todo» no las lleva a la diapositiva 2');
      const g1 = compDe(1).els.find(e => e.g), g0 = compDe(0).els.find(e => e.g); ok(g1.g !== g0.g, 'la plantilla comparte el grupo con la diapositiva 1');
      await aplicarEditor();
    } finally { if (M.libre.abierto()) M.libre.cerrar(); } });
    const enCasilla = () => { const s = slot('r1'); return Object.values((s.libre || {}).slides || {}).map(c => firma(c.els)); };
    igual(enCasilla(), [f0, f0], 'no llegaron a la casilla con «Aplicar»');
    await M.flush();
    const blob = await M.exportAll({ returnBlob: true });
    await sinMes(`${CLIENTE}-${MES}`);
    const r = await M.importData(blob, { confirm: false }); ok(r && !r.error, 'importar falló: ' + json(r));
    await M.open(`${CLIENTE}-${MES}`);
    igual(enCasilla(), [f0, f0], 'no volvieron igual al importar');
  });

  // ---------- D-179: «Barra de progreso», Visto y Aspa ----------
  const barraDe = c => { const e = c && c.els.find(q => q.forma === 'progreso'); return e ? e.pa.join('/') : null; };
  const barras = () => ed().sl.map((x, i) => barraDe(compDe(i)));   // la barra de cada diapositiva: «su sitio/las diapositivas»
  const barrasDe = s => s.photos.map(f => barraDe(s.libre && s.libre.slides[f]));
  async function rgb(blob) {   // una imagen para leer sus colores: px(x, y) = [r, g, b]
    const bm = await W.createImageBitmap(blob), c = D.createElement('canvas'); c.width = bm.width; c.height = bm.height;
    const x = c.getContext('2d'); x.drawImage(bm, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data;
    return { w: c.width, h: c.height, px: (a, b) => { const k = (Math.round(b) * c.width + Math.round(a)) * 4; return [d[k], d[k + 1], d[k + 2]]; } };
  }
  const color = (p, c, que, tol = 28) => ok(p.every((v, k) => Math.abs(v - c[k]) <= tol), `${que}: ${json(p)} en vez de ${json(c)}`);

  prueba('AJ23', '«Barra de progreso» del menú «+ Forma», apagada en la portada y en un reel (solo tiene portada); «Visto» y «Aspa», siempre (D-179)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2, 'Reel')]);
    await poner('r1', [await foto('aj23a.jpg'), await foto('aj23b.jpg')]);
    await poner('r2', [await foto('aj23c.jpg')]);
    const menu = async () => { accion('formas'); const m = await hasta(() => q('.lb .lb-cm:not([hidden]) [data-lb="add-forma"]') && q('.lb .lb-cm:not([hidden])'), 2000, 'el menú «+ Forma»');
      const r = Object.fromEntries([...m.querySelectorAll('[role=menuitem]')].map(b => [b.firstChild.textContent.trim(), !b.disabled])); tecla('Escape'); return r; };
    await abrirEditor('r1');
    try {
      let m = await menu();
      igual([m['Barra de progreso'], m.Visto, m.Aspa], [false, true, true], 'en la portada');
      accion('sl', { i: 1 }); await hasta(() => ed().i === 1, 3000, 'la diapositiva 2');
      m = await menu();
      igual([m['Barra de progreso'], m.Visto, m.Aspa], [true, true, true], 'en la diapositiva 2');
    } finally { M.libre.cerrar(); }
    await abrirEditor('r2');
    try {
      const m = await menu();
      igual([m['Barra de progreso'], m.Visto, m.Aspa], [false, true, true], 'en un reel');
    } finally { M.libre.cerrar(); }
  });

  prueba('AJ24', '«Barra de progreso»: en el acento del kit, 8 px de 1080 de alto, entre los márgenes y abajo; avanza con su diapositiva como la numeración (añadir, mover, ⌘Z, desde la mesa); en la portada solo su pista en el editor y nada en la imagen (D-179)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    const fs = []; for (let k = 0; k < 4; k++) fs.push(await foto(`aj24-${k}.jpg`));
    await poner('r1', fs);
    let m, acento;
    await conKitPrueba(async () => { try {
      await abrirEditor('r1', 1); await hasta(() => ed().kit && ed().estilos.length, 4000, 'el kit en el editor');
      const E = ed(), { W, H } = tam(); m = E.margen; ok(m > 0, 'sin el margen del kit');
      accion('add-forma', { v: 'progreso' });
      const b = lzeEl(E.sel); acento = b.color;
      igual([b.t, b.forma, b.color, b.r, b.pa], ['forma', 'progreso', '#b2503a', 1, [2, 4]], 'la barra');
      cerca(b.x, m, 0.0002, 'su izquierda, en el margen'); cerca(b.x + b.w, 1 - m, 0.0002, 'su derecha, en el margen');
      cerca(b.h * H, 8 * W / 1080, 0.2, 'su alto, 8 px de 1080'); cerca(b.y + b.h, 1 - m * W / H, 0.0002, 'abajo, en el margen');
      ok(q('.lb-panel [data-lb="fc"]') && q('.lb-panel input[data-lb="r"]') && q('.lb-panel input[data-lb="sh"]'), 'el panel no trae Color, Esquinas y Sombra');
      ok(!q('.lb-panel input[data-lb="b"]') && !q('.lb-panel input[data-lb="gr"]') && !q('.lb-panel input[data-lb="gt"]'), 'el panel trae Borde o Grosor');
      ok(/Barra de progreso/.test(q('.lb-panel .lb-cap.on .lb-capn').textContent), '«Capas» no la llama «Barra de progreso»');
      accion('copy'); accion('sl', { i: 0 }); accion('paste'); accion('sl', { i: 3 }); accion('paste');
      igual(barras(), ['0/4', '2/4', null, '4/4'], 'pegada en la portada y en la última');
      accion('sl', { i: 0 }); await hasta(() => ed().i === 0, 3000, 'la portada');
      { ed().sel = null; ed().mas = []; await dibujado(); const c = compDe(0).els.find(e => e.forma === 'progreso'), mid = x => 72 + 144 * Math.round((x - 72) / 144);   // en el editor, su pista
        const pf = pixel(mid((c.x + c.w * 0.2) * W), (c.y + c.h / 2) * H), pp = pixel(mid((c.x + c.w * 0.2) * W), (c.y - 0.02) * H);
        ok(Math.abs(pf[0] - (0.3 * 178 + 0.7 * pp[0])) <= 20 && Math.abs(pf[2] - (0.3 * 58 + 0.7 * pp[2])) <= 20, `la portada no enseña su pista en el editor: ${json(pf)} sobre ${json(pp)}`); }
      accion('cap', { id: compDe(0).els.find(e => e.forma === 'progreso').id });
      ok(/oculta en la portada/.test(q('.lb-panel .lb-acc[data-pl="el"]').textContent), 'el panel no dice «oculta en la portada»');
      ok(/Barra de progreso\s*oculta en la portada/.test(q('.lb-panel .lb-cap.on .lb-capn').textContent), '«Capas» no dice «oculta en la portada»');
      accion('sl', { i: 3 }); accion('sl-add');
      igual(barras(), ['0/4', '2/5', null, '4/5', null], 'tras añadir una diapositiva (la de la portada no cambia: no se dibuja)');
      accion('sl-dn', { i: 1 });
      igual(barras(), ['0/4', null, '3/5', '4/5', null], 'tras bajar la 2.ª');
      accion('undo');
      igual(barras(), ['0/4', '2/5', null, '4/5', null], '⌘Z');
      await aplicarEditor();
    } finally { if (M.libre.abierto()) M.libre.cerrar(); } });
    const s = slot('r1');
    igual(barrasDe(s), ['0/4', '2/5', null, '4/5', null], 'lo aplicado');
    // las imágenes: la parte hecha en el acento, el resto al 30 %, y en la portada nada (la foto)
    const [p0, p1, p3] = await Promise.all([0, 1, 3].map(async i => rgb(await M._in.getBlob(s.photos[i]))));
    const w = p1.w, h = p1.h, y = h - m * w - 4 * w / 1080, x0 = m * w, L = (1 - 2 * m) * w;
    const entre = x => 72 * w / 1440 + 144 * w / 1440 * Math.round((x - 72 * w / 1440) / (144 * w / 1440));   // entre dos líneas de la foto de prueba
    const xa = entre(x0 + L * 0.2), xb = entre(x0 + L * 0.75), foto0 = [74, 122, 156], A = [178, 80, 58], pista = A.map((v, k) => 0.3 * v + 0.7 * foto0[k]);
    ok(xa > x0 + 12 && xa < x0 + L * 0.4 - 12 && xb > x0 + L * 0.4 + 12 && xb < x0 + L - 12, 'los puntos de muestra no caen donde toca: ' + json([xa, xb, x0, L]));
    color(p1.px(xa, y), A, 'la 2.ª de 5: la parte hecha'); color(p1.px(xb, y), pista, 'la 2.ª de 5: la pista');
    color(p3.px(entre(x0 + L * 0.6), y), A, 'la 4.ª de 5: la parte hecha');
    color(p0.px(xa, y), foto0, 'la portada: la barra se dibujó'); color(p0.px(xb, y), foto0, 'la portada: la pista se dibujó');
    // desde la mesa: mover una diapositiva pone al día sus barras, como sus números
    const portada = s.photos[0]; M._test.movePhoto('r1', 1, 3);
    await hasta(() => json(barrasDe(slot('r1'))) === json(['0/4', null, '3/5', '4/5', null]), 8000, 'las barras al mover en la mesa');
    igual(slot('r1').photos[0], portada, 'la portada se redibujó sin cambiar nada');
    igual(acento, '#b2503a', 'el color');
  });

  prueba('AJ25', '«Visto» y «Aspa»: el check y la x de Lucide con trazo redondo, del color que se lee sobre la diapositiva; Grosor (11 px de 1080, doble clic lo devuelve) y «Visto · Aspa» en su panel, cada cambio un paso de ⌘Z (D-179)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('aj25.jpg')]);
    await abrirEditor('r1');
    try {
      accion('sl-add'); await hasta(() => ed().i === 1, 3000, 'la diapositiva nueva');   // en blanco: el negro se lee
      accion('add-forma', { v: 'si' });
      const E = ed(), v = lzeEl(E.sel), t = tam();
      igual([v.t, v.forma, v.color, v.gt], ['forma', 'si', '#000000', 11], 'el visto');
      cerca(v.w * t.W, v.h * t.H, 0.6, 'no es cuadrado');
      const gt = q('.lb-panel input[data-lb="gt"]'); ok(gt && gt.value === '11' && gt.nextElementSibling.textContent === '11 px', 'sin Grosor a 11 px');
      igual(qa('.lb-panel [data-lb="visto"]').map(b => [b.textContent, b.classList.contains('on')]), [['Visto', true], ['Aspa', false]], '«Visto · Aspa»');
      ok(!q('.lb-panel input[data-lb="b"]') && !q('.lb-panel input[data-lb="r"]'), 'el panel trae Borde o Esquinas');
      igual(q('.lb-panel .lb-cap.on .lb-capn').textContent.trim(), 'Visto', '«Capas»');
      const dibujo = async () => { const p = await rgb(await M.libre.pieza(compDe(1), 1080, 1350)), e = lzeEl(E.sel), cx = (e.x + e.w / 2) * 1080, cy = (e.y + e.h / 2) * 1350, u = Math.min(e.w * 1080, e.h * 1350) / 24;
        return (a, b) => p.px(cx + a * u, cy + b * u).reduce((s, x) => s + x, 0) / 3; };
      let d = await dibujo();
      ok(d(2.5, -0.5) < 90 && d(-5.5, 2.5) < 90, 'el visto no tiene sus dos trazos'); ok(d(0, 0) > 180 && d(-11, -11) > 180 && d(11, 11) > 180, 'el visto pinta fuera de su trazo');
      accion('visto', { v: 'no' }); igual(lzeEl(E.sel).forma, 'no', '«Aspa»');
      d = await dibujo();
      ok(d(0, 0) < 90 && d(4, 4) < 90 && d(-4, 4) < 90, 'la aspa no tiene sus dos trazos'); ok(d(0, -6) > 180 && d(-11, -11) > 180, 'la aspa pinta fuera de su trazo');
      tecla('z', { meta: true, code: 'KeyZ' }); igual(lzeEl(E.sel).forma, 'si', '⌘Z no vuelve al visto');
      deslizar('gt', 24); igual(lzeEl(E.sel).gt, 24, 'Grosor');
      tecla('z', { meta: true, code: 'KeyZ' }); igual(lzeEl(E.sel).gt, 11, '⌘Z del Grosor'); tecla('z', { meta: true, shift: true, code: 'KeyZ' }); igual(lzeEl(E.sel).gt, 24, '⇧⌘Z del Grosor');
      d = await dibujo(); ok(d(0, 0) < 90, 'con 24 px el trazo no engorda');
      q('.lb-panel input[data-lb="gt"]').closest('label').dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true, cancelable: true }));
      igual(lzeEl(E.sel).gt, 11, 'el doble clic no devuelve 11 px');
      // en otro formato el trazo se escala con el símbolo, como un borde; de vuelta, el de antes
      const id = E.sel, px = () => { const e = compDe(1).els.find(q => q.id === id), t = ed().sz; return Math.min(e.w * t.W, e.h * t.H); }, l0 = px();
      accion('fmt', { v: 'h' }); await espera(50); const g1 = compDe(1).els.find(q => q.id === id).gt, l1 = px();
      ok(l1 < l0 * 0.9, 'en horizontal el símbolo no se reduce: ' + json([l0, l1])); cerca(g1 / 11, l1 / l0, 0.02, 'el trazo no se escala con el símbolo');
      accion('fmt', { v: 'v45' }); await espera(50); igual(compDe(1).els.find(q => q.id === id).gt, 11, 'de vuelta a 4:5, el trazo de antes');
    } finally { M.libre.cerrar(); }
  });

  prueba('AJ26', 'La barra, Visto y Aspa viajan: plantilla «Todo» a otra diapositiva (la barra con el sitio de la nueva), ⌘C / ⌘V, «Aplicar» a la casilla y exportar / importar, con su color, grosor y forma (D-179)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('aj26a.jpg'), await foto('aj26b.jpg'), await foto('aj26c.jpg')]);
    const firma = els => els.filter(e => ['progreso', 'si', 'no'].includes(e.forma)).map(e => [e.forma, e.color, e.gt || null, e.r]).sort((a, b) => json(a) < json(b) ? -1 : 1);
    let f0;
    await abrirEditor('r1', 1);
    try {
      accion('add-forma', { v: 'progreso' }); accion('add-forma', { v: 'si' }); deslizar('gt', 15); accion('add-forma', { v: 'no' });
      f0 = firma(compDe(1).els); igual(f0.length, 3, 'las tres');
      const tp = await guardarPlant();
      accion('sl', { i: 2 }); await hasta(() => ed().i === 2, 3000, 'la diapositiva 3');
      aplicarPlant(tp, 'todo'); await hasta(() => firma(compDe(2).els).length, 4000, 'la plantilla en la diapositiva 3');
      igual(firma(compDe(2).els), f0, 'la plantilla «Todo» no las lleva'); igual(barras(), [null, '2/3', '3/3'], 'la barra de la plantilla, con su sitio');
      const x = compDe(2).els.find(e => e.forma === 'no'); ed().sel = x.id; ed().mas = [];
      tecla('c', { meta: true, code: 'KeyC' }); tecla('v', { meta: true, code: 'KeyV' }); await espera(80);
      igual(compDe(2).els.filter(e => e.forma === 'no').length, 2, '⌘C / ⌘V');
      tecla('z', { meta: true, code: 'KeyZ' }); igual(compDe(2).els.filter(e => e.forma === 'no').length, 1, '⌘Z del pegado');
      await aplicarEditor();
    } finally { if (M.libre.abierto()) M.libre.cerrar(); }
    const enCasilla = () => { const s = slot('r1'); return s.photos.map(f => firma(((s.libre || {}).slides || {})[f] ? s.libre.slides[f].els : [])); };
    igual(enCasilla(), [[], f0, f0], 'no llegaron a la casilla con «Aplicar»'); igual(barrasDe(slot('r1')), [null, '2/3', '3/3'], 'las barras en la casilla');
    await M.flush();
    const blob = await M.exportAll({ returnBlob: true });
    await sinMes(`${CLIENTE}-${MES}`);
    const r = await M.importData(blob, { confirm: false }); ok(r && !r.error, 'importar falló: ' + json(r));
    await M.open(`${CLIENTE}-${MES}`);
    igual(enCasilla(), [[], f0, f0], 'no volvieron igual al importar'); igual(barrasDe(slot('r1')), [null, '2/3', '3/3'], 'las barras al importar');
  });

  // ---------- las que cambian a propósito ----------
  rehacer('H23', 'La nota se edita en la cabecera del editor, sin «Aplicar» y sin cambios por aplicar (sin pastilla); un paso de ⌘Z; la tarjeta sin diseño la enseña (D-066)', async () => {
    await tablero([pub(1, 'Foto', 5)]);
    await hasta(() => M.hs && M.libre, 4000, 'historias.js y libre.js');
    M.hs.ver(true);
    const id = M.hs.anadir(DIA(10), { note: 'Antes' });
    await M.flush();
    await abrirEditor(id);
    const t = ed().el.querySelector('textarea.lb-guion');
    igual(t.value, 'Antes', 'la nota en la cabecera');
    t.value = 'Después'; t.dispatchEvent(new W.Event('change', { bubbles: true }));
    igual(hDe(id).note, 'Después', 'la nota al salir del campo');
    const st = ed().el.querySelector('.lb-state');
    ok(st.hidden && st.textContent === '', 'la nota pide «Aplicar»: ' + st.textContent);
    t.value = 'Sin salir del campo';
    M.libre.cerrar();
    await hasta(() => !ed(), 2000, 'cerrar el editor');
    igual(hDe(id).note, 'Sin salir del campo', 'al cerrar el editor se pierde la nota');
    igual(q(`.hv-card[data-h="${id}"] .hv-img p`).textContent, 'Sin salir del campo', 'la tarjeta');
    q('#mesa').focus && D.body.focus();
    cmd('z');
    await hasta(() => hDe(id) && hDe(id).note === 'Antes', 2000, '⌘Z devuelve la nota de antes del editor');
    M.hs.ver(false);
    await abrirEditor('r1');
    ok(!ed().el.querySelector('textarea.lb-guion') && ed().el.querySelector('.lb-ttl h3'), 'la cabecera de una publicación cambió');
    M.libre.cerrar();
  });

  rehacer('E24', 'Clic derecho en el área gris: Copiar diapositiva, Pegar, Pegar estilo, Añadir texto y Añadir forma con su atajo; T y R añaden; nada escribiendo (D-032)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await abrirEditor('r1');
    accion('sl-add'); await dibujado();
    const [gx, gy] = enGris(), m = q('.lb-cm');
    const menu = () => raton('contextmenu', gris(), gx, gy, { button: 2 });
    const item = n => qa('.lb-cm button')[n];
    let e = menu();
    ok(e.defaultPrevented && !m.hidden, 'el clic derecho en el área gris no abrió el menú');
    igual(qa('.lb-cm button').map(b => [b.firstChild.textContent, b.querySelector('.lb-kb').textContent]),
      [['Copiar diapositiva', '⌘C'], ['Pegar', '⌘V'], ['Pegar estilo', '⌥⌘V'], ['Añadir texto', 'T'], ['Añadir forma', 'R']], 'las opciones del menú');
    igual([item(0).disabled, ...qa('.lb-cm button').slice(2).map(b => b.disabled)], [false, true, false, false], 'sin texto elegido, «Pegar estilo» encendido o copiar y añadir apagados');
    item(3).click();
    ok(m.hidden, 'el menú no se cerró al elegir');
    const els = () => compDe(0).els, ia = els()[0] && els()[0].id, A = () => els().find(x => x.id === ia);
    ok(els().length === 1 && A().t === 'texto', '«Añadir texto» no añadió un texto');
    elegir(A()); tecla('c', { meta: true });
    menu(); ok(!item(1).disabled, '«Pegar» sigue apagado con algo copiado');
    item(1).click();
    igual(els().length, 2, '«Pegar» no pegó');
    const ib = els()[1].id, B = () => els().find(x => x.id === ib);
    Object.assign(A(), { color: '#ff0000', size: 0.09 }); Object.assign(B(), { color: '#000000', size: 0.03 });
    elegir(A()); tecla('c', { meta: true, alt: true }); elegir(B());
    menu(); ok(!item(2).disabled, '«Pegar estilo» sigue apagado con un estilo copiado y un texto elegido');
    item(2).click();
    igual([B().color, B().size], ['#ff0000', 0.09], '«Pegar estilo» no pegó el estilo');
    elegir(B()); puntero('pointerdown', gris(), gx, gy, { ctrl: true }); menu(); puntero('pointerup', gris(), gx, gy);
    ok(!m.hidden && ed().sel === ib && !item(2).disabled, 'ctrl + clic (el clic derecho del Mac) soltó la selección o no abrió el menú');
    rueda(gris(), gx, gy, 20); ok(m.hidden, 'la rueda no cerró el menú');
    menu(); gris().dispatchEvent(new W.Event('scroll')); ok(m.hidden, 'desplazar la vista no cerró el menú');
    menu(); item(4).click();
    ok(els().some(x => x.t === 'forma' && x.forma === 'rect'), '«Añadir forma» no añadió un rectángulo');
    menu(); tecla('Escape');
    ok(m.hidden, 'Esc no cerró el menú');
    menu(); clicGris();
    ok(m.hidden, 'un clic fuera no cerró el menú');
    e = raton('contextmenu', ed().cv, ...aVentana(10, 10), { button: 2 });
    ok(!e.defaultPrevented && m.hidden, 'el clic derecho en un sitio vacío de la diapositiva abrió el menú del área gris');
    const n0 = els().length;
    tecla('t'); igual(els().length, n0 + 1, 'T no añadió un texto'); ok(els()[n0].t === 'texto', 'T no añadió un texto');
    tecla('r'); ok(els().length === n0 + 2 && els()[n0 + 1].forma === 'rect', 'R no añadió un rectángulo');
    tecla('t', { meta: true }); igual(els().length, n0 + 2, '⌘T añadió un texto');
    const ta = escribir();
    tecla('t', { en: ta }); tecla('r', { en: ta });
    e = menu();
    ok(e.defaultPrevented && m.hidden, 'el clic derecho abrió el menú mientras se escribía');
    ta.remove();
    const tb = escribir();                                       // como de verdad: pointerdown con el botón derecho y luego contextmenu
    puntero('pointerdown', gris(), gx, gy, { button: 2 }); e = menu(); puntero('pointerup', gris(), gx, gy, { button: 2 });
    ok(e.defaultPrevented && m.hidden && D.activeElement !== tb, 'el clic derecho mientras se escribía abrió el menú o no terminó de escribir');
    tb.remove();
    igual(els().length, n0 + 2, 'T o R añadieron algo mientras se escribía');
  });

  rehacer('E54', '«Intercambiar» (en el clic derecho de la foto): solo en una foto de un hueco; entre llenos y hacia uno vacío, con la regla de siempre y la pregunta; Esc y un clic fuera cancelan; un paso de ⌘Z; nada en lo que se dibuja (D-053)', async () => {
    const [p1, p2, p3] = await conHuecos([HV('v1'), HV('v2', 0.5), HH('h1', 0.9), { id: 'tx', t: 'texto', txt: 'Hola', x: 0.1, y: 0.92, w: 0.3, h: 0.04, size: 0.03, color: '#000000', al: 'izq', rot: 0, op: 1 }], [V('e54a.jpg'), V('e54b.jpg'), A('e54c.jpg')]);
    const hv1 = HV('v1'), hv2 = HV('v2', 0.5), { W: SW, H: SH } = tam();
    arrastrarDeBandeja(p1, 0.2, 0.5);
    await hasta(() => enCapa('v1', p1), 4000, 'p1');
    arrastrarDeBandeja(p2, 0.7, 0.5);
    await hasta(() => enCapa('v2', p2), 4000, 'p2');
    await dibujado();
    const a = () => compDe(1).els.find(e => e.hueco && e.hueco.id === 'v1'), b = () => compDe(1).els.find(e => e.hueco && e.hueco.id === 'v2');
    // «Intercambiar» del menú del clic derecho sobre el elemento (null si no sale); el menú se cierra
    const boton = el => { const { m } = lzeDerecho(el), it = m && m.querySelector('[data-lb="cambio"]'); if (!it) tecla('Escape'); return it; };
    // solo sale con una foto de un hueco
    ok(!boton(compDe(1).els.find(e => e.id === 'tx')), 'sale en un texto');
    ok(boton(a()), 'no sale en la foto de un hueco'); tecla('Escape');
    accion('lock'); ok(!boton(a()), 'sale en una foto bloqueada'); accion('lock');
    const clic = (fx, fy) => { const [x, y] = enLienzo(fx, fy); puntero('pointerdown', ed().cv, x, y); puntero('pointerup', ed().cv, x, y); };
    const elegirA = () => { const it = boton(a()); ok(it && !it.disabled, 'sin «Intercambiar»'); it.click(); ok(ed().cambio, 'no entró en «Intercambiar»'); };
    // el rótulo, el resaltado (solo en el lienzo) y sin menú
    await dibujado();
    const fuera = pixel(0.7 * SW, 0.5 * SH), c0 = json(compDe(1));
    elegirA();
    ok(!q('.lb-hint').hidden && /Intercambiar/.test(q('.lb-hint').textContent), 'sin rótulo');
    ok(q('.lb-cm').hidden && !q('.lb-fl'), 'el menú sigue ahí');
    await dibujado();
    ok(json(pixel(0.7 * SW, 0.5 * SH)) !== json(fuera), 'el otro hueco no se resalta');
    igual(json(compDe(1)), c0, 'el resaltado cambió la diapositiva');
    // Esc cancela; ningún otro atajo actúa
    tecla('Backspace'); tecla('t'); ok(ed().cambio && json(compDe(1)) === c0, 'un atajo actuó');
    tecla('Escape'); ok(!ed().cambio && M.libre.abierto(), 'Esc no cancela');
    await dibujado();
    igual(json(pixel(0.7 * SW, 0.5 * SH)), json(fuera), 'quedó el resaltado');
    // un clic fuera de un hueco, o fuera de la diapositiva, cancela
    elegirA(); clic(0.97, 0.05); ok(!ed().cambio && json(compDe(1)) === c0, 'un clic en la diapositiva no cancela');
    elegirA(); puntero('pointerdown', ed().scroll, 2, 2); ok(!ed().cambio && json(compDe(1)) === c0, 'un clic en el área gris no cancela');
    elegirA(); puntero('pointerdown', q('.lb-panel'), 2, 2); ok(!ed().cambio, 'un clic en el panel no cancela');
    // entre dos llenos de la misma orientación: sin preguntar, el encuadre manual se pierde, un paso de ⌘Z
    a().z = 2; a().cx = 0.1;
    let n = pasos();
    elegirA(); await dibujado(); clic(0.7, 0.5);
    await hasta(() => a().src === p2 && b().src === p1, 4000, 'el intercambio');
    ok(!ed().ask, 'preguntó');
    igual([a().z, a().cx, b().z, b().cx], [1, 0.5, 1, 0.5], 'el encuadre no se perdió');
    cubre(a(), hv1); cubre(b(), hv2);
    igual(pasos(), n + 1, 'no es un paso de ⌘Z');
    tecla('z', { meta: true });
    igual([a().src, b().src, a().z], [p1, p2, 2], '⌘Z no lo deshizo');
    a().z = 1; a().cx = 0.5;
    // hacia uno vacío de otra orientación: pregunta, y el suyo queda libre
    n = pasos();
    elegirA(); clic(0.7, 0.95);
    await hasta(() => preguntaHueco(), 4000, 'la pregunta hacia el vacío');
    igual(ed().ojo, 'h1', 'no resalta el destino');
    tecla('1');
    await hasta(() => enCapa('h1', p1), 4000, 'la foto en el vacío');
    const v1 = compDe(1).els.find(e => e.id === 'v1');
    ok(v1 && v1.t === 'hueco', 'su hueco no quedó libre: ' + json(compDe(1).els.map(e => e.id)));
    igual(compDe(1).els.map(e => e.hueco ? e.hueco.id : e.id), ['v1', 'v2', 'h1', 'tx'], 'las capas');
    igual(pasos(), n + 1, 'no es un paso de ⌘Z');
    tecla('z', { meta: true });
    ok(a() && a().src === p1 && enCapa('h1'), '⌘Z no lo devolvió');
    // Esc en la pregunta: todo como estaba
    const c1 = json(compDe(1)); n = pasos();
    elegirA(); clic(0.7, 0.95);
    await hasta(() => preguntaHueco(), 4000, 'la pregunta');
    tecla('Escape');
    await hasta(() => !ed().ask, 4000, 'que Esc cierre');
    await espera(30);
    igual(json(compDe(1)), c1, 'Esc cambió algo'); igual(pasos(), n, 'Esc sumó un paso');
    // entre llenos de distinta orientación: una pregunta por cada foto
    arrastrarDeBandeja(p3, 0.7, 0.95);
    await hasta(() => enCapa('h1', p3), 4000, 'p3');
    n = pasos();
    elegirA(); clic(0.7, 0.95);
    await hasta(() => preguntaHueco(), 4000, 'la 1.ª pregunta');
    igual(preguntaHueco().querySelector('img').src, M.files[p1].thumbUrl, 'la 1.ª es la foto elegida');
    tecla('2');
    await hasta(() => preguntaHueco() && preguntaHueco().querySelector('img').src === M.files[p3].thumbUrl, 4000, 'la 2.ª pregunta');
    tecla('2');
    await hasta(() => enCapa('h1', p1) && enCapa('v1', p3), 4000, 'el intercambio con preguntas');
    const ph = compDe(1).els.find(e => e.src === p1);
    cerca((ph.w * SW) / (ph.h * SH), 0.8, 0.01, 'la vertical deformada');
    igual(pasos(), n + 1, 'con preguntas no es un paso de ⌘Z');
    // una foto que cruza diapositivas no lo tiene
    ph.pan = { id: 'x', n: 2, k: 0 };
    ok(!boton(ph), 'sale en una foto que cruza diapositivas');
    delete ph.pan;
    M.libre.cerrar();
  });


  // =====================================================================================================
  // la página personal (personal.js, D-180)
  // =====================================================================================================
  async function paginaAbierta() {
    await hasta(() => M.personal, 8000, 'personal.js');
    try { for (const k of ['mesa-pp-tareas', 'mesa-pp-cvista', 'mesa-pp-esp', 'mesa-pp-camp', 'mesa-pp-cfil']) W.sessionStorage.removeItem(k); W.localStorage.removeItem('mesa-pp-clifila'); const p = M.personal._p; p.st.cf = { ...p.CF0 }; p.st.fila = 1; } catch (e) { /* */ }   // and no campaign's (D-392)   // each opening as a new tab's: Tareas folded (D-225), «Mensuales», no sporadic page (D-377)
    ok(M.personal.abrir() !== false || M.personal.abierta(), 'no se abrió la página personal');
    await M.personal.render(); await espera(30);
  }
  function paginaCerrada() { if (M.personal) M.personal.cerrar(); }
  async function sinTareas() {
    for (const t of (await M._in.idbAll('tareas').catch(() => [])) || []) await M._in.idbDel('tareas', t.id);
    for (const f of (await M._in.idbAll('tfotos').catch(() => [])) || []) await M._in.idbDel('tfotos', f.id);   // las fotos de las sesiones (D-206)
    try { W.localStorage.removeItem('mesa-pp-hoja'); } catch (e) { /* */ }
    if (M.personal) M.personal._p.st.nueva = { fecha: '', hora: '', cliente: '', fotos: [] };   // «Nueva tarea» sin crear: la Mesa la guarda al cerrar la página y la heredaba la prueba siguiente (JT31)
    if (M.personal) { M.personal._test.olvidar(); if (M.personal.abierta()) await M.personal.render(); }
    W.document.dispatchEvent(new W.CustomEvent('mesa-tareas'));   // the posts' calendar reads its sessions again (D-219)
  }
  const ppCifras = () => ({ ...M.personal._p.calcular(M.personal._p.D).cifras });   // lo que cuenta cada grupo de Avisos; al día a propósito (D-907: las cinco cifras ya no están en la página)
  const ptT = t => q(`.pp-top .pt-t[data-t="${t}"]`), ptN = t => ptT(t).querySelector('.pt-n').textContent;
  const ppGrupo = c => q(`.pp-grupo[data-cat="${c}"]`);
  const ppLineas = c => { const g = ppGrupo(c); return g ? [...g.querySelectorAll('.pp-av')].map(a => a.dataset.slot || a.dataset.tid || a.dataset.pp) : []; };
  const ppNube = async () => { const b = q('[data-pp="pt-avn"]'); if (b && b.getAttribute('aria-expanded') !== 'true') { b.click(); await espera(60); } return q('.pp-grupo[data-cat="nube"]'); };   // la línea de la nube, desplegada (D-935)
  const relojEn = iso => M._test.reloj(Date.parse(iso));
  const relojVuelve = () => M._test.reloj(RELOJ_PRUEBAS);
  // la lista de Clientes: los mensuales activos, como sale de serie, o los esporádicos, estén como estén (D-950)
  const ppLista = async v => { const p = M.personal._p, esp = v === 'esporadicos'; p.cfPon({ ...p.CF0, t: [esp ? 'esp' : 'men'], ...(esp ? { e: [] } : {}) }); await M.personal.render(); };
  const ppClic = async sel => { const e = q(sel); ok(e, 'no está ' + sel); e.click(); await espera(40); if (M.personal.abierta()) await M.personal.render(); };

  prueba('PP1', 'La página personal: la mesa arranca en ella, el logo es su botón y vuelve a ella, una pestaña de cliente la cierra, al recargar dentro de un cliente se vuelve a ese cliente; en «Vista cliente» el logo no hace nada; claro / oscuro solo con ella abierta (D-180)', async () => {
    await tablero([pub(1)]);
    try {
      W.sessionStorage.removeItem('mesa-pp-cliente');
      await new Promise(r => { $('mesa').onload = r; $('mesa').src = '../mesa/index.html?regresion=' + Date.now(); });
      W = $('mesa').contentWindow; D = W.document;
      await hasta(() => W.MESA && W.MESA.personal && W.MESA._in && W.MESA._in.shellReady() && !W.MESA._in.switching(), 15000, 'la mesa y personal.js');
      M = W.MESA; M._test.reloj(RELOJ_PRUEBAS); djGuarda();
      await hasta(() => M.personal.abierta(), 4000, 'que arranque en la página');
      ok(M._in.root().classList.contains('pp-on') && q('.pp:not([hidden])'), 'la página no está a la vista');
      igual(W.getComputedStyle(q('.main')).display, 'none', 'el tablero se ve detrás');
      const logo = q('.appbar .brand');
      igual([logo.tagName, logo.title, logo.getAttribute('aria-label'), logo.getAttribute('aria-current')], ['BUTTON', 'Clic: tu página · Clic derecho: nuevo cliente o campaña, copias y tema', 'Página personal', 'page'], 'el logo');   // la ayuda del clic derecho (D-381) (D-263)
      ok(!q('.appbar .tema'), 'sigue claro / oscuro en la cabecera (D-381: va en el menú del logo)');
      // una pestaña de cliente la cierra (la del cliente abierto también)
      q(`.tabs [data-act="client"][data-id="${CLIENTE}"]`).click(); await espera(60);
      ok(!M.personal.abierta() && !M._in.root().classList.contains('pp-on'), 'la pestaña del cliente no cerró la página');
      ok(!q('.appbar .tema'), 'claro / oscuro sale fuera de la página');
      igual(W.sessionStorage.getItem('mesa-pp-cliente'), '1', 'no se recuerda que se salió a un cliente');
      // recargar dentro de un cliente: se queda en el cliente
      await new Promise(r => { $('mesa').onload = r; $('mesa').src = '../mesa/index.html?regresion=' + Date.now(); });
      W = $('mesa').contentWindow; D = W.document;
      await hasta(() => W.MESA && W.MESA.personal && W.MESA._in && W.MESA._in.shellReady() && !W.MESA._in.switching(), 15000, 'la mesa y personal.js');
      M = W.MESA; M._test.reloj(RELOJ_PRUEBAS); djGuarda(); await espera(150);
      ok(!M.personal.abierta(), 'al recargar dentro de un cliente se abrió la página');
      igual(M._in.curClient, CLIENTE, 'no volvió al cliente');
      // el logo la abre, como al entrar
      q('.appbar .brand').click(); await M.personal.render();
      ok(M.personal.abierta(), 'el logo no abre la página');
      const e = M.personal.estado();
      igual([e.plg.tareas, e.plg.clientes, e.plg.avisos, e.avTareas], [true, false, false, false], 'al entrar no está como debe');
      igual(W.sessionStorage.getItem('mesa-pp-cliente'), null, 'la página abierta no se recuerda para recargar');
      M.personal.cerrar();
      // en «Vista cliente» el logo no hace nada (ni cursor ni título)
      M._in.root().classList.add('client'); await espera(30);
      try {
        const b = q('.appbar .brand'); b.click(); await espera(40);
        ok(!M.personal.abierta(), 'en «Vista cliente» el logo abre la página');
        igual([W.getComputedStyle(b).cursor, b.title, b.tabIndex, M.personal.abrir()], ['default', '', -1, false], 'en «Vista cliente» el logo invita');
      } finally { M._in.root().classList.remove('client'); }
    } finally { await preparar(); }                 // la mesa de las pruebas, como al empezar
  });

  prueba('PP2', 'Avisos de la página: Se ha pasado (también un reel en Aprobado, «se publica a mano»; una Programada que pasa sola no), Hoy y Mañana con su hora, Más adelante sin programadas ni lo que espera al cliente, con los reels (D-181, D-930); 8 líneas y «N más»; en `datos()`, lo de siempre; Semana / Mes y ‹ › cambian el periodo, Se ha pasado no (D-180)', async () => {
    relojEn('2026-11-01T10:00:00+01:00');
    try {
      const extra = Array.from({ length: 9 }, (_, i) => pub(13 + i, 'Foto', i < 5 ? 15 : 16));
      await tablero([pub(1, 'Foto', 5), pub(2, 'Reel', 8), pub(3, 'Foto', 9), { ...pub(4, 'Foto', 10), date: '2026-11-10T18:00:00.000+01:00' }, pub(5, 'Reel', 11), pub(6, 'Foto', 14), pub(7, 'Foto', 25), pub(8, 'Foto', 26), pub(9, 'Foto', 13), pub(10, 'Reel', 13), pub(11, 'Foto', 12), pub(12, 'Foto', 20), ...extra]);
      await porAprobar(['r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8'], 'pp2');
      for (const id of ['r9', 'r10']) await poner(id, [await foto(`pp2-${id}.jpg`)]);
      M.setEstado(['r2', 'r3', 'r4', 'r5'], 'aprobado'); M.setEstado(['r3', 'r4'], 'programado'); M.setEstado('r11', 'cancelado');
      await M.flush();
      igual(slot('r6').esperaCliente && slot('r6').esperaCliente.v, 'aprobar', 'no se guardó desde cuándo espera');
      M._test.setSlot('r7', { esperaCliente: { v: 'aprobar', desde: '2026-11-05T09:00:00.000Z' } });
      M._test.setSlot('r8', { esperaCliente: { v: 'aprobar', desde: '2026-11-08T09:00:00.000Z' } });
      await M.flush();
      relojEn('2026-11-10T10:00:00+01:00');
      await paginaAbierta();
      igual(ppCifras(), { pasado: 2, hoy: 1, man: 1, espera: 2, falta: 11 }, 'las cifras de la semana');   // 11 con el reel r10 desde la 4.17 (D-181); «Hoy» y «Mañana» aparte desde D-212
      igual(ppLineas('pasado'), ['r1', 'r2'], 'Se ha pasado');
      ok(/se publica a mano/.test(q('.pp-av[data-slot="r2"]').textContent), 'el reel en Aprobado pasado no dice «se publica a mano»');
      igual(qa('.pp-grupo[data-cat="pasado"] .pp-avpas').length, 2, 'lo pasado no va en rojo');
      igual([ppLineas('hoy'), ppLineas('man')], [['r4'], ['r5']], 'Hoy y Mañana');   // al día a propósito (D-930)
      igual(q('.pp-av[data-slot="r4"] .pp-est').textContent, '18:00, programado', 'hoy: su hora y su estado');
      ok(/se publica a mano/.test(q('.pp-av[data-slot="r5"]').textContent), 'mañana: «se publica a mano»');
      igual((await M.personal.datos({})).items.filter(x => x.cat === 'espera').map(x => [x.s.id, !!x.pronto, x.lleva]), [['r6', true, 9], ['r7', false, 5]], 'las razones de la espera, que el iPhone enseña');
      ok(!['r6', 'r7', 'r8'].some(id => q(`.pp-av[data-slot="${id}"]`)), 'lo que espera al cliente y no sale hoy ni mañana sigue en Avisos (tiene su ventana, D-930)');
      igual(ppLineas('prox').length, 8, '8 líneas en Más adelante');
      igual(q('.pp-grupo[data-cat="prox"] .pp-mas').textContent, '3 más', '«N más»');
      ok(!q('.pp-av[data-slot="r3"]') && !q('.pp-av[data-slot="r11"]'), 'una que pasó sola o una cancelada');
      await ppClic('.pp-grupo[data-cat="prox"] .pp-mas');
      igual(ppLineas('prox').length, 11, '«N más» no las enseña todas');
      ok(ppLineas('prox').includes('r10') && /se programa a mano/.test(q('.pp-av[data-slot="r10"]').textContent), 'el reel sin programar no está en Más adelante (D-181)');
      // una tarjeta abre su ventana y no toca Avisos, Clientes ni Tareas (al día a propósito, D-928: antes, filtraba Avisos)
      await ppClic('.pt-t[data-t="esp"]');
      igual([qa('.pt-ven .pt-ef').length, qa('.pp-grupo').length], [3, 4], 'la tarjeta no abre su ventana, o cambia Avisos');
      ok(q('.pp-clientes .clf') && q('.pp-tabs [data-p="tareas"]'), 'la tarjeta cambió Clientes o Tareas');
      q('.pt-ven .pt-vx').click(); await espera(300);
      // Mes y la semana siguiente, que ya solo pide el iPhone (D-907: la página no tiene «Semana · Mes»); Se ha pasado no cambia
      ok(!q('.pp-periodo') && !q('.pp-cifras'), 'siguen las cifras o el periodo');
      igual((await M.personal.datos({ modo: 'mes', desp: 0 })).cifras, { pasado: 2, hoy: 1, man: 1, espera: 3, falta: 12 }, 'las cifras del mes');
      igual((await M.personal.datos({ modo: 'semana', desp: 1 })).cifras, { pasado: 2, hoy: 1, man: 1, espera: 2, falta: 1 }, 'las cifras de la semana siguiente');
      // una línea abre su publicación en su tablero
      q('.pp-av[data-slot="r1"]').click(); await hasta(() => !M.personal.abierta() && dialogo() && dialogo().dataset.slot === 'r1', 4000, 'que se abra la publicación');
    } finally { paginaCerrada(); relojVuelve(); }
  });

  prueba('PP3', 'Una collab sale una vez, con las dos caras; las historias, una línea por cliente y día, solo las sin programar y nunca las pasadas (D-180)', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      const col = { id: 'colab1', name: 'Collab Reel 1.1', type: 'Collab Reel', date: '2026-11-10T19:00:00.000+01:00' };
      await tablero([col, pub(2, 'Foto', 12)]);
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [col], past: [], force: true });
      await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [col, pub(2, 'Foto', 12)], past: [], force: true });
      const h = ['2026-11-11', '2026-11-11', '2026-11-11', '2026-11-11', '2026-11-09'].map((d, i) => M.hs.anadir(d, { time: `1${i}:00` }));
      await M.flush();
      const B = M._in.S; B.historias.find(x => x.id === h[1]).zernio = { id: 'z-prueba', at: '2026-11-09T10:00:00Z' }; B.historias.find(x => x.id === h[2]).cancelada = true; M._in.save(); await M.flush();
      await paginaAbierta();
      igual([ppLineas('hoy'), ppLineas('man')], [['colab1'], ['hs']], 'una línea para la collab y una para las historias');   // al día a propósito (D-930)
      const c = q('.pp-av[data-slot="colab1"]');
      igual(c.querySelectorAll('.pp-avs .pp-ava').length, 2, 'la collab no lleva las dos caras');
      ok(c.title.includes(`${NOMBRE} × ${NOMBRE2}`) || c.title.includes(`${NOMBRE2} × ${NOMBRE}`), 'la collab no nombra a los dos clientes: ' + c.title);
      igual([ppCifras().hoy, ppCifras().man], [1, 1], 'la collab cuenta dos veces');   // the collab today, the stories tomorrow: «Hoy» and «Mañana» apart since D-212
      const hs = q('.pp-grupo[data-cat="man"] .pp-av[data-pp="hs"]');
      ok(hs && /3 historias/.test(hs.textContent) && /2 sin programar/.test(hs.textContent), 'la línea de las historias: ' + (hs && hs.textContent));
      ok(!q('.pp-grupo[data-cat="pasado"] .pp-av[data-pp="hs"]'), 'una historia pasada entra en Se ha pasado');
      igual(qa('.pp-clientes .clf').map(b => b.dataset.c).sort(), M._in.CL.map(c => c.id).filter(DE_PRUEBA).sort(), 'una tarjeta por cliente');   // al día a propósito (D-768, D-770): por urgencia (JW6), y la tarjeta no cuenta publicaciones
      { const conP = c => qa(`.clf[data-c="${c}"] .clf-d :is(.ok,.falta,.espera)`).length; ok(conP(CLIENTE) >= 1 && conP(CLIENTE2) >= 1, 'la collab no sale en los dos: ' + conP(CLIENTE) + ' y ' + conP(CLIENTE2)); }
    } finally { paginaCerrada(); relojVuelve(); }
  });

  prueba('PP4', 'Desde cuándo espera una publicación al cliente: Por aprobar y No aprobado guardan su día al guardar el tablero; otro estado lo quita; las que ya esperaban antes de la 4.16 quedan sin día (D-180)', async () => {
    relojEn('2026-11-02T10:00:00+01:00');
    try {
      await tablero([pub(1), pub(2), pub(3)]);
      ok(M._in.S.esperaDesde, 'el tablero no guarda desde cuándo mira');
      await porAprobar(['r1', 'r2'], 'pp4'); await M.flush();
      igual(slot('r1').esperaCliente, { v: 'aprobar', desde: '2026-11-02T09:00:00.000Z' }, 'Por aprobar');
      relojEn('2026-11-04T10:00:00+01:00');
      M.setEstado('r1', 'noaprobado'); await M.flush();
      igual(slot('r1').esperaCliente, { v: 'noaprobado', desde: '2026-11-04T09:00:00.000Z' }, 'No aprobado');
      M.setEstado('r2', 'aprobado'); await M.flush();
      ok(!('esperaCliente' in slot('r2')), 'Aprobado lo conserva');
      // reabrir el tablero (otro mes, recargar, un aviso) lo conserva
      relojEn('2026-11-09T10:00:00+01:00');
      await M.open(`${CLIENTE}-${MES}`); await M.flush();
      igual([slot('r1').esperaCliente, !!M._in.S.esperaDesde], [{ v: 'noaprobado', desde: '2026-11-04T09:00:00.000Z' }, true], 'reabrir el tablero lo pierde');
      // un tablero de antes: lo que ya esperaba, sin día
      const S = M._in.S, de = id => S.slots.find(x => x.id === id);   // el tablero abierto (M.board() da una copia)
      delete de('r2').estado; delete de('r2').esperaCliente; delete S.esperaDesde; delete de('r1').esperaCliente;
      await M.flush();
      igual([slot('r1').esperaCliente, slot('r2').esperaCliente], [{ v: 'noaprobado', desde: null }, { v: 'aprobar', desde: null }], 'las que ya esperaban');
    } finally { relojVuelve(); }
  });

  prueba('PP5', 'Tareas: con Enter, hechas tachadas hasta mañana, vencidas siempre y en rojo, «Todas», el alcance 1S · 1M · 3M recordado (al día a propósito, D-625: sin «2M»), «Sin fecha» a la derecha, Semana y Mes naturales; ⌘Z propio sin tocar el del tablero; el interruptor «Tareas» de Avisos (D-180)', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 20)]); await sinTareas();
      await paginaAbierta();
      await ppClic('.pp-tabs [data-p="tareas"]');
      const inp = q('[data-pp="nueva"]'); inp.value = 'Llamar a la imprenta'; inp.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await dqTrabajo();
      await hasta(async () => (await M.personal.tareas()).some(t => t.txt === 'Llamar a la imprenta'), 3000, 'la tarea con Enter');
      const vieja = await M.personal.tarea({ txt: 'Vencida de octubre', fecha: '2026-10-01' }), hoyT = await M.personal.tarea({ txt: 'De hoy', fecha: '2026-11-10', cliente: CLIENTE });
      const lejos = await M.personal.tarea({ txt: 'De Navidad', fecha: '2026-12-25' }), ayer = await M.personal.tarea({ txt: 'Hecha hoy', fecha: '2026-11-09' });
      await M.personal.hecha(ayer.id);
      await M.personal.render();
      const lista = () => qa('.pp-tvi .pp-tk').map(e => e.querySelector('.pp-tt').textContent);
      igual(lista(), ['Vencida de octubre', 'De hoy'], 'la lista (1M)');   // al día a propósito (D-411): lo hecho hoy va a «Hechas hoy»
      ok(q(`.pp-tk[data-tid="${vieja.id}"] .pp-tf.rojo`), 'la vencida no va en rojo');
      ok(!q(`.pp-tk[data-tid="${ayer.id}"]`) && q('.pp-tareas [data-pp="hhoy"]'), 'la hecha hoy sigue en la Lista o no la cuenta «Hechas hoy»');   // al día a propósito (D-411): lo hecho hoy va a «Hechas hoy»
      igual(qa('.pp-sinf .pp-tk .pp-tt').map(e => e.textContent), ['Llamar a la imprenta'], '«Sin fecha» a la derecha');
      await ppClic('.pp-rg [data-r="3m"]');
      igual(lista(), ['Vencida de octubre', 'De hoy', 'De Navidad'], 'con 3M');   // al día a propósito (D-411): lo hecho hoy va a «Hechas hoy»
      igual(W.localStorage.getItem('mesa-pp-alcance'), '3m', 'el alcance no se recuerda');
      await ppClic('.pp-rg [data-r="sem"]');
      ok(lista().includes('Vencida de octubre'), 'con 1S la vencida no sale');
      await ppClic('.pp-rg [data-r="1m"]');
      // mañana: la hecha deja de salir; con «Todas», vuelve
      relojEn('2026-11-11T10:00:00+01:00'); await M.personal.render();
      ok(!lista().includes('Hecha hoy'), 'la hecha sigue al día siguiente');
      q('.pp-tareas [data-pp="ttodas"]').click(); await M.personal.render();
      ok(lista().includes('Hecha hoy'), '«Todas» no enseña la hecha');
      q('.pp-tareas [data-pp="ttodas"]').click(); await M.personal.render();
      // Semana y Mes naturales, la vencida en hoy, sin «Sin fecha»
      const estaSem = await M.personal.tarea({ txt: 'Vencida de esta semana', fecha: '2026-11-10' });
      await ppClic('[data-pp="pt-tar"]');   // al día a propósito (D-938): en su ventana, con «Sin fecha» a su izquierda
      igual(q('.pt-v .pp-rango').textContent, '9 – 15 nov', 'la semana natural');
      ok([...qa('.pp-sin .pp-fi')].some(f => /Llamar a la imprenta/.test(f.textContent)) && [...q('.pp-sd.hoy').querySelectorAll('.pp-fi')].some(f => /Vencida de octubre/.test(f.textContent)), 'Semana: «Sin fecha» o la vencida');
      igual(qa(`.pp-fi[data-tid="${estaSem.id}"]`).length, 1, 'una vencida de la semana sale dos veces');
      await ppClic('.pt-v [data-pp="tvista"][data-v="mes"]');
      igual(q('.pt-v .pp-rango').textContent, 'Noviembre', 'el mes natural');
      await ppClic('.pt-v .pt-vx');
      // ⌘Z de la página: desmarca y vuelve a marcar; el del tablero, igual
      const h0 = json(M._test.hist()), ck = q(`.pp-tk[data-tid="${hoyT.id}"] .pp-ck`);
      ck.click(); await hasta(async () => (await M.personal.tareas()).find(t => t.id === hoyT.id).hecha, 3000, 'marcarla');
      const z = sh => D.body.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'z', metaKey: true, shiftKey: sh, bubbles: true, cancelable: true }));
      z(false); await hasta(async () => !(await M.personal.tareas()).find(t => t.id === hoyT.id).hecha, 3000, '⌘Z');
      z(true); await hasta(async () => (await M.personal.tareas()).find(t => t.id === hoyT.id).hecha, 3000, '⇧⌘Z');
      igual(json(M._test.hist()), h0, 'el ⌘Z de la página tocó el del tablero');
      z(false); await espera(80);
      // el interruptor «Tareas» de Avisos: apagado no cuenta; encendido suma la vencida y la de hoy
      relojEn('2026-11-10T10:00:00+01:00'); await M.personal.render();
      const c0 = ppCifras();
      await M.personal.set({ avTareas: true }); await M.personal.render();   // al día a propósito (D-930): ya sin interruptor en el Mac; el iPhone lo pide igual
      const c1 = ppCifras();
      igual([c1.pasado - c0.pasado, c1.hoy - c0.hoy], [1, 2], 'el interruptor no suma las tareas');   // la vencida de octubre; hoy (10 nov), «De hoy» y «Vencida de esta semana»
      ok(!q('.pp-avisos .tarea') && !qa('.pp-avisos [data-tid]').length && !q('[data-pp="avtareas"]'), 'las tareas salen en Avisos (D-930)');
      paginaCerrada(); await paginaAbierta();
      ok(!M.personal.estado().avTareas, 'al volver, el interruptor sigue encendido');
    } finally { paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('PP6', 'Una foto soltada sobre una tarea o sobre «Nueva tarea» se guarda rebajada (JPEG de 1600 px) sin mensaje; soltada en otro sitio de la página o en la cabecera no hace nada; nunca va a la bandeja (D-180)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await ppClic('.pp-tabs [data-p="tareas"]');
      const t = await M.personal.tarea({ txt: 'Con foto' }); await M.personal.render();
      const bandeja = () => json([...M._in.S.tray]);
      const b0 = bandeja(); M._in.clearToasts();   // un aviso de la prueba anterior (volver a un tablero lo repasa, D-120)
      const f = await foto('pp6-grande.jpg', 3000, 2000);
      const soltar = el => { const dt = new W.DataTransfer(); dt.items.add(f); for (const ty of ['dragenter', 'dragover', 'drop']) el.dispatchEvent(new W.DragEvent(ty, { dataTransfer: dt, bubbles: true, cancelable: true })); };
      soltar(q(`.pp-tk[data-tid="${t.id}"]`));
      const r = await hasta(async () => { const x = (await M.personal.tareas()).find(k => k.id === t.id); return x && x.fotos && x.fotos.length && x; }, 6000, 'la foto en la tarea');
      const g = r.fotos[0];
      igual([g.w, g.h, g.blob.type, !!g.mini], [1600, 1067, 'image/jpeg', true], 'la foto no se rebajó');
      ok(!q('.toasts .toast'), 'salió un mensaje: ' + (q('.toasts .toast') || {}).textContent);
      soltar(q('.pp-nueva')); await hasta(() => M.personal.estado().nueva.fotos === 1, 6000, 'la foto en «Nueva tarea»');
      soltar(q('.pp-dia')); soltar(q('.appbar .tabs')); await espera(600);
      igual(bandeja(), b0, 'una foto llegó a la bandeja');
      const inp = q('[data-pp="nueva"]'); inp.value = 'Nueva con foto'; inp.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await dqTrabajo();
      await hasta(async () => (await M.personal.tareas()).some(k => k.txt === 'Nueva con foto' && k.fotos && k.fotos.length === 1), 3000, 'la tarea nueva con su foto');
      ok(q(`.pp-tk[data-tid="${t.id}"] .pp-tfo img`), 'la miniatura no sale');
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('PP7', 'Notas (al día a propósito, D-760, D-761: antes, post-its arriba de la Lista y un botón que las hacía): el campo de Tareas solo hace tareas; con «Todos» salen todas las que queden, con un cliente las suyas; una vacía que se deja se va sin paso de ⌘Z (D-182)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await ppClic('.pp-tabs [data-p="tareas"]');
      const inp = q('[data-pp="nueva"]'); inp.value = 'Idea general'; inp.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await dqTrabajo();
      const t = await hasta(async () => (await M.personal.tareas()).find(n => n.txt === 'Idea general'), 3000, 'lo escrito en el campo'); igual(t.tipo, 'tarea', 'el campo hace otra cosa');
      const g = await M.personal.tarea({ tipo: 'nota', txt: 'General' }), c = await M.personal.tarea({ tipo: 'nota', txt: 'Del cliente', cliente: CLIENTE }); await M.personal.render();
      const nids = () => qa('.pp-tareas [data-nid]').map(x => x.dataset.nid).sort(); igual(nids(), [g.id, c.id].sort(), 'con «Todos»');
      await ppClic(`.pp-tc[data-c="${CLIENTE}"]`); igual(nids(), [c.id], 'con un cliente salen las generales');
      const u0 = M.personal._test.H().u;
      const v = await M.personal.tarea({ tipo: 'nota', txt: '', cliente: CLIENTE }); await M.personal.render(); M.personal._p.abrirCard(v.id, { ed: true });
      await hasta(() => { const a = D.activeElement; return a && a.matches && a.matches('.pp-card.nota.ed [data-pp="cn"]') && a; }, 3000, 'la nota en blanco en grande, en edición y con el foco');
      W.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await espera(250);
      ok(!q('.pp-ov:not(.sale)'), 'la nota vacía sigue abierta');
      ok(!(await M.personal.tareas()).some(x => x.id === v.id), 'la nota vacía se queda');
      igual(M.personal._test.H().u, u0, 'la nota vacía dejó un paso de ⌘Z');
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('PP8', 'Paneles: al entrar, Tareas plegada y Clientes y Avisos abiertos; lo plegado sube a pestañas (Tareas, Clientes, Avisos) y lo abierto coge el ancho; solo Avisos en columnas; una cifra con Avisos plegado lo abre filtrado; «1 · 2» recordado (D-180; al día a propósito, D-758: sin el 5)', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 12)]); await porAprobar(['r1'], 'pp8');
      await paginaAbierta();
      igual(qa('.pp-tabs .pp-plg').map(x => x.dataset.panel), ['tareas'], 'al entrar');
      ok(q('.pp-clientes') && q('.pp-rail .pp-avisos'), 'Clientes o Avisos plegados al entrar');
      await ppClic('.pp-avisos [data-pp="plegar"]'); await ppClic('.pp-clientes [data-pp="plegar"]');
      igual(qa('.pp-tabs .pp-plg').map(x => x.dataset.panel), ['tareas', 'clientes', 'avisos'], 'el orden de las pestañas');
      await ppClic('.pp-tabs [data-p="clientes"]');
      ok(q('.pp-in').classList.contains('sin-rail') && Math.abs(q('.pp-clientes').getBoundingClientRect().width - q('.pp-top').getBoundingClientRect().width) < 2, 'Clientes no coge todo el ancho');
      await ppClic('.pp-clientes [data-pp="plegar"]');
      await ppClic('.pp-tabs [data-p="avisos"]');   // con su pestaña (D-928: antes, con la tarjeta «Esperando al cliente»)
      ok(q('.pp-rail .pp-avisos') && q('.pp-in').classList.contains('solo-rail'), 'la pestaña no abre Avisos');
      igual(W.getComputedStyle(q('.pp-grupos')).columnWidth, '380px', 'solo Avisos no va en columnas');
      await ppClic('.pp-tabs [data-p="clientes"]');
      await ppClic('.pp-pfn [data-n="1"]');
      igual(W.localStorage.getItem('mesa-pp-clifila'), '1', '«por fila» no se recuerda');
      paginaCerrada(); await paginaAbierta();
      igual(qa('.pp-tabs .pp-plg').map(x => x.dataset.panel), ['tareas'], 'al volver no está como al entrar');
      igual(M.personal.estado().fila, 1, 'al volver se olvida «por fila»');
      await ppClic('.pp-pfn [data-n="2"]');
    } finally { paginaCerrada(); relojVuelve(); }
  });

  prueba('PP9', '«⇅ Exportar» (archivo v13; v14 desde la 4.17, D-183) lleva las tareas y las notas con sus fotos, e «Importar» las devuelve: la más reciente gana y nunca se borra ninguna; un archivo v12 entra sin tocarlas; IndexedDB 15 (16 desde la 4.17) (D-180, D-060)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      const t = await M.personal.tarea({ txt: 'Viaja', fecha: '2026-11-20', cliente: CLIENTE });
      const g = await M.personal._test.rebajar(await foto('pp9.jpg', 800, 600));
      await M._in.idbPut('tareas', t.id, { ...t, fotos: [g] }); await M.personal.tarea({ tipo: 'nota', txt: 'Nota que viaja' });
      const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
      igual(d.v, V_ARCHIVO, 'la versión del archivo');
      const e = d.tareas.find(x => x.id === t.id);
      ok(e && e.fotos && e.fotos[0].data && e.fotos[0].mini && e.fecha === '2026-11-20' && e.cliente === CLIENTE, 'la tarea no viaja con su foto');
      ok(d.tareas.some(x => x.tipo === 'nota' && x.txt === 'Nota que viaja'), 'la nota no viaja');
      await M._in.idbDel('tareas', t.id);
      const otra = await M.personal.tarea({ txt: 'Solo aquí' });
      const r = await M.importData(d, { confirm: false });
      ok(!r.error, 'no se pudo importar: ' + r.error);
      const l = await M.personal.tareas(), v = l.find(x => x.id === t.id);
      ok(v && v.fotos && v.fotos[0].blob instanceof W.Blob && v.fotos[0].blob.size > 0, 'la tarea no vuelve con su foto');
      ok(l.some(x => x.id === otra.id), 'importar borró una tarea');
      // una copia más vieja no pisa la de aquí
      await M._in.idbPut('tareas', t.id, { ...v, txt: 'Cambiada aquí', at: '2030-01-01T00:00:00.000Z' });
      await M.importData(d, { confirm: false });
      igual((await M.personal.tareas()).find(x => x.id === t.id).txt, 'Cambiada aquí', 'una copia más vieja pisó la de aquí');
      // un archivo v12 (sin tareas) entra y no las toca
      const v12 = JSON.parse(json(d)); v12.v = 12; delete v12.tareas;
      const r12 = await M.importData(v12, { confirm: false });
      ok(!r12.error && (await M.personal.tareas()).length === 3, 'un archivo v12 no entra o toca las tareas');
      const malo = JSON.parse(json(d)); malo.tareas = [{ id: 'x', tipo: 'otra', txt: 1 }];
      ok((await M.importData(malo, { confirm: false })).error, 'una tarea dañada entra');
      const dbs = W.indexedDB.databases ? await W.indexedDB.databases() : [];
      if (dbs.length) igual((dbs.find(x => x.name === 'mesa-feed') || {}).version, V_IDB, 'la versión de IndexedDB');
    } finally { await sinTareas(); }
  });

  prueba('PP10', 'Una pestaña con la 4.15 (IndexedDB 14) no puede abrir la base de datos de las tareas: se para en vez de pisarlas (D-060, D-180)', async () => {
    await tablero([pub(1)]);
    const r = await new Promise(res => { const o = W.indexedDB.open('mesa-feed', 14); o.onsuccess = () => { o.result.close(); res('abrió'); }; o.onerror = () => res(o.error && o.error.name); o.onupgradeneeded = () => res('subió'); });
    igual(r, 'VersionError', 'una pestaña antigua abre la base de datos');
    const st = await new Promise(res => { const o = W.indexedDB.open('mesa-feed'); o.onsuccess = () => { const x = [...o.result.objectStoreNames]; o.result.close(); res(x); }; o.onerror = () => res([]); });
    ok(st.includes('tareas'), 'no hay almacén de tareas');
  });

  prueba('PP11', 'Con la página abierta el tablero oculto no recibe atajos (⌘Z, Esc, ⌘E) ni pasa solo a Publicado; al volver al tablero sí (D-180, D-120)', async () => {
    relojEn('2026-11-01T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 5)]);
      await porAprobar(['r1'], 'pp11'); M.setEstado('r1', 'aprobado'); M.setEstado('r1', 'programado'); await M.flush();
      M._test.setSel(M._in.S.slots[0].photos[0]);
      relojEn('2026-11-10T10:00:00+01:00');
      await paginaAbierta();
      const h0 = json(M._test.hist());
      for (const k of [{ key: 'z', metaKey: true }, { key: 'Escape' }, { key: 'e', metaKey: true }]) D.body.dispatchEvent(new W.KeyboardEvent('keydown', { ...k, bubbles: true, cancelable: true }));
      await espera(80);
      igual(json(M._test.hist()), h0, 'un atajo actuó sobre el tablero');
      ok(M._in.pick(), 'Esc soltó la foto elegida del tablero oculto');
      await M._test.vencRevisar(false); await espera(60);
      igual(M._in.estadoDe(slot('r1')), 'programado', 'pasó sola a Publicado detrás de la página');
      paginaCerrada(); await M._test.vencRevisar(false); await espera(60);
      igual(M._in.estadoDe(slot('r1')), 'publicado', 'al volver al tablero no pasó a Publicado');
    } finally { paginaCerrada(); relojVuelve(); }
  });

  prueba('PP12', '«Usar aquí» con la página abierta la deja abierta y al día; abrir un tablero desde fuera (window.MESA) la cierra (D-180)', async () => {
    await tablero([pub(1)]);
    try {
      await paginaAbierta();
      const b = D.createElement('button'); b.dataset.act = 'takeover'; b.hidden = true; M._in.root().append(b);
      b.click(); await espera(60);
      await hasta(() => !M._in.switching() && M._in.S && M._in.S.key === `${CLIENTE}-${MES}`, 6000, 'que vuelva el tablero');
      await espera(200);
      ok(M.personal.abierta() && q('.pp-top'), '«Usar aquí» cerró la página');
      b.remove();
      await M.open(`${CLIENTE}-${MES}`);
      ok(!M.personal.abierta(), 'abrir un tablero con window.MESA no cerró la página');
    } finally { paginaCerrada(); }
  });

  prueba('PP13', '«Nueva tarea»: el icono de fecha abre el calendario de la Mesa y el día elegido queda en el campo sin redibujar la página; después el de cliente abre su desplegable (D-180, D-135)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await ppClic('.pp-tabs [data-p="tareas"]');
      await hasta(() => M.controles, 4000, 'controles.js');
      const inp = q('[data-pp="nueva"]'); inp.value = 'Con fecha';
      q('[data-pp="nfecha"]').click(); await espera(60);
      ok(M.controles.abierto() && M.controles.abierto().tipo === 'fecha', 'el icono no abre el calendario');
      const dia = q('#mesa > .mx-pop.on .mx-d:not(.otro)'); ok(dia, 'no hay días en el calendario'); const v = dia.dataset.v;
      dia.click(); await espera(60);
      igual([M.personal.estado().nueva.fecha, q('[data-pp="nueva"]') === inp, inp.value], [v, true, 'Con fecha'], 'elegir el día redibujó la página o no quedó');
      q('[data-pp="ncli"]').click(); await espera(60);
      ok(dqPop() && dqPop().querySelector('.pp-dql') && !M.controles.abierto(), 'tras elegir el día, el icono de cliente no abre sus clientes');   // al día a propósito (D-871): su globo, no un desplegable
      naTecla(D.activeElement, 'Escape'); ok(!dqPop(), 'Esc no lo cierra');
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('PP14', 'Una tarea que se está guardando sale ya en una lectura que llega a la vez (sin perderse hasta la siguiente) (D-180)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      const p = M.personal.tarea({ txt: 'Guardándose' });
      const l = await M.personal.tareas(); await p;
      ok(l.some(t => t.txt === 'Guardándose'), 'la lectura a la vez la pierde');
      const x = l.find(t => t.txt === 'Guardándose');
      const b = M.personal.borrar(x.id), l2 = await M.personal.tareas(); await b;
      ok(!l2.some(t => t.id === x.id), 'una borrada que se está borrando vuelve en la lectura');
    } finally { await sinTareas(); }
  });

  prueba('PP15', 'El repaso de cada minuto no redibuja la página si nada cambió, ni cierra un desplegable abierto de «Nueva tarea» (D-180)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await ppClic('.pp-tabs [data-p="tareas"]');
      await hasta(() => M.controles, 4000, 'controles.js');
      const marca = q('.pp-top'); marca.dataset.prueba = '1';
      await M.personal.render();
      ok(q('.pp-top') === marca, 'el repaso redibujó la página sin cambios');
      q('[data-pp="ncli"]').click(); await espera(60);
      ok(dqPop(), 'no se abrieron sus clientes');   // al día a propósito (D-871): su globo, no un desplegable
      await M.personal.tarea({ txt: 'Llega mientras se elige' });   // algo cambia
      await M.personal.render();
      ok(dqPop(), 'el repaso cerró sus clientes');
      D.body.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true })); D.body.dispatchEvent(new W.PointerEvent('pointerup', { bubbles: true })); await espera(80); ok(!dqPop(), 'un clic fuera no los cierra');   // se cierra con un clic: sin esperar al repaso siguiente
      ok(qa('.pp-tk .pp-tt').some(t => t.textContent === 'Llega mientras se elige'), 'lo dejado para después no se dibujó al cerrarlos');
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('PP16', 'Un aviso cuyo tablero no se puede abrir deja la página como estaba y lo dice (D-180)', async () => {
    await tablero([pub(1)]);
    try {
      await paginaAbierta();
      await ppClic('.pp-tabs [data-p="tareas"]');
      const b = D.createElement('button'); b.type = 'button'; b.className = 'pp-av'; b.dataset.pp = 'abrir'; b.dataset.key = 'no-existe-2026-11'; b.dataset.slot = 'x';
      q('.pp-grupos, .pp-izq').append(b); M._in.clearToasts();
      b.click();
      await hasta(() => q('.toasts .toast') && /No se pudo abrir/.test(q('.toasts .toast').textContent), 4000, 'el aviso de que no se pudo abrir');
      ok(M.personal.abierta() && !M.personal.estado().plg.tareas, 'la página no volvió como estaba');
    } finally { paginaCerrada(); }
  });

  prueba('PP17', 'Con su ventana abierta, «Esperando al cliente» puede quedarse en 0: la ventana sigue y lo dice; cerrada, la tarjeta ya no se pulsa (D-922, D-928; al día a propósito, D-180 y D-909: antes filtraba Avisos)', async () => {
    await tablero([pub(1, 'Foto', 12)]); await porAprobar(['r1'], 'pp17'); await sinTareas();
    try {
      relojEn('2026-11-10T10:00:00+01:00'); await paginaAbierta();
      await ppClic('.pt-t[data-t="esp"]');
      igual(qa('.pt-ven .pt-ef').length, 1, 'no se abre la ventana');
      M.setEstado('r1', 'aprobado'); await M.flush(); await M.personal.render();
      igual([ptN('esp'), qa('.pt-ven .pt-ef').length, q('.pt-ven .pt-ev').textContent], ['Nada', 0, 'Nadie tiene nada por aprobar.'], 'la ventana, en 0');
      q('.pt-ven .pt-vx').click(); await espera(300);
      ok(!q('.pt-ven') && !ptT('esp').dataset.pp && !ptT('esp').querySelector('button'), 'en 0 se pulsa');
    } finally { paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('PP18', '«1 · 2» es lo más por fila (al día a propósito, D-758: antes, hasta 5): si no caben (320 px por tarjeta, D-771), va una, sin que nada se corte ni se salga (D-180)', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    const fr = $('mesa'), w0 = fr.style.width;
    try {
      await tablero([pub(1, 'Foto', 12)]);
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [pub(2, 'Foto', 13)], past: [], force: true });
      W.localStorage.setItem('mesa-pp-clifila', '2');
      await paginaAbierta(); M.personal.set({ fila: 2 }); await M.personal.render();
      const cols = () => W.getComputedStyle(q('.clf-g')).gridTemplateColumns.split(' ').length;
      igual(cols(), 2, 'con sitio, no van los dos clientes en una fila');
      fr.style.width = '800px'; W.dispatchEvent(new W.Event('resize')); await espera(300);
      // al día a propósito (D-771): la tarjeta se mide por el sitio que tiene; a 740 px es lo más estrecho, con «Avisos» al lado
      for (const w of [800, 740]) {
        fr.style.width = w + 'px'; W.dispatchEvent(new W.Event('resize')); await espera(300); igual(cols(), 1, `a ${w} px no baja a una por fila`);
        ok(qa('.clf .tj-n').every(e => e.scrollWidth <= e.clientWidth + 1), `a ${w} px el nombre del cliente se corta`);
        ok(qa('.clf').every(t => { const r = t.getBoundingClientRect(); return [...t.querySelectorAll('.clf-d, .clf-u, .clf-s, .clf-i, .clf-r, .clf-cr, .clf-c')].every(e => { const s = e.getBoundingClientRect(); return s.right <= r.right + 0.5 && s.left >= r.left; }); }), `a ${w} px algo se sale de la tarjeta`);
        ok(qa('.clf .clf-d span').every(x => x.scrollWidth <= x.parentElement.clientWidth + 1), `a ${w} px un número se monta con el de al lado`);
      }
      igual(M.personal.estado().fila, 2, 'se olvida lo elegido');
    } finally { fr.style.width = w0; W.dispatchEvent(new W.Event('resize')); paginaCerrada(); relojVuelve(); W.localStorage.removeItem('mesa-pp-clifila'); }
  });

  // =====================================================================================================
  // ajustes de la 4.16 (D-181 en adelante)
  // =====================================================================================================
  prueba('PP19', 'Los reels sin programar del periodo cuentan en «Falta programar» (cifra, grupo y los días de su tarjeta) y su línea dice «se programa a mano» con su estado; marcados Programado salen (D-181)', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Reel', 13), pub(2, 'Foto', 14), { ...pub(3, 'Reel', 15), type: 'Trial Reel' }, pub(4, 'Reel', 16)]);
      M.setEstado('r4', 'programado'); await M.flush();
      await paginaAbierta();
      igual(ppCifras().falta, 3, 'la cifra de Falta programar no cuenta los reels');
      igual(ppLineas('prox'), ['r1', 'r2', 'r3'], 'Más adelante');   // al día a propósito (D-930)
      const l = q('.pp-av[data-slot="r1"]').textContent;
      ok(/se programa a mano/.test(l), 'la línea del reel: ' + l);
      ok(!/se programa a mano/.test(q('.pp-av[data-slot="r2"]').textContent), 'una foto dice «se programa a mano»');
      const faltan = () => qa(`.clf[data-c="${CLIENTE}"] .clf-d i`).map(e => e.classList.contains('falta') ? 'f' : e.classList.contains('ok') ? 'o' : '-').join('');   // al día a propósito (D-768): en sus días, no en un recuento
      igual(faltan(), '---fffo', 'su tarjeta no marca los reels sin programar');
      M.personal.cerrar();
      M.setEstado(['r1', 'r3'], 'programado'); await M.flush();
      await paginaAbierta();
      igual(ppLineas('prox'), ['r2'], 'un reel Programado sigue en Más adelante');
      igual(faltan(), '---ofoo', 'su tarjeta marca un reel Programado');
    } finally { paginaCerrada(); relojVuelve(); }
  });


  const ppCard = () => q('.pp-ov:not(.sale) .pp-card');
  const ppFuera = () => hasta(() => !ppCard(), 3000, 'cerrar la tarjeta');   // cerrada: quitada, o con su salida en marcha (D-904)
  // «¿Personal o trabajo?» y sus clientes (D-870, D-871): el globo, un botón suyo, una fila (por su clave; '', «Sin cliente») y contestar.
  // Desde el lote 9 de «Sin frontera» (al día a propósito), Intro en «Nueva tarea» sin decir de quién es lo pregunta: donde una prueba de antes creaba así, contesta «Trabajo», sin cliente
  const dqPop = () => q('#mesa > .pp-dq'), dqBoton = k => { const p = dqPop(); return p && p.querySelector(`[data-dq="${k}"]`); }, dqFila = c => { const p = dqPop(); return p && p.querySelector(`.mx-o[data-c="${c}"]`); };
  const dqPulsa = async k => { const b = await hasta(() => dqBoton(k), 2000, 'en el globo, «' + k + '»'); b.click(); await espera(40); };
  const dqMarca = async (...l) => { for (const c of l) { const f = await hasta(() => dqFila(c), 2000, 'en la lista, «' + c + '»'); f.click(); await espera(20); } };
  const dqElegidos = () => { const p = dqPop(); return p && [...p.querySelectorAll('.pp-dqb')].map(b => b.dataset.c); };
  const dqTrabajo = async (...l) => { await dqPulsa('trabajo'); await dqMarca(...l); await dqPulsa('listo'); };
  const ppTecla = (key, o = {}) => W.dispatchEvent(new W.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...o }));
  const ppRaton = (el, ty, detail, o = {}) => { const r = el.getBoundingClientRect(); el.dispatchEvent(new W.MouseEvent(ty, { bubbles: true, cancelable: true, detail, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, ...o })); };
  const ppLeer = () => M.personal._p.editar(false);   // back to reading without closing (since D-209 Esc closes, also writing)
  prueba('PP20', 'Una tarea o una nota: un clic la abre en grande para leer; un clic dentro que no cae en lo que se escribe no la cierra; Esc o un clic fuera la cierran al momento, también escribiendo (D-209); un clic en el título o en la nota escribe; doble clic desde pequeño escribe al final del título sin cerrarse en medio; lo escrito se guarda; la casilla marca sin abrir; fecha y cliente se cambian; un paso de ⌘Z cada uno (D-182, D-209)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await ppClic('.pp-tabs [data-p="tareas"]');
      const t = await M.personal.tarea({ txt: 'Llamar', fecha: '2026-09-28', cliente: CLIENTE }); await M.personal.render();
      const peq = () => q(`.pp-tk[data-tid="${t.id}"] .pp-tt`);
      // un clic: en grande, para leer
      ppRaton(peq(), 'click', 1); await espera(30);
      ok(ppCard() && !ppCard().classList.contains('ed') && ppCard().querySelector('[data-pp="ct"]').textContent === 'Llamar', 'un clic no la abre en grande para leer');
      ok(!ppCard().querySelector('[contenteditable]'), 'leyendo, se puede escribir');
      ok(/Cliente de prueba/.test(ppCard().textContent) && ppCard().querySelector('.pp-cm .rojo'), 'no dice su cliente ni que está vencida');
      // un clic dentro que no cae en lo que se escribe no la cierra ni la pone a escribir (D-209)
      ppRaton(ppCard(), 'click', 1); await espera(400);
      ok(ppCard() && !ppCard().classList.contains('ed'), 'un clic dentro la cierra o la pone a escribir');
      ppTecla('Escape'); await espera(30); ok(!ppCard(), 'Esc leyendo no la cierra');
      // Esc y un clic fuera la cierran al momento
      ppRaton(peq(), 'click', 1); await espera(30); ppTecla('Escape'); await espera(30);
      ok(!ppCard(), 'Esc no la cierra');
      ppRaton(peq(), 'click', 1); await espera(30); ppRaton(q('.pp-ov:not(.sale)'), 'click', 1, { clientX: 5, clientY: 5 }); await espera(10);
      ok(!ppCard(), 'un clic fuera no la cierra al momento');
      await espera(200);
      // doble clic desde pequeño: el primer clic la abre y no se cierra; queda en edición, con el foco en el título
      ppRaton(peq(), 'click', 1); const o = q('.pp-ov:not(.sale)'); await espera(60);
      ppRaton(o, 'click', 2, { clientX: 5, clientY: 5 }); ppRaton(o, 'dblclick', 2, { clientX: 5, clientY: 5 }); await espera(30);
      ok(q('.pp-ov:not(.sale)') === o && !o.classList.contains('sale') && ppCard().classList.contains('ed'), 'el doble clic desde pequeño no la deja en edición');
      const ct = ppCard().querySelector('[data-pp="ct"]');
      ok(ct.isContentEditable && D.activeElement === ct, 'el título no se edita o no tiene el foco');
      ct.textContent = 'Llamar al cliente'; ct.dispatchEvent(new W.InputEvent('input', { bubbles: true }));
      await hasta(async () => (await M.personal.tareas()).find(k => k.id === t.id).txt === 'Llamar al cliente', 3000, 'que se guarde lo escrito');
      // Esc escribiendo la cierra (D-209)
      ppTecla('Escape'); await espera(30); ok(!ppCard(), 'Esc escribiendo no la cierra');
      igual(peq().textContent, 'Llamar al cliente', 'la línea no dice lo escrito');
      // abierta, un clic en el título escribe (D-209)
      ppRaton(peq(), 'click', 1); await espera(400);
      const tt = ppCard().querySelector('[data-pp="ct"]'); ppRaton(tt, 'click', 1); await espera(30);
      ok(ppCard() && ppCard().classList.contains('ed'), 'un clic en el título no la pone a escribir');
      // fecha y cliente
      const f = ppCard().querySelector('.pp-cfecha'), c = ppCard().querySelector('.pp-ccli');
      ok(f && c, 'en edición no se cambian la fecha ni el cliente');
      f.value = '2026-10-08'; f.dispatchEvent(new W.Event('change', { bubbles: true })); await espera(80);
      c.click(); await dqMarca(''); await dqPulsa('listo'); await espera(80);   // al día a propósito (D-871): la lista de sus clientes
      let k = (await M.personal.tareas()).find(x => x.id === t.id);
      igual([k.fecha, k.cliente || null], ['2026-10-08', null], 'la fecha o el cliente no se guardan');
      ppRaton(q('.pp-ov:not(.sale)'), 'click', 1, { clientX: 5, clientY: 5 }); await espera(200);
      ok(!ppCard(), 'un clic fuera escribiendo no la cierra');
      // ⌘Z: un paso cada cambio
      ppTecla('z', { metaKey: true }); await espera(80);
      k = (await M.personal.tareas()).find(x => x.id === t.id); igual([k.fecha, k.cliente], ['2026-10-08', CLIENTE], '⌘Z no devuelve el cliente');
      ppTecla('z', { metaKey: true }); await espera(80);
      k = (await M.personal.tareas()).find(x => x.id === t.id); igual(k.fecha, '2026-09-28', '⌘Z no devuelve la fecha');
      // la casilla marca sin abrir
      q(`.pp-tk[data-tid="${t.id}"] .pp-ck`).click(); await espera(80);
      ok(!ppCard() && (await M.personal.tareas()).find(x => x.id === t.id).hecha, 'la casilla abre la tarea o no la marca');
      // una nota: un clic la lee, el siguiente la escribe (D-209)
      const n = await M.personal.tarea({ tipo: 'nota', txt: 'Una idea' }); await M.personal.render();
      ppRaton(q(`.pp-tareas [data-nid="${n.id}"]`), 'click', 1); await espera(30);
      ok(ppCard() && ppCard().classList.contains('nota') && !ppCard().querySelector('[contenteditable]'), 'la nota no se abre para leer');
      ppRaton(ppCard().querySelector('[data-pp="cn"]'), 'click', 1); await espera(30);
      ok(ppCard() && ppCard().querySelector('[data-pp="cn"]').isContentEditable, 'la nota no se escribe con un clic');
      ppTecla('Escape'); ppTecla('Escape'); await espera(200);
      ok(!q(`.pp-tareas [data-nid="${n.id}"] [contenteditable]`), 'la nota en pequeño se puede escribir');
    } finally { paginaCerrada(); await sinTareas(); }
  });


  prueba('PP21', 'Detalles y subtareas de una tarea: en pequeño, un icono si tiene detalles y la barra «h/n» (Lista y Semana; en Mes « · h/n»), sin ellos la línea no cambia; en grande, «Detalles» y «+ Subtarea», Intro crea otra debajo y una vacía se quita al salir; la casilla de una subtarea marca también leyendo; todas hechas no marcan la tarea; ⌘Z las cubre; viajan en «⇅ Exportar» (v14); una pestaña con la 4.16 (IndexedDB 15) se para (D-183, D-060)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await ppClic('.pp-tabs [data-p="tareas"]');
      const t = await M.personal.tarea({ txt: 'Preparar la sesión', fecha: '2026-10-03' }), t2 = await M.personal.tarea({ txt: 'Sin nada', fecha: '2026-10-03' }); await M.personal.render();
      const rec = async () => (await M.personal.tareas()).find(k => k.id === t.id);
      ok([t, t2].every(k => { const f = q(`.pp-tk[data-tid="${k.id}"]`); return f && !f.querySelector('.pp-pg, .pp-tdet') && f.querySelector('.pp-tqn'); }), 'sin detalles ni subtareas la línea lleva algo más que de quién es (al día a propósito, D-877)');
      ppRaton(q(`.pp-tk[data-tid="${t.id}"] .pp-tt`), 'click', 1); await espera(30);
      ok(ppCard().querySelector('.pp-cd.vacio') && /Detalles/.test(ppCard().querySelector('.pp-cd').textContent) && ppCard().querySelector('[data-pp="cmas"]'), 'en grande no salen «Detalles» ni «+ Subtarea»');
      // «+ Subtarea» leyendo pasa a edición con la nueva escribiéndose
      ppRaton(ppCard().querySelector('[data-pp="cmas"]'), 'click', 1); await espera(30);
      ok(ppCard().classList.contains('ed') && D.activeElement.matches('.pp-cst') && D.activeElement.closest('.pp-csub').dataset.nueva, '«+ Subtarea» no deja la nueva escribiéndose');
      const escribe = (el, v) => { el.value = v; el.dispatchEvent(new W.InputEvent('input', { bubbles: true })); };
      escribe(D.activeElement, 'Uno');
      D.activeElement.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await espera(20);
      ok(D.activeElement.matches('.pp-cst') && !D.activeElement.value, 'Intro no crea otra debajo');
      escribe(D.activeElement, 'Dos');
      D.activeElement.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await espera(20);
      const cd = ppCard().querySelector('[data-pp="cd"]'); cd.textContent = 'Carpeta del SSD.\nDoce fotos.'; cd.dispatchEvent(new W.InputEvent('input', { bubbles: true }));
      await espera(500);
      igual(((await rec()).subtareas || []).map(x => x.txt), ['Uno', 'Dos'], 'las subtareas no se guardan al escribir');
      igual(qa('.pp-card .pp-csub').length, 3, 'la vacía no sigue mientras se escribe');
      ppLeer(); await espera(40);
      ok(ppCard() && !ppCard().classList.contains('ed'), 'no vuelve a leer');
      let k = await rec();
      igual([k.detalles, k.subtareas.map(x => x.txt), qa('.pp-card .pp-csub').length], ['Carpeta del SSD.\nDoce fotos.', ['Uno', 'Dos'], 2], 'al salir: los detalles o la subtarea vacía');
      // la casilla de una subtarea marca leyendo; todas hechas marcan la tarea desde D-380 (antes no, D-183: puesta al día a propósito)
      qa('.pp-card .pp-csub .pp-ck')[0].click(); await espera(30);
      ok(ppCard() && !ppCard().classList.contains('ed') && /1\/2/.test(ppCard().querySelector('.pp-csh').textContent), 'la casilla de la subtarea no marca leyendo o cierra la tarjeta: ' + json([!!ppCard(), ppCard() && ppCard().className, ppCard() && (ppCard().querySelector('.pp-csh') || {}).textContent, (await rec()).subtareas]));
      qa('.pp-card .pp-csub .pp-ck')[1].click(); await espera(80);
      k = await rec(); ok(k.subtareas.every(x => x.hecha) && k.hecha, 'todas hechas no marcan la tarea (D-380) o no se marcan');
      ppTecla('Escape'); await espera(200);
      // en pequeño (hecha, con «Todas»: al día a propósito, D-411)
      await M.personal.set({ ttodas: true }); await M.personal.render();
      const l = q(`.pp-tk[data-tid="${t.id}"]`);
      ok(l.querySelector('.pp-tdet') && l.querySelector('.pp-pg.todo') && /2\/2/.test(l.querySelector('.pp-pg').textContent), 'en pequeño no salen el icono ni la barra');
      ppTecla('z', { metaKey: true }); await espera(80);
      k = await rec(); ok(!k.subtareas[1].hecha && !k.hecha && /1\/2/.test(q(`.pp-tk[data-tid="${t.id}"] .pp-pg`).textContent), '⌘Z no deshace la subtarea y la tarea de un paso (D-380)');
      await M.personal.set({ ttodas: false }); await M.personal.render();
      await M.personal.set({ vista: 'semana', tsem: 0 }); await M.personal.render();
      ok(q(`.pp-fi[data-tid="${t.id}"] .pp-pg`), 'en Semana no sale la barra');
      await M.personal.set({ vista: 'mes', tmes: 0 }); await M.personal.render();
      ok(/· 1\/2$/.test(q(`.pp-mt[data-tid="${t.id}"]`).textContent), 'en Mes no sale « · 1/2»');
      await M.personal.set({ vista: 'lista' });
      // ⇅ Exportar e Importar
      const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
      igual(d.v, V_ARCHIVO, 'la versión del archivo');
      const e = d.tareas.find(x => x.id === t.id); ok(e && e.detalles === k.detalles && e.subtareas.length === 2, 'no viajan los detalles y las subtareas');
      await M._in.idbDel('tareas', t.id);
      ok(!(await M.importData(d, { confirm: false })).error, 'no se importa');
      k = await rec(); ok(k && k.detalles === e.detalles && k.subtareas.map(x => x.txt).join() === 'Uno,Dos', 'no vuelven');
      const malo = JSON.parse(json(d)); malo.tareas.find(x => x.id === t.id).subtareas = 'no'; ok((await M.importData(malo, { confirm: false })).error, 'entran subtareas dañadas');
      // una pestaña con la 4.16 no abre la base de datos
      const r = await new Promise(res => { const o = W.indexedDB.open('mesa-feed', 15); o.onsuccess = () => { o.result.close(); res('abrió'); }; o.onerror = () => res(o.error && o.error.name); o.onupgradeneeded = () => res('subió'); });
      igual(r, 'VersionError', 'una pestaña con la 4.16 abre la base de datos');
    } finally { paginaCerrada(); await sinTareas(); }
  });


  // =====================================================================================================
  // «Usa Notion» (D-184)
  // =====================================================================================================
  const notionCliente = async on => { await M.updateClient(CLIENTE, { name: NOMBRE, cycleDay: 1, notion: on }); await espera(40); };
  prueba('ST1', 'Una tarea se cierra con sus subtareas (D-380): la última pendiente marcada la marca hecha, de un solo ⌘Z, por los tres caminos (su casilla leyendo, la tarjeta escribiendo y la operación del iPhone); desmarcar una o añadir una pendiente la devuelve a pendiente; quitar la última pendiente la marca; marcar la tarea deja sus subtareas como estaban; una que ya tenía todas hechas no cambia sola; la cuenta va al pie, junto a «+ Subtarea», y no encima de la primera (punto 9)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await ppClic('.pp-tabs [data-p="tareas"]');
      const P = M.personal, sid = () => P.nuevoId('sub'), rec = async id => (await P.tareas()).find(k => k.id === id);
      // 1 la casilla, leyendo: la última marca la tarea; ⌘Z devuelve las dos cosas de un paso
      const t = await P.tarea({ txt: 'Preparar el rodaje', fecha: '2026-10-03' }), a = sid(), b = sid();
      ok((await P.editar(t.id, 'subtarea', { sid: a, accion: 'nueva', txt: 'Baterías' })).ok && (await P.editar(t.id, 'subtarea', { sid: b, accion: 'nueva', txt: 'Tarjetas', hecha: true })).ok, 'no se crean las subtareas');
      ok(!(await rec(t.id)).hecha, 'con una pendiente se marcó sola');
      await P.render(); ppRaton(q(`.pp-tk[data-tid="${t.id}"] .pp-tt`), 'click', 1); await espera(40);
      const cs = ppCard().querySelector('.pp-cs'), pie = cs && cs.querySelector('.pp-cspie');
      ok(pie && pie.querySelector('[data-pp="cmas"]') && pie.querySelector('.pp-csh') && !cs.querySelector('.pp-csl ~ .pp-csh, .pp-csh ~ .pp-csl') && /1\/2/.test(pie.querySelector('.pp-csh').textContent), 'la cuenta no va al pie, junto a «+ Subtarea» (punto 9): ' + (cs ? cs.innerHTML.slice(0, 300) : 'sin tarjeta'));
      ok(cs.firstElementChild.matches('.pp-csl'), 'algo va encima de la primera subtarea: ' + cs.firstElementChild.className);
      const h0 = P._test.H().u;
      ppCard().querySelector(`.pp-csub[data-sid="${a}"] .pp-ck`).click(); await espera(80);
      let k = await rec(t.id); ok(k.hecha && k.subtareas.every(x => x.hecha), 'la última subtarea no marca la tarea: ' + json(k));
      ok(ppCard().classList.contains('hecha') && ppCard().querySelector('.pp-ch [data-pp="ck"]').checked && ppCard().querySelector('.pp-csh.todo'), 'la tarjeta no enseña la tarea hecha');
      igual(P._test.H().u - h0, 1, 'marcar la última no es un solo paso de ⌘Z');
      ppTecla('Escape'); await espera(200);
      ppTecla('z', { metaKey: true }); await espera(80);
      k = await rec(t.id); ok(!k.hecha && !k.subtareas.find(x => x.id === a).hecha && k.subtareas.find(x => x.id === b).hecha, '⌘Z no devuelve la subtarea y la tarea juntas: ' + json(k));
      // 2 desmarcar una de una tarea hecha la devuelve a pendiente (la operación del iPhone, D-272)
      ok((await P.editar(t.id, 'subtarea', { sid: a, accion: 'hecha', hecha: true })).ok && (await rec(t.id)).hecha, 'la operación del iPhone no marca la tarea con la última');
      ok((await P.editar(t.id, 'subtarea', { sid: b, accion: 'hecha', hecha: false })).ok && !(await rec(t.id)).hecha, 'desmarcar una subtarea deja la tarea hecha');
      // 3 marcar la tarea con subtareas pendientes: se marca y sus subtareas se quedan como estaban
      await P.hecha(t.id, true); k = await rec(t.id); ok(k.hecha && !k.subtareas.find(x => x.id === b).hecha, 'marcar la tarea cambia sus subtareas: ' + json(k));
      ok((await P.editar(t.id, 'subtarea', { sid: b, accion: 'texto', txt: 'Tarjetas de 128' })).ok && (await rec(t.id)).hecha, 'retocar el texto de una pendiente devuelve la tarea');
      // 4 una subtarea nueva, pendiente, en una tarea hecha la devuelve a pendiente; una nueva ya hecha, no
      const c = sid(); ok((await P.editar(t.id, 'subtarea', { sid: c, accion: 'nueva', txt: 'Trípode', hecha: true })).ok && (await rec(t.id)).hecha, 'una subtarea nueva ya hecha devuelve la tarea');
      const d = sid(); ok((await P.editar(t.id, 'subtarea', { sid: d, accion: 'nueva', txt: 'Reflector' })).ok && !(await rec(t.id)).hecha, 'una subtarea nueva pendiente deja la tarea hecha');
      // 5 quitar la última pendiente (quedan todas hechas) la marca; quitarlas todas, no
      await P.editar(t.id, 'subtarea', { sid: b, accion: 'hecha', hecha: true });
      ok(!(await rec(t.id)).hecha, 'con una pendiente («Reflector») se marcó');
      ok((await P.editar(t.id, 'subtarea', { sid: d, accion: 'quitar' })).ok && (await rec(t.id)).hecha, 'quitar la última pendiente no marca la tarea');
      // 6 la tarjeta, escribiendo: marcar la última en edición marca la tarea y su casilla de arriba
      const t2 = await P.tarea({ txt: 'Revisar el guion', fecha: '2026-10-03' }), e = sid();
      await P.editar(t2.id, 'subtarea', { sid: e, accion: 'nueva', txt: 'Leerlo' }); await P.render();
      ppRaton(q(`.pp-tk[data-tid="${t2.id}"] .pp-tt`), 'click', 1); await espera(40);
      ppRaton(ppCard().querySelector('[data-pp="cmas"]'), 'click', 1); await espera(40);
      ok(ppCard().classList.contains('ed'), 'la tarjeta no pasó a edición');
      ppCard().querySelector(`.pp-csub[data-sid="${e}"] .pp-ck`).click(); await espera(150);
      ok((await rec(t2.id)).hecha && ppCard().querySelector('.pp-ch [data-pp="ck"]').checked && ppCard().classList.contains('hecha'), 'en edición, la última no marca la tarea o su casilla de arriba');
      ok(ppCard().querySelector('.pp-cspie .pp-csh.todo'), 'escribiendo, la cuenta no sigue al pie');
      ppTecla('Escape'); await espera(200);
      // 7 una que ya tenía todas hechas (de antes) no se convierte sola al leerla ni al abrirla
      const t3 = { id: 'tkst1viejaab', tipo: 'tarea', txt: 'De antes', creada: '2026-09-01T10:00:00.000Z', at: '2026-09-01T10:00:00.000Z', subtareas: [{ id: 'stst1a', txt: 'Una', hecha: true }] };
      await M._in.idbPut('tareas', t3.id, t3); W.document.dispatchEvent(new W.CustomEvent('mesa-tareas')); await P.set({}); await P.render();
      k = await rec(t3.id); ok(k && !k.hecha, 'una tarea de antes con todas hechas se marcó sola');
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('ST2', 'Arreglos de la revisión del lote 1 (D-380): el ⌘Z justo después de «[x] » en «Detalles» quita la subtarea y devuelve la tarea a pendiente, y el de «[] » en una tarea hecha la vuelve a dejar hecha; una tarea nueva de «/» › «Tarea» con todas sus subtareas marcadas nace hecha', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await hasta(() => M.escritura, 6000, 'escritura.js'); await ppClic('.pp-tabs [data-p="tareas"]');
      const rec = async id => (await M.personal.tareas()).find(k => k.id === id);
      // la marca escrita al principio de una línea con texto: esa línea pasa a ser la subtarea (y se guarda al momento)
      const antesDe = (el, palabra) => { const w = D.createTreeWalker(el, 4); let n; while ((n = w.nextNode())) { const k = n.data.indexOf(palabra); if (k >= 0) { const r = D.createRange(); r.setStart(n, k); r.collapse(true); const sel = W.getSelection(); sel.removeAllRanges(); sel.addRange(r); return true; } } return false; };
      const marca = async (t, m) => { const cd = await naDetalles(t); await naEscribe(cd, 'Luz\nBaterías'); await espera(300); ok(antesDe(cd, 'Baterías'), 'sin la línea'); for (const ch of m) if (!naTecla(cd, ch)) D.execCommand('insertText', false, ch); await espera(350); return cd; };
      // a «[x] » en una tarea sin subtareas la cierra; su ⌘Z la deja pendiente otra vez
      const t = await M.personal.tarea({ txt: 'Preparar', fecha: '2026-10-03' }); await M.personal.render();
      await marca(t, '[x] ');
      let k = await rec(t.id); ok(k.hecha && (k.subtareas || []).length === 1, '«[x] » sobre «Baterías» no cierra la tarea: ' + json(k));
      naTecla(D.activeElement, 'z', { metaKey: true }); await espera(400);
      k = await rec(t.id); ok(!k.hecha && !(k.subtareas || []).length, '⌘Z tras «[x] » deja la tarea hecha o la subtarea: ' + json([k.hecha, k.subtareas]));
      ok(!ppCard().classList.contains('hecha') && !ppCard().querySelector('.pp-ch [data-pp="ck"]').checked, 'la tarjeta sigue enseñando la tarea hecha');
      ppTecla('Escape'); ppTecla('Escape'); await espera(250);
      // b «[] » en una tarea hecha a mano la abre; su ⌘Z la deja hecha otra vez, con su misma hora
      const t5 = await M.personal.tarea({ txt: 'Archivar', fecha: '2026-10-03' }); await M.personal.hecha(t5.id, true);
      const h5 = (await rec(t5.id)).hecha; ok(h5, 'la tarea de partida no está hecha'); await M.personal.set({ ttodas: true }); await M.personal.render();   // hecha hoy: su fila, con «Todas» (al día a propósito, D-411)
      await marca(t5, '[] ');
      ok(!(await rec(t5.id)).hecha, '«[] » sobre «Baterías» no abre la tarea hecha');
      naTecla(D.activeElement, 'z', { metaKey: true }); await espera(400);
      k = await rec(t5.id); ok(k.hecha === h5 && !(k.subtareas || []).length, '⌘Z tras «[] » no deja la tarea hecha como estaba: ' + json([h5, k.hecha, k.subtareas]));
      ppTecla('Escape'); ppTecla('Escape'); await espera(250); await M.personal.set({ ttodas: false }); await M.personal.render();
      // b2 marcada a mano después de la casilla: su ⌘Z quita la subtarea y no esa marca (ronda 2)
      const t6 = await M.personal.tarea({ txt: 'Revisar luces', fecha: '2026-10-03' }); await M.personal.render();
      await marca(t6, '[] ');
      ppCard().querySelector('.pp-ch [data-pp="ck"]').click(); await espera(250);
      ok((await rec(t6.id)).hecha, 'la casilla de la tarea no la marca');
      const st6 = [...ppCard().querySelectorAll('.pp-csub .pp-cst')].pop(); st6.focus();
      naTecla(D.activeElement, 'z', { metaKey: true }); await espera(400);
      k = await rec(t6.id); ok(k.hecha && !(k.subtareas || []).length, 'el ⌘Z de la casilla quitó la marca puesta a mano después: ' + json([k.hecha, k.subtareas]));
      ppTecla('Escape'); ppTecla('Escape'); await espera(250);
      // c «/» › «Tarea» con una subtarea marcada antes del título: nace hecha
      const nota = await M.personal.tarea({ tipo: 'nota', txt: 'Ideas' }); await M.personal.render();
      ppRaton(q(`.pp-tareas [data-nid="${nota.id}"]`), 'click', 1); await espera(40);
      let cn = ppCard().querySelector('[data-pp="cn"]'); ppRaton(cn, 'click', 2); ppRaton(cn, 'dblclick', 2); await espera(40);
      cn = ppCard().querySelector('[data-pp="cn"]'); cn.focus(); naFin(cn); await naEscribe(cn, '\n/tarea'); naTecla(cn, 'Enter'); await espera(260);
      ok(ppCard() && ppCard().getAttribute('aria-label') === 'Tarea' && ppCard().classList.contains('ed'), 'no se abre la tarea nueva');
      const n0 = (await M.personal.tareas()).length;
      ppRaton(ppCard().querySelector('[data-pp="cmas"]'), 'click', 1); await espera(40);
      const i = D.activeElement; ok(i && i.matches('.pp-cst'), 'sin la subtarea nueva'); i.value = 'Única'; i.dispatchEvent(new W.InputEvent('input', { bubbles: true }));
      i.closest('.pp-csub').querySelector('.pp-ck').click(); await espera(60);
      const tt = ppCard().querySelector('[data-pp="ct"]'); tt.focus(); tt.textContent = 'Con su subtarea'; tt.dispatchEvent(new W.InputEvent('input', { bubbles: true })); await espera(600);
      const nueva = (await M.personal.tareas()).find(x => x.txt === 'Con su subtarea');
      ok((await M.personal.tareas()).length === n0 + 1 && nueva && nueva.hecha && nueva.subtareas && nueva.subtareas.every(x => x.hecha), 'la tarea nueva con todas sus subtareas marcadas no nace hecha: ' + json(nueva));
      ppTecla('Escape'); ppTecla('Escape'); await espera(250);
      // c2 marcada a mano con una subtarea pendiente: nace hecha y la subtarea sigue pendiente (ronda 2)
      ppRaton(q(`.pp-tareas [data-nid="${nota.id}"]`), 'click', 1); await espera(40);
      cn = ppCard().querySelector('[data-pp="cn"]'); ppRaton(cn, 'click', 2); ppRaton(cn, 'dblclick', 2); await espera(40);
      cn = ppCard().querySelector('[data-pp="cn"]'); cn.focus(); naFin(cn); await naEscribe(cn, '\n/tarea'); naTecla(cn, 'Enter'); await espera(260);
      ppRaton(ppCard().querySelector('[data-pp="cmas"]'), 'click', 1); await espera(40);
      const i2 = D.activeElement; i2.value = 'Pilas'; i2.dispatchEvent(new W.InputEvent('input', { bubbles: true }));
      ppCard().querySelector('.pp-ch [data-pp="ck"]').click(); await espera(60);
      const tt2 = ppCard().querySelector('[data-pp="ct"]'); tt2.focus(); tt2.textContent = 'Marcada a mano'; tt2.dispatchEvent(new W.InputEvent('input', { bubbles: true })); await espera(600);
      const n2 = (await M.personal.tareas()).find(x => x.txt === 'Marcada a mano');
      ok(n2 && n2.hecha && n2.subtareas && n2.subtareas.length === 1 && !n2.subtareas[0].hecha, 'la tarea nueva marcada a mano con una pendiente no nace hecha: ' + json(n2));
      ppTecla('Escape'); ppTecla('Escape'); await espera(250);
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('UN1', 'Nadie usa Notion (D-357; antes «Usa Notion», D-184): con lo subido a Notion cambiado, ni marca de Notion, ni «N cambiadas», ni la línea del calendario; la ventana no nombra Notion; «Usa Notion» ya no está en «Editar cliente»; window.MESA sigue viendo lo de Notion (la skill instalada, hasta el lote 4)', async () => {
    await tablero([pub(1), pub(2)]);
    for (const id of ['r1', 'r2']) await poner(id, [await foto(`un1-${id}.jpg`)]);
    for (const id of ['r1', 'r2']) subidoViejo(id, slot(id).photos.slice(), '');
    M._test.setNote('r1', 'Otro contexto'); M._test.setSlot('r2', { date: '2026-11-09T18:00:00.000+01:00' }); await M.flush(); M._in.render(); await espera(60);
    ok(!q('.cell[data-slot="r1"] .mk-cambios') && !q('.bar .stats [data-act="cambios"]') && !q('.csync'), 'sale lo de Notion');
    M._in.openDetail('r1'); await hasta(() => dialogo(), 3000, 'la ventana');
    ok(!q('.detail .phead .st') && !/Notion/.test(q('.detail .nlab').textContent), 'la ventana dice «en Notion» o «se sube a Notion»');
    ok(!/Notion/.test(q('.detail .dtin').title), 'el título de la fecha nombra Notion');
    M._in.closeDetail();
    await pulsar('[data-act="editclient"]'); await hasta(() => q('.detail[data-dlg="editclient"]'), 3000, '«Editar cliente»');
    ok(!q('.detail[data-dlg="editclient"] input[name="notion"]'), 'sigue «Usa Notion»');
    M._in.closeDetail();
    ok(M.plan().length >= 1, 'plan() dejó de ver las publicaciones'); igual(M.notionChanges(), [], 'notionChanges con Notion apagado (D-361)');
  });
  prueba('UN2', 'Una Programada guarda sus fotos con su recorte y su caption; si cambian, o su fecha, su ventana dice «Zernio sigue con lo de antes» (D-355, que lo saca de la marca de la casilla, D-184); marcada Programado otra vez, se quita', async () => {
    await tablero([pub(1), pub(2)]);
    await porAprobar(['r1', 'r2'], 'un2');
    M.setEstado(['r1', 'r2'], 'aprobado'); M.setEstado(['r1', 'r2'], 'programado'); await M.flush();
    ok(slot('r1').estado.firma && slot('r1').estado.firma.foto && slot('r1').estado.firma.cap === '1', 'al programarla no guarda sus fotos y su caption');
    const zer = id => (M._in.pnotHTML(slot(id)).match(/Zernio sigue con lo de antes: ([^<]*)/) || [])[1] || '';
    igual(zer('r1'), '', 'recién programada lo dice');
    M._test.setSlot('r1', { caption: { ...slot('r1').caption, text: ['1 bis', '2', '3'] } });
    await poner('r2', [await foto('un2-otra.jpg', 1200, 1500, '#9c4a4a')]);
    await M.flush(); await espera(60);
    ok(/caption/.test(zer('r1')), 'el caption cambiado no sale: ' + zer('r1'));
    ok(/foto o encuadre/.test(zer('r2')), 'la foto cambiada no sale: ' + zer('r2'));
    ok(!q('.cell[data-slot="r1"] .mk-cambios'), 'la casilla lleva la marca sin nada enviado a la web');
    M.setEstado('r1', 'programado'); await M.flush(); await espera(40);
    igual(zer('r1'), '', 'marcada Programado otra vez no se quita');
    M._test.setSlot('r1', { date: '2026-11-04T19:00:00.000+01:00' }); await M.flush(); await espera(40);
    ok(/fecha u hora/.test(zer('r1')), 'la fecha cambiada no sale: ' + zer('r1'));
  });


  // =====================================================================================================
  // velo y textura como capas del editor (D-185)
  // =====================================================================================================
  const capasFilas = () => qa('.lb-panel .lb-caps > .lb-cap').map(r => r.dataset.capa || compDe(ed().i).els.find(e => e.id === r.dataset.id).t);
  const sinPanel = () => { const E = ed(); E.sel = null; E.mas = []; E.capa = null; };
  // a row of «Capas»: its right click and one of its orders (D-215; before, ▲ ▼ on the row)
  async function capaMenu(sel, a) {
    const f = q(sel), r = f.getBoundingClientRect(); f.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + 20, clientY: r.top + 8 })); await espera(30);
    const b = q(`.lb-cm:not([hidden]) [data-lb="${a}"]`); ok(b && !b.disabled, `el menú de la capa no ofrece ${a}`); b.click(); await espera(30);
  }
  async function editorConVelo() {
    await tablero([pub(1)]); await poner('r1', [await foto('vt-1.jpg')]);
    await abrirEditor('r1'); await espera(150);
    accion('add-txt'); await espera(30); sinPanel(); accion('velo', { v: 'grad' }); accion('tex', { v: 'grano' }); await espera(60);
    const L = q('.lb-panel .lb-acc[data-acc="capas"] .lb-acc-h'); if (L && L.getAttribute('aria-expanded') !== 'true') L.click(); await espera(250);
  }
  prueba('VT1', 'Velo y textura en «Capas»: una fila cada uno donde se dibujan (el velo justo encima de la foto más alta, la textura arriba del todo), sin guardar sitio mientras no se muevan; ▲ ▼ y ⌘] ⌘[ los mueven entre las demás capas y la imagen cambia; elegido, su panel es su sección y «Capas»; ocultar no los dibuja; ⌫ los quita; uno de cada uno (D-185)', async () => {
    await editorConVelo();
    try {
      igual(capasFilas(), ['tex', 'texto', 'velo', 'foto'], 'las filas de «Capas»');
      const c = () => compDe(ed().i);
      ok(c().velo.z == null && c().tex.z == null, 'sin moverlos guardan sitio');
      const img0 = await M.libre.pieza(JSON.parse(json(c())), 540, 675);
      // ▲ en el velo: pasa encima del texto
      await capaMenu('.lb-panel .lb-cap[data-capa="velo"]', 'fwd'); await espera(60);
      igual(capasFilas(), ['tex', 'velo', 'texto', 'foto'], '▲ no sube el velo');
      igual(c().velo.z, 2, 'el velo no guarda su sitio');
      ok(!(await bytesIguales(img0, await M.libre.pieza(JSON.parse(json(c())), 540, 675))), 'la imagen no cambia con el velo encima del texto');
      // elegido: su sección y «Capas»
      q('.lb-panel .lb-cap[data-capa="tex"]').click(); await espera(60);
      ok(ed().capa === 'tex' && q('.lb-panel .lb-acc[data-acc="textura"]') && q('.lb-panel .lb-acc[data-acc="capas"].on') && !q('.lb-panel .lb-acc[data-acc="fondo"]'), 'elegida, la textura no tiene su panel');
      // ⌘[ la baja debajo del velo
      tecla('[', { meta: true, code: 'BracketLeft' }); await espera(60);
      igual(capasFilas(), ['velo', 'tex', 'texto', 'foto'], '⌘[ no baja la textura');
      ok(c().tex.z === 2 && c().tex.bajoVelo, 'la textura bajo el velo no guarda su sitio: ' + json(c().tex));
      // ocultar
      const dib = async () => M.libre.pieza(JSON.parse(json(c())), 540, 675);
      const a = await dib(); q('.lb-panel .lb-cap[data-capa="velo"] [data-lb="cap-ver"]').click(); await espera(60);
      ok(c().velo.oculto && !(await bytesIguales(a, await dib())), 'ocultar el velo no lo quita de la imagen');
      // ⌫ con la textura elegida
      q('.lb-panel .lb-cap[data-capa="tex"]').click(); await espera(40); tecla('Backspace'); await espera(60);
      ok(!c().tex && !q('.lb-panel .lb-cap[data-capa="tex"]'), '⌫ no quita la textura');
      tecla('z', { meta: true }); await espera(80);
      ok(c().tex && c().tex.z === 2, '⌘Z no devuelve la textura en su sitio');
      // uno de cada uno: Plano en su sección cambia el mismo velo, en su sitio
      sinPanel(); accion('velo', { v: 'plano' }); await espera(40);
      ok(c().velo.tipo === 'plano' && c().velo.z === 2 && qa('.lb-panel .lb-cap[data-capa="velo"]').length === 1, 'cambiar el velo crea otro o lo mueve');
    } finally { M.libre.cerrar(); }
  });

  prueba('VT2', 'Arrastrar una capa en «Capas» la deja donde se suelta, también el velo y la textura; un paso de ⌘Z; un clic sin mover la elige (D-185)', async () => {
    await editorConVelo();
    try {
      const c = () => compDe(ed().i), fila = k => q(`.lb-panel .lb-caps > .lb-cap${k === 'velo' || k === 'tex' ? `[data-capa="${k}"]` : `[data-id="${c().els.find(e => e.t === k).id}"]`}`);
      const arrastra = (de, a, abajo) => {
        const r0 = fila(de).getBoundingClientRect(), r1 = fila(a).getBoundingClientRect(), y1 = abajo ? r1.bottom - 2 : r1.top + 2;
        const ev = (t, y, el) => (el || W).dispatchEvent(new W.PointerEvent(t, { bubbles: true, cancelable: true, button: 0, buttons: 1, pointerId: 1, clientX: r0.left + 30, clientY: y }));
        ev('pointerdown', r0.top + r0.height / 2, fila(de)); ev('pointermove', r0.top + r0.height / 2 + 8); ev('pointermove', y1); ev('pointerup', y1);
      };
      igual(capasFilas(), ['tex', 'texto', 'velo', 'foto'], 'al empezar');
      arrastra('velo', 'tex', false); await espera(80);
      igual(capasFilas(), ['velo', 'tex', 'texto', 'foto'], 'el velo arrastrado arriba del todo');
      arrastra('texto', 'foto', true); await espera(80);
      igual(capasFilas(), ['velo', 'tex', 'foto', 'texto'], 'el texto arrastrado al fondo');
      tecla('z', { meta: true }); await espera(80);
      igual(capasFilas(), ['velo', 'tex', 'texto', 'foto'], '⌘Z no deshace un arrastre');
      fila('foto').click(); await espera(60);
      ok(ed().sel === c().els.find(e => e.t === 'foto').id, 'un clic sin mover no elige la capa');
    } finally { M.libre.cerrar(); }
  });

  prueba('VT3', 'Con sitio propio, el velo se queda bajo el mismo elemento al añadir o borrar otros; «Aplicar», exportar e importar lo llevan; la imagen aplicada lo respeta (D-185)', async () => {
    await editorConVelo();
    try {
      const c = () => compDe(ed().i);
      accion('add-txt'); await espera(30);   // dos textos sobre la foto: foto, texto, texto2
      sinPanel(); await espera(30);
      const t1 = c().els.filter(e => e.t === 'texto')[0];
      // el velo entre los dos textos: ▲ una vez
      await capaMenu('.lb-panel .lb-cap[data-capa="velo"]', 'fwd'); await espera(60);
      igual(capasFilas(), ['tex', 'texto', 'velo', 'texto', 'foto'], 'el velo entre los textos');
      const sobre = () => { const L = capasFilas(), i = L.indexOf('velo'); return qa('.lb-panel .lb-caps > .lb-cap')[i - 1].dataset.id; };
      const arriba = sobre();
      // borrar el texto de abajo: el velo sigue bajo el de arriba
      elegir(t1); tecla('Backspace'); await espera(60);
      igual(capasFilas(), ['tex', 'texto', 'velo', 'foto'], 'al borrar el de abajo');
      igual(sobre(), arriba, 'el velo no sigue bajo el mismo texto');
      // una forma nueva va arriba, encima de la textura sin sitio propio no: la textura sigue arriba del todo
      sinPanel(); accion('add-forma', { v: 'rect' }); await espera(60);
      igual(capasFilas()[0], 'tex', 'la textura sin sitio propio no sigue arriba');
      await aplicarEditor();
      const r = M.board().slots.find(x => x.id === 'r1'), d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
      const lc = (d.boards.find(b => b.slots.some(x => x.id === 'r1')).slots.find(x => x.id === 'r1').libre || {});
      ok(json(lc).includes('"z":') || json(r.libre || {}).includes('"z":'), 'el sitio del velo no se guarda al aplicar ni viaja');
    } finally { if (ed()) M.libre.cerrar(); }
  });


  prueba('VT4', 'Una plantilla aplicada con «Todo» trae su velo y su textura donde estaban en ella, aunque la diapositiva tuviera el velo movido (D-185, revisión)', async () => {
    await editorConVelo();
    try {
      const c = () => compDe(ed().i);
      const t = await guardarPlant();                 // velo y textura sin sitio propio
      await capaMenu('.lb-panel .lb-cap[data-capa="velo"]', 'fwd'); await espera(60);
      igual(c().velo.z, 2, 'el velo no se movió');
      sinPanel(); aplicarPlant(t, 'todo'); await espera(120);
      ok(c().velo && c().velo.z == null && c().tex && c().tex.z == null, 'la plantilla no trae su velo donde estaba: ' + json([c().velo, c().tex]));
      igual(capasFilas(), ['tex', 'texto', 'velo', 'foto'], 'las capas tras la plantilla');
    } finally { M.libre.cerrar(); }
  });


  // =====================================================================================================
  // la foto de perfil del cliente en la página personal (revisión del 11/11/2026, D-180)
  // =====================================================================================================
  prueba('PF1', 'La foto de perfil elegida en «Editar cliente» y guardada sale en la página personal: al guardar, al recargar y tras importarla; cerrar sin «Guardar» no la cambia; «Quitar» y «Guardar» vuelven a las iniciales (D-180)', async () => {
    await tablero([pub(1)]);
    const fotoCli = () => (M._in.CL.find(c => c.id === CLIENTE) || {}).foto || null;
    const enPagina = async () => { await paginaAbierta(); const a = q(`.clf[data-c="${CLIENTE}"] .pp-ava`); const i = a && a.querySelector('img'); const r = i ? i.getAttribute('src') : (a ? 'iniciales:' + a.textContent : 'sin bloque'); paginaCerrada(); return r; };
    const dialogo = async () => { await M.openClient(CLIENTE); await pulsar('[data-act="editclient"]'); return hasta(() => q('.detail[data-dlg="editclient"] .avin'), 3000, '«Editar cliente»'); };
    const elegir = async (inp, nombre, color) => { const dt = new W.DataTransfer(); dt.items.add(await foto(nombre, 400, 400, color)); inp.files = dt.files; inp.dispatchEvent(new W.Event('change', { bubbles: true })); await hasta(() => q('.detail .avprev img'), 4000, 'la foto en el diálogo'); };
    const guardar = async () => { q('.detail[data-dlg="editclient"] button[type="submit"]').click(); await hasta(() => !q('.detail:not([hidden])'), 4000, 'que se cierre «Editar cliente»'); await espera(60); };
    try {
      // elegir y guardar
      await elegir(await dialogo(), 'pf1-a.jpg', '#2a7a4a'); await guardar();
      const a = fotoCli(); ok(a && a.startsWith('perfil-'), 'el cliente no guarda su foto');
      const s1 = await enPagina(); ok(s1 && s1.startsWith('blob:'), 'la página no enseña la foto al guardar: ' + s1);
      // cerrar sin «Guardar» no la cambia
      await elegir(await dialogo(), 'pf1-b.jpg', '#7a2a4a'); q('.detail[data-dlg="editclient"] .x').click(); await espera(150);
      igual(fotoCli(), a, 'cerrar sin «Guardar» cambió la foto');
      // al recargar, en la página
      W.sessionStorage.removeItem('mesa-pp-cliente');
      await new Promise(r => { $('mesa').onload = r; $('mesa').src = '../mesa/index.html?regresion=' + Date.now(); });
      W = $('mesa').contentWindow; D = W.document;
      await hasta(() => W.MESA && W.MESA.personal && W.MESA._in && W.MESA._in.shellReady() && !W.MESA._in.switching(), 15000, 'la mesa y personal.js');
      M = W.MESA; M._test.reloj(RELOJ_PRUEBAS); djGuarda();
      await hasta(() => M.personal.abierta(), 4000, 'que arranque en la página');
      await M.personal.render();
      await hasta(() => { const i = q(`.clf[data-c="${CLIENTE}"] .pp-ava img`); return i && i.complete && i.naturalWidth > 0; }, 4000, 'la foto en la página tras recargar');
      M.personal.cerrar();
      // tras importarla: un archivo con una elección más nueva
      const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
      ok(d.files[a], 'la foto de perfil no viaja');
      await M.updateClient(CLIENTE, { foto: null }); ok(!fotoCli(), 'no se quitó');
      d.clients.find(c => c.id === CLIENTE).fotoAt = '2099-01-01T00:00:00.000Z';
      ok(!(await M.importData(d, { confirm: false })).error, 'no se importa');
      igual(fotoCli(), a, 'importar no trae la foto');
      const s2 = await enPagina(); ok(s2 && s2.startsWith('blob:'), 'la página no enseña la foto importada: ' + s2);
      // «Quitar» y «Guardar»: las iniciales
      await dialogo(); q('.detail[data-dlg="editclient"] [data-act="avdel"]').click(); await espera(60); await guardar();
      ok(!fotoCli(), '«Quitar» no quita la foto');
      const s3 = await enPagina(); ok(/^iniciales:/.test(s3), 'sin foto no salen las iniciales: ' + s3);
    } finally { paginaCerrada(); if (M._in.CL.find(c => c.id === CLIENTE && c.foto)) await M.updateClient(CLIENTE, { foto: null }); await preparar(); }   // la mesa de las pruebas, como al empezar (recargó)
  });

  // =====================================================================================================
  // pasos automáticos y ajustes de la 4.18 (D-186 a D-192)
  // =====================================================================================================
  prueba('PA1', '«Calendario» va al tamaño de «Bandeja» con los dos plegados; a 720 px los dos a 14 px (D-186); abiertos, «Calendario» es la primera pestaña, como las de «Vista cliente» (D-628, que sustituye en parte D-186)', async () => {
    await columna(async ({ tray, cal }) => {
      const f = e => { const s = W.getComputedStyle(e); return [s.fontSize, s.fontWeight, s.letterSpacing]; };
      const tb = () => q('.main .side > .tray .trayhead > b'), cb = () => q('.main .side > .cal .cfold b') || q('.main .side > .cal .kvt[data-t="cal"]');
      igual(f(tb())[0], '17px', 'el título de la bandeja abierta');
      igual(f(cb())[0], '14px', 'abierto, «Calendario» no es una pestaña como las de «Vista cliente»');
      q('.main .side > .tray .tfold').click(); await espera(500);
      q('.main .side > .cal .cfold').click(); await espera(600);
      ok(tray.classList.contains('fold') && cal.classList.contains('fold'), 'no se plegaron los dos');
      igual(f(tb())[0], '17px', 'plegada, «Bandeja» cambia de tamaño');
      igual(f(cb()), f(tb()), 'plegados, las dos pestañas no van igual');
      const fr = $('mesa'), w0 = fr.style.width;
      try {
        fr.style.width = '700px'; await hasta(() => W.innerWidth <= 720, 3000, 'la ventana estrecha');
        igual([f(cb())[0], f(tb())[0]], ['14px', '14px'], 'a 720 px');
      } finally { fr.style.width = w0; await hasta(() => W.innerWidth > 720, 3000, 'la ventana ancha'); }
    });
  });

  prueba('PA2', '«Usa Notion» ya no está en «Editar cliente» (D-357; antes D-187)', async () => {
    await tablero([pub(1)]);
    await pulsar('[data-act="editclient"]');
    try { await hasta(() => q('.detail[data-dlg="editclient"]'), 3000, '«Editar cliente»'); ok(!q('.detail[data-dlg="editclient"] .ecnot'), 'sigue la fila de «Usa Notion»'); }
    finally { const x = q('.detail[data-dlg="editclient"] .x'); if (x) x.click(); await espera(60); }
  });
  prueba('PA3', 'Tarea sin fecha: el calendario de la fecha de una tarea ofrece «Sin fecha» (apagado si no tiene) y la quita, al crearla y en edición; borrar con el teclado sigue; la fecha de una publicación no lo ofrece (D-188)', async () => {
    await tablero([pub(1)]); await sinTareas();
    const calDe = async nat => {                     // pulsa el campo de la Mesa de ese campo de fecha y espera su calendario
      const g = M.controles.gemelo(nat); ok(g, 'el campo de fecha no es el de la Mesa');
      const i = g.querySelector('input'); i.focus(); i.click();
      return hasta(() => q('.mx-calpop'), 3000, 'el calendario de la fecha');
    };
    const cerrarCal = async () => { if (q('.mx-calpop')) { ppTecla('Escape'); await espera(250); } };
    const calNueva = async () => { q('[data-pp="nfecha"]').click(); return hasta(() => q('.mx-calpop'), 3000, 'el calendario de «Nueva tarea»'); };   // su icono, como Kevin
    try {
      await paginaAbierta(); await ppClic('.pp-tabs [data-p="tareas"]');
      igual(M.personal.estado().nueva.fecha, '', 'una tarea nueva ya no empieza sin fecha');
      let pop = await calNueva();
      let sf = pop.querySelector('.mx-sinf');
      ok(sf && sf.disabled && sf.textContent === 'Sin fecha', '«Sin fecha» no sale, o se pulsa sin fecha');
      ok(pop.querySelector('.mx-cf').lastElementChild.textContent === 'Hoy', '«Hoy» no va a la derecha');
      pop.querySelector('.mx-d:not(.otro):not(:disabled)').click(); await espera(80);
      ok(/^\d{4}-\d{2}-\d{2}$/.test(M.personal.estado().nueva.fecha), 'no se puso un día');
      pop = await calNueva(); sf = pop.querySelector('.mx-sinf');
      ok(sf && !sf.disabled, '«Sin fecha» no se pulsa con fecha');
      sf.click(); await espera(80);
      igual(M.personal.estado().nueva.fecha, '', '«Sin fecha» no la quita');
      ok(!q('.mx-calpop.on'), 'el calendario sigue abierto');
      // borrar con el teclado sigue
      pop = await calNueva(); pop.querySelector('.mx-d:not(.otro):not(:disabled)').click(); await espera(80);
      const inp = M.controles.gemelo(q('.pp-nfecha')).querySelector('input'); inp.focus(); inp.value = '';
      inp.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await espera(80);
      igual(M.personal.estado().nueva.fecha, '', 'borrar con el teclado no la quita');
      await cerrarCal();
      // una tarea en edición (D-182)
      const t = await M.personal.tarea({ txt: 'Con fecha', fecha: '2026-10-08' }); await M.personal.render();
      ppRaton(q(`.pp-tk[data-tid="${t.id}"] .pp-tt`), 'click', 1); await espera(400);
      const tt = ppCard().querySelector('[data-pp="ct"]'); ppRaton(tt, 'click', 1); ppRaton(tt, 'click', 2); ppRaton(tt, 'dblclick', 2); await espera(350);
      ok(ppCard() && ppCard().classList.contains('ed'), 'la tarea no está en edición');
      pop = await calDe(ppCard().querySelector('.pp-cfecha')); sf = pop.querySelector('.mx-sinf');
      ok(sf && !sf.disabled, 'en edición no sale «Sin fecha»');
      sf.click();
      await hasta(async () => !('fecha' in (await M.personal.tareas()).find(k => k.id === t.id)), 3000, 'que la tarea se quede sin fecha');
      ppTecla('Escape'); await espera(40); ppTecla('Escape'); await espera(40);
      paginaCerrada();
      // la fecha de una publicación: sin «Sin fecha»
      M._in.openDetail('r1', 0); await espera(200);
      pop = await calDe(q('.detail input[type="date"]'));
      ok(!pop.querySelector('.mx-sinf') && pop.querySelector('.mx-hoy'), 'la fecha de una publicación ofrece «Sin fecha»');
      await cerrarCal(); M._in.closeDetail();
    } finally { await cerrarCal(); paginaCerrada(); await sinTareas(); }
  });

  prueba('PD1', 'Los datos del lote 2 (D-383 a D-385; IndexedDB 32, archivo v27): exportar lleva la lista de preguntas, las preguntas de una sesión con sus respuestas, la hora de una tarea y una nota hecha, e importar las trae iguales; un archivo v26 se sigue importando; uno con una lista de preguntas rota no', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo();
      await M.preguntas.cargar([{ grupo: 'Carta', preguntas: ['¿Cuántos platos nuevos?'] }]);
      const r = await M.sesiones._test.crear({ txt: 'Reunión PD1', clase: 'reunion', fecha: '2026-10-03', cliente: CLIENTE });
      await pqPon(r.id, [{ id: 'pgpd1a', nombre: 'Carta', items: [{ id: 'pqpd1a', p: '¿Cuántos platos nuevos?', r: 'Cuatro', hecha: true, auto: true }] }]);
      const t = await M.personal.tarea({ txt: 'Con hora', fecha: '2026-10-05', hora: '10:30' }), n = await M.personal.tarea({ tipo: 'nota', txt: 'Hecha' }); await M.personal.notaHecha(n.id, true);
      await M.flush();
      const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
      igual(d.v, V_ARCHIVO, 'la versión del archivo');
      const de = id => d.tareas.find(x => x.id === id);
      ok(de('preguntas') && de('preguntas').tipo === 'preguntas' && de('preguntas').grupos[0].items[0].p === '¿Cuántos platos nuevos?', 'la lista de preguntas no viaja');
      igual(pqAp(de(r.id)).grupos[0].items[0], { id: 'pqpd1a', p: '¿Cuántos platos nuevos?', r: 'Cuatro', hecha: true, auto: true }, 'las preguntas de la sesión no viajan');
      igual([de(t.id).hora, !!de(n.id).hecha], ['10:30', true], 'la hora o la nota hecha no viajan');
      await sinTareas(); await M.preguntas.ver();
      const im = await M.importData(d, { confirm: false }); ok(im && !im.error, 'no se importa: ' + json(im));
      const L = await M._in.idbAll('tareas'), k = id => L.find(x => x.id === id);
      igual([k(t.id) && k(t.id).hora, k(n.id) && !!k(n.id).hecha, k(r.id) && pqAp(k(r.id)).grupos[0].items[0].r], ['10:30', true, 'Cuatro'], 'lo importado');
      igual(await M.preguntas.ver(), [{ grupo: 'Carta', preguntas: ['¿Cuántos platos nuevos?'] }], 'la lista importada');
      // un archivo de la 4.62 (v26) se sigue importando; una lista rota no
      await sinTareas();
      const v26 = { ...d, v: 26, tareas: d.tareas.filter(x => x.tipo !== 'preguntas') };
      const i26 = await M.importData(v26, { confirm: false }); ok(i26 && !i26.error, 'un archivo v26 no se importa: ' + json(i26));
      const roto = { ...d, tareas: [{ id: 'preguntas', tipo: 'preguntas', txt: 'x', grupos: [{ nombre: 'Carta', items: [{}] }] }] };
      const ir = await M.importData(roto, { confirm: false }); ok(ir && ir.error && /dañado/.test(ir.error), 'una lista rota se importa: ' + json(ir));
    } finally { paginaCerrada(); await sinTareas(); }
  });

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
