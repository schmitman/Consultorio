// GET /api/cliente/guia?guia=flores|once|nacional&dias=7|30|0   totales de una guía de tiendas (0 = desde el principio)
// Solo Mara. La ruta queda dentro de lo que ya protege Cloudflare Access.

import { json } from '../../_lib/pagos.js';
import { identidad, CABECERAS_PRIVADAS } from '../../_lib/acceso.js';
import { GUIA, GUIAS, diaAr } from '../../_lib/conteo.js';

const responder = (d, s = 200) => json(d, s, CABECERAS_PRIVADAS);

export async function onRequestGet({ request, env }) {
  const quien = await identidad(request, env);
  if (!quien) return responder({ ok: false, error: 'sin_sesion' }, 401);
  if (!quien.esMara) return responder({ ok: false, error: 'solo_mara' }, 403);
  if (!env.DB_GUIA) return responder({ ok: false, error: 'sin_base' }, 503);
  const q = new URL(request.url).searchParams, { tabla, tiendas: nombres, otra } = GUIAS[Object.hasOwn(GUIAS, q.get('guia') ?? '') ? q.get('guia') : 'flores'];
  const dias = { 7: 7, 30: 30 }[q.get('dias')] || 0;
  const desde = dias ? diaAr(1 - dias) : '';
  try {
    const { results } = await env.DB_GUIA.prepare(`SELECT tienda, tipo, SUM(n) AS n FROM ${tabla} WHERE dia >= ? GROUP BY tienda, tipo`).bind(desde).all();
    const primero = await env.DB_GUIA.prepare(`SELECT MIN(dia) AS dia FROM ${tabla}`).first();
    let visitas = 0, aOtra = 0;
    const tiendas = {};
    for (const { tienda, tipo, n } of results) {
      if (tienda === GUIA) { if (tipo === 'visita') visitas = n; else if (tipo === otra) aOtra = n; }
      else (tiendas[tienda] ??= { nombre: nombres[tienda] || tienda })[tipo] = n;
    }
    return responder({ ok: true, desde: primero?.dia || null, visitas, otra: otra && aOtra, total: Object.keys(nombres).length, tiendas: Object.values(tiendas) });
  } catch {
    console.error(JSON.stringify({ event: 'guia_panel' }));
    return responder({ ok: false, error: 'interno' }, 500);
  }
}
