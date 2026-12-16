#!/usr/bin/env node
// Zernio from this Mac: the only place that holds the API key (read from ZERNIO_API_KEY or the repo's .env,
// which is gitignored). The mesa never sees the key: Claude asks here for presigned upload URLs, the mesa PUTs the
// cropped photos to them (MESA.startZernio) and Claude creates the post here with the publicUrls.
// Node 18 or later, no dependencies. Every command prints JSON; on failure it prints {error, ...} and exits 1.
//
//   node tools/zernio.mjs accounts                 connected social accounts (id, platform, username)
//   node tools/zernio.mjs presign <n>              n upload URLs for JPEG photos (valid 1 h): [{uploadUrl, publicUrl}]
//   node tools/zernio.mjs schedule <post.json|->   creates a scheduled post (refuses past times and publishNow)
//   node tools/zernio.mjs posts [--account ID] [--status S] [--platform P] [--from YYYY-MM-DD] [--to YYYY-MM-DD]
//   node tools/zernio.mjs post <id>
//   node tools/zernio.mjs update <id> <patch.json|->
//   node tools/zernio.mjs delete <id>              only a post not yet published
//   node tools/zernio.mjs resumen <accountId> --from YYYY-MM-DD --to YYYY-MM-DD
//                                                  read only: each feed post of those days (Madrid) with its reach,
//                                                  interactions and saves, and the sums of the period and of the month
//                                                  before it (D-239); and the account's followers on the period's last day
//                                                  with a figure and on the month before's (D-430)
//
// Since lot 5 of «Mesa 10.0» (D-718) every command but presign talks to Zernio's API v2 (https://api.zernio.com/v2), with the
// same commands and the same output: what v2 answers differently is adapted here (slim, toV2, postsV2, feedV2). v1 stays as a
// reserve: with ZERNIO_VERSION=1 (in the environment or in .env) everything goes back to v1, as before. presign (the old path,
// MESA.startZernio) always uses v1: a v2 upload needs a third step that path doesn't take (D-719).

import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const API = 'https://zernio.com/api/v1';
const API2 = 'https://api.zernio.com/v2';   // D-718
const MIN_AHEAD_MS = 10 * 60 * 1000;   // a scheduledFor in the past is published at once by Zernio: keep a margin

function fromEnv(name) {
  if (process.env[name]) return process.env[name].trim();
  try {
    const env = readFileSync(new URL('../.env', import.meta.url), 'utf8');
    const m = env.match(new RegExp(`^\\s*${name}\\s*=\\s*["']?([^"'\\s]+)["']?\\s*$`, 'm'));
    if (m) return m[1];
  } catch (e) { /* no .env */ }
  return null;
}
const loadKey = () => fromEnv('ZERNIO_API_KEY');
const V1 = fromEnv('ZERNIO_VERSION') === '1';   // the reserve (D-718): everything through v1, as before
const INCLUDE = 'metadata,platformOptions';   // without it, a v2 post brings neither the mesa's mark nor its options

class Fail extends Error { constructor(msg, extra) { super(msg); this.extra = extra; } }

async function call(method, path, { body, query, headers, v2 } = {}) {
  const key = loadKey();
  if (!key) throw new Fail('falta ZERNIO_API_KEY (en el entorno o en .env, junto a este repo)');
  const qs = query ? '?' + new URLSearchParams(Object.entries(query).filter(([, v]) => v != null && v !== '')) : '';
  const r = await fetch((v2 ? API2 : API) + path + qs, {
    method,
    headers: { authorization: 'Bearer ' + key, ...(body ? { 'content-type': 'application/json' } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(60000),
    ...(v2 ? { redirect: 'manual' } : {})   // v2: a redirect is not followed (the key never goes to another address), as the server function
  });
  const text = (await r.text()).split(key).join('[clave]');   // the key never goes out, not even cut by the slice below (D-239)
  let js = null; try { js = text ? JSON.parse(text) : {}; } catch (e) { /* not json */ }
  // v2 errors are an object, {error: {code, message, details, …}} (D-718): its message and its code
  const e2 = js && js.error && typeof js.error === 'object' ? js.error : null;
  // its details: `details` or, when it has none (its validation 400s), `param` and `issues` (checked on the real API)
  const d2 = e2 && (e2.details != null ? e2.details : e2.issues !== undefined || e2.param != null ? { ...(e2.param != null ? { param: e2.param } : {}), ...(e2.issues !== undefined ? { issues: e2.issues } : {}) } : undefined);
  if (!r.ok && e2) throw new Fail(`Zernio ${r.status}: ${e2.message || text.slice(0, 300)}${e2.code ? ` (${e2.code})` : ''}`, { http: r.status, ...(d2 !== undefined ? { details: d2 } : {}) });
  if (!r.ok) throw new Fail(`Zernio ${r.status}: ${(js && (js.error || js.message)) || text.slice(0, 300)}`, { http: r.status, ...(js && js.details ? { details: js.details } : {}), ...(js && js.existingPostId ? { existingPostId: js.existingPostId } : {}) });
  return js;
}

function readJson(arg) {
  if (!arg) throw new Fail('falta el JSON del post (un archivo, o «-» para leerlo de la entrada)');
  const raw = arg === '-' ? readFileSync(0, 'utf8') : readFileSync(arg, 'utf8');
  try { return JSON.parse(raw); } catch (e) { throw new Fail('el JSON del post no es válido: ' + e.message); }
}

// The guard that matters: nothing goes out now by accident.
function checkTiming(b, isNew) {
  if (b.publishNow) throw new Fail('publishNow no está permitido: este script solo programa');
  if (b.isDraft) return;
  const times = [b.scheduledFor, ...(b.platforms || []).map(p => p && p.scheduledFor)].filter(Boolean);
  if (isNew && !b.scheduledFor) throw new Fail('falta scheduledFor (sin él Zernio lo guarda como borrador; para eso, isDraft: true)');
  for (const t of times) {
    if (!/(Z|[+-]\d\d:\d\d)$/.test(t)) throw new Fail(`scheduledFor «${t}» tiene que llevar Z o la diferencia horaria (p. ej. 2026-11-03T17:00:00Z)`);
    const ms = Date.parse(t);
    if (!Number.isFinite(ms)) throw new Fail(`scheduledFor «${t}» no es una fecha válida`);
    if (ms < Date.now() + MIN_AHEAD_MS) throw new Fail(`scheduledFor «${t}» es pasado o falta menos de ${MIN_AHEAD_MS / 60000} min: Zernio lo publicaría ya`);
  }
  if (isNew && !(b.platforms || []).length) throw new Fail('falta platforms: [{platform, accountId}]');
}

const errorOf = e => (typeof e === 'string' && e ? e : e && typeof e === 'object' && typeof e.message === 'string' && e.message ? e.message : '');
const slim = p => p && ({
  id: p._id ?? p.id, status: p.status, scheduledFor: p.scheduledFor, timezone: p.timezone,   // v2: id (D-718)
  content: p.content, media: (p.mediaItems || []).map(m => m.url),
  platforms: (p.platforms || []).map(x => {
    const d = x.platformOptions || x.platformSpecificData || {};   // v2: platformOptions (D-718)
    return {
      platform: x.platform, accountId: x.accountId && (x.accountId._id || x.accountId), status: x.status,
      ...(d.locationId ? { locationId: d.locationId } : {}),   // the place sent (D-124)
      ...(Array.isArray(d.userTags) && d.userTags.length ? { userTags: d.userTags.map(t => (t && typeof t === 'object' ? `${t.username}${t.mediaIndex ? ' #' + t.mediaIndex : ''}` : String(t))) } : {}),   // the people tagged; #n = slide n+1 (D-130)
      ...(Array.isArray(d.collaborators) && d.collaborators.length ? { collaborators: d.collaborators } : {}),   // the collaborators invited (D-130)
      ...(x.platformPostUrl ? { url: x.platformPostUrl } : {}), ...(x.errorMessage ? { error: x.errorMessage } : {}),
      ...(!x.errorMessage && errorOf(x.error) ? { error: errorOf(x.error) } : {})   // v2: error, a text or {message}
    };
  }),
  ...(p.metadata && Object.keys(p.metadata).length ? { metadata: p.metadata } : {})
});

// ---- v2 (D-718) ----
// A post or a patch as v2 wants it: platformSpecificData is called platformOptions (v2 refuses the old name); the rest, the same.
const toV2 = b => !Array.isArray(b.platforms) ? b : { ...b, platforms: b.platforms.map(p => {
  if (!p || typeof p !== 'object' || !('platformSpecificData' in p)) return p;
  const { platformSpecificData, ...rest } = p;
  return { ...rest, platformOptions: platformSpecificData };
}) };
const readV2 = id => call('GET', '/posts/' + encodeURIComponent(id), { v2: true, query: { include: INCLUDE } });
// A 202 answer is a job (it's due now, which the timing guard doesn't allow): read the post it names. A post that comes back
// without its mark (v2 may not include it when it creates or changes one) is read again with it, to give what v1 gave; if that
// reading fails, the post is done already: what Zernio gave is returned.
async function postOfV2(r) {
  if (r && typeof r.id === 'string' && /^job_post_[A-Za-z0-9_-]{1,64}$/.test(r.id)) return await readV2(r.id.slice(9));
  if (r && typeof r.id === 'string' && !(r.metadata && typeof r.metadata === 'object')) { try { return await readV2(r.id); } catch (e) { return r; } }
  return r;
}
// Every page of a v2 list, by cursor (a cursor seen before ends it: never a loop).
async function allV2(path, query) {
  const all = [], seen = new Set();
  for (let cursor = ''; ;) {
    const r = await call('GET', path, { v2: true, query: { ...query, ...(cursor ? { cursor } : {}) } });
    if (!Array.isArray(r.data)) throw new Fail(`Zernio no dio la lista (${path})`);   // not «none»: it would hide what is there
    all.push(...r.data);
    const pg = r.pagination || {};
    cursor = pg.hasMore === true && typeof pg.nextCursor === 'string' ? pg.nextCursor : '';
    if (!cursor || seen.has(cursor)) break;
    seen.add(cursor);
  }
  return all;
}
// posts with the same flags as v1: v2 wants dates with a time, refuses status with the account unless the window is 31 days or
// less, and platform without the account: what Zernio can't filter is filtered here, on what it gives.
async function postsV2(f) {
  const q = { limit: 100, include: INCLUDE, accountId: f.account }, here = [];
  if (f.status) { if (f.account) here.push(p => p.status === f.status); else q.status = f.status; }
  if (f.platform) { if (f.account) q.platform = f.platform; else here.push(p => (p.platforms || []).some(x => x && x.platform === f.platform)); }
  if (f.from) q.fromDate = f.from + 'T00:00:00Z';   // the whole UTC day, as v1 (checked on the real account: the same counts)
  if (f.to) q.toDate = f.to + 'T23:59:59Z';
  return (await allV2('/posts', q)).filter(p => p && here.every(x => x(p)));
}

// ---- resumen (D-239): the per-post metrics of /v1/analytics and, since D-430, the account's followers from
// /v1/accounts/follower-stats; nothing else (no demographics, best time or account insights). Days are Madrid's; Zernio filters by UTC days, so it asks one day more on each side and keeps
// the Madrid days asked. Stories are left out. Reach = the sum of each feed post's reach (not unique reach);
// interactions = likes + comments + shares + saves, as Zernio gives them.
const DIA = /^\d{4}-\d{2}-\d{2}$/;
const madrid = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const enMadrid = iso => { const s = madrid.format(new Date(iso)); return { fecha: s.slice(0, 10), hora: s.slice(11, 16) }; };
const masDias = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
function diaValido(d, nombre) {
  if (!DIA.test(d || '')) throw new Fail(`resumen: falta --${nombre} AAAA-MM-DD (días de Madrid)`);
  if (masDias(d, 0) !== d) throw new Fail(`resumen: --${nombre} «${d}» no es un día que exista`);
  return d;
}
const num = v => (Number.isFinite(+v) && v !== null ? +v : 0);
async function feedDe(accountId, desde, hasta) {
  const all = [], vistos = new Set();
  let cuenta = null;
  for (let page = 1; ; page++) {
    const r = await call('GET', '/analytics', { query: { accountId, source: 'all', fromDate: masDias(desde, -1), toDate: masDias(hasta, 1), page, limit: 100 } });
    if (!cuenta) cuenta = (r.accounts || []).find(a => (a._id || a.id) === accountId) || null;
    for (const p of r.posts || []) {
      const ps = p.platforms || [], idDe = x => { const a = x && x.accountId; return a && typeof a === 'object' ? a._id || a.id || null : a || null; };
      let pl = ps.find(x => idDe(x) === accountId);
      if (!pl) {
        if (ps.some(idDe)) continue;   // its platforms are another account's: it doesn't count
        pl = ps.find(x => cuenta && x.platform === cuenta.platform) || ps[0] || {};   // no account named anywhere: the asked account's (Zernio filtered by it)
      }
      const url = pl.platformPostUrl || p.platformPostUrl || '';
      if (p.mediaProductType === 'STORY' || /\/stories\//.test(url)) continue;   // stories don't count
      if (p.status && p.status !== 'published') continue;
      const when = p.publishedAt || p.scheduledFor;
      if (!when) continue;
      const { fecha, hora } = enMadrid(when);
      if (fecha < desde || fecha > hasta) continue;
      const key = pl.platformPostId || url || p._id;
      if (vistos.has(key)) continue;   // one post once, however Zernio lists it
      vistos.add(key);
      const a = pl.analytics || p.analytics || {};
      const reel = p.mediaProductType === 'REELS' || p.mediaType === 'video';
      all.push({
        fecha, hora, tipo: reel ? 'reel' : (p.mediaType || 'carousel'),   // Zernio gives every photo as «carousel»
        fotos: reel ? 0 : (p.mediaItems || []).length || 1,
        alcance: num(a.reach), interacciones: num(a.likes) + num(a.comments) + num(a.shares) + num(a.saves), guardados: num(a.saves),
        enlace: url || null
      });
    }
    if (!r.pagination || page >= (r.pagination.pages || 1)) break;
  }
  all.sort((x, y) => (x.fecha + x.hora).localeCompare(y.fecha + y.hora));
  return { posts: all, cuenta };
}
// The same from v2 (D-718): /v2/metrics/posts with include=post, one row per published post (every origin by default, as v1's
// source=all: the same count on the real account), its metrics in `metrics` and its type in `post`. The account comes from
// /v2/accounts (resumen asks once).
async function feedV2(accountId, desde, hasta) {
  const all = [], vistos = new Set();
  const rows = await allV2('/metrics/posts', { accountId, fromDate: masDias(desde, -1), toDate: masDias(hasta, 1), include: 'post', limit: 100 });
  for (const x of rows) {
    if (!x || (x.accountId && x.accountId !== accountId)) continue;   // another account's: it doesn't count
    const p = x.post || {}, url = x.platformPostUrl || '';
    if (p.mediaProductType === 'STORY' || /\/stories\//.test(url)) continue;   // stories don't count
    if (!x.publishedAt) continue;
    const { fecha, hora } = enMadrid(x.publishedAt);
    if (fecha < desde || fecha > hasta) continue;
    const key = x.platformPostId || url || x.postId;
    if (vistos.has(key)) continue;   // one post once, however Zernio lists it
    vistos.add(key);
    const a = x.metrics || {};
    const reel = p.mediaProductType === 'REELS' || p.mediaType === 'video';
    all.push({
      fecha, hora, tipo: reel ? 'reel' : (p.mediaType || 'carousel'),
      fotos: reel ? 0 : (p.mediaItems || []).length || 1,
      alcance: num(a.reach), interacciones: num(a.likes) + num(a.comments) + num(a.shares) + num(a.saves), guardados: num(a.saves),
      enlace: url || null
    });
  }
  all.sort((x, y) => (x.fecha + x.hora).localeCompare(y.fecha + y.hora));
  return { posts: all, cuenta: null };
}
// Followers (D-430): Zernio keeps one figure a day since the account was connected (it can't rebuild the days before).
// valor = the last day with a figure inside the period, anterior = the last one of the month before; without a figure,
// null (an account connected in the middle of the period has no «anterior»: never its first day, which would give a
// rise that isn't one). A failed reading says so and doesn't hide the rest of the summary (lesson 94: it isn't «none»).
async function seguidoresDe(accountId, desde, hasta, antDesde, antHasta) {
  try {
    // v2 (D-718): /v2/metrics/accounts, one row a day with its figure in metrics.followers
    const dias = V1 ? ((await call('GET', '/accounts/follower-stats', { query: { accountIds: accountId, fromDate: antDesde, toDate: hasta, granularity: 'daily' } })).stats || {})[accountId] || []
      : (await allV2('/metrics/accounts', { accountId, metrics: 'followers', granularity: 'day', fromDate: antDesde, toDate: hasta }))
        .filter(x => x && (!x.accountId || x.accountId === accountId)).map(x => ({ date: x.date, followers: x.metrics && x.metrics.followers }));
    const l = dias.map(x => ({ dia: String(x && x.date || '').slice(0, 10), n: x && x.followers }))
      .filter(x => DIA.test(x.dia) && Number.isInteger(x.n) && x.n >= 0).sort((a, b) => a.dia.localeCompare(b.dia));
    const ultimo = (d, h) => l.filter(x => x.dia >= d && x.dia <= h).pop() || null;
    const v = ultimo(desde, hasta), a = ultimo(antDesde, antHasta);
    return { valor: v ? v.n : null, anterior: a ? a.n : null, dia: v ? v.dia : null, diaAnterior: a ? a.dia : null };
  } catch (e) {
    return { valor: null, anterior: null, dia: null, diaAnterior: null, error: 'no se pudieron leer los seguidores: ' + e.message + '; vuelve a pedir el resumen más tarde (Zernio guarda un año)' };
  }
}
const suma = ps => ({ alcance: ps.reduce((s, p) => s + p.alcance, 0), interacciones: ps.reduce((s, p) => s + p.interacciones, 0), guardados: ps.reduce((s, p) => s + p.guardados, 0), publicaciones: ps.length });

function flags(args) {
  const out = {};
  for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) out[args[i].slice(2)] = args[++i];
  return out;
}

const commands = {
  async accounts() {
    const accounts = V1 ? (await call('GET', '/accounts')).accounts || [] : await allV2('/accounts', {});
    return accounts.map(a => ({ id: a._id || a.id, platform: a.platform, username: a.username, displayName: a.displayName, isActive: a.isActive, profileId: a.profileId && (a.profileId._id || a.profileId) }));
  },
  async presign(n) {   // always v1 (D-719)
    const k = Number(n || 1);
    if (!Number.isInteger(k) || k < 1 || k > 20) throw new Fail('presign <n>: entre 1 y 20 (un carrusel de Instagram admite hasta 20)');
    const out = [];
    for (let i = 0; i < k; i++) {
      const r = await call('POST', '/media/presign', { body: { filename: `mesa-${Date.now()}-${i + 1}.jpg`, contentType: 'image/jpeg' } });
      out.push({ uploadUrl: r.uploadUrl, publicUrl: r.publicUrl, expiresIn: r.expiresIn });
    }
    return out;
  },
  async schedule(file) {
    const b = readJson(file);
    checkTiming(b, true);
    // same body → same key: a retry after a timeout returns the post already created instead of a second one
    const idem = createHash('sha256').update(JSON.stringify(b)).digest('hex');
    if (!V1) return slim(await postOfV2(await call('POST', '/posts', { v2: true, body: toV2(b), headers: { 'idempotency-key': idem } })));
    const r = await call('POST', '/posts', { body: b, headers: { 'idempotency-key': idem } });
    return slim(r.post || r);
  },
  async posts(...args) {
    const f = flags(args), all = [];
    if (!V1) return (await postsV2(f)).map(slim);
    for (let page = 1; ; page++) {
      const r = await call('GET', '/posts', { query: { page, limit: 100, accountId: f.account, status: f.status, platform: f.platform, dateFrom: f.from, dateTo: f.to } });
      all.push(...(r.posts || []));
      if (!r.pagination || page >= r.pagination.pages) break;
    }
    return all.map(slim);
  },
  async post(id) {
    if (!id) throw new Fail('post <id>');
    if (!V1) return slim(await readV2(id));
    const r = await call('GET', '/posts/' + encodeURIComponent(id));
    return slim(r.post || r);
  },
  async update(id, file) {
    if (!id) throw new Fail('update <id> <patch.json|->');
    const b = readJson(file);
    checkTiming(b, false);
    // v2: PATCH (what isn't sent stays as it was, as v1's PUT)
    if (!V1) return slim(await postOfV2(await call('PATCH', '/posts/' + encodeURIComponent(id), { v2: true, body: toV2(b) })));
    const r = await call('PUT', '/posts/' + encodeURIComponent(id), { body: b });
    return slim(r.post || r);
  },
  async delete(id) {
    if (!id) throw new Fail('delete <id>');
    await call('DELETE', '/posts/' + encodeURIComponent(id), { v2: !V1 });
    return { id, deleted: true };
  },
  async resumen(accountId, ...args) {
    if (!/^[a-f0-9]{24}$/i.test(accountId || '')) throw new Fail('resumen <accountId> --from AAAA-MM-DD --to AAAA-MM-DD (el id de «accounts»)');
    const f = flags(args), desde = diaValido(f.from, 'from'), hasta = diaValido(f.to, 'to');
    if (desde > hasta) throw new Fail('resumen: --from va antes que --to');
    if (Date.parse(hasta) - Date.parse(desde) > 92 * 864e5) throw new Fail('resumen: como mucho 93 días');
    // the month before: the whole calendar month before the one --from falls in
    const ini = desde.slice(0, 8) + '01', antDesde = masDias(ini, -1).slice(0, 8) + '01', antHasta = masDias(ini, -1);
    const feed = V1 ? feedDe : feedV2;
    const [esta, antes, seguidores, cuentas] = await Promise.all([feed(accountId, desde, hasta), feed(accountId, antDesde, antHasta), seguidoresDe(accountId, desde, hasta, antDesde, antHasta),
      V1 ? null : allV2('/accounts', {})]);
    const cuenta = esta.cuenta || antes.cuenta || (cuentas || []).find(a => a && (a._id || a.id) === accountId) || null;
    if (!cuenta) throw new Fail(`resumen: la cuenta ${accountId} no está conectada a Zernio (mira «accounts»)`);
    const s = suma(esta.posts), a = suma(antes.posts);
    return {
      cuenta: { id: accountId, usuario: cuenta.username, plataforma: cuenta.platform },
      periodo: { desde, hasta, zona: 'Europe/Madrid' },
      anterior: { desde: antDesde, hasta: antHasta },
      cifras: Object.fromEntries(Object.keys(s).map(k => [k, { valor: s[k], anterior: a[k] }])),
      seguidores,
      posts: esta.posts,
      nota: 'Solo publicaciones de feed (fotos, carruseles y reels), sin historias. Alcance: la suma del de cada publicación, no el alcance único de la cuenta. Interacciones: me gusta + comentarios + compartidos + guardados. Zernio da toda foto como «carousel» y no marca los trial reels: el nombre y el tipo de la Mesa salen de emparejar fecha y hora con el tablero. Seguidores: los del último día con cifra del periodo y del mes anterior (Zernio guarda una al día desde que se conectó la cuenta; null si no la hay, y entonces no se compara).'
    };
  }
};

const [cmd, ...rest] = process.argv.slice(2);
if (!commands[cmd]) {
  console.log(JSON.stringify({ error: `orden desconocida «${cmd || ''}»`, usage: Object.keys(commands) }));
  process.exit(1);
}
// the key never goes out, not even if an answer from Zernio repeated it (D-239)
const tapar = t => { const k = loadKey(); return k && k.length >= 8 ? t.split(k).join('[clave]') : t; };
try {
  console.log(tapar(JSON.stringify(await commands[cmd](...rest), null, 2)));
} catch (e) {
  console.log(tapar(JSON.stringify({ error: e.message, ...(e.extra || {}) }, null, 2)));
  process.exit(1);
}
