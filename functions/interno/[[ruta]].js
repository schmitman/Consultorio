// maraschmitman.com/interno: el tablero de Mara. Ni la página ni sus archivos salen sin su sesión,
// tampoco por la dirección .pages.dev. Los datos llegan aparte, de /api/interno.

import { CABECERAS_PRIVADAS } from '../_lib/acceso.js';
import { esInterno } from '../_lib/interno.js';

const ARCHIVOS = ['app.js', 'flor.js', 'estilo.css', 'lupinos.jpg'];

export async function onRequest({ request, env, params }) {
  const responder = (cuerpo, status, tipo = 'text/plain; charset=utf-8') => new Response(cuerpo, { status, headers: { ...CABECERAS_PRIVADAS, 'content-type': tipo } });
  if (request.method !== 'GET' && request.method !== 'HEAD') return responder('', 405);
  if (!(await esInterno(request, env))) return responder('Esta página es privada.', 403);
  const ruta = (params.ruta || []).join('/');
  if (ruta && !ARCHIVOS.includes(ruta)) return responder('No existe.', 404);
  const res = await env.ASSETS.fetch(new URL(`/interno/${ruta}`, request.url));
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(CABECERAS_PRIVADAS)) out.headers.set(k, v);
  return out;
}
