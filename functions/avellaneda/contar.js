// POST /avellaneda/contar   { e: [["id-de-tienda", "tipo"], ...] }
// Suma totales por día y por tienda. No guarda IP, navegador, cookies ni nada de quien visita.
// Sin la base (binding DB_GUIA) no hace nada: la guía funciona igual.

import { GUIA, DE_GUIA, TIPOS, diaAr } from '../_lib/conteo.js';
import { TIENDAS } from '../_lib/tiendas-guia.js';

const MAX_LARGO = 4000;
const MAX_EVENTOS = 60;
const ROBOT = /bot|crawl|spider|slurp|preview|headless|lighthouse/i;
const listo = (status = 204) => new Response(null, { status, headers: { 'cache-control': 'no-store' } });

export function limpiar(crudo) {
  let d;
  try { d = JSON.parse(crudo); } catch { return null; }
  if (!d || !Array.isArray(d.e) || d.e.length > MAX_EVENTOS) return null;
  const vistos = new Map();
  for (const x of d.e) {
    if (!Array.isArray(x)) return null;
    const [tienda, tipo] = x;
    if (typeof tienda !== 'string' || typeof tipo !== 'string') return null;
    const vale = tienda === GUIA ? DE_GUIA.includes(tipo) : Object.hasOwn(TIENDAS, tienda) && TIPOS.includes(tipo);
    if (vale) vistos.set(`${tienda} ${tipo}`, [tienda, tipo]);
  }
  return [...vistos.values()];
}

export async function onRequestPost({ request, env }) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return listo(403);
  if (!(request.headers.get('content-type') || '').startsWith('application/json')) return listo(415);
  if (Number(request.headers.get('content-length')) > MAX_LARGO) return listo(413);
  if (!env.DB_GUIA || ROBOT.test(request.headers.get('user-agent') || '')) return listo();
  const crudo = await request.text();
  if (crudo.length > MAX_LARGO) return listo(413);
  const eventos = limpiar(crudo);
  if (!eventos) return listo(400);
  if (!eventos.length) return listo();
  try {
    await env.DB_GUIA.prepare(
      `INSERT INTO conteo (dia, tienda, tipo, n)
       SELECT ?, json_extract(value, '$[0]'), json_extract(value, '$[1]'), 1 FROM json_each(?) WHERE true
       ON CONFLICT (dia, tienda, tipo) DO UPDATE SET n = n + 1`,
    ).bind(diaAr(), JSON.stringify(eventos)).run();
  } catch {
    console.error(JSON.stringify({ event: 'guia_contar' }));
  }
  return listo();
}
