'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js

  // ---- varios-aparatos · lote 2 ---- el motor de cambios (cambios.js, D-1002 a D-1007). Lo suyo, a fondo y sin red, en tests/cambios.mjs
  prueba('JT223', 'cambios.js llega con la Mesa, sin async y justo delante de nube.js, y vigia.js lo vigila (D-1002); movil.html no lo carga', async () => {
    const tx = async f => (await W.fetch(f + '?jt223=' + Date.now(), { cache: 'no-store' })).text();
    const mods = [...(await tx('index.html')).matchAll(/<script([^>]*)\ssrc="([^"?]+)/g)].map(m => [m[2], /\basync\b/.test(m[1])]), i = mods.findIndex(m => m[0] === 'cambios.js');
    igual([mods[i], mods[i + 1]], [['cambios.js', false], ['nube.js', false]], 'no va sin async justo delante de nube.js');
    ok(!/cambios\.js/.test(await tx('movil.html')), 'movil.html lo carga');
    const vg = await tx('vigia.js'); for (const l of ['CORRE', 'LLEGA']) ok(/\|cambios\|/.test(vg.split('\n').find(x => x.includes('var ' + l + ' ')) || ''), `vigia.js no lo lleva en ${l}`);
    igual([(W.MESA_CARGA || {}).cambios, Object.isFrozen(W.NubeCambios), ['diferencia', 'aplicar', 'fusionar', 'insistir'].map(k => typeof W.NubeCambios[k]).join()], ['ok', true, 'function,function,function,function'], 'no llega entero');
  });
  prueba('JT224', 'Un mes de verdad de la Mesa, como sube a la nube: lo que se cambia sale campo a campo, puesto encima da lo mismo, y lo que otro aparato cambió a la vez se queda (D-1003, D-1004)', async () => {
    const N = W.NubeCambios, igualN = W.NubeNucleo.igual, sube = async () => { await M.flush(); return (await W.NubeNucleo.serializar(await M._in.idbGet('boards', M.board().key))).valor; };
    await tablero([pub(1), pub(2), pub(3)]);
    const base = await sube(), s = M._in.S.slots.find(x => x.id === base.slots[0].id);
    s.tema = 'Otro tema JT224'; s.type = 'Carrusel'; M._in.save(); const v = await sube();
    const d = N.diferencia(base, v, 'boards'), mios = d.filter(c => !c.f);
    igual(mios.map(c => c.r[c.r.length - 1]).sort(), ['tema', 'type'], 'no sale justo lo que se cambió: ' + json(d));
    const r = N.aplicar(base, d); ok(igualN(r.valor, v) && !r.choques.length, 'puesto encima no da lo mismo: ' + json(r.choques));
    const otro = JSON.parse(JSON.stringify(base)); otro.slots[1].tema = 'Desde otro aparato'; otro.slots[0].tema = 'Lo mismo, distinto';
    const f = N.fusionar(base, v, otro, 'boards'), t = id => f.valor.slots.find(x => x.id === id);
    igual([t(base.slots[1].id).tema, t(base.slots[0].id).type, t(base.slots[0].id).tema], ['Desde otro aparato', 'Carrusel', 'Lo mismo, distinto'], 'se pierde algo de uno de los dos');
    igual(f.choques.map(c => [c.a, c.hay]), [['Otro tema JT224', 'Lo mismo, distinto']], 'lo que cambiaron los dos no pregunta con los dos valores');
  });
  // ---- /varios-aparatos · lote 2 ----

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
