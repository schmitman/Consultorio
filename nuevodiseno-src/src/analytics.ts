// Medición del sitio.
// - Cloudflare Web Analytics se activa desde el panel de Cloudflare Pages (no requiere código).
// - Google Analytics 4: pegar el ID de medición (G-XXXXXXX) en GA_ID. Vacío = no carga nada.
export const GA_ID = 'G-5FGSC124M0';

type Gtag = (...args: unknown[]) => void;
declare global { interface Window { dataLayer: unknown[]; gtag?: Gtag } }

export function initAnalytics() {
  if (!GA_ID || typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); } as Gtag;
  window.gtag('js', new Date());
  // page_view lo mandamos a mano porque el sitio cambia de sección con #hash
  window.gtag('config', GA_ID, { send_page_view: false });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(s);

  // Cualquier click en un mailto cuenta como contacto (conversión), con el asunto como etiqueta
  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement)?.closest?.('a[href^="mailto:"]') as HTMLAnchorElement | null;
    if (!a) return;
    const subject = new URL(a.href.replace('mailto:', 'http://x/')).searchParams.get('subject') || 'sin asunto';
    track('contacto_mail', { asunto: subject });
  }, { capture: true });
}

export function track(event: string, params: Record<string, unknown> = {}) {
  window.gtag?.('event', event, params);
}

export function trackView(view: string) {
  track('page_view', {
    page_title: `Mara Schmitman | ${view}`,
    page_location: `${location.origin}/${view === 'inicio' ? '' : '#' + view}`,
  });
}

// Clics hacia /agendar, distinguibles por sección (inicio, caminos, programas, bot).
export function trackCtaAgendar(ubicacion: string) {
  track('cta_agendar', { ubicacion });
}

const PAGOS_KEY = 'ms_pago_aprobado';

export function pagoYaRegistrado(paymentId: string) {
  try {
    const raw = localStorage.getItem(PAGOS_KEY);
    const ids = raw ? JSON.parse(raw) as unknown : [];
    return Array.isArray(ids) && ids.includes(paymentId);
  } catch {
    return false;
  }
}

export function marcarPagoRegistrado(paymentId: string) {
  try {
    const raw = localStorage.getItem(PAGOS_KEY);
    const ids = raw ? JSON.parse(raw) as unknown : [];
    const lista = Array.isArray(ids) ? ids.filter((x) => typeof x === 'string') : [];
    if (!lista.includes(paymentId)) lista.push(paymentId);
    localStorage.setItem(PAGOS_KEY, JSON.stringify(lista.slice(-40)));
  } catch { /* sin storage: el evento igual se manda una vez en esta carga */ }
}

// Pago real aprobado. Distinto de pago_mercadopago, que solo marca el clic al link de pago.
export function trackPagoAprobado(params: {
  payment_id: string;
  value?: number;
  currency?: string;
  origen: string;
}) {
  if (!params.payment_id || pagoYaRegistrado(params.payment_id)) return false;
  track('pago_aprobado', {
    payment_id: params.payment_id,
    transaction_id: params.payment_id,
    value: params.value,
    currency: params.currency,
    origen: params.origen,
  });
  marcarPagoRegistrado(params.payment_id);
  return true;
}
