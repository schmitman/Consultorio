// Contador de una guía de tiendas: recibe { e: [["id-de-tienda", "tipo"], ...] } y suma totales por día y por tienda.
// No guarda IP, navegador, cookies ni nada de quien visita. Sin la base (binding DB_GUIA) no hace nada: la guía funciona igual.

import { GUIA, GUIAS, TIPOS, diaAr } from './conteo.js';

const MAX_LARGO = 4000;
const MAX_EVENTOS = 60;
const ROBOT = /bot|crawl|spider|slurp|preview|headless|lighthouse/i;
const listo = (status = 204) => new Response(null, { status, headers: { 'cache-control': 'no-store' } });

function limpiar(crudo, { tiendas, otra }) {
  let d;
  try { d = JSON.parse(crudo); } catch { return null; }
  if (!d || !Array.isArray(d.e) || d.e.length > MAX_EVENTOS) return null;
  const vistos = new Map();
  for (const x of d.e) {
    if (!Array.isArray(x)) return null;
    const [tienda, tipo] = x;
    if (typeof tienda !== 'string' || typeof tipo !== 'string') return null;
    const vale = tienda === GUIA ? tipo === 'visita' || tipo === otra : Object.hasOwn(tiendas, tienda) && TIPOS.includes(tipo);
    if (vale) vistos.set(`${tienda} ${tipo}`, [tienda, tipo]);
  }
  return [...vistos.values()];
}

export const contador = (cual) => async ({ request, env }) => {
  const guia = GUIAS[cual];
  if (request.headers.get('origin') !== new URL(request.url).origin) return listo(403);
  if (!(request.headers.get('content-type') || '').startsWith('application/json')) return listo(415);
  if (Number(request.headers.get('content-length')) > MAX_LARGO) return listo(413);
  if (!env.DB_GUIA || ROBOT.test(request.headers.get('user-agent') || '')) return listo();
  const crudo = await request.text();
  if (crudo.length > MAX_LARGO) return listo(413);
  const eventos = limpiar(crudo, guia);
  if (!eventos) return listo(400);
  if (!eventos.length) return listo();
  try {
    await env.DB_GUIA.prepare(
      `INSERT INTO ${guia.tabla} (dia, tienda, tipo, n)
       SELECT ?, json_extract(value, '$[0]'), json_extract(value, '$[1]'), 1 FROM json_each(?) WHERE true
       ON CONFLICT (dia, tienda, tipo) DO UPDATE SET n = n + 1`,
    ).bind(diaAr(), JSON.stringify(eventos)).run();
  } catch {
    console.error(JSON.stringify({ event: 'guia_contar' }));
  }
  return listo();
};
