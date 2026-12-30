// POST /contar en tiendasdeonce.com.ar   cuenta para la guía de Once, en su propia tabla
import { contador } from '../../functions/_lib/contador.js';

export const onRequestPost = contador('once');
