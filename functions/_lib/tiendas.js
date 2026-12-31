// Lo que el panel puede cambiar en la base de tiendas (binding DB_TIENDAS), y cómo se revisa antes de guardarlo.
import { limpiarTexto } from './avisos.js';

export const NOMBRES = ['flores', 'once', 'nacional'];
const texto = (max, vacio = true) => (v) => { if (v === null) return vacio ? null : undefined; if (typeof v !== 'string') return undefined; const t = limpiarTexto(v); return t.length > max || (!t && !vacio) ? undefined : t || null; };
const link = (v) => { const t = texto(400)(v); if (!t) return t; try { const u = new URL(/^[a-z]+:/i.test(t) ? t : `https://${t}`); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') && !u.username ? u.href : undefined; } catch { return undefined; } };
const uno = (...l) => (v) => (l.includes(v) ? v : undefined);
const fecha = (v) => (v === null || (typeof v === 'string' && /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v)) ? v : undefined);
const direcciones = (v) => {
  if (!Array.isArray(v) || v.length > 12) return undefined;
  const l = v.map((x) => ({ d: texto(120, false)(x?.d), z: /^[a-z]{2,20}$/.test(x?.z) ? x.z : undefined }));
  return l.every((x) => x.d && x.z) ? l : undefined;
};
// De la tienda: valen para todas las guías
export const CAMPOS = {
  nombre: texto(120, false), web: link, instagram: link, facebook: link, tiktok: link,
  whatsapp: (v) => { const t = texto(40)(v); return t && !/^\+?[\d ()-]{8,40}$/.test(t) ? undefined : t; },
  descripcion: texto(700), aviso: texto(500), nota_compra: texto(700), minimo_texto: texto(300), envios: texto(500), retiro: texto(400), pagos: texto(400), cambios: texto(400), talles: texto(300),
  venta: uno('menor', 'mayor', 'ambas', null), minimo: (v) => (v === null || (Number.isInteger(v) && v >= 0 && v <= 1e9) ? v : undefined),
  origen_nac: uno(0, 1, 2), origen_imp: uno(0, 1, 2), direcciones,
};
// De cada guía
export const DE_GUIA = { visible: uno(0, 1), rubro: texto(60, false) };
const OFERTA = (v) => {
  if (v?.oculta === 1 && Object.keys(v).length === 1) return { oculta: 1 };
  const o = { texto: texto(300, false)(v?.texto), url: link(v?.url ?? null), vence: fecha(v?.vence ?? null) };
  return Object.values(o).includes(undefined) ? undefined : { ...o, oculta: v.oculta === 1 ? 1 : 0 };
};
// Devuelve el valor limpio, o undefined si no se puede guardar.
export function revisar(guia, campo, valor) {
  if (guia) return NOMBRES.includes(guia) && Object.hasOwn(DE_GUIA, campo) ? DE_GUIA[campo](valor) : undefined;
  if (/^oferta:[a-z0-9-]{1,20}$/.test(campo)) return OFERTA(valor);
  if (/^precio:[a-z0-9-]{1,20}$/.test(campo)) return valor?.oculta === 1 ? { oculta: 1 } : undefined;
  return Object.hasOwn(CAMPOS, campo) ? CAMPOS[campo](valor) : undefined;
}

// La lista sale armada de la base como un solo texto: casi no gasta cálculo.
export const LISTA = `SELECT json_object('ok', json('true'),
 'hasta', json((SELECT json_group_object(guia, hasta) FROM (SELECT guia, MAX(hasta) AS hasta FROM publicaciones GROUP BY guia))),
 'tiendas', json((SELECT json_group_array(json(x)) FROM (SELECT json_object('i', t.id, 'n', coalesce(mn.valor ->> '$', t.nombre),
   'd', coalesce(md.valor ->> '$[0].d', (SELECT direccion FROM locales l WHERE l.tienda = t.id AND l.orden = 0)),
   'g', json((SELECT json_group_object(g.guia, json_array(coalesce(mv.valor ->> '$', g.visible), coalesce(mr.valor ->> '$', g.rubro), g.forma)) FROM en_guia g
     LEFT JOIN a_mano mv ON mv.tienda = g.tienda AND mv.guia = g.guia AND mv.campo = 'visible' LEFT JOIN a_mano mr ON mr.tienda = g.tienda AND mr.guia = g.guia AND mr.campo = 'rubro' WHERE g.tienda = t.id)),
   'w', CASE WHEN mw.campo IS NOT NULL THEN (mw.valor ->> '$') IS NOT NULL ELSE t.whatsapp IS NOT NULL END,
   'o', (SELECT COUNT(*) FROM ofertas o WHERE o.tienda = t.id),
   'm', (SELECT COUNT(*) FROM a_mano m WHERE m.tienda = t.id),
   'h', (SELECT MAX(h.id) FROM historial h WHERE h.tienda = t.id AND h.quien = 'mara')) AS x
  FROM tiendas t LEFT JOIN a_mano mn ON mn.tienda = t.id AND mn.guia = '' AND mn.campo = 'nombre' LEFT JOIN a_mano md ON md.tienda = t.id AND md.guia = '' AND md.campo = 'direcciones'
  LEFT JOIN a_mano mw ON mw.tienda = t.id AND mw.guia = '' AND mw.campo = 'whatsapp')))) AS r`;

export const FICHA = `SELECT json_object('ok', json('true'), 'id', b.id, 'base', json(b.datos), 'vale', json(v.datos),
 'guias', json((SELECT json_group_array(json_object('guia', g.guia, 'id', g.id_publico, 'forma', g.forma, 'base', json_object('visible', g.visible, 'rubro', g.rubro), 'vale', json_object('visible', w.datos ->> '$.visible', 'rubro', w.datos ->> '$.rubro'))) FROM en_guia g JOIN v_en_guia w ON w.tienda = g.tienda AND w.guia = g.guia WHERE g.tienda = b.id)),
 'mano', json((SELECT json_group_array(json_object('guia', guia, 'campo', campo, 'valor', json(valor), 'base', json(base), 'cuando', cuando)) FROM a_mano WHERE tienda = b.id)),
 'ofertas', json((SELECT json_group_array(json_object('id', id, 'd', json(datos), 'mano', mano)) FROM (SELECT * FROM v_ofertas WHERE tienda = b.id ORDER BY orden))),
 'precios', json((SELECT json_group_array(json_object('id', id, 'item', item, 'ars', ars, 'unidad', unidad, 'oculta', oculta)) FROM (SELECT * FROM v_precios WHERE tienda = b.id AND en_ficha = 1 ORDER BY orden))),
 'citas', json((SELECT json_group_array(json_object('texto', texto, 'url', url)) FROM origen_citas WHERE tienda = b.id)),
 'historial', json((SELECT json_group_array(json_object('cuando', cuando, 'quien', quien, 'guia', guia, 'campo', campo, 'antes', json(antes), 'despues', json(despues))) FROM (SELECT * FROM historial WHERE tienda = b.id ORDER BY id DESC LIMIT 25)))) AS r
 FROM v_base b JOIN v_tiendas v ON v.id = b.id WHERE b.id = ?`;
export const RUBROS = "SELECT json_group_object(guia, json(r)) AS r FROM (SELECT guia, json_group_array(rubro) AS r FROM (SELECT DISTINCT guia, rubro FROM en_guia WHERE rubro IS NOT NULL ORDER BY guia, rubro) GROUP BY guia)";
