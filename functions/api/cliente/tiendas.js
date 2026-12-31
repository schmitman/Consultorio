// GET  /api/cliente/tiendas          todas las tiendas, resumidas
// GET  /api/cliente/tiendas?id=...   una, completa
// POST /api/cliente/tiendas          { tienda, cambios: [{ guia, campo, valor }, { guia, campo, volver: true }] }
// Solo Mara. La ruta queda dentro de lo que ya protege Cloudflare Access, y acá se vuelve a revisar su sesión.
// Lo que ella cambia va a la tabla a_mano: lo que lee la revisión automática queda aparte y no la pisa.

import { json } from '../../_lib/pagos.js';
import { identidad, CABECERAS_PRIVADAS } from '../../_lib/acceso.js';
import { FICHA, LISTA, RUBROS, revisar } from '../../_lib/tiendas.js';

const responder = (d, s = 200) => json(d, s, CABECERAS_PRIVADAS);
const listo = (texto) => new Response(texto, { headers: { ...CABECERAS_PRIVADAS, 'content-type': 'application/json; charset=utf-8' } });
const ID = /^[a-z0-9-]{1,90}$/, MAX = 30000;
const igual = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export async function onRequest({ request, env }) {
  if (request.method !== 'GET' && request.method !== 'POST') return responder({ ok: false, error: 'metodo' }, 405);
  const quien = await identidad(request, env);
  if (!quien) return responder({ ok: false, error: 'sin_sesion' }, 401);
  if (!quien.esMara) return responder({ ok: false, error: 'solo_mara' }, 403);
  const db = env.DB_TIENDAS;
  if (!db) return responder({ ok: false, error: 'sin_base' }, 503);
  const ficha = async (id) => (await db.prepare(FICHA).bind(id).first())?.r;
  try {
    if (request.method === 'GET') {
      const id = new URL(request.url).searchParams.get('id');
      if (id === null) return listo(`{"rubros":${(await db.prepare(RUBROS).first()).r},${(await db.prepare(LISTA).first()).r.slice(1)}`);
      const r = ID.test(id) && (await ficha(id));
      return r ? listo(r) : responder({ ok: false, error: 'no_esta' }, 404);
    }
    if (request.headers.get('origin') !== new URL(request.url).origin) return responder({ ok: false, error: 'origen' }, 403);
    if (!(request.headers.get('content-type') || '').startsWith('application/json')) return responder({ ok: false, error: 'formato' }, 415);
    const crudo = await request.text();
    if (crudo.length > MAX) return responder({ ok: false, error: 'demasiado_largo' }, 413);
    let d = null; try { d = JSON.parse(crudo); } catch { /* queda en null */ }
    if (typeof d?.tienda !== 'string' || !ID.test(d.tienda) || !Array.isArray(d.cambios) || !d.cambios.length || d.cambios.length > 60) return responder({ ok: false, error: 'formato' }, 400);
    const antes = await ficha(d.tienda), f = antes && JSON.parse(antes);
    if (!f) return responder({ ok: false, error: 'no_esta' }, 404);
    const cuando = new Date().toISOString(), q = [], vistos = new Set();
    for (const c of d.cambios) {
      const guia = c?.guia || '', campo = c?.campo, clave = `${guia} ${campo}`;
      const mal = () => responder({ ok: false, error: 'dato', guia, campo: typeof campo === 'string' ? campo.slice(0, 40) : '' }, 400);
      if (typeof campo !== 'string' || vistos.has(clave)) return mal();
      vistos.add(clave);
      const mano = f.mano.find((m) => m.guia === guia && m.campo === campo), g = guia && f.guias.find((x) => x.guia === guia);
      if (guia && !g) return mal();
      const [tipo, ide] = campo.split(':'), base = tipo === 'oferta' ? null : ide ? null : (guia ? g.base : f.base)[campo] ?? null;
      const valia = mano ? mano.valor : tipo === 'oferta' ? f.ofertas.find((o) => o.id === ide)?.d : base;
      const borrar = () => db.prepare('DELETE FROM a_mano WHERE tienda = ? AND guia = ? AND campo = ?').bind(d.tienda, guia, campo);
      const anotar = (nuevo) => db.prepare("INSERT INTO historial (cuando, quien, tienda, guia, campo, antes, despues) VALUES (?, 'mara', ?, ?, ?, ?, ?)").bind(cuando, d.tienda, guia, campo, JSON.stringify(valia ?? null), JSON.stringify(nuevo ?? null));
      if (c.volver === true) { if (mano) q.push(anotar(base), borrar()); continue; }
      const valor = revisar(guia, campo, c.valor);
      if (valor === undefined) return mal();
      if (tipo === 'oferta' && !mano && !f.ofertas.some((o) => o.id === ide) && !/^m[a-z0-9]{6,12}$/.test(ide)) return mal();
      if (tipo === 'precio' && !f.precios.some((p) => p.id === ide)) return mal();
      if (igual(valor, valia)) continue;
      if (!ide && igual(valor, base)) { q.push(anotar(base), borrar()); continue; } // volvió a lo que decía la web
      q.push(anotar(valor), db.prepare('INSERT INTO a_mano (tienda, guia, campo, valor, base, cuando) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (tienda, guia, campo) DO UPDATE SET valor = excluded.valor, base = excluded.base, cuando = excluded.cuando').bind(d.tienda, guia, campo, JSON.stringify(valor), JSON.stringify(base), cuando));
    }
    if (q.length) await db.batch(q); // todo o nada
    return listo(await ficha(d.tienda));
  } catch {
    console.error(JSON.stringify({ event: 'tiendas_panel', metodo: request.method }));
    return responder({ ok: false, error: 'interno' }, 500);
  }
}
