// Espacio de clientes. Sin dependencias ni scripts de terceros: acá se ven datos personales.
// Todo el contenido llega de /api/cliente, que valida quién entró. En este archivo no hay datos de nadie.
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const app = $('#app');
const VISTAS = [['informe', 'Informe'], ['plan', 'Plan'], ['pitch', 'Pitch'], ['posiciones', 'Posiciones'], ['seguimiento', 'Seguimiento'], ['asistente', 'Asistente'], ['notas', 'Notas']];
const ESTADOS = ['Mensaje enviado', 'Postulación enviada', 'Me respondieron', 'Entrevista', 'Propuesta', 'Cerrada'];

// ---------- datos ----------
const servidor = {
  async leer(c) {
    const r = await fetch('/api/cliente' + (c ? '?c=' + encodeURIComponent(c) : ''), { credentials: 'same-origin', redirect: 'manual' });
    if (r.type === 'opaqueredirect') return { ok: false, error: 'sin_sesion' };
    return r.json();
  },
  async guardar(clave, valor) {
    const r = await fetch('/api/cliente', { method: 'PUT', credentials: 'same-origin', redirect: 'manual', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ clave, valor }) });
    if (r.type === 'opaqueredirect') return { ok: false, error: 'sin_sesion' };
    return r.json();
  },
};
const api = window.ESPACIO_API || servidor;
let D = null;

const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fecha = (iso) => { const p = String(iso || '').slice(0, 10).split('-'); return p.length === 3 ? `${+p[2]}/${+p[1]}` : ''; };
const cuando = (iso) => iso ? new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' }) : '';
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const lista = (pre, estado = D.estado) => Object.entries(estado).filter(([k, v]) => k.startsWith(pre + ':') && v).map(([k, v]) => ({ id: k.slice(pre.length + 1), ...v }));

function avisar(t) {
  const a = $('#aviso'); a.textContent = t; a.classList.add('si');
  clearTimeout(avisar.t); avisar.t = setTimeout(() => a.classList.remove('si'), 3200);
}

// Devuelve true si quedó guardado. Si falla, vuelve atrás y lo dice.
async function guardar(clave, valor, mensaje) {
  const antes = D.estado[clave];
  if (valor === null) delete D.estado[clave]; else D.estado[clave] = valor;
  let r;
  try { r = await api.guardar(clave, valor); } catch { r = { ok: false }; }
  if (r.ok) { if (mensaje) avisar(mensaje); return true; }
  if (antes === undefined) delete D.estado[clave]; else D.estado[clave] = antes;
  avisar(r.error === 'sin_sesion' ? 'Se cerró la sesión. Volvé a cargar la página para entrar.' : r.error === 'demasiado_largo' ? 'Es demasiado largo para guardarlo. Probá con menos texto.' : 'No se guardó. Revisá la conexión y probá de nuevo.');
  return false;
}

async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); avisar('Copiado'); }
  catch { avisar('No se pudo copiar. Seleccioná el texto y copialo a mano.'); }
}

// ---------- plan ----------
const tareasDe = (plan) => plan ? plan.semanas.flatMap((s) => s.tareas.map((t) => ({ ...t, semana: s.n, hasta: s.hasta }))) : [];
const vencida = (t, e) => t.vence && t.vence < hoy() && !e['tarea:' + t.id];
function avance(plan, e) {
  const cuentan = tareasDe(plan).filter((t) => !vencida(t, e));
  const hechas = cuentan.filter((t) => e['tarea:' + t.id]).length;
  return { hechas, total: cuentan.length, pct: cuentan.length ? Math.round(hechas / cuentan.length * 100) : 0, sigue: cuentan.find((t) => !e['tarea:' + t.id]) };
}
const barra = (a) => `<div class="avance" aria-hidden="true"><i style="width:${a.pct}%"></i></div>`;
const semanaActual = (plan) => { const s = plan.semanas.find((x) => x.hasta >= hoy()); return s ? s.n : 0; };

const ver = {
  plan() {
    const p = D.contenido.plan, act = semanaActual(p);
    return `<h2>Tus próximos <em>30 días</em><span class="dot">.</span></h2>
    <p class="lee">Tildá lo que vas haciendo. Si una semana no hiciste nada, seguí desde donde estás.</p>
    ${p.semanas.map((s) => `<section class="semana"><div><h3>Semana ${s.n}</h3><div class="chico">hasta el ${fecha(s.hasta)}</div>${s.n === act ? '<div class="ahora">Estás acá</div>' : ''}</div><div>
      ${s.tareas.map((t) => { const h = !!D.estado['tarea:' + t.id], v = vencida(t, D.estado);
        return `<div class="tarea${h ? ' hecha' : ''}${v ? ' vencida' : ''}"><button type="button" data-tarea="${esc(t.id)}" aria-pressed="${h}" aria-label="${esc(t.texto)}" ${v || D.soloLectura ? 'disabled' : ''}>${h ? '✓' : ''}</button><div><span class="t">${esc(t.texto)}</span>${v ? '<span class="chico">El aviso ya cerró.</span>' : t.ir ? `<a class="chico" href="#${esc(t.ir[0])}">${esc(t.ir[1])}</a>` : ''}</div></div>`; }).join('')}
      <p class="logro">Sabés que avanzaste si: ${esc(s.avance)}</p></div></section>`).join('')}`;
  },

  informe() {
    return `<div class="inf">${D.contenido.informe}<img class="firma" src="/img/nombre-mara-schmitman.png" alt="Mara Schmitman"><p class="chico">Lic. en Psicología · maraschmitman.com</p></div>`;
  },

  pitch() {
    const p = D.contenido.pitch, el = D.estado.cierre || '', pr = D.estado.practicas || [], bl = D.soloLectura;
    return `<h2>Tu <em>presentación</em><span class="dot">.</span></h2>
    <p class="lee">Es tu respuesta a “contame de vos”. Primero elegí cómo la cerrás y después practicala en voz alta, hasta que te salga sin leer.</p>
    <h3>Elegí tu cierre</h3>
    <div class="elegir">${p.cierres.map((c) => `<button type="button" data-cierre="${esc(c.id)}" aria-pressed="${el === c.id}" ${bl ? 'disabled' : ''}><b>“${esc(c.frase)}”</b>${esc(c.cuando)}. ${esc(c.uso)}</button>`).join('')}</div>
    <label>O escribí el tuyo<input id="cierre-propio" maxlength="240" value="${esc(D.estado['cierre-propio'])}" ${bl ? 'readonly' : ''}></label>
    <div class="practica"><div><div class="reloj" id="reloj" role="timer">1:00</div><div class="fila"><button type="button" class="lleno" id="arrancar">Practicar</button><button type="button" class="suave" id="tapar" aria-pressed="false">Tapar el texto</button></div>
      <p class="chico" id="tiempo" style="margin:.8rem 0 0">${pr.length ? resumenPracticas(pr) : 'El reloj baja desde un minuto. Nadie te graba.'}</p></div>
      <div id="guion">${guion()}</div></div>
    <h3>Decilo con tus palabras</h3>
    <p class="lee">Si al practicar cambiaste algo, escribilo acá y el texto de arriba se actualiza.</p>
    <textarea id="pitch-propio" rows="9" maxlength="3000" aria-label="Tu versión de la presentación" ${bl ? 'readonly' : ''}>${esc(D.estado['pitch-propio'] || p.base.join('\n\n'))}</textarea>
    <div class="fila" style="margin:.7rem 0 2.6rem">${bl ? '' : '<button type="button" id="guardar-pitch">Guardar mi versión</button><button type="button" class="suave" id="volver-base">Volver a la original</button>'}<button type="button" class="suave" data-copiar="pitch">Copiar</button></div>
    <h3>Versión corta, para un café o un evento</h3><p class="dicho lee">${esc(p.corta)}</p><button type="button" data-copiar="corta">Copiar</button>`;
  },

  posiciones() {
    return `<h2>Posiciones y <em>contactos</em><span class="dot">.</span></h2>
    <p class="lee">El encaje va de 1 a 10: es mi lectura de cuánto suma tu perfil y qué tan viable es hoy. ${esc(D.contenido.posicionesNota)}</p>
    ${D.contenido.posiciones.map((p) => { const c = p.cierra && p.cierra < hoy();
      return `<article class="pos${c ? ' cerrada' : ''}"><div class="n" aria-label="Encaje ${p.puntaje} de 10">${p.puntaje}</div><div>
      <h3><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.titulo)}</a></h3>
      ${p.cierra ? `<p class="${c ? 'chico' : 'urge'}">${c ? `El aviso cerró el ${fecha(p.cierra)}.` : `El aviso cierra el ${fecha(p.cierra)}. Si te interesa, postulate ya.`}</p>` : ''}
      <dl><dt>Lugar</dt><dd>${p.lugar}</dd><dt>Por qué encaja</dt><dd>${p.porque}</dd><dt>La empresa</dt><dd>${p.empresaHtml}</dd><dt>A quién escribir</dt><dd>${p.contactoHtml}</dd></dl>
      ${p.mensajes.map((m, i) => `<details><summary>${esc(m.canal)}</summary>${m.nota ? `<p class="chico">${esc(m.nota)}</p>` : ''}${m.asunto ? `<p class="chico">Asunto: ${esc(m.asunto)}</p>` : ''}<div class="texto">${esc(m.texto)}</div><button type="button" data-copiar="msj" data-p="${esc(p.id)}" data-i="${i}" style="margin-bottom:1rem">Copiar mensaje</button></details>`).join('')}
      ${D.soloLectura ? '' : `<button type="button" class="lleno" data-sumar="${esc(p.id)}">Anotar en mi seguimiento</button>`}</div></article>`; }).join('')}`;
  },

  seguimiento() {
    const ps = lista('post').sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
    const ed = editando ? ps.find((x) => x.id === editando) || borrador || {} : borrador || {};
    const op = (xs, v) => xs.map((x) => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('');
    return `<h2>Dónde <em>escribiste</em><span class="dot">.</span></h2>
    <p class="lee">Anotá cada mensaje y cada postulación. Con pocas puertas bien elegidas, lo que más ayuda es saber cuándo volver a escribir.</p>
    ${D.soloLectura ? '' : `<form class="ficha" id="ficha"><label>Empresa<input name="empresa" required maxlength="120" value="${esc(ed.empresa)}"></label><label>Puesto o motivo<input name="puesto" maxlength="160" value="${esc(ed.puesto)}"></label><label>A quién le escribiste<input name="persona" maxlength="160" value="${esc(ed.persona)}"></label>
      <label>Fecha<input name="fecha" type="date" value="${esc(ed.fecha || hoy())}"></label><label>Cómo está<select name="estado">${op(ESTADOS, ed.estado || ESTADOS[0])}</select></label><label>Volver a escribir el<input name="volver" type="date" value="${esc(ed.volver)}"></label>
      <label class="todo">Qué pasó<textarea name="nota" maxlength="2000" rows="3">${esc(ed.nota)}</textarea></label>
      <div class="fila todo"><button class="lleno">${editando ? 'Guardar cambios' : 'Anotar'}</button>${editando ? '<button type="button" class="suave" id="cancelar">Cancelar</button>' : ''}</div></form>`}
    ${ps.length ? ps.map((p) => `<article class="post"><div><h3>${esc(p.empresa)}</h3><div>${esc([p.puesto, p.persona].filter(Boolean).join(' · '))}</div>${p.nota ? `<div class="nota" style="border:0;padding:.4rem 0 0">${esc(p.nota)}</div>` : ''}</div>
      <div><strong>${esc(p.estado)}</strong><div class="chico">${fecha(p.fecha)}</div>${p.volver && p.estado !== 'Cerrada' ? `<div class="${p.volver <= hoy() ? 'urge' : 'chico'}">Volver a escribir el ${fecha(p.volver)}</div>` : ''}
      ${D.soloLectura ? '' : `<button type="button" class="suave" data-editar="${esc(p.id)}">Editar</button> <button type="button" class="suave" data-borrar="post:${esc(p.id)}">Borrar</button>`}</div></article>`).join('') : '<p class="chico">Todavía no hay nada anotado.</p>'}`;
  },

  asistente() {
    const k = D.contenido.kit;
    return `<h2>Tu asistente de <em>búsqueda</em><span class="dot">.</span></h2>
    <p class="lee">Un asistente en tu propia IA que conoce este diagnóstico. Lo armás una vez, en tres pasos.</p>
    <ol class="pasos">
      <li><h3>1. Copiá tu documento personal</h3><p class="lee">Incluye tu presentación con el cierre que elegiste y tu plan. Pegalo en un archivo de texto o en un documento.</p><details><summary>Ver el documento</summary><div class="texto">${esc(documento())}</div></details><button type="button" class="lleno" data-copiar="documento">Copiar documento</button></li>
      <li><h3>2. Copiá las instrucciones</h3><details><summary>Ver las instrucciones</summary><div class="texto">${esc(k.instrucciones)}</div></details><button type="button" class="lleno" data-copiar="instrucciones">Copiar instrucciones</button></li>
      <li><h3>3. Cargalos en tu IA</h3>${k.carga.map((c) => `<details><summary>${esc(c[0])}</summary><p class="lee">${esc(c[1])}</p></details>`).join('')}</li>
    </ol>
    <h3>Contale cómo venís</h3><p class="lee">Los viernes, copiá tu avance y pegáselo. Lleva lo que tildaste y tu seguimiento; las notas para mí quedan afuera.</p><button type="button" data-copiar="avance">Copiar mi avance</button>`;
  },

  notas() {
    const ns = lista('nota').sort((a, b) => b.at.localeCompare(a.at));
    return `<h2>Notas para <em>mí</em><span class="dot">.</span></h2>
    <p class="lee">Una duda, una entrevista que salió, algo que ya no tiene sentido del plan. No me llega un aviso cuando escribís: si es urgente, mandame un mail.</p>
    ${D.soloLectura ? '' : '<textarea id="nota" maxlength="4000" aria-label="Nota para Mara"></textarea><div class="fila" style="margin:.7rem 0 2rem"><button type="button" class="lleno" id="guardar-nota">Guardar nota</button></div>'}
    ${ns.length ? ns.map((n) => `<article class="nota"><div class="chico">${esc(cuando(n.at))}</div>${esc(n.texto)}${D.soloLectura ? '' : `<div><button type="button" class="suave" data-borrar="nota:${esc(n.id)}">Borrar</button></div>`}</article>`).join('') : '<p class="chico">Todavía no hay notas.</p>'}`;
  },
};

// ---------- textos armados ----------
function textoCierre() {
  const e = D.estado, c = D.contenido.pitch.cierres.find((x) => x.id === e.cierre);
  return e.cierre === 'propio' ? e['cierre-propio'] || '' : c ? c.frase : '';
}
function textoPitch() {
  const c = textoCierre();
  return (D.estado['pitch-propio'] || D.contenido.pitch.base.join('\n\n')) + (c ? '\n\n' + c : '');
}
const guion = () => textoPitch().split(/\n\s*\n/).map((p) => `<p class="dicho">${esc(p)}</p>`).join('') + (textoCierre() ? '' : '<p class="chico">Acá va el cierre que elijas.</p>');
const resumenPracticas = (pr) => `La practicaste ${pr.length === 1 ? 'una vez' : pr.length + ' veces'}. La última duró ${pr.at(-1).seg} segundos.`;
function documento() {
  const k = D.contenido.kit, p = D.contenido.plan;
  return [...k.documento.map(([t, x]) => `${t}\n${x}`),
    `Mi presentación de un minuto\n${textoPitch()}`,
    `Mi “Acerca de”\n${D.contenido.pitch.acerca}`,
    'Plan de 30 días\n' + p.semanas.map((s) => `Semana ${s.n} (hasta el ${fecha(s.hasta)}):\n${s.tareas.map((t) => '- ' + t.texto).join('\n')}`).join('\n')].join('\n\n');
}
function textoAvance() {
  const t = tareasDe(D.contenido.plan), h = t.filter((x) => D.estado['tarea:' + x.id]), f = t.filter((x) => !D.estado['tarea:' + x.id] && !vencida(x, D.estado));
  const ps = lista('post');
  return `Mi avance al ${fecha(hoy())}\n\nHecho:\n${h.map((x) => '- ' + x.texto).join('\n') || '- Nada todavía'}\n\nPendiente:\n${f.map((x) => `- (semana ${x.semana}) ${x.texto}`).join('\n') || '- Nada'}\n\nSeguimiento:\n${ps.map((p) => `- ${[p.empresa, p.puesto, p.persona, p.estado, fecha(p.fecha), p.volver ? 'volver a escribir el ' + fecha(p.volver) : ''].filter(Boolean).join(', ')}${p.nota ? '. ' + p.nota : ''}`).join('\n') || '- Sin postulaciones anotadas'}`;
}

// ---------- pantalla ----------
let editando = null, borrador = null, reloj = null;
const vistaActual = () => { const v = location.hash.slice(1); return ver[v] ? v : 'plan'; };

function tapa() {
  const a = avance(D.contenido.plan, D.estado), nombre = esc(D.nombre);
  $('#tapa').innerHTML = `<div><h1>Hola, <em>${nombre}</em><span class="dot">.</span></h1><p>Este es tu espacio para los próximos 30 días. Yo veo lo que tildás y lo que anotás, así sé cómo venís cuando te escribo.</p></div>
  <div class="sigue"><div class="chico">${a.hechas} de ${a.total} tareas hechas</div>${barra(a)}${a.sigue ? `<div class="chico">Lo que sigue</div><p>${esc(a.sigue.texto)}</p>` : '<p>Terminaste el plan. Contame cómo te fue en las notas.</p>'}</div>`;
}
function pintar() {
  clearInterval(reloj); reloj = null;
  const v = vistaActual();
  document.querySelectorAll('nav a').forEach((a) => a.hash === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('main .ancho').innerHTML = ver[v]();
  tapa();
  const act = $('nav a[aria-current]'), fila = act.parentElement;
  fila.scrollLeft = act.offsetLeft - (fila.clientWidth - act.offsetWidth) / 2;
}
function abrirCliente() {
  document.title = `${D.nombre} · Mara Schmitman`;
  app.innerHTML = `${D.soloLectura ? `<div class="barra-mara"><div class="ancho"><span>Estás viendo el espacio de ${esc(D.nombre)}. No podés cambiar nada desde acá.</span><a href="/cliente">Volver a tus clientes</a></div></div>` : ''}
  <header class="tapa"><div class="ancho"><div class="tapa-fila" id="tapa"></div></div></header>
  <nav aria-label="Herramientas"><div class="ancho">${VISTAS.map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}</div></nav>
  <main><div class="ancho"></div></main>
  <footer><div class="ancho">Queda bajo secreto profesional. Si querés que borre lo que guardaste, pedímelo. ${window.ESPACIO_API ? '' : '<a href="/cdn-cgi/access/logout">Cerrar sesión</a>'}</div></footer>`;
  pintar();
}
function abrirLista(cs) {
  document.title = 'Tus clientes · Mara Schmitman';
  app.innerHTML = `<header class="tapa"><div class="ancho"><div class="tapa-fila"><div><h1>Tus <em>clientes</em><span class="dot">.</span></h1></div></div></div></header><main><div class="ancho gente">${cs.map((c) => {
    const a = avance(c.plan, c.estado), n = lista('nota', c.estado).sort((x, y) => y.at.localeCompare(x.at)), ps = lista('post', c.estado).length;
    return `<a href="/${esc(c.slug)}"><div><h3>${esc(c.nombre)}</h3><div class="chico">${c.ultima ? 'Último cambio: ' + esc(cuando(c.ultima)) : 'Todavía no marcó nada'}</div></div><div><div class="chico">${a.hechas} de ${a.total} tareas</div>${barra(a)}</div><div class="chico">${ps === 1 ? '1 postulación' : ps + ' postulaciones'}<br>${n.length ? 'Última nota: ' + esc(n[0].texto.slice(0, 90)) + (n[0].texto.length > 90 ? '…' : '') : 'Sin notas'}</div></a>`;
  }).join('') || '<p>Todavía no hay clientes cargados.</p>'}</div></main>`;
}

// ---------- acciones ----------
document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('button'); if (!b || !D) return;
  const d = b.dataset;
  if (d.copiar) {
    const p = d.p && D.contenido.posiciones.find((x) => x.id === d.p);
    return copiar({ pitch: textoPitch, corta: () => D.contenido.pitch.corta, documento, instrucciones: () => D.contenido.kit.instrucciones, avance: textoAvance, msj: () => p.mensajes[+d.i].texto }[d.copiar]());
  }
  if (b.id === 'tapar') { const g = $('#guion'), t = !g.hidden; g.hidden = t; b.setAttribute('aria-pressed', t); b.textContent = t ? 'Mostrar el texto' : 'Tapar el texto'; return; }
  if (b.id === 'arrancar') return practicar(b);
  if (D.soloLectura) return;
  if (d.tarea) {
    const k = 'tarea:' + d.tarea, y = scrollY;
    const p = guardar(k, D.estado[k] ? null : { at: new Date().toISOString() });
    pintar(); scrollTo(0, y); $(`[data-tarea="${d.tarea}"]`)?.focus({ preventScroll: true });
    if (!(await p) && vistaActual() === 'plan') pintar();
    return;
  }
  if (d.cierre) { await guardar('cierre', d.cierre, 'Elegiste tu cierre'); return refrescarPitch(); }
  if (b.id === 'guardar-pitch') { const t = $('#pitch-propio').value.trim(); if (t) await guardar('pitch-propio', t, 'Guardé tu versión'); return refrescarPitch(); }
  if (b.id === 'volver-base') { if (await guardar('pitch-propio', null, 'Volviste a la original')) $('#pitch-propio').value = D.contenido.pitch.base.join('\n\n'); return refrescarPitch(); }
  if (d.sumar) {
    const p = D.contenido.posiciones.find((x) => x.id === d.sumar);
    editando = null; borrador = { empresa: p.empresa, puesto: p.puesto, persona: p.persona || '' }; location.hash = 'seguimiento'; return;
  }
  if (d.editar) { editando = d.editar; borrador = null; pintar(); $('#ficha').scrollIntoView({ block: 'center' }); $('#ficha input').focus(); return; }
  if (b.id === 'cancelar') { editando = null; return pintar(); }
  if (d.borrar) {
    if (d.seguro !== '1') { d.seguro = '1'; b.textContent = 'Tocá otra vez para borrar'; return; }
    await guardar(d.borrar, null, 'Borrado'); if (d.borrar === 'post:' + editando) editando = null; return pintar();
  }
  if (b.id === 'guardar-nota') {
    const t = $('#nota').value.trim(); if (!t) return;
    b.disabled = true;
    if (await guardar('nota:' + nuevoId(), { at: new Date().toISOString(), texto: t }, 'Nota guardada')) pintar(); else b.disabled = false;
  }
});
function refrescarPitch() {
  if (vistaActual() !== 'pitch') return;
  $('#guion').innerHTML = guion();
  document.querySelectorAll('[data-cierre]').forEach((x) => x.setAttribute('aria-pressed', D.estado.cierre === x.dataset.cierre));
}
document.addEventListener('change', async (ev) => {
  if (ev.target.id !== 'cierre-propio' || D.soloLectura) return;
  const t = ev.target.value.trim();
  if (await guardar('cierre-propio', t || null) && await guardar('cierre', t ? 'propio' : null, t ? 'Guardé tu cierre' : 'Listo')) refrescarPitch();
});
document.addEventListener('submit', async (ev) => {
  if (ev.target.id !== 'ficha') return;
  ev.preventDefault();
  const v = Object.fromEntries([...new FormData(ev.target)].map(([k, x]) => [k, String(x).trim()]));
  if (!v.empresa) return;
  if (await guardar('post:' + (editando || nuevoId()), v, 'Anotado')) { editando = null; borrador = null; pintar(); }
});
function practicar(b) {
  const r = $('#reloj'), t = $('#tiempo');
  if (reloj) {
    clearInterval(reloj); reloj = null; b.textContent = 'Practicar otra vez';
    const seg = Math.round((Date.now() - practicar.desde) / 1000);
    if (seg < 5) { t.textContent = 'Muy corta, no la cuento.'; return; }
    const pr = [...(D.estado.practicas || []), { at: new Date().toISOString(), seg }].slice(-40);
    const nota = seg > 70 ? 'Recortá algo del caso y probá de nuevo.' : seg < 40 ? 'Te sobra tiempo: contá mejor el caso.' : 'Entra bien en un minuto.';
    t.textContent = `${seg} segundos. ${nota}`;
    if (!D.soloLectura) guardar('practicas', pr);
    return;
  }
  practicar.desde = Date.now(); b.textContent = 'Terminé'; t.textContent = 'Hablá en voz alta. Tocá “Terminé” cuando cierres.';
  const paso = () => { const q = 60 - Math.floor((Date.now() - practicar.desde) / 1000), a = Math.abs(q); r.textContent = `${q < 0 ? '+' : ''}${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`; r.classList.toggle('pasado', q < 0); };
  paso(); reloj = setInterval(paso, 250);
}
addEventListener('hashchange', () => { if (!D) return; if (vistaActual() !== 'seguimiento') { editando = null; borrador = null; } pintar(); const y = $('main').offsetTop - $('nav').offsetHeight; if (scrollY > y) scrollTo(0, y); });

// ---------- entrada ----------
async function entrar(c) {
  let r;
  try { r = await api.leer(c); } catch { r = { ok: false }; }
  if (r.ok && r.vista === 'mara') { D = null; return abrirLista(r.clientes); }
  if (r.ok) { D = r; return abrirCliente(); }
  app.innerHTML = `<p class="espera">${r.error === 'sin_sesion' ? 'Se cerró la sesión. <a href="">Volver a entrar</a>.' : 'No se pudo abrir tu espacio. <a href="">Probar de nuevo</a>.'}</p>`;
}
window.ESPACIO = { entrar };
if (!window.ESPACIO_API) {
  const c = location.pathname.replace(/^\/|\/$/g, '');
  entrar(c.toLowerCase() === 'cliente' ? '' : c);
}
})();
