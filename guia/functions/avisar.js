// POST /avisar   { texto, parte, tienda, ancho, web: "" }
// Guarda un aviso de error de la guía. No guarda IP ni nada que diga quién lo mandó.

import { json } from '../../functions/_lib/pagos.js';
import { LARGO, PARTES, TOPE_DIARIO, equipo, limpiarTexto } from '../../functions/_lib/avisos.js';
import { TIENDAS } from '../../functions/_lib/tiendas-guia.js';

const MAX_LARGO = 6000;
const no = (error, s) => json({ ok: false, error }, s);

export async function onRequestPost({ request, env }) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return no('origen', 403);
  if (!(request.headers.get('content-type') || '').startsWith('application/json')) return no('formato', 415);
  if (Number(request.headers.get('content-length')) > MAX_LARGO) return no('largo', 413);
  if (!env.DB_GUIA) return no('apagado', 503);
  const crudo = await request.text();
  if (crudo.length > MAX_LARGO) return no('largo', 413);
  let d;
  try { d = JSON.parse(crudo); } catch { return no('formato', 400); }
  if (d?.web) return json({ ok: true }); // casillero escondido: solo lo completan los robots
  const texto = limpiarTexto(d?.texto);
  if (texto.length < 4) return no('corto', 400);
  if (texto.length > LARGO) return no('largo', 413);
  const parte = Object.hasOwn(PARTES, d.parte) ? d.parte : 'tarjetas';
  const tienda = typeof d.tienda === 'string' && Object.hasOwn(TIENDAS, d.tienda) ? d.tienda : '';
  const ahora = Date.now(), hace = (ms) => new Date(ahora - ms).toISOString();
  try {
    // El mismo texto dos veces en diez minutos es un doble toque: no se repite.
    const { n, igual } = await env.DB_GUIA.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(texto = ? AND tienda = ? AND cuando > ?), 0) AS igual FROM avisos WHERE cuando > ?')
      .bind(texto, tienda, hace(6e5), hace(864e5)).first();
    if (igual) return json({ ok: true });
    if (n >= TOPE_DIARIO) return no('lleno', 429);
    await env.DB_GUIA.prepare('INSERT INTO avisos (cuando, texto, parte, tienda, equipo) VALUES (?, ?, ?, ?, ?)')
      .bind(hace(0), texto, parte, tienda, equipo(request.headers.get('user-agent') || '', d.ancho)).run();
    return json({ ok: true });
  } catch {
    console.error(JSON.stringify({ event: 'guia_avisar' })); // sin el texto
    return no('interno', 500);
  }
}
