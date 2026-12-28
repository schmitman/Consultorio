// maraschmitman.com/<Cliente> y maraschmitman.com/cliente (la lista de Mara).
// Los nombres de los clientes viven en la base, nunca en este repo, que es público.
// Cualquier otra dirección sigue de largo hacia el sitio de siempre.

import { identidad, CABECERAS_PRIVADAS } from './_lib/acceso.js';

const SITIO = 'https://maraschmitman.com';

function aviso(titulo, texto, status) {
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${titulo}</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#F5F5F4;color:#232323;font:17px/1.6 system-ui,sans-serif}main{max-width:30rem;padding:2rem}h1{font:500 2.4rem/1.1 Georgia,serif;margin:0 0 1rem}a{color:inherit}</style></head><body><main><h1>${titulo}</h1><p>${texto}</p></main></body></html>`;
  return new Response(html, { status, headers: { ...CABECERAS_PRIVADAS, 'content-type': 'text/html; charset=utf-8' } });
}

async function pagina(context) {
  const res = await context.env.ASSETS.fetch(new URL('/cliente/', context.request.url));
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(CABECERAS_PRIVADAS)) out.headers.set(k, v);
  return out;
}

export async function onRequestGet(context) {
  const { request, env, params } = context;
  const pedido = String(params.cliente || '');
  const db = env.DB_CLIENTES;
  if (!db || !/^[a-z][a-z0-9-]{1,40}$/i.test(pedido)) return context.next();

  const puerta = pedido.toLowerCase() === 'cliente';
  let ficha = null;
  if (!puerta) {
    try {
      ficha = await db.prepare('SELECT slug, email FROM clientes WHERE slug = ? COLLATE NOCASE AND activo = 1').bind(pedido).first();
    } catch {
      console.error(JSON.stringify({ event: 'cliente_ruta' }));
    }
    if (!ficha) return context.next();
    if (ficha.slug !== pedido) return Response.redirect(new URL(`/${ficha.slug}`, request.url).toString(), 302);
  }

  const quien = await identidad(request, env);
  if (!quien) {
    const destino = `${SITIO}/${ficha ? ficha.slug : 'cliente'}`;
    return aviso('Falta entrar con tu mail', `Este espacio se abre desde <a href="${destino}">${destino.slice(8)}</a>.`, 403);
  }
  if (quien.esMara) return pagina(context);
  if (ficha) {
    if (ficha.email === quien.email) return pagina(context);
    return aviso('Este espacio es de otra persona', 'Entraste con un mail que no corresponde a esta dirección. <a href="/cdn-cgi/access/logout">Salir y probar con otro mail</a>.', 403);
  }
  const propia = await db.prepare('SELECT slug FROM clientes WHERE email = ? AND activo = 1').bind(quien.email).first();
  if (propia) return Response.redirect(new URL(`/${propia.slug}`, request.url).toString(), 302);
  return aviso('Todavía no tenés un espacio', 'Si te parece un error, escribile a Mara.', 403);
}
