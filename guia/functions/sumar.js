// GET y POST /sumar en la guía de Flores (guia/functions/sumar.js)
import { aviso, recibir } from '../../functions/_lib/sumar.js';
export const onRequestPost = (c) => recibir(c, ['flores', 'once']);
export const onRequestGet = aviso;
