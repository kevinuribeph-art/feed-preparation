// Web Push del lado del aparato, para las pruebas de los avisos (lote 5 de «Mesa 6.0»). Node 18+, sin dependencias, con
// `node:crypto` (no WebCrypto: así no comprueba la función con su propio código).
//   suscripcion()                  una suscripción inventada: {p256dh, auth} en base64url y su clave privada (para descifrar)
//   descifrar(cuerpo, sus)         el texto de un cuerpo `aes128gcm` (RFC 8291) con esa suscripción; lanza si algo no cuadra
//   comprobarVapid(cab, pub, ep, ahoraS?)   la cabecera `Authorization: vapid t=…, k=…` (RFC 8292): firma ES256 con esa clave
//                                  pública, `aud` = el origen del endpoint, `exp` entre ahora y 12 h, `sub` https; devuelve sus datos
//   parVapid()                     un par de claves VAPID inventado: {publica (65 bytes), privada (la d, 32)} en base64url
import { createECDH, createDecipheriv, createPublicKey, hkdfSync, randomBytes, verify, generateKeyPairSync } from 'node:crypto';

const b64u = b => Buffer.from(b).toString('base64url');
const deB64u = t => Buffer.from(String(t).replace(/=+$/, ''), 'base64url');

export function suscripcion() {
  const ecdh = createECDH('prime256v1');
  ecdh.generateKeys();
  return { p256dh: b64u(ecdh.getPublicKey()), auth: b64u(randomBytes(16)), privada: ecdh.getPrivateKey() };
}

export function parVapid() {
  const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const j = privateKey.export({ format: 'jwk' });
  return { publica: b64u(Buffer.concat([Buffer.from([4]), deB64u(j.x), deB64u(j.y)])), privada: j.d };
}

export function descifrar(cuerpo, sus) {
  const b = Buffer.from(cuerpo);
  if (b.length < 16 + 4 + 1 + 65 + 17) throw new Error('cuerpo corto');
  const sal = b.subarray(0, 16), rs = b.readUInt32BE(16), idlen = b[20];
  if (idlen !== 65) throw new Error('idlen ' + idlen);
  const as = b.subarray(21, 21 + idlen), datos = b.subarray(21 + idlen);
  if (as[0] !== 4) throw new Error('clave efímera');
  if (datos.length > rs) throw new Error('más de un registro');
  const ecdh = createECDH('prime256v1');
  ecdh.setPrivateKey(sus.privada);
  const ua = deB64u(sus.p256dh), secreto = ecdh.computeSecret(as);
  const ikm = Buffer.from(hkdfSync('sha256', secreto, deB64u(sus.auth), Buffer.concat([Buffer.from('WebPush: info\0'), ua, as]), 32));
  const cek = Buffer.from(hkdfSync('sha256', ikm, sal, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(hkdfSync('sha256', ikm, sal, Buffer.from('Content-Encoding: nonce\0'), 12));
  const d = createDecipheriv('aes-128-gcm', cek, nonce);
  d.setAuthTag(datos.subarray(datos.length - 16));
  const claro = Buffer.concat([d.update(datos.subarray(0, datos.length - 16)), d.final()]);
  let i = claro.length - 1;
  while (i >= 0 && claro[i] === 0) i--;
  if (i < 0 || claro[i] !== 2) throw new Error('sin el delimitador del último registro');
  return claro.subarray(0, i).toString('utf8');
}

export function comprobarVapid(cab, publica, endpoint, ahoraS = Math.floor(Date.now() / 1000)) {
  const m = /^vapid t=([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+), k=([A-Za-z0-9_-]+)$/.exec(String(cab || ''));
  if (!m) throw new Error('cabecera vapid mal escrita');
  if (m[4] !== publica.replace(/=+$/, '')) throw new Error('k no es la clave pública');
  const cabJ = JSON.parse(deB64u(m[1]).toString()), datos = JSON.parse(deB64u(m[2]).toString());
  if (cabJ.alg !== 'ES256' || cabJ.typ !== 'JWT') throw new Error('cabecera del JWT');
  const pub = deB64u(publica);
  const clave = createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: b64u(pub.subarray(1, 33)), y: b64u(pub.subarray(33, 65)) }, format: 'jwk' });
  if (!verify('sha256', Buffer.from(m[1] + '.' + m[2]), { key: clave, dsaEncoding: 'ieee-p1363' }, deB64u(m[3]))) throw new Error('la firma no vale');
  if (datos.aud !== new URL(endpoint).origin) throw new Error('aud ' + datos.aud);
  if (!(datos.exp > ahoraS && datos.exp <= ahoraS + 12 * 3600 + 60)) throw new Error('exp');
  if (!/^(https:|mailto:)/.test(String(datos.sub))) throw new Error('sub');
  return datos;
}
