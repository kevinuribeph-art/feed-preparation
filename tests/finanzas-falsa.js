// Una Finanzas de mentira para la batería (mesa-dentro, lote 5): va en el marco de la Mesa y habla el contrato cuando se lo pide la
// prueba. Se sirve en un «blob:» del mismo origen (la CSP de la Mesa lo deja); con dos orígenes de verdad se prueba aparte.
// Lo que la Mesa dice que quiere recibir («sabe», D-912), aparte: `oido` es lo demás.
window.FALSA = { oido: [], sabe: [], di: (m, a) => parent.postMessage(m, a || self.origin) };
window.addEventListener('message', e => { if (e.source === parent) window.FALSA[e.data && e.data.que === 'sabe' ? 'sabe' : 'oido'].push(e.data); });
