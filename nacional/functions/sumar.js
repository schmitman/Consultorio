// GET y POST /sumar en Ropa argentina (nacional/functions/sumar.js)
import { aviso, recibir } from '../../functions/_lib/sumar.js';
export const onRequestPost = (c) => recibir(c, ['nacional']);
export const onRequestGet = aviso;
