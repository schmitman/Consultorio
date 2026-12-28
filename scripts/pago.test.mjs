// Prueba las Functions de pago sin pegarle a Mercado Pago ni a GA4.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, writeFile, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = await mkdtemp(path.join(tmpdir(), 'pago-'));
await writeFile(path.join(dir, 'package.json'), '{"type":"module"}\n');
await mkdir(path.join(dir, '_lib'));
await mkdir(path.join(dir, 'api'));
await writeFile(path.join(dir, '_lib', 'pagos.js'), await readFile(path.join(raiz, 'functions/_lib/pagos.js')));
await writeFile(path.join(dir, 'api', 'pago-estado.js'), await readFile(path.join(raiz, 'functions/api/pago-estado.js')));
await writeFile(path.join(dir, 'api', 'mercadopago.js'), await readFile(path.join(raiz, 'functions/api/mercadopago.js')));

const estado = await import(pathToFileURL(path.join(dir, 'api', 'pago-estado.js')).href);
const webhook = await import(pathToFileURL(path.join(dir, 'api', 'mercadopago.js')).href);
const lib = await import(pathToFileURL(path.join(dir, '_lib', 'pagos.js')).href);

const fetchReal = globalThis.fetch;
const cachesReal = globalThis.caches;
let llamadas;
const cacheStore = new Map();

globalThis.caches = {
  default: {
    async match(req) {
      const key = typeof req === 'string' ? req : req.url;
      return cacheStore.has(key) ? new Response('1') : undefined;
    },
    async put(req) {
      const key = typeof req === 'string' ? req : req.url;
      cacheStore.set(key, true);
    },
  },
};

function mockFetch(handler) {
  llamadas = [];
  globalThis.fetch = async (url, init) => {
    const registro = { url: String(url), method: init?.method || 'GET', body: init?.body ? String(init.body) : '', headers: init?.headers || {} };
    llamadas.push(registro);
    return handler(registro, llamadas.length);
  };
}

function jsonRes(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });
}

test.afterEach(() => {
  globalThis.fetch = fetchReal;
});

test.after(async () => {
  globalThis.fetch = fetchReal;
  globalThis.caches = cachesReal;
  await rm(dir, { recursive: true, force: true });
});

const pagoOk = {
  id: 1234567890,
  status: 'approved',
  transaction_amount: 165000,
  currency_id: 'ARS',
  description: 'Diagnóstico 1 a 1 · Mara Schmitman',
};

test('pago-estado rechaza un id inválido', async () => {
  const res = await estado.onRequest({
    request: new Request('https://maraschmitman.com/api/pago-estado?payment_id=abc'),
    env: {},
  });
  assert.equal(res.status, 400);
});

test('pago-estado sin token no verifica contra Mercado Pago', async () => {
  mockFetch(() => { throw new Error('no debería llamar'); });
  const res = await estado.onRequest({
    request: new Request('https://maraschmitman.com/api/pago-estado?payment_id=1234567890'),
    env: {},
  });
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.verificado, false);
  assert.equal(llamadas.length, 0);
});

test('pago-estado confirma un diagnóstico aprobado', async () => {
  mockFetch(() => jsonRes(pagoOk));
  const res = await estado.onRequest({
    request: new Request('https://maraschmitman.com/api/pago-estado?payment_id=1234567890'),
    env: { MP_ACCESS_TOKEN: 'tok' },
  });
  const data = await res.json();
  assert.equal(data.verificado, true);
  assert.equal(data.aprobado, true);
  assert.equal(data.value, 165000);
});

test('pago-estado no aprueba un monto distinto', async () => {
  mockFetch(() => jsonRes({ ...pagoOk, transaction_amount: 1000 }));
  const res = await estado.onRequest({
    request: new Request('https://maraschmitman.com/api/pago-estado?payment_id=1234567890'),
    env: { MP_ACCESS_TOKEN: 'tok' },
  });
  const data = await res.json();
  assert.equal(data.aprobado, false);
});

test('webhook sin secretos responde 503', async () => {
  const res = await webhook.onRequest({
    request: new Request('https://maraschmitman.com/api/mercadopago?type=payment&data.id=1234567890', { method: 'POST', body: '{}' }),
    env: {},
  });
  assert.equal(res.status, 503);
});

test('webhook registra un pago aprobado en GA4 una sola vez', async () => {
  mockFetch((llamada) => {
    if (llamada.url.includes('api.mercadopago.com')) return jsonRes(pagoOk);
    if (llamada.url.includes('google-analytics.com')) return new Response(null, { status: 204 });
    return jsonRes({ ok: false }, 500);
  });
  const env = { MP_ACCESS_TOKEN: 'tok', GA_API_SECRET: 'sec' };
  const req = () => new Request('https://maraschmitman.com/api/mercadopago', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ type: 'payment', data: { id: '1234567890' } }),
  });
  const primera = await webhook.onRequest({ request: req(), env });
  const data1 = await primera.json();
  assert.equal(primera.status, 200);
  assert.equal(data1.registrado, true);
  const ga = llamadas.find((l) => l.url.includes('google-analytics.com'));
  assert.ok(ga);
  const cuerpo = JSON.parse(ga.body);
  assert.equal(cuerpo.events[0].name, 'pago_aprobado');
  assert.equal(cuerpo.events[0].params.transaction_id, '1234567890');
  assert.equal(cuerpo.events[0].params.origen, 'webhook');

  const segunda = await webhook.onRequest({ request: req(), env });
  const data2 = await segunda.json();
  assert.equal(data2.duplicado, true);
});

test('webhook ignora un pago pendiente', async () => {
  mockFetch((llamada) => {
    if (llamada.url.includes('api.mercadopago.com')) return jsonRes({ ...pagoOk, id: 1234567891, status: 'pending' });
    throw new Error('no debería avisar a GA4');
  });
  const res = await webhook.onRequest({
    request: new Request('https://maraschmitman.com/api/mercadopago?type=payment&data.id=1234567891', { method: 'POST', body: '{}' }),
    env: { MP_ACCESS_TOKEN: 'tok', GA_API_SECRET: 'sec' },
  });
  const data = await res.json();
  assert.equal(data.ignorado, true);
});

test('la firma del webhook se valida cuando hay secreto', async () => {
  const secret = 'clave';
  const dataId = '1234567890';
  const ts = '1704908010';
  const requestId = 'req-1';
  const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const firma = [...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(manifest)))]
    .map((b) => b.toString(16).padStart(2, '0')).join('');
  const ok = await lib.firmaWebhookValida({
    secret,
    xSignature: `ts=${ts},v1=${firma}`,
    xRequestId: requestId,
    dataId,
  });
  const mal = await lib.firmaWebhookValida({
    secret,
    xSignature: `ts=${ts},v1=${'0'.repeat(64)}`,
    xRequestId: requestId,
    dataId,
  });
  assert.equal(ok, true);
  assert.equal(mal, false);
});
