// Quién puede ver el tablero de Mara (/interno). Tiene su propia aplicación en Cloudflare Access, con su propia
// audiencia (ACCESS_AUD_INTERNO): el token con el que un cliente entra a su espacio no sirve acá.

import { identidad } from './acceso.js';

export async function esInterno(request, env) {
  const aud = String(env?.ACCESS_AUD_INTERNO || '').trim();
  if (!aud) return false;
  const quien = await identidad(request, { ...env, ACCESS_AUD: aud });
  return !!quien?.esMara;
}
