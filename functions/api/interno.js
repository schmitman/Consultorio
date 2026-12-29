// GET /api/interno   el tablero (personas, agenda, resumen), lo que Mara cargó y cómo va cada cliente en su espacio
// PUT /api/interno   Mara guarda { clave, valor }; valor null borra
// Solo Mara. Los datos viven en la base, nunca en este repo, que es público.

import { json } from '../_lib/pagos.js';
import { CABECERAS_PRIVADAS } from '../_lib/acceso.js';
import { esInterno } from '../_lib/interno.js';

const CLAVE = /^(prox|nota|ligas|nueva|visto):[a-z0-9-]{1,40}$/; // "base" se carga aparte y no se pisa desde la página
const MAX_VALOR = 8000;
const MAX_CLAVES = 2000;

const responder = (d, s = 200) => json(d, s, CABECERAS_PRIVADAS);
const parse = (s, si) => { try { return JSON.parse(s); } catch { return si; } };

export async function onRequest({ request, env }) {
  if (!(await esInterno(request, env))) return responder({ ok: false, error: 'sin_sesion' }, 401);
  const db = env.DB_CLIENTES;
  if (!db) return responder({ ok: false, error: 'sin_base' }, 503);
  try {
    if (request.method === 'GET') {
      const filas = (await db.prepare('SELECT clave, valor FROM interno').all()).results;
      const guardado = {};
      let base = null;
      for (const f of filas) { if (f.clave === 'base') base = parse(f.valor, null); else guardado[f.clave] = parse(f.valor, null); }
      const clientes = {};
      for (const f of (await db.prepare('SELECT slug, contenido FROM clientes WHERE activo = 1').all()).results) {
        clientes[f.slug] = { plan: parse(f.contenido, {}).plan || null, estado: {}, ultima: null };
      }
      for (const f of (await db.prepare('SELECT slug, clave, valor, actualizado FROM estado').all()).results) {
        const c = clientes[f.slug];
        if (!c) continue;
        c.estado[f.clave] = parse(f.valor, null);
        if (!c.ultima || f.actualizado > c.ultima) c.ultima = f.actualizado;
      }
      return responder({ ok: true, base, guardado, clientes });
    }
    if (request.method === 'PUT') {
      if (request.headers.get('origin') !== new URL(request.url).origin) return responder({ ok: false, error: 'origen' }, 403);
      if (!(request.headers.get('content-type') || '').startsWith('application/json')) return responder({ ok: false, error: 'formato' }, 415);
      const crudo = await request.text();
      if (crudo.length > MAX_VALOR * 2) return responder({ ok: false, error: 'demasiado_largo' }, 413);
      const d = parse(crudo, null);
      if (!d || typeof d.clave !== 'string' || !CLAVE.test(d.clave) || !('valor' in d)) return responder({ ok: false, error: 'formato' }, 400);
      if (d.valor === null) {
        await db.prepare('DELETE FROM interno WHERE clave = ?').bind(d.clave).run();
        return responder({ ok: true });
      }
      const valor = JSON.stringify(d.valor);
      if (valor.length > MAX_VALOR) return responder({ ok: false, error: 'demasiado_largo' }, 413);
      const { n } = await db.prepare('SELECT COUNT(*) AS n FROM interno WHERE clave <> ?').bind(d.clave).first();
      if (n >= MAX_CLAVES) return responder({ ok: false, error: 'lleno' }, 409);
      await db.prepare('INSERT INTO interno (clave, valor, actualizado) VALUES (?, ?, ?) ON CONFLICT (clave) DO UPDATE SET valor = excluded.valor, actualizado = excluded.actualizado')
        .bind(d.clave, valor, new Date().toISOString()).run();
      return responder({ ok: true });
    }
    return responder({ ok: false, error: 'metodo' }, 405);
  } catch {
    console.error(JSON.stringify({ event: 'interno_api', metodo: request.method }));
    return responder({ ok: false, error: 'interno' }, 500);
  }
}
