// Lógica compartida para verificar pagos de Mercado Pago y avisar a GA4.
// El Access Token y el secreto de Measurement Protocol viven solo en variables de Pages.

export const GA_ID = 'G-5FGSC124M0';
export const MONTO_DIAGNOSTICO = 165000;
export const MONEDA = 'ARS';
export const TITULO_PAGO = 'Diagnóstico 1 a 1';

export function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });
}

export function texto(valor, max) {
  if (typeof valor !== 'string' && typeof valor !== 'number') return '';
  return String(valor).replace(/\u0000/g, '').trim().slice(0, max);
}

export function paymentIdValido(id) {
  return /^[0-9]{6,20}$/.test(id);
}

export function tokenMp(env) {
  return texto(env?.MP_ACCESS_TOKEN, 300);
}

export function secretoGa(env) {
  return texto(env?.GA_API_SECRET, 200);
}

export function secretoWebhook(env) {
  return texto(env?.MP_WEBHOOK_SECRET, 200);
}

export async function leerPago(token, paymentId) {
  const res = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
    headers: { authorization: `Bearer ${token}`, accept: 'application/json' },
  });
  if (res.status === 404) return { error: 404 };
  if (!res.ok) return { error: res.status };
  const pago = await res.json().catch(() => null);
  if (!pago || typeof pago !== 'object') return { error: 502 };
  return { pago };
}

export function esPagoDiagnostico(pago) {
  if (!pago || typeof pago !== 'object') return false;
  const monto = Number(pago.transaction_amount);
  const moneda = texto(pago.currency_id, 8).toUpperCase();
  const titulo = `${texto(pago.description, 200)} ${texto(pago.additional_info?.items?.[0]?.title, 200)}`;
  if (!Number.isFinite(monto) || Math.round(monto) !== MONTO_DIAGNOSTICO) return false;
  if (moneda && moneda !== MONEDA) return false;
  if (titulo.trim() && !titulo.toLowerCase().includes('diagn')) return false;
  return true;
}

export function pagoAprobado(pago) {
  return texto(pago?.status, 40) === 'approved';
}

function hex(buffer) {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function iguales(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

export async function firmaWebhookValida({ secret, xSignature, xRequestId, dataId }) {
  if (!secret) return true;
  if (!xSignature || !dataId) return false;
  const partes = Object.fromEntries(
    xSignature.split(',').map((p) => {
      const [k, ...rest] = p.trim().split('=');
      return [k, rest.join('=')];
    }),
  );
  const ts = texto(partes.ts, 20);
  const v1 = texto(partes.v1, 128).toLowerCase();
  if (!ts || !v1) return false;
  const id = /[a-zA-Z]/.test(dataId) ? dataId.toLowerCase() : dataId;
  let manifest = `id:${id};`;
  if (xRequestId) manifest += `request-id:${xRequestId};`;
  manifest += `ts:${ts};`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const firma = hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(manifest)));
  return iguales(firma, v1);
}

export async function yaRegistrado(paymentId) {
  try {
    const cache = caches.default;
    const hit = await cache.match(claveCache(paymentId));
    return !!hit;
  } catch {
    return false;
  }
}

export async function marcarRegistrado(paymentId) {
  try {
    const cache = caches.default;
    await cache.put(
      claveCache(paymentId),
      new Response('1', { headers: { 'cache-control': 'max-age=2592000' } }),
    );
  } catch { /* sin Cache API: GA4 igual recibe transaction_id */ }
}

function claveCache(paymentId) {
  return new Request(`https://maraschmitman.com/internal/pago-aprobado/${paymentId}`);
}

export async function enviarPagoGa4({ apiSecret, paymentId, value, currency, origen }) {
  const clientId = `mp.${paymentId}`;
  const body = {
    client_id: clientId,
    events: [
      {
        name: 'pago_aprobado',
        params: {
          payment_id: String(paymentId),
          transaction_id: String(paymentId),
          value: Number(value) || MONTO_DIAGNOSTICO,
          currency: currency || MONEDA,
          origen,
        },
      },
    ],
  };
  const url = `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(GA_ID)}&api_secret=${encodeURIComponent(apiSecret)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.ok;
}
