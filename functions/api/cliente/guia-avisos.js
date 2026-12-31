// GET  /api/cliente/guia-avisos            los avisos de errores de Flores y de Ropa argentina, del más nuevo al más viejo
// POST /api/cliente/guia-avisos { borrar, guia } borra uno, cuando ya está resuelto
// Solo Mara. La ruta queda dentro de lo que ya protege Cloudflare Access.

import { json } from '../../_lib/pagos.js';
import { identidad, CABECERAS_PRIVADAS } from '../../_lib/acceso.js';
import { PARTES, PARTES_NACIONAL } from '../../_lib/avisos.js';
import { TIENDAS } from '../../_lib/tiendas-guia.js';
import { MARCAS } from '../../_lib/marcas-nacional.js';

const TABLA = { flores: 'avisos', nacional: 'avisos_nacional' }, DE = { flores: ['Flores', TIENDAS, PARTES], nacional: ['Ropa argentina', MARCAS, PARTES_NACIONAL] };
const responder = (d, s = 200) => json(d, s, CABECERAS_PRIVADAS);

export async function onRequest({ request, env }) {
  if (request.method !== 'GET' && request.method !== 'POST') return responder({ ok: false, error: 'metodo' }, 405);
  const quien = await identidad(request, env);
  if (!quien) return responder({ ok: false, error: 'sin_sesion' }, 401);
  if (!quien.esMara) return responder({ ok: false, error: 'solo_mara' }, 403);
  if (!env.DB_GUIA) return responder({ ok: false, error: 'sin_base' }, 503);
  try {
    if (request.method === 'POST') {
      if (request.headers.get('origin') !== new URL(request.url).origin) return responder({ ok: false, error: 'origen' }, 403);
      const d = await request.json().catch(() => null), id = d?.borrar, guia = d?.guia ?? 'flores';
      if (!Number.isSafeInteger(id) || !Object.hasOwn(TABLA, guia)) return responder({ ok: false, error: 'id' }, 400);
      await env.DB_GUIA.prepare(`DELETE FROM ${TABLA[guia]} WHERE id = ?`).bind(id).run();
    }
    const { results } = await env.DB_GUIA.prepare(`${Object.entries(TABLA).map(([g, t]) => `SELECT '${g}' AS guia, id, cuando, texto, parte, tienda, equipo FROM ${t}`).join(' UNION ALL ')} ORDER BY cuando DESC, id DESC LIMIT 300`).all();
    return responder({ ok: true, avisos: results.map((a) => { const [nombre, cuales, partes] = DE[a.guia]; return { guia: a.guia, id: a.id, cuando: a.cuando, texto: a.texto, donde: [nombre, Object.hasOwn(cuales, a.tienda) ? cuales[a.tienda] : partes[a.parte]].filter(Boolean).join(', '), equipo: a.equipo }; }) });
  } catch {
    console.error(JSON.stringify({ event: 'guia_avisos_panel' }));
    return responder({ ok: false, error: 'interno' }, 500);
  }
}
