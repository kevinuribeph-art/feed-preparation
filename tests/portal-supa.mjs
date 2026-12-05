// node tests/portal-supa.mjs — prueba de `portal/supa.js` sin red: un `fetch` falso que contesta como Supabase al pedir un
// código de entrada (D-241, D-247). PS1: el minuto de un correo dice los segundos que faltan · PS2: el tope de la hora de
// todo el portal no dice «un minuto» · PS3: un correo sin acceso no se distingue de uno con acceso · PS4: un error del
// servidor se dice como tal · PS5: subir da por subido solo un 409, nunca otro error que diga «exist» · PS6: archivo() da los
// bytes tal cual (lote 4 del traspaso, D-259). La entrada de la Mesa (D-262): PS7 la sesión donde diga `almacen` · PS8 entrar
// con contraseña y su error · PS9 nivel() lee aal y la hora del código · PS10 altaApp quita lo que quedó sin verificar · PS11
// verificarApp pone la sesión aal2 y dice si el código no vale · PS12 ponerContrasena, salirOtros y salir('local'). PS14: demasiados
// intentos al verificar no promete un minuto (S8, D-280). PS15–PS17: funcion() llama a una función del servidor con la sesión,
// con JSON o con un archivo y su consulta, y da lo que contesta (lote 7 de «Mesa 6.0», D-488). PS18–PS19: token() y firmarSesion()
// (Mesa 7.0, lote 8: el vídeo de un reel, D-600, D-601).
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const codigo = readFileSync(new URL('../portal/supa.js', import.meta.url), 'utf8');
let respuesta = null;
const almacen = new Map();
const cola = [];
const ctx = { console, atob, setTimeout, clearTimeout, AbortController, Date, JSON, Math, Promise, Object, String, Error, Array, URLSearchParams,
  localStorage: { getItem: k => almacen.get(k) ?? null, setItem: (k, v) => almacen.set(k, v), removeItem: k => almacen.delete(k) },
  fetch: async (u, o) => { pedidos.push({ u, o }); const respuesta_ = cola.length ? cola.shift() : respuesta; return { ok: respuesta_.status < 400, status: respuesta_.status, text: async () => JSON.stringify(respuesta_.cuerpo), blob: async () => respuesta_.blob } } };
const pedidos = [];
ctx.window = ctx;
vm.createContext(ctx); vm.runInContext(codigo, ctx);
const S = ctx.Supa.crear({ url: 'https://abcdefghij.supabase.co', publica: 'p', clave: 'prueba' });
let fallos = 0;
const ok = (c, t, x) => { console.log((c ? '  ok    ' : '  FALLO ') + t + (c || x == null ? '' : ' · ' + x)); if (!c) fallos++; };
async function pedir(status, cuerpo) { respuesta = { status, cuerpo }; try { return { ok: await S.pedirCodigo('ana@ejemplo.test') }; } catch (e) { return { e }; } }

let r = await pedir(429, { code: 429, error_code: 'over_email_send_rate_limit', msg: 'For security purposes, you can only request this after 42 seconds.' });
ok(r.e && r.e.status === 429 && /espera 42 segundos/.test(r.e.message) && !/minuto/.test(r.e.message), 'PS1 el minuto de un correo dice cuánto falta', r.e && r.e.message);
r = await pedir(429, { code: 429, error_code: 'over_email_send_rate_limit', msg: 'email rate limit exceeded' });
ok(r.e && r.e.status === 429 && /muchos códigos/.test(r.e.message) && !/minuto/.test(r.e.message), 'PS2 el tope de la hora no dice «un minuto»', r.e && r.e.message);
r = await pedir(400, { code: 400, msg: 'Signups not allowed for otp' });
ok(r.ok === true, 'PS3 un correo sin acceso se da por enviado', JSON.stringify(r));
r = await pedir(502, { msg: 'Bad gateway' });
ok(r.e && r.e.codigo === 'servidor', 'PS4 un error del servidor se dice como tal', r.e && r.e.message);
S._sesion({ access_token: 't', refresh_token: 'r', expires_in: 3600, user: { id: 'u', email: 'k@ejemplo.test' } });
const subir = async (status, cuerpo) => { respuesta = { status, cuerpo }; try { return { ok: await S.subir('mesa', 'files/x.jpg', { size: 1, type: 'image/jpeg' }, 'image/jpeg') }; } catch (e) { return { e }; } };
const a = await subir(409, { statusCode: '409', error: 'Duplicate', message: 'The resource already exists' }), b = await subir(400, { statusCode: '409', error: 'Duplicate', message: 'The resource already exists' });
const c = await subir(400, { statusCode: '400', error: 'InvalidKey', message: 'Object with that key does not exist yet' }), d = await subir(403, { message: 'new row violates row-level security policy' });
const e2 = await subir(400, { statusCode: '409', error: 'Duplicate', message: 'The resource already exists', code: 'KeyAlreadyExists' });   // lo que contesta el Storage de Supabase (comprobado en pruebas, 19/11/2026)
ok(a.ok === true && b.ok === true && e2.ok === true && c.e && c.e.status === 400 && d.e && d.e.status === 403, 'PS5 subir: solo un 409 (o su cuerpo «Duplicate» / statusCode 409) cuenta como subido', JSON.stringify([a, b, e2, c.e && c.e.message, d.e && d.e.message]));
respuesta = { status: 200, blob: { size: 3, type: 'image/jpeg', bytes: 'abc' } };
const f = await S.archivo('mesa', 'files/x.jpg'), u = pedidos[pedidos.length - 1];
ok(f && f.bytes === 'abc' && /\/storage\/v1\/object\/authenticated\/mesa\/files\/x\.jpg$/.test(u.u) && /Bearer t$/.test(u.o.headers.Authorization), 'PS6 archivo() pide la ruta con la sesión y da sus bytes', u && u.u);

// ---- La entrada de la Mesa (D-262) ----
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = c => 'x.' + b64(c) + '.y';
const ahora = Math.floor(Date.now() / 1000);
const t1 = jwt({ sub: 'u', aal: 'aal1', amr: [{ method: 'password', timestamp: ahora }], session_id: 's1' });
const t2 = jwt({ sub: 'u', aal: 'aal2', amr: [{ method: 'totp', timestamp: ahora - 5 }, { method: 'password', timestamp: ahora - 9 }], session_id: 's1' });
const guardadas = []; let oyente = null;
const M = ctx.Supa.crear({ url: 'https://abcdefghij.supabase.co', publica: 'p', clave: 'mesa', almacen: { leer: () => null, guardar: s => guardadas.push(s), oir: f => { oyente = f; } } });
const enLocal = [...almacen.keys()].filter(k => k === 'mesa');
respuesta = { status: 200, cuerpo: { access_token: t1, refresh_token: 'r1', expires_in: 3600, user: { id: 'u', email: 'k@ejemplo.test' } } };
const u1 = await M.entrarConContrasena('k@ejemplo.test', 'una-contraseña-de-veinte');
ok(u1 && u1.id === 'u' && guardadas.length === 1 && guardadas[0].refresh_token === 'r1' && !almacen.has('mesa') && !enLocal.length, 'PS7 con `almacen`, la sesión va allí y nunca a localStorage');
oyente({ access_token: t2, refresh_token: 'r9', expires_at: ahora + 3600, user: { id: 'u', email: 'k@ejemplo.test' } });
ok(M.nivel().aal === 'aal2', 'PS7 y lo que oye de otra pestaña la pone al día');
oyente({ access_token: t1, refresh_token: 'r1', expires_at: ahora + 3600, user: { id: 'u', email: 'k@ejemplo.test' } });
const ped = pedidos[pedidos.length - 1];
let e8; respuesta = { status: 400, cuerpo: { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' } };
try { await M.entrarConContrasena('k@ejemplo.test', 'mal'); } catch (e) { e8 = e; }
ok(/grant_type=password$/.test(ped.u) && JSON.parse(ped.o.body).password === 'una-contraseña-de-veinte' && e8 && e8.codigo === 'credenciales' && /correo o la contraseña/.test(e8.message), 'PS8 entrar con contraseña y «el correo o la contraseña no son correctos»', e8 && e8.message);
const n1 = M.nivel();
ok(n1 && n1.aal === 'aal1' && n1.totp === null && n1.sesion === 's1', 'PS9 nivel(): aal1 sin código', JSON.stringify(n1));
pedidos.length = 0;
cola.push({ status: 200, cuerpo: { id: 'u', factors: [{ id: 'f-viejo', factor_type: 'totp', status: 'unverified', friendly_name: 'Contraseñas' }] } }, { status: 200, cuerpo: {} },
  { status: 200, cuerpo: { id: 'f-nuevo', type: 'totp', totp: { qr_code: '<svg/>', secret: 'ABCDEFGH', uri: 'otpauth://totp/x' } } });
const al = await M.altaApp();
ok(al.id === 'f-nuevo' && al.qr === '<svg/>' && al.clave === 'ABCDEFGH' && pedidos[1].o.method === 'DELETE' && /factors\/f-viejo$/.test(pedidos[1].u)
  && JSON.parse(pedidos[2].o.body).issuer === 'Mesa Uribe Visuals', 'PS10 altaApp quita el alta a medias y da QR y clave', JSON.stringify(al));
cola.push({ status: 200, cuerpo: { id: 'ch1' } }, { status: 200, cuerpo: { access_token: t2, refresh_token: 'r2', expires_in: 3600 } });
const n2 = await M.verificarApp('f-nuevo', '123 456');
const vb = JSON.parse(pedidos[pedidos.length - 1].o.body);
ok(n2.aal === 'aal2' && n2.totp === ahora - 5 && vb.code === '123456' && vb.challenge_id === 'ch1' && guardadas[guardadas.length - 1].refresh_token === 'r2' && M.usuario().email === 'k@ejemplo.test', 'PS11 verificarApp: sesión aal2 con la hora del código, guardada, sin perder el usuario', JSON.stringify(n2));
let e11; cola.push({ status: 200, cuerpo: { id: 'ch2' } }, { status: 422, cuerpo: { code: 422, error_code: 'mfa_verification_failed', msg: 'Invalid TOTP code entered' } });
try { await M.verificarApp('f-nuevo', '000000'); } catch (e) { e11 = e; }
ok(e11 && e11.codigo === 'codigo' && M.nivel().aal === 'aal2', 'PS11 un código que no vale lo dice y no toca la sesión', e11 && e11.message);
let e12; respuesta = { status: 422, cuerpo: { code: 422, error_code: 'weak_password', msg: 'Password should be at least 20 characters.' } };
try { await M.ponerContrasena('corta'); } catch (e) { e12 = e; }
respuesta = { status: 200, cuerpo: { id: 'u' } };
const pc = await M.ponerContrasena('otra-contraseña-de-veinte'), pp = pedidos[pedidos.length - 1];
await M.salirOtros(); const so = pedidos[pedidos.length - 1];
await M.salir('local'); const sl = pedidos[pedidos.length - 1];
ok(e12 && e12.codigo === 'debil' && pc === true && pp.o.method === 'PUT' && /\/auth\/v1\/user$/.test(pp.u) && /logout\?scope=others$/.test(so.u) && /logout\?scope=local$/.test(sl.u) && M.usuario() === null,
  'PS12 contraseña corta lo dice; nueva, salir de los demás y salir solo de aquí', e12 && e12.message);
// PS13 (revisión): antes de renovar, la sesión más nueva del almacén (otra pestaña ya la renovó): nunca un refresh token viejo
let enAlm = null;
const M2 = ctx.Supa.crear({ url: 'https://abcdefghij.supabase.co', publica: 'p', clave: 'm2', almacen: { leer: () => enAlm, guardar: s => { enAlm = s; }, oir: () => {} } });
M2._sesion({ access_token: t1, refresh_token: 'viejo', expires_at: ahora + 30, user: { id: 'u', email: 'k@ejemplo.test' } });
enAlm = { access_token: t2, refresh_token: 'nuevo', expires_at: ahora + 3600, user: { id: 'u', email: 'k@ejemplo.test' } };
pedidos.length = 0; respuesta = { status: 200, cuerpo: [] };
await M2.leer('clientes');
ok(!pedidos.some(x => /grant_type=refresh_token/.test(x.u)) && /Bearer x\./.test(pedidos[0].o.headers.Authorization) && pedidos[0].o.headers.Authorization.endsWith(t2.slice(-10)), 'PS13 toma la renovada por otra pestaña en vez de renovar con la vieja');
// PS14 (S8, D-280): demasiados intentos al verificar un código no promete un minuto (el real deja 10 por IP cada 5 minutos)
let e14 = null; respuesta = { status: 429, cuerpo: { code: 429, error_code: 'over_request_rate_limit', msg: 'Request rate limit reached' } };
try { await S.verificarCodigo('ana@ejemplo.test', '123456'); } catch (e) { e14 = e; }
ok(e14 && e14.status === 429 && e14.codigo === 'espera' && !/minuto\b/.test(e14.message) && /unos minutos/.test(e14.message), 'PS14 demasiados intentos al verificar no dice «un minuto»', e14 && e14.message);
// PS15–PS17 (D-488): funcion()
S._sesion({ access_token: 'tf', refresh_token: 'rf', expires_in: 3600, user: { id: 'u', email: 'k@ejemplo.test' } });
pedidos.length = 0; cola.length = 0; respuesta = { status: 200, cuerpo: { ok: false, error: { codigo: 'permiso' } } };
const f1 = await S.funcion('zernio', { json: { orden: 'cuentas' } });
const p1 = pedidos[0];
ok(f1 && f1.ok === false && f1.error.codigo === 'permiso' && p1 && p1.u === 'https://abcdefghij.supabase.co/functions/v1/zernio' && p1.o.method === 'POST'
  && p1.o.headers.Authorization === 'Bearer tf' && p1.o.headers['Content-Type'] === 'application/json' && p1.o.body === '{"orden":"cuentas"}',
  'PS15 funcion() manda el JSON con la sesión y da el rechazo de la función tal cual (200)', JSON.stringify(p1 && { u: p1.u, h: p1.o.headers, b: p1.o.body }));
pedidos.length = 0; respuesta = { status: 200, cuerpo: { ok: true, publicUrl: 'https://x.invalid/a.jpg' } };
const bl = { size: 3, type: 'image/jpeg' }, f2 = await S.funcion('zernio', { consulta: { orden: 'subir', huella: 'ab' }, cuerpo: bl, tipo: 'image/jpeg' });
const p2 = pedidos[0];
ok(f2 && f2.ok === true && p2 && p2.u === 'https://abcdefghij.supabase.co/functions/v1/zernio?orden=subir&huella=ab' && p2.o.body === bl && p2.o.headers['Content-Type'] === 'image/jpeg',
  'PS16 funcion() con un archivo: su consulta, sus bytes y su tipo', JSON.stringify(p2 && { u: p2.u, h: p2.o.headers }));
pedidos.length = 0; respuesta = { status: 401, cuerpo: { msg: 'Invalid JWT' } };
let e17 = null; try { await S.funcion('zernio', { json: {} }); } catch (e) { e17 = e; }
let e17b = null; try { await S.funcion('../rest/v1/x', {}); } catch (e) { e17b = e; }
ok(e17 && e17.status === 401 && e17b && e17b.codigo === 'forma' && pedidos.length === 1, 'PS17 un 401 de la pasarela es un SupaError; un nombre raro no sale', JSON.stringify({ a: e17 && e17.status, b: e17b && e17b.codigo, n: pedidos.length }));
// PS18–PS19 (D-600, D-601): token() renueva la que caduca; firmarSesion() firma con la sesión y da la dirección entera, nunca de otro sitio
S._sesion({ access_token: 'viejo', refresh_token: 'rv', expires_in: 30, user: { id: 'u', email: 'k@ejemplo.test' } });
pedidos.length = 0; cola.length = 0; respuesta = { status: 200, cuerpo: { access_token: 'nuevo', refresh_token: 'rn', expires_in: 3600, user: { id: 'u', email: 'k@ejemplo.test' } } };
const tk18 = await S.token(), tk18b = await S.token();
ok(tk18 === 'nuevo' && tk18b === 'nuevo' && pedidos.length === 1 && /grant_type=refresh_token/.test(pedidos[0].u), 'PS18 token() renueva una que caduca, una vez', JSON.stringify({ tk18, n: pedidos.length }));
pedidos.length = 0; respuesta = { status: 200, cuerpo: { signedURL: '/object/sign/videos/cli/r1/v1.mp4?token=abc' } };
const u19 = await S.firmarSesion('videos', 'cli/r1/v1.mp4', 600), p19 = pedidos[0];
respuesta = { status: 200, cuerpo: { signedURL: 'https://otro.ejemplo.test/x.mp4' } };
let e19 = null; try { await S.firmarSesion('videos', 'cli/r1/v1.mp4'); } catch (e) { e19 = e; }
ok(u19 === 'https://abcdefghij.supabase.co/storage/v1/object/sign/videos/cli/r1/v1.mp4?token=abc' && p19.u === 'https://abcdefghij.supabase.co/storage/v1/object/sign/videos/cli/r1/v1.mp4'
  && p19.o.method === 'POST' && p19.o.headers.Authorization === 'Bearer nuevo' && p19.o.body === '{"expiresIn":600}' && e19 && e19.codigo === 'forma',
  'PS19 firmarSesion() da la dirección entera con la sesión; de otro sitio, no', JSON.stringify({ u19, b: p19 && p19.o.body, e: e19 && e19.codigo }));
console.log(fallos ? `${fallos} fallos` : 'todo bien (21)'); process.exit(fallos ? 1 : 0);
