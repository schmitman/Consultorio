// Pedidos de "Sumá tu tienda": qué se acepta y cómo se guarda. Lo usan los formularios públicos y el panel de Mara.
// Público (columna tienda) y privado (CUIT, razón social, contacto) van separados desde que entran.
import { limpiarTexto } from './avisos.js';
import { CAMPOS, NOMBRES } from './tiendas.js';

// Lo que pidió Mara (31/12/2026): CUIT, nombre de la empresa (razón social) y responsable o contacto.
export const OBLIGATORIOS = ['cuit', 'razon_social', 'contacto'];
const PUBLICOS = ['web', 'instagram', 'whatsapp', 'descripcion', 'venta', 'minimo', 'envios'];
const corto = (v, max) => { if (v === undefined || v === null) return null; if (typeof v !== 'string') return undefined; const t = limpiarTexto(v).replace(/\s+/g, ' '); return t.length > max ? undefined : t || null; };

// CUIT de 11 números con su dígito verificador. Devuelve solo los números, o undefined.
export function cuit(v) {
  const n = String(v ?? '').replace(/[\s.-]/g, '');
  if (!/^(20|23|24|25|26|27|30|33|34)\d{9}$/.test(n)) return undefined;
  const r = 11 - ([5, 4, 3, 2, 7, 6, 5, 4, 3, 2].reduce((a, p, i) => a + p * n[i], 0) % 11);
  return (r === 11 ? 0 : r) === Number(n[10]) ? n : undefined; // si da 10, ese CUIT no existe
}

// Recibe lo que manda el formulario y devuelve { guias, tienda, privado }, o { error: 'campo' }.
export function revisarPedido(d) {
  if (!d || typeof d !== 'object') return { error: 'formato' };
  const guias = Array.isArray(d.guias) ? [...new Set(d.guias)] : [];
  if (!guias.length || !guias.every((g) => NOMBRES.includes(g))) return { error: 'guias' };
  const t = d.tienda || {}, p = d.privado || {}, tienda = { nombre: CAMPOS.nombre(t.nombre) }, privado = {};
  if (!tienda.nombre) return { error: 'nombre' };
  for (const k of PUBLICOS) { const v = CAMPOS[k](t[k] === undefined || t[k] === '' ? null : t[k]); if (v === undefined) return { error: k }; if (v !== null) tienda[k] = v; }
  if (!tienda.web && !tienda.instagram) return { error: 'web' };
  const dirs = CAMPOS.direcciones(t.direcciones ?? []); if (!dirs) return { error: 'direcciones' }; tienda.direcciones = dirs;
  const rubro = corto(t.rubro, 60); if (rubro === undefined) return { error: 'rubro' }; if (rubro) tienda.rubro = rubro;
  if (p.cuit) { privado.cuit = cuit(p.cuit); if (!privado.cuit) return { error: 'cuit' }; }
  for (const [k, max] of [['razon_social', 120], ['contacto', 80], ['telefono', 40]]) { const v = corto(p[k], max); if (v === undefined) return { error: k }; if (v) privado[k] = v; }
  const mail = corto(p.mail, 254); if (mail === undefined || (mail && !/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(mail))) return { error: 'mail' }; if (mail) privado.mail = mail.toLowerCase();
  for (const k of OBLIGATORIOS) if (!privado[k]) return { error: k };
  if (!privado.mail && !privado.telefono) return { error: 'mail_o_telefono' }; // para poder contestarle
  return { guias, tienda, privado };
}
export const guardarPedido = (db, p, cuando = new Date().toISOString()) => db.prepare('INSERT INTO pedidos (cuando, guias, tienda, privado) VALUES (?, ?, ?, ?)').bind(cuando, JSON.stringify(p.guias), JSON.stringify(p.tienda), JSON.stringify(p.privado)).run();

// ¿Es una tienda que ya está? Misma web, mismo Instagram o mismo WhatsApp. El nombre solo no alcanza: hay dos Cocomiel que son negocios distintos.
const PLAT = ['instagram.com', 'facebook.com', 'linktr.ee', 'wa.me', 'modatex.com.ar', 'pedix.app'];
export function dominio(u) { if (!u) return ''; try { const x = new URL(u), h = x.hostname.toLowerCase().replace(/^www\./, ''); return PLAT.includes(h) ? `${h}/${x.pathname.replace(/^\/+|\/+$/g, '').toLowerCase()}` : h; } catch { return ''; } }
const tel = (w) => (w || '').replace(/\D/g, '').slice(-8);
export function parecidas(tienda, todas) {
  const w = dominio(tienda.web), i = dominio(tienda.instagram), t = tel(tienda.whatsapp), l = [];
  for (const x of todas) { const por = w && dominio(x.web) === w ? 'web' : i && dominio(x.instagram) === i ? 'instagram' : t.length === 8 && tel(x.whatsapp) === t ? 'whatsapp' : ''; if (por) l.push({ id: x.id, nombre: x.nombre, por }); }
  return l;
}
export const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'tienda';
