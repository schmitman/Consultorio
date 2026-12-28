// node --test scripts/cliente.test.mjs  (Node 22.13+). Datos inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onRequest } from '../functions/api/cliente/index.js';
import { onRequestGet } from '../functions/[cliente].js';

const EQUIPO = 'https://prueba.cloudflareaccess.com';
const sql = new DatabaseSync(':memory:');
sql.exec(readFileSync(new URL('./cliente-schema.sql', import.meta.url), 'utf8'));
const alta = sql.prepare('INSERT INTO clientes (slug, email, nombre, contenido) VALUES (?, ?, ?, ?)');
alta.run('SofiaE', 'sofia@ejemplo.com', 'Sofía', JSON.stringify({ secreto: 'de Sofía', plan: { semanas: [] } }));
alta.run('MartinE', 'martin@ejemplo.com', 'Martín', JSON.stringify({ secreto: 'de Martín' }));

const db = { prepare: (q) => { const st = sql.prepare(q); let a = []; const o = { bind: (...x) => { a = x; return o; }, first: async () => st.get(...a) ?? null, all: async () => ({ results: st.all(...a) }), run: async () => st.run(...a) }; return o; } };
const par = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const ajeno = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', par.publicKey)), kid: 'k1' };
globalThis.fetch = async (u) => { assert.equal(String(u), EQUIPO + '/cdn-cgi/access/certs'); return Response.json({ keys: [jwk] }); };
const env = { DB_CLIENTES: db, ACCESS_TEAM_DOMAIN: EQUIPO, ACCESS_AUD: 'aud1', MARA_EMAILS: 'mara@ejemplo.com', ASSETS: { fetch: async (u) => new Response('pagina ' + u.pathname) } };

const b64 = (x) => Buffer.from(x).toString('base64url');
async function token(email, cambios = {}, clave = par.privateKey) {
  const t = `${b64(JSON.stringify({ alg: 'RS256', kid: 'k1' }))}.${b64(JSON.stringify({ iss: EQUIPO, aud: ['aud1'], email, exp: Date.now() / 1000 + 600, ...cambios }))}`;
  return `${t}.${b64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', clave, new TextEncoder().encode(t))))}`;
}
const H = 'https://maraschmitman.com';
async function api(tk, { q = '', put, origin = H, env: e = env } = {}) {
  const headers = {}; if (tk) headers['cf-access-jwt-assertion'] = tk;
  const ini = { headers };
  if (put) { ini.method = 'PUT'; ini.body = JSON.stringify(put); headers['content-type'] = 'application/json'; headers.origin = origin; }
  const r = await onRequest({ request: new Request(`${H}/api/cliente${q}`, ini), env: e });
  return { s: r.status, d: await r.json(), r };
}
const ruta = (cliente, tk, e = env) => onRequestGet({ request: new Request(`${H}/${cliente}`, { headers: tk ? { 'cf-access-jwt-assertion': tk } : {} }), env: e, params: { cliente }, next: async () => new Response('sitio') });

test('sin token válido no sale nada', async () => {
  const malos = [null, 'a.b.c', await token('sofia@ejemplo.com', { aud: ['otra'] }), await token('sofia@ejemplo.com', { iss: 'https://otro.cloudflareaccess.com' }),
    await token('sofia@ejemplo.com', { exp: Date.now() / 1000 - 600 }), await token('sofia@ejemplo.com', {}, ajeno.privateKey)];
  const none = `${b64('{"alg":"none","kid":"k1"}')}.${b64(JSON.stringify({ iss: EQUIPO, aud: ['aud1'], email: 'mara@ejemplo.com', exp: 9e9 }))}.`;
  for (const t of [...malos, none]) { const { s, d } = await api(t); assert.equal(s, 401); assert.deepEqual(d, { ok: false, error: 'sin_sesion' }); }
  for (const falta of ['ACCESS_TEAM_DOMAIN', 'ACCESS_AUD']) assert.equal((await api(await token('mara@ejemplo.com'), { env: { ...env, [falta]: '' } })).s, 401);
});

test('cada cliente ve y escribe solo lo suyo', async () => {
  const sofia = await token('Sofia@Ejemplo.com');
  const a = await api(sofia, { q: '?c=MartinE' });
  assert.equal(a.d.contenido.secreto, 'de Sofía'); assert.equal(a.d.soloLectura, false);
  assert.match(a.r.headers.get('cache-control'), /no-store/);
  assert.equal((await api(sofia, { put: { clave: 'tarea:s1-a', valor: { at: 'x' }, slug: 'MartinE' } })).s, 200);
  assert.deepEqual((await api(sofia)).d.estado, { 'tarea:s1-a': { at: 'x' } });
  assert.deepEqual((await api(await token('martin@ejemplo.com'))).d.estado, {});
  assert.equal((await api(await token('nadie@ejemplo.com'))).s, 403);
});

test('Mara ve todo y no puede escribir', async () => {
  const mara = await token('mara@ejemplo.com');
  assert.equal((await api(mara)).d.clientes.length, 2);
  const uno = (await api(mara, { q: '?c=sofiae' })).d;
  assert.equal(uno.soloLectura, true); assert.equal(uno.contenido.secreto, 'de Sofía');
  assert.equal((await api(mara, { put: { clave: 'pitch-propio', valor: 'x' } })).s, 403);
});

test('valida lo que se guarda', async () => {
  const s = await token('sofia@ejemplo.com');
  assert.equal((await api(s, { put: { clave: 'contenido', valor: 1 } })).s, 400);
  assert.equal((await api(s, { put: { clave: 'nota:1', valor: 'x'.repeat(9000) } })).s, 413);
  assert.equal((await api(s, { put: { clave: 'nota:1', valor: 'x' }, origin: 'https://otro.com' })).s, 403);
  assert.equal((await api(s, { put: { clave: 'tarea:s1-a', valor: null } })).s, 200);
  assert.deepEqual((await api(s)).d.estado, {});
});

test('direcciones', async () => {
  const s = await token('sofia@ejemplo.com'), m = await token('mara@ejemplo.com');
  assert.equal(await (await ruta('cualquiera', s)).text(), 'sitio');
  assert.equal(await (await ruta('algo.png', s)).text(), 'sitio');
  assert.equal(await (await ruta('SofiaE', s, { ...env, DB_CLIENTES: undefined })).text(), 'sitio');
  assert.equal((await ruta('sofiae', null)).headers.get('location'), `${H}/SofiaE`);
  const sin = await ruta('SofiaE', null); assert.equal(sin.status, 403); assert.doesNotMatch(await sin.text(), /Sofía/);
  assert.equal(await (await ruta('SofiaE', s)).text(), 'pagina /cliente/');
  assert.equal((await ruta('MartinE', s)).status, 403);
  assert.equal((await ruta('cliente', s)).headers.get('location'), `${H}/SofiaE`);
  assert.equal(await (await ruta('cliente', m)).text(), 'pagina /cliente/');
});
