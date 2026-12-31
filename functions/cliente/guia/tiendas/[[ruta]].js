// maraschmitman.com/cliente/guia/tiendas/: mirar y editar las tiendas de las guías. Ni la página ni sus archivos salen
// sin la sesión de Mara, tampoco por la dirección .pages.dev. Los datos llegan aparte, de /api/cliente/tiendas.
import { CABECERAS_PRIVADAS, identidad } from '../../../_lib/acceso.js';

const ARCHIVOS = ['tiendas.js', 'tiendas.css'];

export async function onRequest({ request, env, params }) {
  const responder = (cuerpo, status) => new Response(cuerpo, { status, headers: { ...CABECERAS_PRIVADAS, 'content-type': 'text/plain; charset=utf-8' } });
  if (request.method !== 'GET' && request.method !== 'HEAD') return responder('', 405);
  if (!(await identidad(request, env))?.esMara) return responder('Esta página es privada.', 403);
  const ruta = (params.ruta || []).join('/');
  if (ruta && !ARCHIVOS.includes(ruta)) return responder('No existe.', 404);
  const res = await env.ASSETS.fetch(new URL(`/cliente/guia/tiendas/${ruta}`, request.url)), out = new Response(res.body, res);
  for (const [k, v] of Object.entries(CABECERAS_PRIVADAS)) out.headers.set(k, v);
  return out;
}
