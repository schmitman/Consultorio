// GET  /api/cliente/pedidos   los pedidos de "Sumá tu tienda", con las tiendas de la base que se le parecen
// POST /api/cliente/pedidos   { id, hacer: 'aprobar', rubros: { flores: 'jeans' }, con: 'id-de-una-que-ya-esta' | null }
//                             { id, hacer: 'rechazar', motivo } | { id, hacer: 'reabrir' } | { id, hacer: 'borrar_privado' }
//                             { tienda, hacer: 'borrar_empresa' }   al sacar una tienda: borra para siempre su CUIT y su contacto
//                             { hacer: 'aviso', cuit }   el CUIT que muestra el aviso del formulario; vacío lo saca, y sin él el formulario no recibe pedidos
// Solo Mara. Aprobar pasa a tiendas-guias SOLO lo publicable; el CUIT y el contacto no salen de la base de pedidos.

import { json } from '../../_lib/pagos.js';
import { identidad, CABECERAS_PRIVADAS } from '../../_lib/acceso.js';
import { limpiarTexto } from '../../_lib/avisos.js';
import { cuit, parecidas, slug } from '../../_lib/pedidos.js';

const responder = (d, s = 200) => json(d, s, CABECERAS_PRIVADAS);
const DIAS_RECHAZADO = 90; // lo que promete el formulario: si no entra, se borran sus datos privados
const COL = ['web', 'instagram', 'whatsapp', 'descripcion', 'venta', 'minimo', 'envios'];

export async function onRequest({ request, env }) {
  if (request.method !== 'GET' && request.method !== 'POST') return responder({ ok: false, error: 'metodo' }, 405);
  const quien = await identidad(request, env);
  if (!quien) return responder({ ok: false, error: 'sin_sesion' }, 401);
  if (!quien.esMara) return responder({ ok: false, error: 'solo_mara' }, 403);
  const P = env.DB_PEDIDOS, T = env.DB_TIENDAS;
  if (!P || !T) return responder({ ok: false, error: 'sin_base' }, 503);
  try {
    const contactos = async () => (await T.prepare('SELECT t.id, coalesce(n.valor ->> \'$\', t.nombre) AS nombre, coalesce(w.valor ->> \'$\', t.web) AS web, coalesce(i.valor ->> \'$\', t.instagram) AS instagram, coalesce(a.valor ->> \'$\', t.whatsapp) AS whatsapp FROM tiendas t LEFT JOIN a_mano n ON n.tienda = t.id AND n.guia = \'\' AND n.campo = \'nombre\' LEFT JOIN a_mano w ON w.tienda = t.id AND w.guia = \'\' AND w.campo = \'web\' LEFT JOIN a_mano i ON i.tienda = t.id AND i.guia = \'\' AND i.campo = \'instagram\' LEFT JOIN a_mano a ON a.tienda = t.id AND a.guia = \'\' AND a.campo = \'whatsapp\'').all()).results;
    if (request.method === 'POST') {
      if (request.headers.get('origin') !== new URL(request.url).origin) return responder({ ok: false, error: 'origen' }, 403);
      if (!(request.headers.get('content-type') || '').startsWith('application/json')) return responder({ ok: false, error: 'formato' }, 415);
      const d = await request.json().catch(() => null);
      if (d?.hacer === 'borrar_empresa' && typeof d.tienda === 'string') await P.batch([P.prepare('DELETE FROM empresas WHERE tienda_id = ?').bind(d.tienda), P.prepare('UPDATE pedidos SET privado = NULL WHERE tienda_id = ?').bind(d.tienda)]);
      else if (d?.hacer === 'aviso' && typeof d.cuit === 'string') {
        const n = cuit(d.cuit); if (d.cuit.trim() && !n) return responder({ ok: false, error: 'cuit' }, 400);
        await (n ? P.prepare("INSERT INTO ajustes (clave, valor, cuando) VALUES ('cuit_aviso', ?, ?) ON CONFLICT (clave) DO UPDATE SET valor = excluded.valor, cuando = excluded.cuando").bind(n, new Date().toISOString()) : P.prepare("DELETE FROM ajustes WHERE clave = 'cuit_aviso'")).run();
      } else {
      const f = Number.isSafeInteger(d?.id) && (await P.prepare('SELECT * FROM pedidos WHERE id = ?').bind(d.id).first());
      if (!f) return responder({ ok: false, error: 'no_esta' }, 404);
      const cuando = new Date().toISOString();
      if (d.hacer === 'borrar_privado') await P.batch([P.prepare('UPDATE pedidos SET privado = NULL WHERE id = ?').bind(f.id), P.prepare('DELETE FROM empresas WHERE pedido = ?').bind(f.id)]);
      else if (d.hacer === 'reabrir') { if (f.estado !== 'rechazado') return responder({ ok: false, error: 'estado' }, 409); await P.prepare("UPDATE pedidos SET estado = 'nuevo', resuelto = NULL, motivo = NULL WHERE id = ?").bind(f.id).run(); }
      else if (f.estado !== 'nuevo') return responder({ ok: false, error: 'estado' }, 409);
      else if (d.hacer === 'rechazar') await P.prepare("UPDATE pedidos SET estado = 'rechazado', resuelto = ?, motivo = ? WHERE id = ?").bind(cuando, limpiarTexto(d.motivo).slice(0, 300) || null, f.id).run();
      else if (d.hacer === 'aprobar') {
        const t = JSON.parse(f.tienda), guias = JSON.parse(f.guias), dia = cuando.slice(0, 10), todas = await contactos(), ya = parecidas(t, todas);
        const rubros = Object.fromEntries(guias.map((g) => [g, limpiarTexto(d.rubros?.[g]).slice(0, 60)]));
        if (Object.values(rubros).includes('')) return responder({ ok: false, error: 'rubro' }, 400);
        if (d.con ? !todas.some((x) => x.id === d.con) : ya.some((x) => x.por !== 'whatsapp')) return responder({ ok: false, error: d.con ? 'no_esta' : 'ya_esta', parecidas: ya }, 409);
        let id = d.con; const q = [];
        if (!id) {
          const ids = new Set(todas.map((x) => x.id)), b = slug(t.nombre); id = b; for (let n = 2; ids.has(id); n++) id = `${b}-${n}`;
          q.push(T.prepare(`INSERT INTO tiendas (id, nombre, ${COL.join(', ')}, otros, creada, actualizada) VALUES (?, ?, ${COL.map(() => '?').join(', ')}, ?, ?, ?)`).bind(id, t.nombre, ...COL.map((k) => t[k] ?? null), JSON.stringify({ pedido: f.id }), dia, dia));
        } else q.push(T.prepare(`UPDATE tiendas SET ${COL.map((k) => `${k} = coalesce(${k}, ?)`).join(', ')}, actualizada = ? WHERE id = ?`).bind(...COL.map((k) => t[k] ?? null), dia, id)); // a una que ya estaba solo se le completa lo que le faltaba
        for (const x of t.direcciones || []) q.push(T.prepare('INSERT INTO locales (tienda, orden, direccion, zona) SELECT ?1, (SELECT coalesce(MAX(orden), -1) + 1 FROM locales WHERE tienda = ?1), ?2, ?3 WHERE NOT EXISTS (SELECT 1 FROM locales WHERE tienda = ?1 AND direccion = ?2)').bind(id, x.d, x.z));
        for (const g of guias) q.push(T.prepare('INSERT INTO en_guia (tienda, guia, id_publico, rubro, rubros, orden) SELECT ?1, ?2, ?1, ?3, json_array(?3), (SELECT coalesce(MAX(orden), -1) + 1 FROM en_guia WHERE guia = ?2) WHERE NOT EXISTS (SELECT 1 FROM en_guia WHERE tienda = ?1 AND guia = ?2)').bind(id, g, rubros[g]));
        if (t.origen_nac !== undefined || t.origen_imp !== undefined) { // solo para el filtro; si ya había un origen leído en su web, queda ese
          q.push(...(t.origen_url ? [T.prepare("INSERT INTO origen_citas (tienda, n, dato, texto, url) SELECT ?1, 0, 'nac', 'Lo indicó la tienda al sumarse', ?2 WHERE NOT EXISTS (SELECT 1 FROM origen WHERE tienda = ?1) AND NOT EXISTS (SELECT 1 FROM origen_citas WHERE tienda = ?1)").bind(id, t.origen_url)] : []),
            T.prepare("INSERT OR IGNORE INTO origen (tienda, nacional, importado, nota, visto) VALUES (?, ?, ?, 'Lo declaró la tienda al sumarse', ?)").bind(id, t.origen_nac ?? 1, t.origen_imp ?? 1, dia));
        }
        q.push(T.prepare("INSERT INTO historial (cuando, quien, tienda, campo, antes, despues) VALUES (?, 'mara', ?, 'pedido', 'null', ?)").bind(cuando, id, JSON.stringify(guias)));
        await T.batch(q); // primero la tienda; si lo de abajo fallara, el pedido sigue "nuevo" y al repetir se reconoce por su web
        const e = f.privado ? JSON.parse(f.privado) : null, E = ['cuit', 'razon_social', 'contacto', 'mail', 'telefono', 'acepto'];
        await P.batch([P.prepare("UPDATE pedidos SET estado = 'aprobado', resuelto = ?, tienda_id = ? WHERE id = ?").bind(cuando, id, f.id),
          ...(e ? [P.prepare(`INSERT OR REPLACE INTO empresas (tienda_id, ${E.join(', ')}, pedido, actualizada) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(id, ...E.map((k) => e[k] ?? null), f.id, dia)] : [])]);
      } else return responder({ ok: false, error: 'formato' }, 400);
      }
    }
    await P.prepare("UPDATE pedidos SET privado = NULL WHERE estado = 'rechazado' AND privado IS NOT NULL AND resuelto < ?").bind(new Date(Date.now() - DIAS_RECHAZADO * 864e5).toISOString()).run();
    const l = (await P.prepare("SELECT * FROM pedidos ORDER BY estado <> 'nuevo', id DESC LIMIT 200").all()).results, todas = l.some((x) => x.estado === 'nuevo') ? await contactos() : [];
    const empresas = Object.fromEntries((await P.prepare('SELECT * FROM empresas').all()).results.map(({ tienda_id, pedido, actualizada, ...e }) => [tienda_id, e]));
    const aviso = (await P.prepare("SELECT valor FROM ajustes WHERE clave = 'cuit_aviso'").first())?.valor || '';
    return responder({ ok: true, aviso, empresas, pedidos: l.map((x) => { const tienda = JSON.parse(x.tienda); return { id: x.id, cuando: x.cuando, estado: x.estado, guias: JSON.parse(x.guias), tienda, privado: x.privado && JSON.parse(x.privado), resuelto: x.resuelto, tienda_id: x.tienda_id, motivo: x.motivo, parecidas: x.estado === 'nuevo' ? parecidas(tienda, todas) : [] }; }) });
  } catch {
    console.error(JSON.stringify({ event: 'pedidos_panel', metodo: request.method }));
    return responder({ ok: false, error: 'interno' }, 500);
  }
}
