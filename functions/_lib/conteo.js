// Lo común al contador de las guías de tiendas (Flores, Once y Ropa argentina) y a su panel.
import { TIENDAS as FLORES } from './tiendas-guia.js';
import { TIENDAS as ONCE } from './tiendas-once.js';
import { MARCAS } from './marcas-nacional.js';

export const GUIA = 'guia'; // la página entera
// Cada guía suma en su propia tabla: hay tiendas con el mismo id en las dos.
// otra: el tipo que cuenta los toques al botón que lleva a la otra guía.
export const GUIAS = {
  flores: { tabla: 'conteo', tiendas: FLORES, otra: 'once' },
  once: { tabla: 'conteo_once', tiendas: ONCE, otra: 'flores' },
  nacional: { tabla: 'conteo_nacional', tiendas: MARCAS }, // sin botón a otra guía
};
export const TIPOS = ['vio', 'ficha', 'toco', 'whatsapp', 'web', 'instagram', 'otro'];

// Día en Argentina (UTC-3 todo el año), con un corrimiento opcional en días.
export const diaAr = (corrido = 0, ahora = Date.now()) => new Date(ahora - 3 * 3600e3 + corrido * 864e5).toISOString().slice(0, 10);
