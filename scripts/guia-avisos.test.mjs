// node --test scripts/guia-avisos.test.mjs  (Node 22.13+). Datos inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onRequestPost } from '../guia/functions/avisar.js';
import { onRequestPost as avisarNacional } from '../nacional/functions/avisar.js';
import { onRequest as panel } from '../functions/api/cliente/guia-avisos.js';
import { equipo, TOPE_DIARIO, LARGO } from '../functions/_lib/avisos.js';
import { TIENDAS } from '../functions/_lib/tiendas-guia.js';
import { MARCAS } from '../functions/_lib/marcas-nacional.js';

const H = 'https://avellanedaynazca.com.ar', P = 'https://maraschmitman.com', EQUIPO = 'https://prueba-avisos.cloudflareaccess.com', A = Object.keys(TIENDAS)[0];
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
function base() {
  const sql = new DatabaseSync(':memory:');
  sql.exec(readFileSync(new URL('./guia-schema.sql', import.meta.url), 'utf8'));
  return { sql, prepare: (q) => { const st = sql.prepare(q); let a = []; const o = { bind: (...x) => { a = x; return o; }, first: async () => st.get(...a) ?? null, all: async () => ({ results: st.all(...a) }), run: async () => st.run(...a) }; return o; } };
}
const mandar = async (db, cuerpo, { origin = H, tipo = 'application/json', a = onRequestPost } = {}) => { const r = await a({ env: { DB_GUIA: db }, request: new Request(`${H}/avisar`, { method: 'POST', body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo), headers: { origin, 'content-type': tipo, 'user-agent': IPHONE } }) }); return [r.status, await r.json()]; };
const filas = (db) => db.sql.prepare('SELECT * FROM avisos ORDER BY id').all().map((f) => ({ ...f }));

test('guarda el aviso con lo justo', async () => {
  const db = base();
  assert.deepEqual(await mandar(db, { texto: '  El mapa\r\nno abre\u0000 ', parte: 'ficha', tienda: A, ancho: 390 }), [200, { ok: true }]);
  const [f] = filas(db);
  assert.equal(f.texto, 'El mapa\nno abre'); assert.equal(f.parte, 'ficha'); assert.equal(f.tienda, A); assert.equal(f.equipo, 'Safari en iPhone, pantalla de 390');
  assert.deepEqual(Object.keys(f), ['id', 'cuando', 'texto', 'parte', 'tienda', 'equipo']);
});

test('no entra nada raro', async () => {
  const db = base(), t = 'no anda';
  assert.equal((await mandar(db, { texto: t }, { origin: 'https://otro.com' }))[0], 403);
  assert.equal((await mandar(db, { texto: t }, { tipo: 'text/plain' }))[0], 415);
  assert.equal((await mandar(db, 'hola'))[0], 400);
  assert.equal((await mandar(db, 'null'))[0], 400);
  assert.equal((await mandar(db, { texto: ' a ' }))[1].error, 'corto');
  assert.equal((await mandar(db, { texto: 'x'.repeat(LARGO + 1) }))[0], 413);
  assert.equal((await mandar(db, 'x'.repeat(7000)))[0], 413);
  assert.deepEqual(await mandar(db, { texto: t, web: 'spam' }), [200, { ok: true }]);
  assert.deepEqual(filas(db), []);
  await mandar(db, { texto: t, parte: '__proto__', tienda: 'constructor', ancho: '<b>' });
  assert.deepEqual(filas(db).map((f) => [f.parte, f.tienda, f.equipo]), [['tarjetas', '', 'Safari en iPhone']]);
});

test('el doble toque no repite y hay un tope por día', async () => {
  const db = base();
  await mandar(db, { texto: 'dos veces' }); await mandar(db, { texto: 'dos veces' });
  assert.equal(filas(db).length, 1);
  for (let i = 1; i < TOPE_DIARIO; i++) await mandar(db, { texto: `aviso ${i}` });
  assert.deepEqual(await mandar(db, { texto: 'uno más' }), [429, { ok: false, error: 'lleno' }]);
  db.sql.exec("UPDATE avisos SET cuando = '2026-01-01T00:00:00.000Z'");
  assert.equal((await mandar(db, { texto: 'uno más' }))[0], 200);
});

test('sin base o con la base caída avisa que no salió', async () => {
  assert.equal((await mandar(undefined, { texto: 'no anda' }))[0], 503);
  const e = console.error, dicho = []; console.error = (x) => dicho.push(x);
  assert.equal((await mandar({ prepare() { throw new Error('caída'); } }, { texto: 'secreto' }))[0], 500);
  console.error = e; assert.ok(!dicho.join().includes('secreto'));
});

test('del navegador queda solo el nombre', () => {
  assert.equal(equipo('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36', 412), 'Chrome en Android, pantalla de 412');
  assert.equal(equipo('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0', 1440), 'Edge en Windows, pantalla de 1440');
  assert.equal(equipo('', -1), 'Otro navegador');
});

test('los avisos los ve y los borra solo Mara', async () => {
  const db = base();
  await mandar(db, { texto: '<img src=x onerror=alert(1)>', parte: 'mapa' }); await mandar(db, { texto: 'el mínimo está mal', parte: 'ficha', tienda: A });
  const par = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const jwk = { ...(await crypto.subtle.exportKey('jwk', par.publicKey)), kid: 'k1' }; globalThis.fetch = async () => Response.json({ keys: [jwk] });
  const b = (x) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
  const ficha = async (email) => { const s = Math.floor(Date.now() / 1000), t = `${b({ alg: 'RS256', kid: 'k1' })}.${b({ iss: EQUIPO, aud: ['aud'], email, iat: s, nbf: s, exp: s + 600 })}`; return `${t}.${Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', par.privateKey, Buffer.from(t))).toString('base64url')}`; };
  const pedir = async (quien, borrar, origin = P, guia) => { const r = await panel({ env: { DB_GUIA: db, ACCESS_TEAM_DOMAIN: EQUIPO, ACCESS_AUD: 'aud', MARA_EMAILS: 'mara@ejemplo.com' }, request: new Request(`${P}/api/cliente/guia-avisos`, { method: borrar === undefined ? 'GET' : 'POST', headers: { origin, ...(quien ? { 'cf-access-jwt-assertion': await ficha(quien) } : {}) }, ...(borrar === undefined ? {} : { body: JSON.stringify({ borrar, guia }) }) }) }); return [r.status, await r.json()]; };
  assert.equal((await pedir(''))[0], 401);
  assert.equal((await pedir('otra@ejemplo.com'))[0], 403);
  assert.equal((await pedir('otra@ejemplo.com', 1))[0], 403);
  const [s, d] = await pedir('mara@ejemplo.com');
  assert.equal(s, 200); assert.deepEqual(d.avisos.map((a) => a.donde), [`Flores, ${TIENDAS[A]}`, 'Flores, el mapa']);
  assert.equal((await pedir('mara@ejemplo.com', 1, 'https://otro.com'))[0], 403);
  assert.equal((await pedir('mara@ejemplo.com', '1 OR 1=1'))[0], 400);
  assert.equal(filas(db).length, 2);
  assert.equal((await pedir('mara@ejemplo.com', 1))[1].avisos.length, 1);

  // Ropa argentina: tabla aparte, y en el panel se ve de qué guía es. Borrar el 1 de una no toca el 1 de la otra.
  const N = { origin: 'https://avellanedaynazca.com.ar', a: avisarNacional }, m = Object.keys(MARCAS)[0];
  assert.deepEqual(await mandar(db, { texto: 'precio viejo', parte: 'ficha', marca: m, ancho: 390 }, N), [200, { ok: true }]);
  await mandar(db, { texto: 'no anda la soga', parte: '__proto__', marca: 'constructor' }, N);
  assert.equal((await mandar(db, { texto: 'no anda' }, { ...N, origin: 'https://otro.com' }))[0], 403);
  assert.equal(filas(db).length, 1);
  const donde = (r) => r[1].avisos.map((a) => a.donde).sort();
  assert.deepEqual(donde(await pedir('mara@ejemplo.com')), [`Flores, ${TIENDAS[A]}`, `Ropa argentina, ${MARCAS[m]}`, 'Ropa argentina, las fichas'].sort());
  assert.equal((await pedir('mara@ejemplo.com', 1, P, 'constructor'))[0], 400);
  assert.deepEqual(donde(await pedir('mara@ejemplo.com', 1, P, 'nacional')), [`Flores, ${TIENDAS[A]}`, 'Ropa argentina, las fichas']);
});
