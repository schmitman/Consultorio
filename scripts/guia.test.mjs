// node --test scripts/guia.test.mjs  (Node 22.13+). Datos inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onRequestPost } from '../functions/avellaneda/contar.js';
import { contador } from '../functions/_lib/contador.js';
import { onRequestGet } from '../functions/api/cliente/guia.js';
import { diaAr } from '../functions/_lib/conteo.js';
import { TIENDAS } from '../functions/_lib/tiendas-guia.js';
import { TIENDAS as DE_ONCE } from '../functions/_lib/tiendas-once.js';
import { MARCAS } from '../functions/_lib/marcas-nacional.js';

const onceContar = contador('once'), nacionalContar = contador('nacional'); // los sitios de las guías viven en schmitman/guias-de-tiendas
const H = 'https://maraschmitman.com', EQUIPO = 'https://prueba.cloudflareaccess.com';
const [A, B] = Object.keys(TIENDAS);
function base() {
  const sql = new DatabaseSync(':memory:');
  sql.exec(readFileSync(new URL('./guia-schema.sql', import.meta.url), 'utf8'));
  return { sql, prepare: (q) => { const st = sql.prepare(q); let a = []; const o = { bind: (...x) => { a = x; return o; }, first: async () => st.get(...a) ?? null, all: async () => ({ results: st.all(...a) }), run: async () => st.run(...a) }; return o; } };
}
const mandar = (db, cuerpo, { origin = H, tipo = 'application/json', ua = 'Mozilla/5.0 (iPhone)', a = onRequestPost } = {}) => a({
  env: { DB_GUIA: db },
  request: new Request(`${H}/avellaneda/contar`, { method: 'POST', body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo), headers: { origin, 'content-type': tipo, 'user-agent': ua } }),
});
const filas = (db, tabla = 'conteo') => db.sql.prepare(`SELECT tienda, tipo, n FROM ${tabla} ORDER BY tienda, tipo`).all().map((f) => ({ ...f }));

test('suma por tienda y por tipo', async () => {
  const db = base();
  assert.equal((await mandar(db, { e: [[A, 'vio'], [A, 'whatsapp'], ['guia', 'visita'], ['guia', 'once']] })).status, 204);
  await mandar(db, { e: [[A, 'vio'], [A, 'vio'], [B, 'vio']] });
  const v = Object.fromEntries(filas(db).map((f) => [`${f.tienda} ${f.tipo}`, f.n]));
  assert.deepEqual(v, { [`${A} vio`]: 2, [`${A} whatsapp`]: 1, [`${B} vio`]: 1, 'guia visita': 1, 'guia once': 1 });
});

test('no entra nada raro', async () => {
  const db = base();
  await mandar(db, { e: [['no-existe', 'vio'], [A, 'visita'], [A, 'once'], ['guia', 'vio'], ['guia', 'toco'], ['__proto__', 'vio'], ['constructor', 'vio'], [A, 'x']] });
  assert.equal((await mandar(db, 'hola')).status, 400);
  assert.equal((await mandar(db, { e: [[A, 1]] })).status, 400);
  assert.equal((await mandar(db, { e: Array(61).fill([A, 'vio']) })).status, 400);
  assert.equal((await mandar(db, 'x'.repeat(5000))).status, 413);
  assert.equal((await mandar(db, { e: [[A, 'vio']] }, { origin: 'https://otro.com' })).status, 403);
  assert.equal((await mandar(db, { e: [[A, 'vio']] }, { tipo: 'text/plain' })).status, 415);
  await mandar(db, { e: [[A, 'vio']] }, { ua: 'Googlebot/2.1' });
  assert.deepEqual(filas(db), []);
});

test('cada guía suma en lo suyo, también con una tienda que está en las dos', async () => {
  const db = base(), dos = Object.keys(TIENDAS).find((t) => Object.hasOwn(DE_ONCE, t)), once = { a: onceContar };
  assert.ok(dos);
  const soloFlores = Object.keys(TIENDAS).find((t) => !Object.hasOwn(DE_ONCE, t));
  assert.equal((await mandar(db, { e: [[dos, 'vio'], ['guia', 'visita'], ['guia', 'flores'], ['guia', 'once'], [soloFlores, 'vio']] }, once)).status, 204);
  assert.deepEqual(filas(db), []);
  assert.deepEqual(filas(db, 'conteo_once'), [{ tienda: dos, tipo: 'vio', n: 1 }, { tienda: 'guia', tipo: 'flores', n: 1 }, { tienda: 'guia', tipo: 'visita', n: 1 }]);
  await mandar(db, { e: [[dos, 'web'], ['guia', 'flores']] });
  assert.deepEqual(filas(db), [{ tienda: dos, tipo: 'web', n: 1 }]);
  assert.equal(filas(db, 'conteo_once').length, 3);
  assert.equal((await mandar(db, { e: [[dos, 'vio']] }, { ...once, origin: 'https://otro.com' })).status, 403);
  const m = Object.keys(MARCAS)[0];
  await mandar(db, { e: [[m, 'ficha'], ['guia', 'visita'], ['guia', 'flores'], ['guia', 'undefined'], [soloFlores, 'vio']] }, { a: nacionalContar });
  assert.deepEqual(filas(db, 'conteo_nacional'), [{ tienda: 'guia', tipo: 'visita', n: 1 }, { tienda: m, tipo: 'ficha', n: 1 }].sort((a, b) => (a.tienda < b.tienda ? -1 : 1)));
  assert.equal(filas(db, 'conteo_once').length, 3);
});

test('sin base o con la base caída, la guía sigue', async () => {
  assert.equal((await mandar(undefined, { e: [[A, 'vio']] })).status, 204);
  const e = console.error; console.error = () => {};
  assert.equal((await mandar({ prepare() { throw new Error('caída'); } }, { e: [[A, 'vio']] })).status, 204);
  console.error = e;
});

test('la tabla no tiene dónde guardar datos de personas', () => {
  assert.deepEqual(base().sql.prepare('PRAGMA table_info(conteo)').all().map((c) => c.name), ['dia', 'tienda', 'tipo', 'n']);
});

test('el día cambia a la medianoche argentina', () => {
  assert.equal(diaAr(0, Date.parse('2026-12-30T02:59:00Z')), '2026-12-29');
  assert.equal(diaAr(0, Date.parse('2026-12-30T03:00:00Z')), '2026-12-30');
});

test('el panel es solo para Mara y respeta el período', async () => {
  const par = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const jwk = { ...(await crypto.subtle.exportKey('jwk', par.publicKey)), kid: 'k1' };
  globalThis.fetch = async () => Response.json({ keys: [jwk] });
  const b64 = (x) => Buffer.from(x).toString('base64url');
  const token = async (email) => { const t = `${b64('{"alg":"RS256","kid":"k1"}')}.${b64(JSON.stringify({ iss: EQUIPO, aud: ['a'], email, exp: Date.now() / 1000 + 600 }))}`; return `${t}.${b64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', par.privateKey, new TextEncoder().encode(t))))}`; };
  const db = base(), pone = db.sql.prepare('INSERT INTO conteo VALUES (?, ?, ?, ?)');
  pone.run(diaAr(), A, 'vio', 3); pone.run(diaAr(-6), A, 'vio', 2); pone.run(diaAr(-7), A, 'vio', 10); pone.run(diaAr(-40), B, 'toco', 1); pone.run(diaAr(), 'guia', 'visita', 5); pone.run(diaAr(), 'guia', 'once', 2);
  const env = { DB_GUIA: db, ACCESS_TEAM_DOMAIN: EQUIPO, ACCESS_AUD: 'a', MARA_EMAILS: 'mara@ejemplo.com' };
  const ver = async (tk, q = '', e = env) => { const r = await onRequestGet({ env: e, request: new Request(`${H}/api/cliente/guia${q}`, { headers: tk ? { 'cf-access-jwt-assertion': tk } : {} }) }); return { s: r.status, d: await r.json(), r }; };
  const mara = await token('mara@ejemplo.com');
  assert.equal((await ver(null)).s, 401);
  assert.deepEqual((await ver(await token('cliente@ejemplo.com'))).d, { ok: false, error: 'solo_mara' });
  assert.equal((await ver(mara, '', { ...env, DB_GUIA: undefined })).s, 503);
  const siete = await ver(mara, '?dias=7');
  assert.match(siete.r.headers.get('cache-control'), /no-store/);
  assert.deepEqual(siete.d.tiendas, [{ nombre: TIENDAS[A], vio: 5 }]); assert.equal(siete.d.visitas, 5); assert.equal(siete.d.otra, 2); assert.equal(siete.d.desde, diaAr(-40));
  assert.equal((await ver(mara, '?dias=30')).d.tiendas[0].vio, 15);
  assert.equal((await ver(mara)).d.tiendas.length, 2);
  const C = Object.keys(DE_ONCE)[0], po = db.sql.prepare('INSERT INTO conteo_once VALUES (?, ?, ?, ?)');
  assert.equal((await ver(mara, '?guia=once')).d.desde, null);
  po.run(diaAr(), C, 'vio', 4); po.run(diaAr(), 'guia', 'visita', 7); po.run(diaAr(), 'guia', 'flores', 1);
  const o = (await ver(mara, '?guia=once&dias=30')).d;
  assert.deepEqual(o, { ok: true, desde: diaAr(), visitas: 7, otra: 1, total: Object.keys(DE_ONCE).length, tiendas: [{ nombre: DE_ONCE[C], vio: 4 }] });
  const M = Object.keys(MARCAS)[0]; db.sql.prepare('INSERT INTO conteo_nacional VALUES (?, ?, ?, ?)').run(diaAr(), M, 'toco', 2);
  assert.deepEqual((await ver(mara, '?guia=nacional')).d, { ok: true, desde: diaAr(), visitas: 0, total: Object.keys(MARCAS).length, tiendas: [{ nombre: MARCAS[M], toco: 2 }] }); // sin botón a otra guía
  assert.equal((await ver(mara, '?guia=constructor')).d.visitas, 5);
  assert.equal((await ver(null, '?guia=once')).s, 401);
  assert.equal((await ver(await token('cliente@ejemplo.com'), '?guia=once')).s, 403);
  assert.equal((await ver(mara, '?dias=7')).d.visitas, 5);
});
