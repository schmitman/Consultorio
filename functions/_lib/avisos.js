// Avisos de errores de la guía de tiendas.
export const PARTES = { tarjetas: 'las tarjetas', lista: 'la lista A a Z', mapa: 'el mapa', ficha: 'la ficha de una tienda' };
export const PARTES_NACIONAL = { soga: 'la soga', fichas: 'las fichas', ficha: 'la ficha de una marca' }; // Ropa argentina
export const LARGO = 600;
export const TOPE_DIARIO = 100;

// Del navegador queda solo el nombre y el sistema, sin versiones.
export function equipo(ua = '', ancho) {
  const nav = [[/Instagram/, 'Instagram'], [/FBAN|FBAV/, 'Facebook'], [/Edg/, 'Edge'], [/OPR|Opera/, 'Opera'], [/SamsungBrowser/, 'Samsung Internet'], [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']].find(([r]) => r.test(ua))?.[1] || 'Otro navegador';
  const sis = [[/iPhone|iPod/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/Windows/, 'Windows'], [/Mac OS X/, 'Mac'], [/CrOS/, 'Chromebook'], [/Linux/, 'Linux']].find(([r]) => r.test(ua))?.[1];
  const px = Number.isInteger(ancho) && ancho > 0 && ancho < 10000 ? `, pantalla de ${ancho}` : '';
  return nav + (sis ? ` en ${sis}` : '') + px;
}
export const limpiarTexto = (t) => (typeof t === 'string' ? t.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, ' ').replace(/\n{3,}/g, '\n\n').trim() : '');
