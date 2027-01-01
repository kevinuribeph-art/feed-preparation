// El que oye el timbre de la Mesa (esquema 16, D-1052 a D-1054): entra en el canal privado `mesa` del tiempo real de Supabase con una
// sesión, da cada número de orden que suena y, si se corta, vuelve a entrar solo. Sin dependencias (el WebSocket es el del navegador o
// el de Node 22+) y sin leer claves: se le dan. Hoy solo lo usan las pruebas (tests/mesa-servidor.mjs); la Mesa aún no escucha.
//
//   const o = oyente({ url, publica, pase, oye, entra, estado });   …   o.cerrar();
//     url      https://<proyecto>.supabase.co
//     publica  la clave pública (va en la dirección: está hecha para eso). El pase de la sesión nunca va en la dirección.
//     pase     () => el pase de la sesión de ahora, o una promesa: se pide en cada entrada y cada vez que se renueva
//     oye      (orden) => …   ha sonado: hay algo nuevo hasta ese número
//     entra    () => …        acaba de entrar, también cada vez que vuelve: lo que sonó mientras no estaba no se repite, así que
//                             quien escucha baja siempre al entrar (`mesa_bajar` desde donde se quedó)
//     estado   ({ que, motivo, espera }) => …   `entrando`, `dentro`, `fuera` (con cuánto espera para volver) o `cerrado`
//   o.renovar()   hay un pase nuevo: dentro, se lo da al canal (antes de que caduque el anterior); esperando para volver, entra ya
//                 (Kevin acaba de poner su código); y si está a medio entrar, se lo da nada más entrar
//   o.cortar()    corta la conexión como si se hubiera ido la red (para las pruebas): vuelve a entrar
//
// Nunca se rinde y nunca insiste deprisa: entre intento e intento espera 1, 2, 4… hasta 60 s, con algo de azar, y vuelve a 1 s cuando
// ha aguantado dentro un minuto. Un «no» de los permisos (una sesión que ya no vale, sin el código) espera ya lo máximo: repetirlo no
// lo arregla. Los demás son pasajeros: el primero que entra tras unos días sin nadie recibe un `MissingPartition` mientras Supabase
// prepara el sitio, y al siguiente intento entra. Si un latido se queda sin respuesta, la conexión está muerta aunque no lo diga: la corta y vuelve a entrar.
export const CANAL = 'mesa', SUCESO = 'cambio';
const NO = /^(Unauthorized|MalformedJWT|JwtSignatureError|InvalidJWT(?!Expiration)|RealtimeDisabled|TenantNotFound)/;
const TIEMPOS = { latido: 20000, responde: 10000, primera: 1000, maxima: 60000, asentada: 60000 };

export function oyente({ url, publica, pase, oye, entra, estado, WS = globalThis.WebSocket, tiempos = {} }) {
  const T = { ...TIEMPOS, ...tiempos }, TEMA = 'realtime:' + CANAL, dir = `${url.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(publica)}&vsn=1.0.0`;
  let ws = null, vez = 0, ref = 0, cerrado = false, falla = 0, dentro = 0, debe = false, plazo = null, tic = null, otra = null, pendiente = null, union = null;
  const di = (que, mas = {}) => { try { estado && estado({ que, ...mas }); } catch { /* quien mira no rompe al que oye */ } };
  const avisa = (f, x) => { try { f && f(x); } catch { /* ni quien escucha */ } };
  const manda = (topic, event, payload) => { const r = String(++ref); ws.send(JSON.stringify({ topic, event, payload, ref: r, join_ref: topic === TEMA ? union : null })); return r; };
  const quieto = () => { clearTimeout(plazo); clearInterval(tic); clearTimeout(otra); plazo = tic = otra = pendiente = null; };

  function fuera(motivo, no) {   // una sola vez por conexión: lo que llegue después de la vieja ya no cuenta
    const v = ws; vez++; ws = null; quieto();
    if (v) try { v.close(); } catch { /* ya estaba */ }
    if (cerrado) return;
    if (dentro && Date.now() - dentro >= T.asentada) falla = 0;
    dentro = 0;
    const base = no ? T.maxima : Math.min(T.maxima, T.primera * 2 ** falla); falla = Math.min(falla + 1, 16);
    const espera = Math.round(base * (0.75 + Math.random() / 4));
    otra = setTimeout(entrar, espera);   // antes de decirlo: quien lo oye puede cerrar
    di('fuera', { motivo, espera });
  }

  async function entrar() {
    if (cerrado) return;
    const v = ++vez; quieto(); debe = false; di('entrando'); if (v !== vez) return;
    plazo = setTimeout(() => v === vez && fuera('no contesta'), T.responde);
    let tk; try { tk = await pase(); } catch { tk = null; }
    if (v !== vez || cerrado) return;
    if (!tk) return fuera('sin sesión', true);
    let s; try { s = new WS(dir); } catch { return fuera('no se puede conectar'); }
    ws = s;
    s.onopen = () => { if (v !== vez) return; union = String(ref + 1); manda(TEMA, 'phx_join', { config: { private: true, broadcast: { self: false, ack: false }, presence: { enabled: false }, postgres_changes: [] }, access_token: tk }); };
    s.onerror = () => { if (v === vez) fuera('se cortó'); };
    s.onclose = () => { if (v === vez) fuera('se cortó'); };
    s.onmessage = e => {
      if (v !== vez) return;
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.topic === 'phoenix') { if (m.event === 'phx_reply' && m.ref === pendiente) pendiente = null; return; }
      if (m.topic !== TEMA) return;
      if (m.event === 'phx_reply' && m.ref === union && !dentro) {
        if (!m.payload || m.payload.status !== 'ok') { const por = String(((m.payload || {}).response || {}).reason || ''); return fuera('no deja entrar: ' + por.slice(0, 200), NO.test(por)); }
        clearTimeout(plazo); dentro = Date.now();
        tic = setInterval(() => { if (pendiente) return fuera('no responde al latido'); pendiente = manda('phoenix', 'heartbeat', {}); }, T.latido);
        di('dentro'); if (v === vez) avisa(entra); if (v === vez && debe) renovar();
      } else if (m.event === 'broadcast' && m.payload && m.payload.event === SUCESO) {
        const n = m.payload.payload && m.payload.payload.orden;
        if (Number.isSafeInteger(n) && n > 0) avisa(oye, n);
      } else if (m.event === 'system' && m.payload && m.payload.status === 'error') fuera('el canal se cerró: ' + String(m.payload.message || '').slice(0, 200));
      else if (m.event === 'phx_close' || m.event === 'phx_error') fuera('el canal se cerró');
    };
  }

  async function renovar() {
    if (cerrado) return;
    if (otra) { falla = 0; return entrar(); }
    if (!dentro) { debe = true; return; }
    debe = false; const v = vez; let tk; try { tk = await pase(); } catch { tk = null; }
    if (tk && v === vez && dentro && ws) manda(TEMA, 'access_token', { access_token: tk });
  }

  entrar();
  return {
    renovar,
    cortar() { if (ws) fuera('cortada a propósito'); },
    cerrar() { if (cerrado) return; cerrado = true; fuera(); di('cerrado'); },
  };
}
