// Identidad de quien entra al espacio de clientes. Cloudflare Access pide el mail, manda el código
// y agrega un token firmado a cada pedido. Acá se valida ese token: sin token válido no sale ningún dato,
// aunque alguien llegue por la dirección .pages.dev o falte configurar Access.
// Variables de Pages: ACCESS_TEAM_DOMAIN (https://<equipo>.cloudflareaccess.com), ACCESS_AUD, MARA_EMAILS.

const MARGEN_SEG = 60;
let cacheClaves = { equipo: '', hasta: 0, claves: [] };

function b64url(s) {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '='));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

const leerJson = (s) => JSON.parse(new TextDecoder().decode(b64url(s)));

export function normalizarMail(m) {
  return typeof m === 'string' ? m.trim().toLowerCase() : '';
}

function equipoValido(env) {
  const v = String(env?.ACCESS_TEAM_DOMAIN || '').trim().replace(/\/$/, '');
  return /^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(v) ? v : '';
}

async function clavesDe(equipo, forzar) {
  const ahora = Date.now();
  if (!forzar && cacheClaves.equipo === equipo && cacheClaves.hasta > ahora) return cacheClaves.claves;
  const res = await fetch(`${equipo}/cdn-cgi/access/certs`);
  if (!res.ok) throw new Error('certs');
  const { keys } = await res.json();
  cacheClaves = { equipo, hasta: ahora + 3600e3, claves: Array.isArray(keys) ? keys : [] };
  return cacheClaves.claves;
}

// Devuelve { email, esMara } o null.
export async function identidad(request, env) {
  const equipo = equipoValido(env);
  const aud = String(env?.ACCESS_AUD || '').trim();
  const token = request.headers.get('cf-access-jwt-assertion') || '';
  if (!equipo || !aud || !token) return null;
  try {
    const partes = token.split('.');
    if (partes.length !== 3) return null;
    const cab = leerJson(partes[0]);
    const datos = leerJson(partes[1]);
    if (cab.alg !== 'RS256' || !cab.kid) return null;

    let clave = (await clavesDe(equipo, false)).find((k) => k.kid === cab.kid);
    if (!clave) clave = (await clavesDe(equipo, true)).find((k) => k.kid === cab.kid);
    if (!clave) return null;
    const publica = await crypto.subtle.importKey(
      'jwk',
      { kty: clave.kty, n: clave.n, e: clave.e, alg: 'RS256', ext: true },
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    const firmado = new TextEncoder().encode(`${partes[0]}.${partes[1]}`);
    if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', publica, b64url(partes[2]), firmado))) return null;

    const ahora = Math.floor(Date.now() / 1000);
    const auds = Array.isArray(datos.aud) ? datos.aud : [datos.aud];
    if (datos.iss !== equipo || !auds.includes(aud)) return null;
    if (!Number.isFinite(datos.exp) || datos.exp + MARGEN_SEG < ahora) return null;
    if (Number.isFinite(datos.nbf) && datos.nbf - MARGEN_SEG > ahora) return null;

    const email = normalizarMail(datos.email);
    if (!email) return null;
    const mara = String(env.MARA_EMAILS || '').split(',').map(normalizarMail).filter(Boolean);
    return { email, esMara: mara.includes(email) };
  } catch {
    return null;
  }
}

export const CABECERAS_PRIVADAS = {
  'cache-control': 'private, no-store',
  'x-robots-tag': 'noindex, nofollow',
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
  'content-security-policy':
    "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
};
