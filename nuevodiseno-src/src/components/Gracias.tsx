import React, { useEffect, useState } from 'react';
import { AGENDA, EMAIL, mailto } from '../content';
import { trackPagoAprobado } from '../analytics';

const sitio = import.meta.env.BASE_URL;

const comprobante = mailto(
  'Comprobante: Diagnóstico 1 a 1',
  'Hola Mara,\n\nTe mando el comprobante de la transferencia para el Diagnóstico 1 a 1.\n\nNombre y apellido:\nDía y horario que reservé:\n\n(Adjuntá el comprobante a este mail)\n',
);

type Estado = 'cargando' | 'aprobado' | 'pendiente' | 'rechazado' | 'sin_datos';

function leerRetorno() {
  const q = new URLSearchParams(window.location.search);
  const paymentId = (q.get('payment_id') || q.get('collection_id') || '').trim();
  const status = (q.get('status') || q.get('collection_status') || '').trim().toLowerCase();
  return { paymentId, status };
}

async function verificar(paymentId: string) {
  const res = await fetch(`/api/pago-estado?payment_id=${encodeURIComponent(paymentId)}`);
  const data = await res.json().catch(() => null);
  return { httpOk: res.ok, data };
}

export const Gracias: React.FC = () => {
  const [estado, setEstado] = useState<Estado>('cargando');

  useEffect(() => {
    const { paymentId, status } = leerRetorno();
    if (!paymentId && !status) {
      setEstado('sin_datos');
      return;
    }

    let cancelado = false;
    (async () => {
      let aprobado = status === 'approved';
      let origen = 'retorno';

      if (paymentId) {
        try {
          const { data } = await verificar(paymentId);
          if (data?.verificado === true) {
            aprobado = data.aprobado === true;
            origen = 'retorno_verificado';
          } else if (data?.verificado === false && status && status !== 'approved') {
            aprobado = false;
          }
        } catch {
          // Si la verificación no responde, se usa el estado que mandó Mercado Pago en la URL.
        }
      }

      if (cancelado) return;

      if (aprobado && paymentId) {
        trackPagoAprobado({
          payment_id: paymentId,
          value: AGENDA.montoNumero,
          currency: AGENDA.moneda,
          origen,
        });
        setEstado('aprobado');
        return;
      }

      if (status === 'pending' || status === 'in_process') {
        setEstado('pendiente');
        return;
      }
      if (status === 'rejected' || status === 'cancelled' || status === 'refunded') {
        setEstado('rechazado');
        return;
      }
      setEstado(aprobado ? 'aprobado' : 'sin_datos');
    })();

    return () => { cancelado = true; };
  }, []);

  return (
    <div className="min-h-dvh watercolor-paper-bg">
      <header className="px-5 sm:px-10 h-14 flex items-center justify-between border-b hairline bg-paper/85">
        <a href={sitio} className="font-serif text-2xl text-ink leading-none" aria-label="Volver al sitio">MS<span className="dot">.</span></a>
        <a href={`${sitio}agendar/`} className="text-sm text-muted hover:text-ink">← Volver a agendar</a>
      </header>

      <main className="max-w-3xl mx-auto px-5 sm:px-10 py-12 lg:py-16">
        <p className="mono">Diagnóstico 1 a 1 · calibración y posicionamiento</p>

        {estado === 'cargando' && (
          <>
            <h1 className="text-5xl sm:text-6xl leading-[1.02] mt-3">Estamos confirmando el <em>pago</em><span className="dot">.</span></h1>
            <p className="text-lg text-ink mt-4 max-w-xl">Un momento, por favor.</p>
          </>
        )}

        {estado === 'aprobado' && (
          <>
            <h1 className="text-5xl sm:text-6xl leading-[1.02] mt-3">Pago <em>recibido</em><span className="dot">.</span></h1>
            <p className="text-lg text-ink mt-4 max-w-xl">
              El Diagnóstico 1 a 1 quedó pago. Mandame el comprobante y el horario que elegiste, y te confirmo la cita por mail.
            </p>
            <a href={comprobante} className="btn btn-dark mt-7">Enviar comprobante a Mara →</a>
          </>
        )}

        {estado === 'pendiente' && (
          <>
            <h1 className="text-5xl sm:text-6xl leading-[1.02] mt-3">El pago quedó <em>pendiente</em><span className="dot">.</span></h1>
            <p className="text-lg text-ink mt-4 max-w-xl">
              Cuando Mercado Pago lo acredite, mandame el comprobante y el horario que elegiste. Te confirmo la cita por mail.
            </p>
            <a href={`${sitio}agendar/`} className="btn btn-dark mt-7">Volver a agendar →</a>
          </>
        )}

        {estado === 'rechazado' && (
          <>
            <h1 className="text-5xl sm:text-6xl leading-[1.02] mt-3">El pago no se <em>completó</em><span className="dot">.</span></h1>
            <p className="text-lg text-ink mt-4 max-w-xl">
              Podés intentar de nuevo desde la página de agenda, con Mercado Pago o con transferencia al alias.
            </p>
            <a href={`${sitio}agendar/`} className="btn btn-dark mt-7">Volver a agendar →</a>
          </>
        )}

        {estado === 'sin_datos' && (
          <>
            <h1 className="text-5xl sm:text-6xl leading-[1.02] mt-3">Seguimos con la <em>reserva</em><span className="dot">.</span></h1>
            <p className="text-lg text-ink mt-4 max-w-xl">
              Si ya pagaste, mandame el comprobante y el horario que elegiste. Te confirmo la cita por mail.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href={comprobante} className="btn btn-dark">Enviar comprobante a Mara →</a>
              <a href={`${sitio}agendar/`} className="btn-link">Volver a agendar</a>
            </div>
          </>
        )}

        <p className="mt-14 pt-6 border-t hairline text-sm text-muted">
          ¿Dudas? Escribime a <a href={mailto('Consulta: diagnóstico 1 a 1')} className="text-ink underline underline-offset-4">{EMAIL}</a>.
        </p>
      </main>
    </div>
  );
};
