// Lo común al contador de la guía de tiendas y a su panel.
export const GUIA = 'guia';
export const DE_GUIA = ['visita', 'once']; // lo que se cuenta de la página entera: visitas y toques al botón de la guía de Once
export const TIPOS = ['vio', 'ficha', 'toco', 'whatsapp', 'web', 'instagram', 'otro'];

// Día en Argentina (UTC-3 todo el año), con un corrimiento opcional en días.
export const diaAr = (corrido = 0, ahora = Date.now()) => new Date(ahora - 3 * 3600e3 + corrido * 864e5).toISOString().slice(0, 10);
