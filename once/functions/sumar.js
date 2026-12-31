// GET y POST /sumar en la guía de Once (once/functions/sumar.js)
import { aviso, recibir } from '../../functions/_lib/sumar.js';
export const onRequestPost = (c) => recibir(c, ['once', 'flores']);
export const onRequestGet = aviso;
