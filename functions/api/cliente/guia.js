// GET /api/cliente/guia?dias=7|30|0   totales de la guía de tiendas (0 = desde el principio)
// Solo Mara. La ruta queda dentro de lo que ya protege Cloudflare Access.

import { json } from '../../_lib/pagos.js';
import { identidad, CABECERAS_PRIVADAS } from '../../_lib/acceso.js';
import { GUIA, diaAr } from '../../_lib/conteo.js';
import { TIENDAS } from '../../_lib/tiendas-guia.js';

const responder = (d, s = 200) => json(d, s, CABECERAS_PRIVADAS);

export async function onRequestGet({ request, env }) {
  const quien = await identidad(request, env);
  if (!quien) return responder({ ok: false, error: 'sin_sesion' }, 401);
  if (!quien.esMara) return responder({ ok: false, error: 'solo_mara' }, 403);
  if (!env.DB_GUIA) return responder({ ok: false, error: 'sin_base' }, 503);
  const dias = { 7: 7, 30: 30 }[new URL(request.url).searchParams.get('dias')] || 0;
  const desde = dias ? diaAr(1 - dias) : '';
  try {
    const { results } = await env.DB_GUIA.prepare('SELECT tienda, tipo, SUM(n) AS n FROM conteo WHERE dia >= ? GROUP BY tienda, tipo').bind(desde).all();
    const primero = await env.DB_GUIA.prepare('SELECT MIN(dia) AS dia FROM conteo').first();
    let visitas = 0, once = 0;
    const tiendas = {};
    for (const { tienda, tipo, n } of results) {
      if (tienda === GUIA) { if (tipo === 'visita') visitas = n; else if (tipo === 'once') once = n; }
      else (tiendas[tienda] ??= { nombre: TIENDAS[tienda] || tienda })[tipo] = n;
    }
    return responder({ ok: true, desde: primero?.dia || null, visitas, once, total: Object.keys(TIENDAS).length, tiendas: Object.values(tiendas) });
  } catch {
    console.error(JSON.stringify({ event: 'guia_panel' }));
    return responder({ ok: false, error: 'interno' }, 500);
  }
}
