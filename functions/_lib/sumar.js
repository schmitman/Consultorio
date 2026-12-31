// Recibe los pedidos de "Sumá tu tienda". Va a functions/_lib/sumar.js del repositorio; cada guía lo llama desde su propio /sumar.
// Revisa con revisarPedido() (hilo de la base) y suma lo que es de este formulario: robots, repetidos, topes y la aceptación.
import { json } from './pagos.js';
import { limpiarTexto } from './avisos.js';
import { CAMPOS } from './tiendas.js';
import { revisarPedido, guardarPedido } from './pedidos.js';

export const TEXTO = '2026-12-31';      // versión de lo que la tienda acepta; cambiarla acá y en partes.mjs si cambia ese texto
export const TOPE_DIARIO = 60, TOPE_CUIT = 3, DIAS_RECHAZADO = 90, MINIMO_MS = 4000;
const MAX_LARGO = 8000;
const ORIGEN = { aca: [2, 0], afuera: [0, 2], las_dos: [2, 2] }; // solo para el filtro
const no = (error, s, campo) => json({ ok: false, error, ...(campo ? { campo } : {}) }, s);

const encendido = (env) => env.DB_PEDIDOS && env.SUMAR === 'si'; // se enciende recién con la variable SUMAR
const cuitAviso = async (db) => (await db.prepare("SELECT valor FROM ajustes WHERE clave = 'cuit_aviso'").first())?.valor || '';

// GET /sumar: el CUIT que va en el aviso. Lo carga Mara en su panel.
export async function aviso({ env }) {
  if (!encendido(env)) return no('apagado', 503);
  try { const c = await cuitAviso(env.DB_PEDIDOS); return c ? json({ ok: true, cuit: `${c.slice(0, 2)}-${c.slice(2, 10)}-${c[10]}` }) : no('apagado', 503); } catch { return no('interno', 500); }
}

export async function recibir({ request, env }, permitidas) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return no('origen', 403);
  if (!(request.headers.get('content-type') || '').startsWith('application/json')) return no('formato', 415);
  if (Number(request.headers.get('content-length')) > MAX_LARGO) return no('largo', 413);
  if (!encendido(env)) return no('apagado', 503);
  const crudo = await request.text();
  if (crudo.length > MAX_LARGO) return no('largo', 413);
  let d; try { d = JSON.parse(crudo); } catch { return no('formato', 400); }
  if (!d || typeof d !== 'object') return no('formato', 400);
  if (d.url2) return json({ ok: true });                       // casillero escondido: solo lo completan los robots
  if (!(d.ms >= MINIMO_MS)) return no('rapido', 429);          // nadie completa esto en menos de cuatro segundos
  if (d.acepto !== TEXTO) return no('acepto', 400);
  const p = revisarPedido(d);
  if (p.error) return no('dato', 400, p.error);
  if (!p.guias.every((g) => permitidas.includes(g))) return no('dato', 400, 'guias');
  if (d.origen) { if (!Object.hasOwn(ORIGEN, d.origen)) return no('dato', 400, 'origen'); [p.tienda.origen_nac, p.tienda.origen_imp] = ORIGEN[d.origen]; }
  if (p.guias.includes('nacional')) {
    const u = CAMPOS.web(d.origen_url ?? null); if (!u) return no('dato', 400, 'origen_url');
    p.tienda.origen_url = u; [p.tienda.origen_nac, p.tienda.origen_imp] = ORIGEN.aca;
  } else if (!p.tienda.direcciones.length) return no('dato', 400, 'direcciones');
  const nota = limpiarTexto(d.nota); if (nota.length > 600) return no('dato', 400, 'nota');
  if (nota) p.privado.nota = nota;
  if (/^[a-z0-9-]{1,90}$/.test(d.corrige || '')) p.privado.corrige = d.corrige; // la ficha que ya estaba, según el formulario
  p.privado.acepto = TEXTO;
  const db = env.DB_PEDIDOS, hace = (ms) => new Date(Date.now() - ms).toISOString();
  try {
    if (!(await cuitAviso(db))) return no('apagado', 503);   // sin decir quién guarda los datos no se junta nada
    await db.prepare("UPDATE pedidos SET privado = NULL WHERE estado = 'rechazado' AND privado IS NOT NULL AND resuelto < ?").bind(hace(DIAS_RECHAZADO * 864e5)).run();
    const { n, igual, mismo } = await db.prepare(`SELECT COUNT(*) AS n, COALESCE(SUM(guias = ?1 AND tienda = ?2 AND privado = ?3), 0) AS igual,
      COALESCE(SUM(privado ->> '$.cuit' = ?4), 0) AS mismo FROM pedidos WHERE cuando > ?5`)
      .bind(JSON.stringify(p.guias), JSON.stringify(p.tienda), JSON.stringify(p.privado), p.privado.cuit, hace(864e5)).first();
    if (igual) return json({ ok: true });                      // doble toque o reenvío: ya está guardado
    if (mismo >= TOPE_CUIT) return no('repetido', 429);
    if (n >= TOPE_DIARIO) return no('lleno', 429);
    await guardarPedido(db, p);
    return json({ ok: true });
  } catch {
    console.error(JSON.stringify({ event: 'sumar_tienda' }));  // sin ningún dato
    return no('interno', 500);
  }
}
