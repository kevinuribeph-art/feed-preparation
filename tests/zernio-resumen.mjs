// node tests/zernio-resumen.mjs — prueba de «tools/zernio.mjs resumen» (D-239) sin red ni clave de verdad: un `fetch` falso
// con publicaciones inventadas y una clave falsa en el entorno (el .env nunca se lee: la del entorno va primero).
// IF-Z1 forma y sumas · IF-Z2 días de Madrid · IF-Z3 historias, repetidas y páginas · IF-Z4 solo /v1/analytics ·
// IF-Z5 la clave nunca sale (tampoco cortada) · IF-Z6 errores de uso · IF-Z7 solo lo de esa cuenta, con su enlace ·
// XG1 los seguidores (D-430): el último día con cifra del periodo y del mes de antes, sin él null, y un fallo que no tapa lo demás.
// Desde el lote 5 de «Mesa 10.0» (D-718) todo eso es la reserva (ZERNIO_VERSION=1, la v1) y JM9 a JM13, la v2: el mismo resumen
// con los mismos datos (JM9), lo que pide a la v2 (JM10), la clave (JM11), los errores de uso (JM12) y las demás órdenes, con la
// misma salida que la v1 (JM13).
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const CLAVE = 'clave-falsa-de-prueba-1234567890';
const CUENTA = 'aaaaaaaaaaaaaaaaaaaaaaaa';
// the fake Zernio: the posts of a made-up account; it remembers every request in a file the test reads
const FALSO = `
const fs = await import('node:fs');
const POSTS = ${JSON.stringify([
  // October in Madrid: 30 Sep 22:30Z is 1 Oct 00:30; 31 Oct 23:30Z is 1 Nov 00:30 (out)
  { _id: 'p1', publishedAt: '2026-09-30T22:30:00.000Z', status: 'published', mediaType: 'carousel', mediaProductType: 'FEED', mediaItems: [{}, {}, {}], platformPostUrl: 'https://www.instagram.com/p/AAA1/', platforms: [{ accountId: CUENTA, platformPostId: '1', analytics: { reach: 1000, likes: 50, comments: 5, shares: 3, saves: 2 } }] },
  { _id: 'p2', publishedAt: '2026-10-10T11:30:00.000Z', status: 'published', mediaType: 'video', mediaProductType: 'REELS', mediaItems: [{}], platformPostUrl: 'https://www.instagram.com/reel/AAA2/', platforms: [{ accountId: CUENTA, platformPostId: '2', analytics: { reach: 2500, likes: 100, comments: 10, shares: 20, saves: 15 } }] },
  { _id: 'p2b', publishedAt: '2026-10-10T11:30:00.000Z', status: 'published', mediaType: 'video', mediaProductType: 'REELS', mediaItems: [{}], platformPostUrl: 'https://www.instagram.com/reel/AAA2/', platforms: [{ accountId: CUENTA, platformPostId: '2', analytics: { reach: 2500, likes: 100, comments: 10, shares: 20, saves: 15 } }] },
  { _id: 'p3', publishedAt: '2026-10-12T17:00:00.000Z', status: 'published', mediaType: 'image', mediaProductType: 'STORY', mediaItems: [{}], platformPostUrl: 'https://www.instagram.com/stories/x/1/', platforms: [{ accountId: CUENTA, platformPostId: '3', analytics: { reach: 300 } }] },
  { _id: 'p4', publishedAt: '2026-10-20T08:00:00.000Z', status: 'published', mediaType: 'carousel', mediaProductType: 'FEED', mediaItems: [{}], platformPostUrl: 'https://www.instagram.com/p/AAA4/', platforms: [{ accountId: CUENTA, platformPostId: '4', analytics: { reach: 700, likes: 30, comments: null, shares: 0, saves: 1 } }] },
  { _id: 'p5', publishedAt: '2026-10-31T23:30:00.000Z', status: 'published', mediaType: 'carousel', mediaProductType: 'FEED', mediaItems: [{}, {}], platformPostUrl: 'https://www.instagram.com/p/AAA5/', platforms: [{ accountId: CUENTA, platformPostId: '5', analytics: { reach: 999, likes: 9 } }] },
  // another account's post (not counted) and one posted to two platforms (its Instagram link and figures)
  { _id: 'p6', publishedAt: '2026-10-22T10:00:00.000Z', status: 'published', mediaType: 'carousel', mediaProductType: 'FEED', mediaItems: [{}], platformPostUrl: 'https://www.facebook.com/x/6', platforms: [{ accountId: 'bbbbbbbbbbbbbbbbbbbbbbbb', platformPostId: '6', analytics: { reach: 999, likes: 9 } }] },
  { _id: 'p7', publishedAt: '2026-10-25T09:00:00.000Z', status: 'published', mediaType: 'carousel', mediaProductType: 'FEED', mediaItems: [{}, {}], platformPostUrl: 'https://www.facebook.com/x/7', platforms: [{ accountId: 'bbbbbbbbbbbbbbbbbbbbbbbb', platformPostId: '7f', platformPostUrl: 'https://www.facebook.com/x/7', analytics: { reach: 5000 } }, { accountId: CUENTA, platformPostId: '7', platformPostUrl: 'https://www.instagram.com/p/AAA7/', analytics: { reach: 100, likes: 5 } }] },
  // the account as an object {id}, and a post on two platforms with no account named: both count (the asked account's)
  { _id: 'p8', publishedAt: '2026-10-26T12:00:00.000Z', status: 'published', mediaType: 'carousel', mediaProductType: 'FEED', mediaItems: [{}], platformPostUrl: 'https://www.instagram.com/p/AAA8/', platforms: [{ accountId: { id: CUENTA }, platformPostId: '8', analytics: { reach: 50 } }] },
  { _id: 'p9', publishedAt: '2026-10-27T12:00:00.000Z', status: 'published', mediaType: 'carousel', mediaProductType: 'FEED', mediaItems: [{}], platformPostUrl: '', platforms: [{ platform: 'facebook', platformPostId: '9f', platformPostUrl: 'https://www.facebook.com/x/9', analytics: { reach: 7000 } }, { platform: 'instagram', platformPostId: '9', platformPostUrl: 'https://www.instagram.com/p/AAA9/', analytics: { reach: 60 } }] },
  // September (the month before)
  { _id: 'q1', publishedAt: '2026-09-05T10:00:00.000Z', status: 'published', mediaType: 'carousel', mediaProductType: 'FEED', mediaItems: [{}, {}], platformPostUrl: 'https://www.instagram.com/p/BBB1/', platforms: [{ accountId: CUENTA, platformPostId: '11', analytics: { reach: 800, likes: 40, comments: 2, shares: 1, saves: 3 } }] },
  { _id: 'q2', publishedAt: '2026-09-15T10:00:00.000Z', status: 'failed', mediaType: 'carousel', mediaProductType: 'FEED', mediaItems: [{}], platformPostUrl: '', platforms: [{ accountId: CUENTA, platformPostId: '12', analytics: { reach: 5 } }] }
])};
globalThis.fetch = async (url, o) => {
  const u = new URL(url), q = Object.fromEntries(u.searchParams);
  const h = o.headers || {};
  fs.appendFileSync(process.env.LOG_FALSO, JSON.stringify({ path: u.pathname, q, auth: h.authorization, method: o.method, body: o.body ? JSON.parse(o.body) : null, idem: h['idempotency-key'] || null, redirect: o.redirect || null }) + '\\n');
  const json = (st, b) => ({ ok: st < 400, status: st, text: async () => JSON.stringify(b) });
  // ---- mesa-100 · lote 5 ---- la v2 (D-718): los mismos datos, como los da la v2
  const V2 = u.pathname.startsWith('/v2/');
  const err2 = (st, code, message) => json(st, { error: { code, type: 'invalid_request_error', message, param: null, requestId: 'r-falso', retryable: false } });
  const ACC = [{ id: '${CUENTA}', platform: 'instagram', username: 'cuenta_de_prueba', displayName: 'Cuenta de prueba', isActive: true }, { id: 'bbbbbbbbbbbbbbbbbbbbbbbb', platform: 'facebook', username: 'otra', displayName: 'Otra', isActive: false }];
  const pagina = (l, por) => { const i = q.cursor ? +q.cursor.slice(1) : 0; return { data: l.slice(i, i + por), pagination: { nextCursor: i + por < l.length ? 'c' + (i + por) : null, hasMore: i + por < l.length } }; };
  if (V2 && q.page) return err2(400, 'unknown_field', 'Unknown field "page".');
  if (V2 && process.env.SIN_DATA) return json(200, { posts: [] });   // una respuesta sin su lista
  if (u.pathname === '/v2/accounts') return json(200, { ...pagina(ACC.map(a => ({ ...a, profileId: 'e'.repeat(24), status: 'connected', isEnabled: true, accessToken: 'token-falso' })), 1), meta: {} });
  if (u.pathname === '/api/v1/accounts') return json(200, { accounts: ACC.map(a => ({ ...a, id: undefined, _id: a.id, profileId: { _id: 'e'.repeat(24), name: 'perfil' }, accessToken: 'token-falso' })) });
  if (u.pathname === '/v2/metrics/accounts') {
    if (process.env.SEG_FALLA) return err2(504, 'upstream_timeout', 'tiempo agotado ' + h.authorization);
    if (q.metrics !== 'followers' || q.granularity !== 'day' || q.accountIds) return err2(400, 'invalid_field_value', 'metrics=followers, granularity=day');
    const dias = [], d0 = Date.parse(process.env.SEG_DESDE || '2026-09-10');
    for (let t = d0; t <= Date.parse('2026-11-05'); t += 864e5) { const d = new Date(t).toISOString().slice(0, 10); if (d !== '2026-10-31') dias.push({ date: d, accountId: q.accountId, platform: 'instagram', username: 'cuenta_de_prueba', metrics: { followers: 1000 + Math.round((t - d0) / 864e5) } }); }
    return json(200, { ...pagina(dias.filter(x => (!q.fromDate || x.date >= q.fromDate) && (!q.toDate || x.date <= q.toDate)), 40), meta: {} });   // 40 por página: hay que seguir el cursor
  }
  if (u.pathname === '/v2/metrics/posts') {
    if (process.env.ERROR_FALSO) return err2(401, 'unauthorized', 'clave no válida: ' + h.authorization);
    if (process.env.ERROR_LARGO) return { ok: false, status: 500, text: async () => 'x'.repeat(285) + ' ' + h.authorization };
    if (q.source || q.accountIds || q.include !== 'post') return err2(400, 'unknown_field', 'source, accountIds; include=post');
    const desde = Date.parse(q.fromDate + 'T00:00:00Z'), hasta = Date.parse(q.toDate + 'T23:59:59Z');
    // una fila por plataforma publicada, con la cuenta como texto (la de Instagram, la pedida, si no la decía); solo las publicadas
    const filas = [];
    for (const p of POSTS) {
      const t = Date.parse(p.publishedAt);
      if (p.status !== 'published' || t < desde || t > hasta) continue;
      for (const x of p.platforms) {
        const a = x.accountId && typeof x.accountId === 'object' ? x.accountId.id || x.accountId._id : x.accountId || (x.platform === 'facebook' ? 'f'.repeat(24) : '${CUENTA}');
        if (a !== q.accountId) continue;
        filas.push({ postId: p._id, accountId: a, platform: x.platform || 'instagram', platformPostId: x.platformPostId, platformPostUrl: x.platformPostUrl || p.platformPostUrl || null, publishedAt: p.publishedAt, syncStatus: 'synced',
          metrics: { impressions: 0, ...(x.analytics || {}) }, post: { mediaType: p.mediaType, mediaItems: p.mediaItems, mediaProductType: p.mediaProductType } });
      }
    }
    return json(200, { ...pagina(filas, 2), meta: {} });   // dos por página, como la v1
  }
  // las demás órdenes: el mismo post en las dos versiones (la v1, con _id, la cuenta como objeto y platformSpecificData)
  const OPC = { locationId: '111', userTags: [{ username: 'una.persona', x: 0.5, y: 0.5, mediaIndex: 0 }], collaborators: ['un.colaborador'] };
  const inc = String(q.include || '').split(',');
  const uno = (id, st, b) => {
    const v = { content: 'texto ' + id, scheduledFor: '2026-12-20T10:00:00.000Z', timezone: 'Europe/Madrid', mediaItems: [{ url: 'https://falso.invalid/' + id + '.jpg', type: 'image' }], ...(b || {}), status: st };
    const pub = st === 'published', url = pub ? 'https://www.instagram.com/p/X' + id + '/' : null;
    if (!V2) return { _id: id, ...v, platforms: [{ platform: 'instagram', accountId: { _id: '${CUENTA}', username: 'cuenta_de_prueba' }, status: pub ? 'published' : 'pending', platformSpecificData: OPC, platformPostUrl: url, ...(st === 'failed' ? { errorMessage: 'falló' } : {}) }], metadata: { mesaSlot: 's-' + id } };
    return { id, ...v, platforms: [{ id: 'pl-' + id, platform: 'instagram', accountId: '${CUENTA}', status: pub ? 'published' : 'pending', ...(inc.includes('platformOptions') ? { platformOptions: OPC } : {}), platformPostUrl: url, error: st === 'failed' ? { code: 'x', message: 'falló' } : null }],
      ...(inc.includes('metadata') ? { metadata: { mesaSlot: 's-' + id } } : {}) };
  };
  const LISTA = [['x1', 'scheduled'], ['x2', 'published'], ['x3', 'failed']];
  const CREADOS = globalThis.__creados || (globalThis.__creados = new Map());   // lo creado o cambiado en esta orden, para leerlo después
  const guarda = (id, b) => CREADOS.set(id, { ...(CREADOS.get(id) || {}), ...(b.content ? { content: b.content } : {}), ...(b.scheduledFor ? { scheduledFor: b.scheduledFor } : {}) });
  if (u.pathname === '/api/v1/media/presign') return json(200, { uploadUrl: 'https://falso.invalid/subir/a', publicUrl: 'https://falso.invalid/a.jpg', key: 'k', expiresIn: 3600 });
  if (u.pathname === '/api/v1/posts' && o.method === 'GET') {
    const l = LISTA.filter(([, st]) => !q.status || st === q.status).map(([id, st]) => uno(id, st));
    const page = +q.page || 1;
    return json(200, { posts: l.slice(page - 1, page), pagination: { page, limit: 1, total: l.length, pages: Math.max(1, l.length) } });
  }
  if (u.pathname === '/v2/posts' && o.method === 'GET') {
    if (q.status && q.accountId && !(q.fromDate && q.toDate && Date.parse(q.toDate) - Date.parse(q.fromDate) <= 31 * 864e5)) return err2(400, 'unsupported_filter_combination', 'status with accountId needs a window of 31 days');
    if (q.platform && !q.accountId) return err2(400, 'unsupported_filter_combination', 'platform needs accountId');
    for (const k of ['fromDate', 'toDate']) if (q[k] && !/T\\d\\d:\\d\\d/.test(q[k])) return err2(400, 'invalid_field_value', 'Invalid ISO datetime');
    return json(200, pagina(LISTA.filter(([, st]) => !q.status || st === q.status).map(([id, st]) => uno(id, st)), 1));
  }
  const m = u.pathname.match(/^(?:\\/api\\/v1|\\/v2)\\/posts(?:\\/([^/]+))?$/);
  if (m && o.method === 'POST' && !m[1]) {
    const b = JSON.parse(o.body);
    if (V2 && JSON.stringify(b).includes('platformSpecificData')) return err2(400, 'unknown_field', 'platformSpecificData');
    if (V2 && !h['idempotency-key']) return err2(400, 'missing_required_field', 'Idempotency-Key');
    if (V2 && String(b.content).includes('duplicado')) return err2(409, 'duplicate_content', 'The same content was sent in the last 24 hours');
    if (V2 && String(b.content).includes('invalida-v2')) return json(400, { error: { code: 'validation_error', type: 'invalid_request_error', message: 'Invalid request', param: 'platforms', issues: [{ path: 'platforms.0.accountId', message: 'Required' }], requestId: 'r' } });
    if (!V2 && String(b.content).includes('duplicado')) return json(409, { error: 'A post with this content already exists', existingPostId: 'f'.repeat(24) });
    guarda('n1', b);
    const p = uno('n1', 'scheduled', CREADOS.get('n1'));
    return V2 ? json(201, p) : json(200, { post: p });   // la v2 lo da sin su marca ni sus opciones: hay que leerlo otra vez
  }
  if (m && m[1] && o.method === 'GET') return json(200, V2 ? uno(m[1], 'scheduled', CREADOS.get(m[1])) : { post: uno(m[1], 'scheduled', CREADOS.get(m[1])) });
  if (m && m[1] && (o.method === 'PATCH' || o.method === 'PUT')) {
    if (V2 !== (o.method === 'PATCH')) return json(405, { error: 'method' });
    const b = JSON.parse(o.body);
    if (V2 && JSON.stringify(b).includes('platformSpecificData')) return err2(400, 'unknown_field', 'platformSpecificData');
    guarda(m[1], b);
    if (V2 && String(b.content || '').includes('trabajo')) return json(202, { id: 'job_post_' + m[1], status: 'queued' });
    const p = uno(m[1], 'scheduled', CREADOS.get(m[1]));
    return json(200, V2 ? p : { post: p });
  }
  if (m && m[1] && o.method === 'DELETE') return json(200, V2 ? { id: m[1], deleted: true } : { message: 'deleted' });
  if (V2) return err2(404, 'not_found', 'no');
  if (u.pathname === '/api/v1/accounts/follower-stats') {
    if (process.env.SEG_FALLA) return json(504, { error: 'tiempo agotado ' + (o.headers || {}).authorization });
    // a daily series from 10 Sep (the day it was connected), with a gap on 31 Oct; another account's too
    const dias = [], d0 = Date.parse(process.env.SEG_DESDE || '2026-09-10');
    for (let t = d0; t <= Date.parse('2026-11-05'); t += 864e5) { const d = new Date(t).toISOString().slice(0, 10); if (d !== '2026-10-31') dias.push({ date: d, followers: 1000 + Math.round((t - d0) / 864e5) }); }
    const ids = String(q.accountIds || '').split(',');
    const l = dias.filter(x => (!q.fromDate || x.date >= q.fromDate) && (!q.toDate || x.date <= q.toDate));
    return json(200, { accounts: ids.map(id => ({ _id: id, platform: 'instagram', username: 'cuenta_de_prueba', currentFollowers: 1056 })), stats: Object.fromEntries(ids.map(id => [id, id === '${CUENTA}' ? l : [{ date: '2026-10-15', followers: 5 }]])), granularity: q.granularity || 'daily' });
  }
  if (u.pathname !== '/api/v1/analytics') return json(404, { error: 'no' });
  if (process.env.ERROR_FALSO) return json(401, { error: 'clave no válida: ' + (o.headers || {}).authorization });
  if (process.env.ERROR_LARGO) return { ok: false, status: 500, text: async () => 'x'.repeat(285) + ' ' + (o.headers || {}).authorization };   // not JSON: the key right where the message is cut
  const desde = Date.parse(q.fromDate + 'T00:00:00Z'), hasta = Date.parse(q.toDate + 'T23:59:59Z');
  const l = POSTS.filter(p => { const t = Date.parse(p.publishedAt); return t >= desde && t <= hasta; });
  const page = +q.page || 1, por = 2, pages = Math.max(1, Math.ceil(l.length / por));   // two per page: the command must go through them all
  return json(200, { posts: l.slice((page - 1) * por, page * por), pagination: { page, limit: por, total: l.length, pages }, accounts: [{ _id: '${CUENTA}', platform: 'instagram', username: 'cuenta_de_prueba' }, { _id: 'bbbbbbbbbbbbbbbbbbbbbbbb', platform: 'instagram', username: 'otra' }] });
};
`;
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'zernio-'));
let fallos = 0, pasan = 0;
const ok = (c, m) => { if (c) pasan++; else { fallos++; console.log(' ✗ ' + m); } };
function correr(args, extra = {}) {
  const log = join(dir, 'log-' + Math.random().toString(36).slice(2));
  const r = spawnSync(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(FALSO), join(RAIZ, 'tools/zernio.mjs'), ...args], { env: { ...process.env, ZERNIO_API_KEY: CLAVE, LOG_FALSO: log, ...extra }, encoding: 'utf8' });
  let pet = []; try { pet = readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)); } catch (e) { /* none */ }
  let js = null; try { js = JSON.parse(r.stdout); } catch (e) { /* */ }
  return { code: r.status, out: r.stdout + r.stderr, js, pet };
}

// ---- mesa-100 · lote 5 ---- la reserva (ZERNIO_VERSION=1) y la v2 (D-718), siempre dichas: el entorno de quien la pasa no cuenta
const v1 = (args, extra = {}) => correr(args, { ZERNIO_VERSION: '1', ...extra });
const v2 = (args, extra = {}) => correr(args, { ZERNIO_VERSION: '2', ...extra });

try {
  // IF-Z1, IF-Z2, IF-Z3: October of the made-up account (since D-718, through the reserve: v1)
  const r = v1(['resumen', CUENTA, '--from', '2026-10-01', '--to', '2026-10-31']);
  ok(r.code === 0 && r.js, 'IF-Z1: el comando falla: ' + r.out.slice(0, 300));
  const j = r.js || {};
  ok(JSON.stringify(j.cuenta) === JSON.stringify({ id: CUENTA, usuario: 'cuenta_de_prueba', plataforma: 'instagram' }), 'IF-Z1: la cuenta: ' + JSON.stringify(j.cuenta));
  ok(JSON.stringify(j.periodo) === JSON.stringify({ desde: '2026-10-01', hasta: '2026-10-31', zona: 'Europe/Madrid' }) && JSON.stringify(j.anterior) === JSON.stringify({ desde: '2026-09-01', hasta: '2026-09-30' }), 'IF-Z1: el periodo o el anterior');
  const fechas = (j.posts || []).map(p => p.fecha + ' ' + p.hora);
  ok(JSON.stringify(fechas) === JSON.stringify(['2026-10-01 00:30', '2026-10-10 13:30', '2026-10-20 10:00', '2026-10-25 10:00', '2026-10-26 13:00', '2026-10-27 13:00']), 'IF-Z2: días y horas de Madrid (dentro el 1 oct 00:30, fuera el 1 nov 00:30; el 25 oct ya en invierno): ' + JSON.stringify(fechas));
  ok((j.posts || []).length === 6, 'IF-Z3: sin historias, repetidas ni las de otra cuenta, por todas las páginas: ' + (j.posts || []).length);
  const p4 = (j.posts || [])[4] || {}, p5 = (j.posts || [])[5] || {}; ok(p4.alcance === 50 && p5.alcance === 60 && p5.enlace === 'https://www.instagram.com/p/AAA9/', 'IF-Z7: la cuenta como objeto {id}, o una publicación sin cuenta en sus plataformas, no cuentan (o no con la de Instagram): ' + JSON.stringify([p4, p5]));
  const p3 = (j.posts || [])[3] || {}; ok(p3.enlace === 'https://www.instagram.com/p/AAA7/' && p3.alcance === 100 && p3.fotos === 2, 'IF-Z7: una publicación en dos plataformas da su enlace y sus cifras de Instagram: ' + JSON.stringify(p3));
  const p0 = (j.posts || [])[0] || {}, p1 = (j.posts || [])[1] || {}, p2 = (j.posts || [])[2] || {};
  ok(p0.tipo === 'carousel' && p0.fotos === 3 && p0.alcance === 1000 && p0.interacciones === 60 && p0.guardados === 2 && p0.enlace === 'https://www.instagram.com/p/AAA1/', 'IF-Z1: la primera publicación: ' + JSON.stringify(p0));
  ok(p1.tipo === 'reel' && p1.fotos === 0 && p1.interacciones === 145, 'IF-Z1: el reel: ' + JSON.stringify(p1));
  ok(p2.fotos === 1 && p2.interacciones === 31, 'IF-Z1: una foto suelta (un comentario null cuenta 0): ' + JSON.stringify(p2));
  const c = j.cifras || {};
  ok(JSON.stringify(c) === JSON.stringify({ alcance: { valor: 4410, anterior: 800 }, interacciones: { valor: 241, anterior: 46 }, guardados: { valor: 18, anterior: 3 }, publicaciones: { valor: 6, anterior: 1 } }), 'IF-Z1: las cifras (el fallido de septiembre y la de otra cuenta no cuentan): ' + JSON.stringify(c));
  ok(Object.keys(j).join() === 'cuenta,periodo,anterior,cifras,seguidores,posts,nota', 'IF-Z1: las claves de la salida (XG1: más «seguidores», tras las cifras): ' + Object.keys(j).join());
  // IF-Z4: only /v1/analytics, per-post, a day more on each side, Madrid days filtered here
  const pa = r.pet.filter(x => x.path === '/api/v1/analytics'), ps = r.pet.filter(x => x.path === '/api/v1/accounts/follower-stats');
  ok(pa.length >= 3 && pa.every(x => x.q.source === 'all' && x.q.accountId === CUENTA) && pa.length + ps.length === r.pet.length, 'IF-Z4: pide algo que no es /v1/analytics?source=all ni los seguidores: ' + JSON.stringify(r.pet.map(x => x.path)));
  ok(ps.length === 1 && ps[0].q.accountIds === CUENTA && ps[0].q.granularity === 'daily' && ps[0].q.fromDate === '2026-09-01' && ps[0].q.toDate === '2026-10-31', 'XG1: los seguidores, una sola petición de esa cuenta, por días, del mes de antes al final del periodo: ' + JSON.stringify(ps.map(x => x.q)));
  ok(r.pet.some(x => x.q.fromDate === '2026-09-30' && x.q.toDate === '2026-11-01') && r.pet.some(x => x.q.fromDate === '2026-08-31' && x.q.toDate === '2026-10-01'), 'IF-Z4: no pide un día más a cada lado: ' + JSON.stringify(r.pet.map(x => x.q.fromDate + '..' + x.q.toDate)));
  ok(r.pet.some(x => x.q.page === '2'), 'IF-Z3: no pasa a la página 2');
  // XG1: followers (D-430) — the period's last day with a figure (30 Oct: 31 Oct has a gap) and the month before's last one
  ok(JSON.stringify(j.seguidores) === JSON.stringify({ valor: 1050, anterior: 1020, dia: '2026-10-30', diaAnterior: '2026-09-30' }), 'XG1: los seguidores (el último día con cifra de octubre, el 30, y el de septiembre): ' + JSON.stringify(j.seguidores));
  ok(JSON.stringify(j.cifras) === JSON.stringify({ alcance: { valor: 4410, anterior: 800 }, interacciones: { valor: 241, anterior: 46 }, guardados: { valor: 18, anterior: 3 }, publicaciones: { valor: 6, anterior: 1 } }), 'XG1: las cifras de siempre no cambian: ' + JSON.stringify(j.cifras));
  // connected in the middle of the period: no figure of the month before → anterior null (never the first day of the period)
  const r2 = v1(['resumen', CUENTA, '--from', '2026-10-01', '--to', '2026-10-31'], { SEG_DESDE: '2026-10-12' });
  ok(r2.code === 0 && r2.js && JSON.stringify(r2.js.seguidores) === JSON.stringify({ valor: 1018, anterior: null, dia: '2026-10-30', diaAnterior: null }), 'XG1: conectada a mitad de mes, sin el de antes (null, no el primer día): ' + JSON.stringify(r2.js && r2.js.seguidores));
  // connected after the period: nothing → both null
  const r3 = v1(['resumen', CUENTA, '--from', '2026-09-01', '--to', '2026-09-30'], { SEG_DESDE: '2026-10-12' });
  ok(r3.code === 0 && r3.js && JSON.stringify(r3.js.seguidores) === JSON.stringify({ valor: null, anterior: null, dia: null, diaAnterior: null }), 'XG1: sin cifras en el periodo, los dos null: ' + JSON.stringify(r3.js && r3.js.seguidores));
  // a failed reading is not «no followers»: it says so, and the rest of the summary is still there; the key never goes out
  const r4 = v1(['resumen', CUENTA, '--from', '2026-10-01', '--to', '2026-10-31'], { SEG_FALLA: '1' });
  ok(r4.code === 0 && r4.js && r4.js.seguidores && r4.js.seguidores.valor === null && /no se pudieron leer los seguidores/.test(r4.js.seguidores.error || '') && /Zernio 504/.test(r4.js.seguidores.error || '') && (r4.js.posts || []).length === 6, 'XG1: un fallo de los seguidores: lo dice y no tapa el resto: ' + JSON.stringify(r4.js && r4.js.seguidores));
  ok(!r4.out.includes(CLAVE) && !r2.out.includes(CLAVE), 'XG1: la clave sale en la salida');
  // IF-Z5: the key never goes out, not even when Zernio repeats it in an error
  ok(!r.out.includes(CLAVE), 'IF-Z5: la clave sale en la salida');
  const e = v1(['resumen', CUENTA, '--from', '2026-10-01', '--to', '2026-10-31'], { ERROR_FALSO: '1' });
  ok(e.code === 1 && e.js && /Zernio 401/.test(e.js.error) && !e.out.includes(CLAVE) && e.out.includes('[clave]'), 'IF-Z5: un error de Zernio que repite la clave la enseña: ' + e.out.slice(0, 200).replaceAll(CLAVE, '***'));
  const e2 = v1(['resumen', CUENTA, '--from', '2026-10-01', '--to', '2026-10-31'], { ERROR_LARGO: '1' });
  ok(e2.code === 1 && e2.js && /Zernio 500/.test(e2.js.error) && !e2.out.includes(CLAVE.slice(0, 8)), 'IF-Z5: un error que no es JSON enseña un trozo de la clave: ' + e2.out.slice(0, 120).replaceAll(CLAVE.slice(0, 8), '***'));
  // IF-Z6: usage errors, before asking anything
  const USO = [[['resumen'], /accountId/], [['resumen', CUENTA, '--from', '2026-10-01'], /--to/], [['resumen', CUENTA, '--from', '2026-02-30', '--to', '2026-03-01'], /no es un día que exista/], [['resumen', CUENTA, '--from', '2026-10-31', '--to', '2026-10-01'], /antes que --to/], [['resumen', CUENTA, '--from', '2026-01-01', '--to', '2026-06-30'], /93 días/], [['resumen', 'bbbbbbbbbbbbbbbbbbbbbbbc', '--from', '2026-10-01', '--to', '2026-10-31'], /no está conectada/]];
  for (const [args, re] of USO) {
    const x = v1(args);
    ok(x.code === 1 && x.js && re.test(x.js.error), `IF-Z6: ${args.slice(1).join(' ')} no da ${re}: ${x.out.slice(0, 200)}`);
  }

  // ---- mesa-100 · lote 5 ---- la v2 (D-718)
  // JM9: el mismo resumen, con los mismos datos, por la v2: la misma salida que por la v1
  const w = v2(['resumen', CUENTA, '--from', '2026-10-01', '--to', '2026-10-31']);
  ok(w.code === 0 && w.js && JSON.stringify(w.js) === JSON.stringify(r.js), 'JM9: el resumen por la v2 no es el de la v1: ' + w.out.slice(0, 400));
  for (const [nombre, a, b] of [['conectada a mitad de mes', r2, v2(['resumen', CUENTA, '--from', '2026-10-01', '--to', '2026-10-31'], { SEG_DESDE: '2026-10-12' })],
    ['sin cifras en el periodo', r3, v2(['resumen', CUENTA, '--from', '2026-09-01', '--to', '2026-09-30'], { SEG_DESDE: '2026-10-12' })]])
    ok(b.code === 0 && b.js && JSON.stringify(b.js) === JSON.stringify(a.js), `JM9: ${nombre}, por la v2 no da lo de la v1: ` + b.out.slice(0, 300));
  const w4 = v2(['resumen', CUENTA, '--from', '2026-10-01', '--to', '2026-10-31'], { SEG_FALLA: '1' });
  const sinError = j => j && JSON.stringify({ ...j, seguidores: { ...j.seguidores, error: null } });
  ok(w4.code === 0 && w4.js && sinError(w4.js) === sinError(r4.js) && /^no se pudieron leer los seguidores: Zernio 504: /.test(w4.js.seguidores.error || '') && !w4.out.includes(CLAVE),
    'JM9: un fallo de los seguidores por la v2: lo dice como la v1 y no tapa lo demás: ' + w4.out.slice(0, 300).replaceAll(CLAVE, '***'));
  // JM10: lo que pide a la v2: solo la v2, sin source ni page, un día más a cada lado y por cursor
  const mp = w.pet.filter(x => x.path === '/v2/metrics/posts'), ma = w.pet.filter(x => x.path === '/v2/metrics/accounts'), ac = w.pet.filter(x => x.path === '/v2/accounts');
  ok(w.pet.every(x => x.redirect === 'manual') && r.pet.every(x => x.redirect === null), 'JM10: por la v2, sin seguir redirecciones (la clave nunca va a otra dirección); por la reserva, como antes: ' + JSON.stringify(w.pet.map(x => x.redirect)));
  ok(w.pet.length > 0 && mp.length + ma.length + ac.length === w.pet.length && w.pet.every(x => x.method === 'GET'), 'JM10: pide algo que no es de la v2 o no solo lee: ' + JSON.stringify(w.pet.map(x => x.method + ' ' + x.path)));
  ok(mp.length >= 4 && mp.every(x => x.q.accountId === CUENTA && x.q.include === 'post' && !x.q.source && !x.q.page) && mp.some(x => x.q.cursor)
    && mp.some(x => x.q.fromDate === '2026-09-30' && x.q.toDate === '2026-11-01') && mp.some(x => x.q.fromDate === '2026-08-31' && x.q.toDate === '2026-10-01'),
    'JM10: las publicaciones, de /v2/metrics/posts con include=post, un día más a cada lado y por cursor: ' + JSON.stringify(mp.map(x => x.q)));
  ok(ma.length === 2 && ma.every(x => x.q.accountId === CUENTA && x.q.metrics === 'followers' && x.q.granularity === 'day' && x.q.fromDate === '2026-09-01' && x.q.toDate === '2026-10-31') && ma.some(x => x.q.cursor),
    'JM10: los seguidores, de /v2/metrics/accounts por días, del mes de antes al final del periodo, por cursor: ' + JSON.stringify(ma.map(x => x.q)));
  ok(ac.length === 2 && ac.some(x => x.q.cursor), 'JM10: la cuenta, de /v2/accounts (todas sus páginas): ' + JSON.stringify(ac.map(x => x.q)));
  // JM11: la clave nunca sale por la v2
  ok(!w.out.includes(CLAVE) && !w4.out.includes(CLAVE), 'JM11: la clave sale en la salida');
  const we = v2(['resumen', CUENTA, '--from', '2026-10-01', '--to', '2026-10-31'], { ERROR_FALSO: '1' });
  ok(we.code === 1 && we.js && /^Zernio 401: clave no válida: Bearer \[clave\] \(unauthorized\)$/.test(we.js.error) && we.js.http === 401 && !we.out.includes(CLAVE),
    'JM11: un error de la v2 (un objeto) que repite la clave: su mensaje y su código, tapada: ' + we.out.slice(0, 200).replaceAll(CLAVE, '***'));
  const we2 = v2(['resumen', CUENTA, '--from', '2026-10-01', '--to', '2026-10-31'], { ERROR_LARGO: '1' });
  ok(we2.code === 1 && we2.js && /Zernio 500/.test(we2.js.error) && !we2.out.includes(CLAVE.slice(0, 8)), 'JM11: un error que no es JSON enseña un trozo de la clave: ' + we2.out.slice(0, 120).replaceAll(CLAVE.slice(0, 8), '***'));
  // JM12: los errores de uso, los mismos por la v2 (y sin pedir nada los que no necesitan a Zernio)
  for (const [args, re] of USO) {
    const x = v2(args);
    ok(x.code === 1 && x.js && re.test(x.js.error) && (/conectada/.test(String(re)) || x.pet.length === 0), `JM12: ${args.slice(1).join(' ')} por la v2 no da ${re}: ${x.out.slice(0, 200)}`);
  }
  // JM13: las demás órdenes, por la v2 la misma salida que por la v1
  const iguales = (args, txt) => {
    const a = v1(args), b = v2(args);
    ok(a.code === 0 && b.code === 0 && a.js && JSON.stringify(a.js) === JSON.stringify(b.js), `JM13: ${txt}: por la v2 no da lo de la v1: ${b.out.slice(0, 300)} · v1: ${a.out.slice(0, 300)}`);
    return b;
  };
  let x = iguales(['accounts'], 'accounts');
  ok(x.pet.length === 2 && x.pet.every(y => y.path === '/v2/accounts') && x.pet[1].q.cursor && !/token-falso/.test(x.out), 'JM13: accounts por /v2/accounts, todas sus páginas, sin sus tokens: ' + JSON.stringify(x.pet.map(y => y.q)));
  x = iguales(['posts'], 'posts sin filtros');
  ok(x.js && x.js.length === 3 && x.pet.length === 3 && x.pet.every(y => y.path === '/v2/posts' && y.q.include === 'metadata,platformOptions' && y.q.limit === '100' && !y.q.page) && x.pet[2].q.cursor,
    'JM13: posts por /v2/posts, con su marca y sus opciones, por cursor: ' + JSON.stringify(x.pet.map(y => y.q)));
  x = iguales(['posts', '--account', CUENTA, '--status', 'scheduled', '--from', '2026-11-01', '--to', '2026-12-31'], 'posts con la cuenta, el estado y dos meses');
  ok(x.js && x.js.length === 1 && x.js[0].id === 'x1' && x.pet.every(y => !y.q.status && y.q.accountId === CUENTA && y.q.fromDate === '2026-11-01T00:00:00Z' && y.q.toDate === '2026-12-31T23:59:59Z'),
    'JM13: el estado con la cuenta lo filtra la orden (la v2 no lo deja con más de 31 días); los días, con su hora: ' + JSON.stringify(x.pet.map(y => y.q)));
  x = iguales(['posts', '--status', 'failed'], 'posts con el estado y sin la cuenta');
  ok(x.js && x.js.length === 1 && x.pet.every(y => y.q.status === 'failed'), 'JM13: el estado sin la cuenta se lo pide a Zernio: ' + JSON.stringify(x.pet.map(y => y.q)));
  x = iguales(['posts', '--platform', 'instagram'], 'posts con la plataforma y sin la cuenta');
  ok(x.js && x.js.length === 3 && x.pet.every(y => !y.q.platform), 'JM13: la plataforma sin la cuenta la filtra la orden (la v2 la pide con la cuenta): ' + JSON.stringify(x.pet.map(y => y.q)));
  x = iguales(['post', 'x9'], 'post');
  ok(x.pet.length === 1 && x.pet[0].path === '/v2/posts/x9' && x.pet[0].q.include === 'metadata,platformOptions' && x.js.platforms[0].locationId === '111' && x.js.metadata.mesaSlot === 's-x9', 'JM13: post por /v2/posts/<id> con su marca y sus opciones: ' + x.out.slice(0, 300));
  const { writeFileSync } = await import('node:fs');
  const nuevo = { content: 'hola desde la prueba', scheduledFor: new Date(Date.now() + 3600e3).toISOString(), timezone: 'Europe/Madrid', mediaItems: [{ type: 'image', url: 'https://falso.invalid/a.jpg' }],
    platforms: [{ platform: 'instagram', accountId: CUENTA, platformSpecificData: { locationId: '111' } }], metadata: { mesaSlot: 's-n1' } };
  writeFileSync(join(dir, 'nuevo.json'), JSON.stringify(nuevo));
  x = iguales(['schedule', join(dir, 'nuevo.json')], 'schedule');
  const sp = x.pet.find(y => y.method === 'POST') || {}, idem = (await import('node:crypto')).createHash('sha256').update(JSON.stringify(nuevo)).digest('hex');
  ok(sp.path === '/v2/posts' && sp.idem === idem && JSON.stringify(sp.body) === JSON.stringify({ ...nuevo, platforms: [{ platform: 'instagram', accountId: CUENTA, platformOptions: { locationId: '111' } }] }),
    'JM13: schedule por POST /v2/posts, con platformOptions y la clave de idempotencia de siempre: ' + JSON.stringify(sp));
  ok(x.pet.length === 2 && x.pet[1].method === 'GET' && x.pet[1].path === '/v2/posts/n1' && x.js.content === nuevo.content, 'JM13: y como la v2 lo da sin su marca, lo vuelve a leer con ella: ' + JSON.stringify(x.pet.map(y => y.method + ' ' + y.path)));
  writeFileSync(join(dir, 'cambio.json'), JSON.stringify({ content: 'cambiado', platforms: [{ platform: 'instagram', accountId: CUENTA, platformSpecificData: { locationId: '222' } }] }));
  x = iguales(['update', 'x5', join(dir, 'cambio.json')], 'update');
  ok(x.pet[0] && x.pet[0].method === 'PATCH' && x.pet[0].path === '/v2/posts/x5' && x.pet[0].body.platforms[0].platformOptions.locationId === '222' && !('platformSpecificData' in x.pet[0].body.platforms[0]) && x.js.content === 'cambiado',
    'JM13: update por PATCH /v2/posts/<id>, con platformOptions: ' + JSON.stringify(x.pet.map(y => y.method + ' ' + y.path)));
  writeFileSync(join(dir, 'trabajo.json'), JSON.stringify({ content: 'trabajo de prueba' }));
  x = iguales(['update', 'x6', join(dir, 'trabajo.json')], 'update que la v2 contesta con un trabajo (202)');
  ok(x.pet.length === 2 && x.pet[1].path === '/v2/posts/x6' && x.js.id === 'x6' && x.js.content === 'trabajo de prueba', 'JM13: un trabajo (202): lee el post que nombra: ' + JSON.stringify(x.pet.map(y => y.method + ' ' + y.path)));
  x = iguales(['delete', 'x7'], 'delete');
  ok(x.pet.length === 1 && x.pet[0].method === 'DELETE' && x.pet[0].path === '/v2/posts/x7', 'JM13: delete por DELETE /v2/posts/<id>: ' + JSON.stringify(x.pet));
  x = v2(['presign', '1']);
  ok(x.code === 0 && x.pet.length === 1 && x.pet[0].path === '/api/v1/media/presign' && x.js[0].publicUrl === 'https://falso.invalid/a.jpg', 'JM13: presign sigue por la v1, también sin la reserva (D-719): ' + JSON.stringify(x.pet.map(y => y.path)));
  writeFileSync(join(dir, 'duplicado.json'), JSON.stringify({ ...nuevo, content: 'duplicado' }));
  x = v2(['schedule', join(dir, 'duplicado.json')]);
  ok(x.code === 1 && x.js && /^Zernio 409: .*\(duplicate_content\)$/.test(x.js.error) && x.js.http === 409, 'JM13: un 409 de la v2: su mensaje y su código (la v2 no da existingPostId): ' + x.out.slice(0, 200));
  writeFileSync(join(dir, 'invalida.json'), JSON.stringify({ ...nuevo, content: 'invalida-v2' }));
  x = v2(['schedule', join(dir, 'invalida.json')]);
  ok(x.code === 1 && x.js && x.js.http === 400 && JSON.stringify(x.js.details) === JSON.stringify({ param: 'platforms', issues: [{ path: 'platforms.0.accountId', message: 'Required' }] }),
    'JM13: un 400 de validación de la v2 (param e issues, sin details): llegan como details: ' + x.out.slice(0, 300));
  for (const args of [['posts'], ['resumen', CUENTA, '--from', '2026-10-01', '--to', '2026-10-31'], ['accounts']]) {
    x = v2(args, { SIN_DATA: '1' });
    ok(x.code === 1 && x.js && /no dio la lista/.test(x.js.error), `JM13: ${args[0]} con una respuesta de la v2 sin su lista: un error, no «ninguno»: ` + x.out.slice(0, 200));
  }
  x = v1(['schedule', join(dir, 'duplicado.json')]);
  ok(x.code === 1 && x.js && x.js.existingPostId === 'f'.repeat(24) && x.pet[0].path === '/api/v1/posts', 'JM13: y por la reserva, el de la v1 con su existingPostId: ' + x.out.slice(0, 200));
} finally { rmSync(dir, { recursive: true, force: true }); }
console.log(`zernio resumen: ${pasan} pasan, ${fallos} fallan`);
process.exit(fallos ? 1 : 0);
