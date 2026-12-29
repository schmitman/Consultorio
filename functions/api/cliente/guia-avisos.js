// GET  /api/cliente/guia-avisos            los avisos de errores de la guía, del más nuevo al más viejo
// POST /api/cliente/guia-avisos { borrar } borra uno, cuando ya está resuelto
// Solo Mara. La ruta queda dentro de lo que ya protege Cloudflare Access.

import { json } from '../../_lib/pagos.js';
import { identidad, CABECERAS_PRIVADAS } from '../../_lib/acceso.js';
import { PARTES } from '../../_lib/avisos.js';
import { TIENDAS } from '../../_lib/tiendas-guia.js';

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
      const id = (await request.json().catch(() => null))?.borrar;
      if (!Number.isSafeInteger(id)) return responder({ ok: false, error: 'id' }, 400);
      await env.DB_GUIA.prepare('DELETE FROM avisos WHERE id = ?').bind(id).run();
    }
    const { results } = await env.DB_GUIA.prepare('SELECT id, cuando, texto, parte, tienda, equipo FROM avisos ORDER BY id DESC LIMIT 300').all();
    return responder({ ok: true, avisos: results.map((a) => ({ id: a.id, cuando: a.cuando, texto: a.texto, donde: TIENDAS[a.tienda] || PARTES[a.parte] || '', equipo: a.equipo })) });
  } catch {
    console.error(JSON.stringify({ event: 'guia_avisos_panel' }));
    return responder({ ok: false, error: 'interno' }, 500);
  }
}
