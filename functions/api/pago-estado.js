// Consulta el estado de un pago de Mercado Pago. El navegador lo usa en /agendar/gracias
// para no fiarse solo de los parámetros de la URL. Sin MP_ACCESS_TOKEN responde verificado: false.

import {
  json,
  texto,
  paymentIdValido,
  tokenMp,
  leerPago,
  esPagoDiagnostico,
  pagoAprobado,
  MONTO_DIAGNOSTICO,
  MONEDA,
} from '../_lib/pagos.js';

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== 'GET') {
    return json({ ok: false, error: 'Método no permitido' }, 405, { allow: 'GET' });
  }

  const url = new URL(request.url);
  const paymentId = texto(url.searchParams.get('payment_id') || url.searchParams.get('collection_id'), 20);
  if (!paymentIdValido(paymentId)) {
    return json({ ok: false, error: 'payment_id inválido' }, 400);
  }

  const token = tokenMp(env);
  if (!token) {
    return json({
      ok: true,
      verificado: false,
      motivo: 'sin_token',
      payment_id: paymentId,
    });
  }

  try {
    const leido = await leerPago(token, paymentId);
    if (leido.error === 404) return json({ ok: false, verificado: true, aprobado: false, error: 'Pago no encontrado' }, 404);
    if (leido.error) {
      console.error(JSON.stringify({ event: 'pago_estado_mp', status: leido.error }));
      return json({ ok: false, error: 'No se pudo verificar el pago' }, 502);
    }
    const pago = leido.pago;
    const diagnostico = esPagoDiagnostico(pago);
    const aprobado = diagnostico && pagoAprobado(pago);
    return json({
      ok: true,
      verificado: true,
      aprobado,
      payment_id: String(pago.id ?? paymentId),
      status: texto(pago.status, 40),
      value: diagnostico ? MONTO_DIAGNOSTICO : Number(pago.transaction_amount) || null,
      currency: texto(pago.currency_id, 8) || MONEDA,
    });
  } catch {
    console.error(JSON.stringify({ event: 'pago_estado_mp', status: 0 }));
    return json({ ok: false, error: 'No se pudo verificar el pago' }, 502);
  }
}
