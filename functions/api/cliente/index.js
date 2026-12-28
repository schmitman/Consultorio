// GET  /api/cliente          el cliente recibe lo suyo; Mara, la lista
// GET  /api/cliente?c=slug   Mara mira el espacio de un cliente (solo lectura)
// PUT  /api/cliente          el cliente guarda { clave, valor }; valor null borra
// Cada cliente queda atado al mail validado: nunca se confía en un nombre que mande el navegador.

import { json } from '../../_lib/pagos.js';
import { identidad, CABECERAS_PRIVADAS } from '../../_lib/acceso.js';

const CLAVE = /^(tarea|post|nota):[a-z0-9-]{1,40}$|^(cierre|cierre-propio|pitch-propio|practicas)$/;
const MAX_VALOR = 8000;
const MAX_CLAVES = 600;

const responder = (d, s = 200) => json(d, s, CABECERAS_PRIVADAS);
const parse = (s, si) => { try { return JSON.parse(s); } catch { return si; } };

async function estadoDe(db, slug) {
  const { results } = await db.prepare('SELECT clave, valor, actualizado FROM estado WHERE slug = ?').bind(slug).all();
  const estado = {};
  let ultima = null;
  for (const f of results) {
    estado[f.clave] = parse(f.valor, null);
    if (!ultima || f.actualizado > ultima) ultima = f.actualizado;
  }
  return { estado, ultima };
}

async function espacio(db, ficha, soloLectura) {
  const { estado, ultima } = await estadoDe(db, ficha.slug);
  return responder({ ok: true, vista: 'cliente', soloLectura, slug: ficha.slug, nombre: ficha.nombre, contenido: parse(ficha.contenido, {}), estado, ultima });
}

export async function onRequest({ request, env }) {
  const db = env.DB_CLIENTES;
  const quien = await identidad(request, env);
  if (!quien) return responder({ ok: false, error: 'sin_sesion' }, 401);
  if (!db) return responder({ ok: false, error: 'sin_base' }, 503);

  try {
    if (request.method === 'GET') {
      if (quien.esMara) {
        const c = new URL(request.url).searchParams.get('c');
        if (c) {
          const ficha = await db.prepare('SELECT * FROM clientes WHERE slug = ? COLLATE NOCASE').bind(c).first();
          return ficha ? espacio(db, ficha, true) : responder({ ok: false, error: 'no_existe' }, 404);
        }
        const { results } = await db.prepare('SELECT * FROM clientes WHERE activo = 1 ORDER BY nombre').all();
        const clientes = [];
        for (const f of results) {
          const { estado, ultima } = await estadoDe(db, f.slug);
          clientes.push({ slug: f.slug, nombre: f.nombre, plan: parse(f.contenido, {}).plan || null, estado, ultima });
        }
        return responder({ ok: true, vista: 'mara', clientes });
      }
      const ficha = await db.prepare('SELECT * FROM clientes WHERE email = ? AND activo = 1').bind(quien.email).first();
      return ficha ? espacio(db, ficha, false) : responder({ ok: false, error: 'sin_espacio' }, 403);
    }

    if (request.method === 'PUT') {
      if (quien.esMara) return responder({ ok: false, error: 'solo_lectura' }, 403);
      if (request.headers.get('origin') !== new URL(request.url).origin) return responder({ ok: false, error: 'origen' }, 403);
      if (!(request.headers.get('content-type') || '').startsWith('application/json')) return responder({ ok: false, error: 'formato' }, 415);
      const ficha = await db.prepare('SELECT slug FROM clientes WHERE email = ? AND activo = 1').bind(quien.email).first();
      if (!ficha) return responder({ ok: false, error: 'sin_espacio' }, 403);

      const crudo = await request.text();
      if (crudo.length > MAX_VALOR * 2) return responder({ ok: false, error: 'demasiado_largo' }, 413);
      const d = parse(crudo, null);
      if (!d || typeof d.clave !== 'string' || !CLAVE.test(d.clave) || !('valor' in d)) return responder({ ok: false, error: 'formato' }, 400);
      if (d.valor === null) {
        await db.prepare('DELETE FROM estado WHERE slug = ? AND clave = ?').bind(ficha.slug, d.clave).run();
        return responder({ ok: true });
      }
      const valor = JSON.stringify(d.valor);
      if (valor.length > MAX_VALOR) return responder({ ok: false, error: 'demasiado_largo' }, 413);
      const { n } = await db.prepare('SELECT COUNT(*) AS n FROM estado WHERE slug = ? AND clave <> ?').bind(ficha.slug, d.clave).first();
      if (n >= MAX_CLAVES) return responder({ ok: false, error: 'lleno' }, 409);
      const ahora = new Date().toISOString();
      await db.prepare('INSERT INTO estado (slug, clave, valor, actualizado) VALUES (?, ?, ?, ?) ON CONFLICT (slug, clave) DO UPDATE SET valor = excluded.valor, actualizado = excluded.actualizado')
        .bind(ficha.slug, d.clave, valor, ahora).run();
      return responder({ ok: true, actualizado: ahora });
    }
    return responder({ ok: false, error: 'metodo' }, 405);
  } catch {
    console.error(JSON.stringify({ event: 'cliente_api', metodo: request.method }));
    return responder({ ok: false, error: 'interno' }, 500);
  }
}
