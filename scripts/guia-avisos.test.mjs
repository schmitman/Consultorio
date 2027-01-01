// node --test scripts/guia-avisos.test.mjs  (Node 22.13+). Datos inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onRequest as panel } from '../functions/api/cliente/guia-avisos.js';
import { TIENDAS } from '../functions/_lib/tiendas-guia.js';
import { MARCAS } from '../functions/_lib/marcas-nacional.js';

const P = 'https://maraschmitman.com', EQUIPO = 'https://prueba-avisos.cloudflareaccess.com', A = Object.keys(TIENDAS)[0];
function base() {
  const sql = new DatabaseSync(':memory:');
  sql.exec(readFileSync(new URL('./guia-schema.sql', import.meta.url), 'utf8'));
  return { sql, prepare: (q) => { const st = sql.prepare(q); let a = []; const o = { bind: (...x) => { a = x; return o; }, first: async () => st.get(...a) ?? null, all: async () => ({ results: st.all(...a) }), run: async () => st.run(...a) }; return o; } };
}
let reloj = 0; // recibir los avisos es de cada guía (schmitman/guias-de-tiendas): acá se cargan en la base y se prueba el panel
const pone = (db, tabla, texto, parte, tienda = '') => db.sql.prepare(`INSERT INTO ${tabla} (cuando, texto, parte, tienda, equipo) VALUES (?, ?, ?, ?, '')`).run(new Date(Date.now() + reloj++).toISOString(), texto, parte, tienda);
const filas = (db) => db.sql.prepare('SELECT * FROM avisos ORDER BY id').all().map((f) => ({ ...f }));

test('los avisos los ve y los borra solo Mara', async () => {
  const db = base();
  pone(db, 'avisos', '<img src=x onerror=alert(1)>', 'mapa'); pone(db, 'avisos', 'el mínimo está mal', 'ficha', A);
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
  const m = Object.keys(MARCAS)[0];
  pone(db, 'avisos_nacional', 'precio viejo', 'ficha', m); pone(db, 'avisos_nacional', 'no anda la soga', 'fichas');
  assert.equal(filas(db).length, 1);
  const donde = (r) => r[1].avisos.map((a) => a.donde).sort();
  assert.deepEqual(donde(await pedir('mara@ejemplo.com')), [`Flores, ${TIENDAS[A]}`, `Ropa argentina, ${MARCAS[m]}`, 'Ropa argentina, las fichas'].sort());
  assert.equal((await pedir('mara@ejemplo.com', 1, P, 'constructor'))[0], 400);
  assert.deepEqual(donde(await pedir('mara@ejemplo.com', 1, P, 'nacional')), [`Flores, ${TIENDAS[A]}`, 'Ropa argentina, las fichas']);
});
