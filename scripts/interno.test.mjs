// node --test scripts/interno.test.mjs  (Node 22.13+). Datos inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onRequest as api } from '../functions/api/interno.js';
import { onRequest as pagina } from '../functions/interno/[[ruta]].js';

const EQUIPO = 'https://prueba.cloudflareaccess.com', H = 'https://maraschmitman.com';
const sql = new DatabaseSync(':memory:');
for (const f of ['./cliente-schema.sql', './interno-schema.sql']) sql.exec(readFileSync(new URL(f, import.meta.url), 'utf8'));
sql.prepare('INSERT INTO clientes (slug, email, nombre, contenido) VALUES (?, ?, ?, ?)').run('SofiaE', 'sofia@ejemplo.com', 'Sofía', JSON.stringify({ informe: 'privado', plan: { semanas: [] } }));
sql.prepare('INSERT INTO estado VALUES (?, ?, ?, ?)').run('SofiaE', 'tarea:s1-a', '{"at":"x"}', '2026-01-02');
sql.prepare('INSERT INTO interno VALUES (?, ?, ?)').run('base', '{"personas":[]}', '2026-01-01');
const db = { prepare: (q) => { const st = sql.prepare(q); let a = []; const o = { bind: (...x) => { a = x; return o; }, first: async () => st.get(...a) ?? null, all: async () => ({ results: st.all(...a) }), run: async () => st.run(...a) }; return o; } };
const gen = () => crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const par = await gen(), ajeno = await gen();
const jwk = { ...(await crypto.subtle.exportKey('jwk', par.publicKey)), kid: 'k1' };
globalThis.fetch = async () => Response.json({ keys: [jwk] });
const env = { DB_CLIENTES: db, ACCESS_TEAM_DOMAIN: EQUIPO, ACCESS_AUD: 'clientes', ACCESS_AUD_INTERNO: 'interno', MARA_EMAILS: 'mara@ejemplo.com', ASSETS: { fetch: async (u) => new Response('archivo ' + u.pathname) } };
const b64 = (x) => Buffer.from(x).toString('base64url');
async function token(email, cambios = {}, clave = par.privateKey) {
  const t = `${b64(JSON.stringify({ alg: 'RS256', kid: 'k1' }))}.${b64(JSON.stringify({ iss: EQUIPO, aud: ['interno'], email, exp: Date.now() / 1000 + 600, ...cambios }))}`;
  return `${t}.${b64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', clave, new TextEncoder().encode(t))))}`;
}
const cab = (tk) => (tk ? { 'cf-access-jwt-assertion': tk } : {});
async function pedir(tk, { put, origin = H, env: e = env } = {}) {
  const ini = { headers: cab(tk) };
  if (put) { ini.method = 'PUT'; ini.body = JSON.stringify(put); Object.assign(ini.headers, { 'content-type': 'application/json', origin }); }
  const r = await api({ request: new Request(`${H}/api/interno`, ini), env: e });
  return { s: r.status, d: await r.json(), r };
}
const ver = (ruta, tk, e = env) => pagina({ request: new Request(`${H}/interno/${ruta}`, { headers: cab(tk) }), env: e, params: { ruta: ruta ? ruta.split('/') : undefined } });
const mara = await token('mara@ejemplo.com');

test('sin la sesión de Mara no sale ni la página ni un dato', async () => {
  const malos = [null, 'a.b.c', await token('sofia@ejemplo.com'), await token('sofia@ejemplo.com', { aud: ['clientes'] }), await token('mara@ejemplo.com', { aud: ['clientes'] }),
    await token('mara@ejemplo.com', { exp: Date.now() / 1000 - 600 }), await token('mara@ejemplo.com', {}, ajeno.privateKey)];
  for (const t of malos) {
    const { s, d } = await pedir(t); assert.equal(s, 401); assert.deepEqual(d, { ok: false, error: 'sin_sesion' });
    assert.equal((await pedir(t, { put: { clave: 'nota:a', valor: 'x' } })).s, 401);
    for (const f of ['', 'app.js', 'lupinos.jpg']) { const r = await ver(f, t); assert.equal(r.status, 403); assert.doesNotMatch(await r.text(), /archivo/); }
  }
  for (const falta of ['ACCESS_TEAM_DOMAIN', 'ACCESS_AUD_INTERNO', 'MARA_EMAILS']) {
    const e = { ...env, [falta]: '' };
    assert.equal((await pedir(mara, { env: e })).s, 401); assert.equal((await ver('', mara, e)).status, 403);
  }
});

test('Mara ve el tablero y cómo va cada cliente, sin el informe', async () => {
  const { s, d, r } = await pedir(mara);
  assert.equal(s, 200); assert.match(r.headers.get('cache-control'), /no-store/);
  assert.deepEqual(d.base, { personas: [] });
  assert.deepEqual(d.clientes.SofiaE, { plan: { semanas: [] }, estado: { 'tarea:s1-a': { at: 'x' } }, ultima: '2026-01-02' });
  assert.doesNotMatch(JSON.stringify(d), /privado|sofia@/);
  assert.equal(await (await ver('', mara)).text(), 'archivo /interno/');
  assert.equal(await (await ver('app.js', mara)).text(), 'archivo /interno/app.js');
  assert.equal((await ver('otra', mara)).status, 404);
});

test('guarda lo de Mara y valida', async () => {
  assert.equal((await pedir(mara, { put: { clave: 'nota:sofia', valor: 'hola' } })).s, 200);
  assert.deepEqual((await pedir(mara)).d.guardado, { 'nota:sofia': 'hola' });
  assert.equal((await pedir(mara, { put: { clave: 'nota:sofia', valor: null } })).s, 200);
  assert.deepEqual((await pedir(mara)).d.guardado, {});
  assert.equal((await pedir(mara, { put: { clave: 'base', valor: {} } })).s, 400);
  assert.equal((await pedir(mara, { put: { clave: 'nota:a', valor: 'x'.repeat(9000) } })).s, 413);
  assert.equal((await pedir(mara, { put: { clave: 'nota:a', valor: 'x' }, origin: 'https://otro.com' })).s, 403);
});
