// Webhook de Mercado Pago. Cuando un pago del Diagnóstico queda approved, manda
// pago_aprobado a GA4 por Measurement Protocol. Requiere MP_ACCESS_TOKEN y GA_API_SECRET.
// MP_WEBHOOK_SECRET es opcional: si está, se valida la firma x-signature.

import {
  json,
  texto,
  paymentIdValido,
  tokenMp,
  secretoGa,
  secretoWebhook,
  leerPago,
  esPagoDiagnostico,
  pagoAprobado,
  firmaWebhookValida,
  yaRegistrado,
  marcarRegistrado,
  enviarPagoGa4,
  MONTO_DIAGNOSTICO,
  MONEDA,
} from '../_lib/pagos.js';

async function leerCuerpo(request) {
  if (!request.body) return {};
  const crudo = await request.text();
  if (!crudo || crudo.length > 16 * 1024) return {};
  try {
    const data = JSON.parse(crudo);
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch {
    return {};
  }
}

function idDesde(url, body) {
  const candidatos = [
    url.searchParams.get('data.id'),
    url.searchParams.get('id'),
    body?.data?.id,
    body?.id,
  ];
  for (const c of candidatos) {
    const id = texto(c, 20);
    if (paymentIdValido(id)) return id;
  }
  return '';
}

function esAvisoDePago(url, body) {
  const tipo = texto(url.searchParams.get('type') || url.searchParams.get('topic') || body?.type || body?.topic || body?.action, 80).toLowerCase();
  if (!tipo) return true;
  return tipo.includes('payment');
}

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== 'POST' && request.method !== 'GET') {
    return json({ ok: false, error: 'Método no permitido' }, 405, { allow: 'GET, POST' });
  }

  const url = new URL(request.url);
  const body = request.method === 'POST' ? await leerCuerpo(request) : {};
  if (!esAvisoDePago(url, body)) return json({ ok: true, ignorado: true });

  const paymentId = idDesde(url, body);
  if (!paymentId) return json({ ok: true, ignorado: true });

  const secret = secretoWebhook(env);
  if (secret) {
    const valida = await firmaWebhookValida({
      secret,
      xSignature: request.headers.get('x-signature') || '',
      xRequestId: request.headers.get('x-request-id') || '',
      dataId: url.searchParams.get('data.id') || paymentId,
    });
    if (!valida) return json({ ok: false, error: 'Firma inválida' }, 401);
  }

  const token = tokenMp(env);
  const apiSecret = secretoGa(env);
  if (!token || !apiSecret) {
    console.error(JSON.stringify({ event: 'mp_webhook_sin_config', token: !!token, ga: !!apiSecret }));
    return json({ ok: false, error: 'Falta configurar MP_ACCESS_TOKEN y GA_API_SECRET' }, 503);
  }

  try {
    if (await yaRegistrado(paymentId)) return json({ ok: true, duplicado: true });

    const leido = await leerPago(token, paymentId);
    if (leido.error === 404) return json({ ok: true, ignorado: true });
    if (leido.error) {
      console.error(JSON.stringify({ event: 'mp_webhook_pago', status: leido.error }));
      return json({ ok: false, error: 'No se pudo leer el pago' }, 502);
    }

    const pago = leido.pago;
    if (!pagoAprobado(pago) || !esPagoDiagnostico(pago)) {
      return json({ ok: true, ignorado: true, status: texto(pago.status, 40) });
    }

    const enviado = await enviarPagoGa4({
      apiSecret,
      paymentId: String(pago.id ?? paymentId),
      value: MONTO_DIAGNOSTICO,
      currency: texto(pago.currency_id, 8) || MONEDA,
      origen: 'webhook',
    });
    if (!enviado) {
      console.error(JSON.stringify({ event: 'mp_webhook_ga4', payment_id: paymentId }));
      return json({ ok: false, error: 'No se pudo registrar en GA4' }, 502);
    }

    await marcarRegistrado(paymentId);
    return json({ ok: true, registrado: true });
  } catch {
    console.error(JSON.stringify({ event: 'mp_webhook', status: 0 }));
    return json({ ok: false, error: 'Error al procesar el aviso' }, 502);
  }
}
