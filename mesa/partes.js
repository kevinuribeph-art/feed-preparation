// partes.js · 1.0 · subir un archivo por partes al almacén del servidor (TUS reanudable), D-1062. Mesa ≥ 5.55.
// Era de video.js (D-600); ahora lo usan los vídeos de los reels y los originales de las fotos (nube.js). Aquí solo está el trato con
// el servidor: crear, mirar por dónde iba, mandar un trozo, quitar y cortar. El almacén, la red, la sesión y el proyecto llegan como
// datos; cuándo reintentar, qué decir y qué hacer si «ya existe» lo decide quien llama. Sin DOM: se prueba en Node.
(function (G) {
  'use strict';
  const VERSION = '1.0';
  const TROZO = 6 * 1024 * 1024;                 // lo que pide Supabase: 6 MB, menos el último
  const ESPERA_RED = 180000;                     // un trozo de 6 MB con una subida lenta
  const b64 = t => G.btoa(unescape(encodeURIComponent(t)));
  // Un corte dice de qué es: red (esperar), sesion, caducada (la subida ya no está), dudoso (el servidor iba por otro sitio), existe
  // (ese nombre ya está), grande (no cabe), vuelta (se cortó a propósito); fatal: repetirlo igual no sirve
  class Corte extends Error { constructor(m, o) { super(m); Object.assign(this, o || {}); } }
  const textoDe = async r => { try { const t = await r.text(); try { const j = JSON.parse(t); return j.message || j.error || t; } catch (e) { return t; } } catch (e) { return ''; } };

  // c: { almacen, red(url, op), token(), proyecto() → {url, publica}, que: 'los vídeos', alPedir?(u) → fin(), trozo?() }
  // u: { ruta, tipo, peso, blob, enviado, donde } y, mientras pide, { req, desde, metodo }
  function crear(c) {
    async function cabeceras(extra) {
      const p = c.proyecto(); if (!p) throw new Corte('sin conexión con el servidor', { fatal: true });
      let tk;
      try { tk = await c.token(); }
      catch (e) {   // renovar la sesión: sin red (o el servidor caído), se espera como cualquier corte; sin sesión, lo dice
        const ses = e && (e.codigo === 'sesion' || e.status === 400 || e.status === 401);
        throw new Corte(ses ? 'la sesión no vale: entra otra vez en la Mesa y vuelve a subirlo' : 'sin conexión', ses ? { fatal: true, sesion: true } : { red: true });
      }
      return { apikey: p.publica, Authorization: 'Bearer ' + tk, 'Tus-Resumable': '1.0.0', ...extra };
    }
    async function pedir(u, url, op) {
      const ctl = new AbortController(); u.req = ctl;
      const t = setTimeout(() => ctl.abort(), ESPERA_RED);
      u.desde = Date.now(); u.metodo = op && op.method;
      const fin = c.alPedir ? c.alPedir(u, ctl) : null;
      try { return await c.red(url, { ...op, signal: ctl.signal }); }
      catch (e) { if (ctl.signal.reason === 'vuelta') throw new Corte('de vuelta', { vuelta: true }); throw new Corte(e && e.name === 'AbortError' ? 'el servidor no contesta' : 'sin conexión', { red: true }); }
      finally { clearTimeout(t); if (u.req === ctl) u.req = null; if (fin) fin(); }
    }
    async function corteDe(r, que) {
      const m = (await textoDe(r)).slice(0, 160);
      if (r.status === 401 || r.status === 403) return new Corte('la sesión no vale: entra otra vez en la Mesa y vuelve a subirlo', { fatal: true, sesion: true });
      if (r.status === 404 || r.status === 410) return que === 'crear' ? new Corte(`el servidor no tiene dónde guardar ${c.que || 'el archivo'}`, { fatal: true }) : new Corte('la subida caducó', { caducada: true });
      if (r.status === 409) return new Corte(que === 'crear' ? 'ese nombre ya existe en el almacén' : 'el servidor iba por otro sitio', que === 'crear' ? { fatal: true, existe: true } : { dudoso: true });
      if (r.status === 413) return new Corte('pesa más de lo que deja el servidor', { fatal: true, grande: true });
      if (r.status === 400 || r.status === 415) return new Corte(m || 'el servidor no lo acepta', { fatal: true, estado: r.status });
      return new Corte(m || 'error ' + r.status, { red: r.status >= 500 || r.status === 429 || !r.status, estado: r.status });
    }
    return {
      // crea la subida: la dirección por la que sigue (caduca a las 24 h)
      crear: async u => {
        const p = c.proyecto(); if (!p) throw new Corte('sin conexión con el servidor', { fatal: true });
        const meta = [['bucketName', c.almacen], ['objectName', u.ruta], ['contentType', u.tipo], ['cacheControl', '3600']].map(([k, v]) => k + ' ' + b64(v)).join(',');
        const r = await pedir(u, p.url + '/storage/v1/upload/resumable', { method: 'POST', headers: await cabeceras({ 'Upload-Length': String(u.peso), 'Upload-Metadata': meta, 'x-upsert': 'false' }) });
        if (r.status !== 201 && r.status !== 200) throw await corteDe(r, 'crear');
        const loc = r.headers.get('Location'); let abs = null;
        if (loc) try { abs = new URL(loc, p.url + '/storage/v1/upload/resumable/'); } catch (e) { abs = null; }
        if (!abs || abs.origin !== new URL(p.url).origin) throw new Corte('el servidor no dijo dónde seguir', { fatal: true });   // el token nunca va a otro sitio
        return abs.href;
      },
      // por dónde iba
      mirar: async u => {
        const p = c.proyecto(); if (p && new URL(u.donde).origin !== new URL(p.url).origin) throw new Corte('la subida era de otro servidor', { caducada: true });
        const r = await pedir(u, u.donde, { method: 'HEAD', headers: await cabeceras() });
        if (!r.ok) throw await corteDe(r, 'mirar');
        const o = Number(r.headers.get('Upload-Offset'));
        if (!isFinite(o) || o < 0) throw new Corte('el servidor no dijo por dónde iba', { red: true });
        return o;
      },
      // el trozo que toca, con sus propios bytes en memoria: nunca se guarda (en Safari un trozo de un archivo guardado lo copia entero, D-279)
      trozo: u => u.blob.slice(u.enviado, Math.min(u.enviado + ((c.trozo && c.trozo()) || TROZO), u.peso)).arrayBuffer(),
      mandar: async (u, buf) => {
        const r = await pedir(u, u.donde, { method: 'PATCH', headers: await cabeceras({ 'Upload-Offset': String(u.enviado), 'Content-Type': 'application/offset+octet-stream' }), body: buf });
        if (r.status !== 204 && r.status !== 200) throw await corteDe(r, 'mandar');
        const o = Number(r.headers.get('Upload-Offset'));
        return isFinite(o) && o > u.enviado ? o : u.enviado + buf.byteLength;
      },
      // lo que quede de una cancelada; si no se puede, el servidor la olvida solo
      quitar: u => { if (u.donde) cabeceras().then(h => c.red(u.donde, { method: 'DELETE', headers: h })).catch(() => null); },
      cortar: (u, por) => { if (u && u.req) try { u.req.abort(por); } catch (e) { /* ya había acabado */ } }
    };
  }

  G.MesaPartes = { version: VERSION, crear, Corte, TROZO };
  (G.MESA_CARGA = G.MESA_CARGA || {}).partes = 'ok';
})(window);
