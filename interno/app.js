// Tablero de Mara (/interno). Todo llega de /api/interno, que valida quién entró. En este archivo no hay datos de nadie.
{
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const url = (u) => (/^https:\/\//i.test(u || '') ? esc(u) : '#');
const TOPE = 8000;
let B = null, S = {}, C = {}, alta = {};

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hoy = () => iso(new Date());
const fecha = (i) => { const p = i.split('-'); return `${+p[2]}/${+p[1]}`; };
const dias = (i) => Math.round((new Date(hoy() + 'T12:00') - new Date(i + 'T12:00')) / 864e5);
const hace = (i) => { const n = dias(i); return n <= 0 ? 'hoy' : n === 1 ? 'ayer' : `hace ${n} días`; };
const parte = (i, o) => new Date(i + 'T12:00').toLocaleDateString('es-AR', o).replace('.', '');
const cuando = (t) => { const d = new Date(t); return `${fecha(iso(d))} a las ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

const guardados = (pre) => Object.entries(S).filter(([k, v]) => k.startsWith(pre + ':') && v).map(([k, v]) => [k.slice(pre.length + 1), v]);
const todas = () => [...B.personas, ...guardados('nueva').map(([id, v]) => ({ ...v, id, nivel: 0, grupo: 'contactar' })).sort((a, b) => a.id.localeCompare(b.id))];
const de = (id) => todas().find((p) => p.id === id);

function decir(t) { const d = $('#dicho'); d.textContent = t; d.classList.add('si'); clearTimeout(decir.t); decir.t = setTimeout(() => d.classList.remove('si'), 3200); }
async function pedir(ini) {
  try {
    const r = await fetch('/api/interno', { credentials: 'same-origin', redirect: 'manual', ...ini });
    if (r.type === 'opaqueredirect' || r.status === 401) return { ok: false, error: 'sin_sesion' };
    return await r.json();
  } catch { return { ok: false, error: 'red' }; }
}
let cola = Promise.resolve();
// Muestra el cambio enseguida y, si no se pudo guardar, lo avisa y vuelve atrás.
function guardar(clave, valor, texto) {
  const antes = S[clave];
  if (valor === null) delete S[clave]; else S[clave] = valor;
  cola = cola.then(async () => {
    const r = await pedir({ method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ clave, valor }) });
    if (r.ok) { if (texto) decir(texto); return; }
    decir(r.error === 'sin_sesion' ? 'No se guardó: tu sesión venció. Copiá lo que escribiste y recargá la página.' : 'No se guardó. Probá de nuevo.');
    if (clave.startsWith('nota:')) return; // lo escrito queda a la vista para no perderlo
    if (antes === undefined) delete S[clave]; else S[clave] = antes;
    repintar();
  });
}

const proximo = (p) => `<label>Próximo contacto<input type="date" id="prox-${esc(p.id)}" data-prox="${esc(p.id)}" value="${esc(S['prox:' + p.id])}"></label>`;
function filaPersona(p) {
  return `<article class="persona"><div><h3><a href="#${esc(p.id)}">${esc(p.nombre)}</a></h3><p>${esc(p.linea)}</p><p class="chico">${p.ultimo ? `Último mail ${hace(p.ultimo)}` : 'Todavía sin contacto'}${p.mail ? ` · <a href="${url(p.mail)}" target="_blank" rel="noopener">Abrir el mail</a>` : ''}</p></div>${proximo(p)}</article>`;
}

// Lo que hay en cada día. firme: confirmado. Lo propuesto se dibuja distinto, para no tomarlo por cita.
function eventos() {
  const base = B.agenda.map(([f, h, t, id, tipo, hasta]) => ({ f, h, t, id, firme: tipo !== 'propuesta', hasta: hasta || f }));
  const contactos = guardados('prox').filter(([id]) => de(id)).map(([id, f]) => ({ f, h: '', t: `Escribirle a ${de(id).corto}`, id, firme: true, hasta: f }));
  const planes = B.personas.flatMap((p) => { const ss = C[p.slug]?.plan?.semanas || []; return ss.map((s, i) => ({ f: s.hasta, h: '', t: `${p.corto} termina ${i === ss.length - 1 ? 'su plan' : `la semana ${s.n} de su plan`}`, id: p.id, firme: true, hasta: s.hasta })); });
  return [...base, ...contactos, ...planes].sort((a, b) => a.f.localeCompare(b.f) || b.firme - a.firme);
}
// Lo que tiene un día exacto va antes que lo que ocupa varios.
const enDia = (xs, f) => xs.filter((x) => x.f <= f && f <= x.hasta).sort((a, b) => (a.f !== a.hasta) - (b.f !== b.hasta));
const sumar = (i, n) => { const d = new Date(i + 'T12:00'); d.setDate(d.getDate() + n); return iso(d); };
const mover = (m, n) => { const [y, k] = m.split('-').map(Number); return iso(new Date(y, k - 1 + n, 1)).slice(0, 7); };
let mes = null, fijo = null;
// En los últimos días del mes abre en el que sigue: la primera fila igual muestra esta semana.
const mesInicial = () => { const m = hoy().slice(0, 7); return sumar(hoy(), 3).slice(0, 7) !== m ? mover(m, 1) : m; };
function calendario() {
  mes ||= mesInicial();
  const xs = eventos(), uno = mes + '-01', ini = sumar(uno, -((new Date(uno + 'T12:00').getDay() + 6) % 7));
  const fin = sumar(mover(mes, 1) + '-01', -1), filas = Math.ceil((Math.round((new Date(fin + 'T12:00') - new Date(ini + 'T12:00')) / 864e5) + 1) / 7);
  const nombre = parte(uno, { month: 'long' });
  const celda = (f) => {
    const ev = enDia(xs, f), cl = [f === hoy() && 'hoyes', f.slice(0, 7) !== mes && 'otro', ev.some((x) => x.firme) && 'firme', ev.some((x) => !x.firme) && 'propuesta'].filter(Boolean).join(' ');
    const n = `<span>${+f.slice(8)}</span>`;
    return ev.length ? `<button type="button" class="${cl}" data-dia="${f}" aria-expanded="false" aria-label="${esc(`${parte(f, { weekday: 'long', day: 'numeric', month: 'long' })}: ${ev.map((x) => `${x.t}${x.firme ? '' : ' (a confirmar)'}`).join('; ')}`)}">${n}</button>` : `<div class="${cl}">${n}</div>`;
  };
  return `<div class="cal" id="cal"><div class="cal-top"><h2>${nombre[0].toUpperCase() + nombre.slice(1)} <small>${mes.slice(0, 4)}</small></h2><div><button type="button" data-mes="-1" aria-label="Mes anterior">←</button><button type="button" data-mes="1" aria-label="Mes siguiente">→</button></div></div>
    <div class="cal-dias" aria-hidden="true">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d) => `<span>${d}</span>`).join('')}</div>
    <div class="cal-mes">${Array.from({ length: filas * 7 }, (_, i) => celda(sumar(ini, i))).join('')}</div>
    <p class="cal-pie"><span><i class="firme"></i>Confirmado</span><span><i class="propuesta"></i>A confirmar</span></p>
    <div class="globo" id="globo" hidden></div></div>`;
}
// Con el cursor (o el teclado) se asoma; con un clic o un toque queda abierto y se puede usar el link.
function asomar(b, clavado) {
  const g = $('#globo'), cal = $('#cal'); if (!g) return;
  document.querySelectorAll('[data-dia][aria-expanded=true]').forEach((x) => x.setAttribute('aria-expanded', 'false'));
  if (!b) { g.hidden = true; fijo = null; return; }
  const f = b.dataset.dia, t = parte(f, { weekday: 'long', day: 'numeric', month: 'long' });
  fijo = clavado ? f : null;
  b.setAttribute('aria-expanded', 'true');
  g.innerHTML = `<b>${f === hoy() ? 'Hoy, ' + t : t[0].toUpperCase() + t.slice(1)}</b>${enDia(eventos(), f).map((x) => `<p class="${x.firme ? 'firme' : 'propuesta'}">${esc(x.t)}${x.h ? `<small>${esc(x.h)}</small>` : ''}${x.id ? `<a href="#${esc(x.id)}">Abrir su ficha</a>` : ''}</p>`).join('')}`;
  g.classList.toggle('fijo', !!clavado); g.hidden = false;
  const c = cal.getBoundingClientRect(), r = b.getBoundingClientRect(), w = g.offsetWidth;
  g.style.left = Math.max(0, Math.min(c.width - w, r.left - c.left + r.width / 2 - w / 2)) + 'px';
  g.style.top = r.bottom - c.top + 6 + 'px';
}

function portada() {
  const a = (B.avisos || []).find((x) => !S['visto:' + x.id]);
  if (a) return `<h1>${esc(a.titulo)}<span class="dot">.</span></h1><p>${esc(a.texto)}</p><div class="fila"><a class="boton lleno" href="#${esc(a.persona)}">Abrir su ficha</a><button type="button" class="suave" data-visto="${esc(a.id)}">Ya está</button></div>`;
  const { f: desde, t, id, firme } = eventos().find((x) => x.hasta >= hoy()) || {}, f = desde && desde < hoy() ? hoy() : desde;
  if (!f) return '<h1>Nada en la agenda<span class="dot">.</span></h1><p>Ponele fecha a un contacto y aparece en el calendario.</p>';
  return `<h1>Lo próximo: ${f === hoy() ? 'hoy' : fecha(f)}<span class="dot">.</span></h1><p>${esc(t)}${firme ? '' : ', a confirmar'}.</p>${id ? `<a class="boton lleno" href="#${esc(id)}">Abrir la ficha</a>` : ''}`;
}
const OFERTAS = ['Diagnóstico 1 a 1', 'Programa integral', 'Laboratorio grupal', 'Mesa grupal', 'Preparación de entrevistas'];
function inicio() {
  const ps = todas(), g = (k) => ps.filter((p) => p.grupo === k), E = B.etapas;
  const lista = (titulo, texto, xs, vacio) => `<section class="grupo"><h2>${titulo}</h2>${texto ? `<p class="chico">${texto}</p>` : ''}${xs.map(filaPersona).join('') || `<p class="chico vacio">${vacio}</p>`}</section>`;
  return `<div class="inicio"><div class="ancho hoy">${portada()}</div>
  <section class="etapas"><div class="ancho"><h2>Dónde está cada persona</h2>${GRAFICO(E, ps, { dias, esc })}</div></section>
  <div class="ancho dos"><div>
    <section class="grupo"><h2>Cómo viene</h2><p>${esc(B.resumen)}</p><p class="chico">${esc(B.fuente)}</p></section>
    ${g('responder').length ? lista('Te toca responder', '', g('responder'), '') : ''}
    ${lista('Para seguimiento', 'Vos escribiste último. Si les ponés fecha, aparecen en el calendario.', g('seguir'), 'No hay nadie para seguir.')}
    <section class="grupo"><h2>Por contactar</h2>${g('contactar').map((p) => filaPersona(p) + `<button type="button" class="suave" data-sacar="${esc(p.id)}">Sacar a ${esc(p.corto)}</button>`).join('') || '<p class="chico vacio">Todavía no anotaste a nadie. Sumá a quien quieras.</p>'}
      <form class="alta" id="alta"><label>Nombre<input id="alta-nombre" name="nombre" required maxlength="80" value="${esc(alta.nombre)}"></label><label>De dónde viene<input id="alta-origen" name="origen" maxlength="120" value="${esc(alta.origen)}"></label><label>Qué le ofrecerías<select id="alta-oferta" name="oferta">${OFERTAS.map((x) => `<option${x === alta.oferta ? ' selected' : ''}>${x}</option>`).join('')}</select></label><label>Cuándo le escribís<input id="alta-cuando" name="cuando" type="date" value="${esc(alta.cuando)}"></label><div class="todo"><button class="lleno">Sumar</button></div></form></section>
    <section class="grupo"><h2>Clientes</h2>${g('cliente').map(filaPersona).join('') || '<p class="chico vacio">Todavía no hay clientes.</p>'}</section>
  </div><aside class="agenda">${calendario()}</aside></div></div>`;
}

const pasos = (p) => `<ol class="pasos">${B.etapas.map((e, i) => { const f = p.pasos?.[e]; return `<li class="${i < p.nivel ? '' : 'falta'}">${esc(e)}<small>${(p.saltea || []).includes(e) ? 'reservó directo' : f ? (i === B.etapas.length - 1 ? 'hasta el ' : '') + fecha(f) : ''}</small></li>`; }).join('')}</ol>`;
function costado(p) {
  const ligas = [p.drive && [p.drive, 'Su carpeta de Drive'], p.canal && [p.canal, `El canal de ${p.corto}, para el análisis`], p.mail && [p.mail, 'La conversación por mail'], ...(p.mas || [])].filter(Boolean);
  const li = (xs) => `<ul>${xs.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>`;
  return `<aside class="lado">
    ${ligas.length ? `<section><h3>Lo suyo</h3><div class="ligas">${ligas.map(([u, t]) => `<a href="${url(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join('')}</div></section>` : ''}
    ${p.drive ? `<section><h3>Materiales</h3><p class="chico" style="margin:0 0 .3rem">En la carpeta, al ${fecha(B.visto)}:</p>${li(p.archivos || [])}${p.faltan?.length ? `<p class="chico" style="margin:0 0 .3rem">Falta sumar:</p>${li(p.faltan)}` : ''}
      <a class="boton lleno" href="${url(p.drive)}" target="_blank" rel="noopener">Adjuntar en Drive</a>
      <form id="liga" style="margin-top:1rem"><label>O pegá un link<input id="liga-url" type="url" placeholder="https://" maxlength="1000" required></label><button style="margin-top:.5rem">Guardar link</button></form>
      ${(S['ligas:' + p.id] || []).map((u, i) => `<div class="chico" style="overflow-wrap:anywhere;margin-top:.5rem"><a href="${url(u)}" target="_blank" rel="noopener">${esc(u)}</a> <button type="button" class="suave" data-liga="${i}">Sacar</button></div>`).join('')}</section>` : ''}
    <section><h3>Seguimiento</h3>${proximo(p)}<label style="margin-top:.9rem">Notas tuyas<textarea id="nota-${esc(p.id)}" data-nota="${esc(p.id)}" maxlength="4000">${esc(S['nota:' + p.id])}</textarea></label><p class="chico" style="margin:.4rem 0 0">Las ves solo vos.</p></section></aside>`;
}

function uso(p) {
  const c = C[p.slug];
  if (!c) return '';
  const e = c.estado, n = (pre) => Object.entries(e).filter(([k, v]) => k.startsWith(pre + ':') && v).map(([, v]) => v);
  const tareas = (c.plan?.semanas || []).flatMap((s) => s.tareas.map((t) => ({ ...t, hasta: s.hasta })));
  const hechas = tareas.filter((t) => e['tarea:' + t.id]).length, sigue = tareas.find((t) => !e['tarea:' + t.id] && !(t.vence && t.vence < hoy()));
  const pr = e.practicas || [], posts = n('post'), notas = n('nota').sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const filas = [
    ['Plan', tareas.length ? hechas / tareas.length : 0, `${hechas} de ${tareas.length} tareas`, sigue ? `Sigue: ${sigue.texto}` : ''],
    ['Pitch', pr.length ? 1 : e.cierre || e['cierre-propio'] || e['pitch-propio'] ? .5 : 0, pr.length ? `${pr.length} ${pr.length === 1 ? 'práctica' : 'prácticas'}` : 'Sin practicar', pr.length ? `La última duró ${Number(pr.at(-1).seg) || 0} segundos.` : e['pitch-propio'] ? 'Escribió su versión.' : e.cierre || e['cierre-propio'] ? 'Eligió un cierre.' : ''],
    ['Seguimiento', posts.length ? 1 : 0, posts.length ? `${posts.length} ${posts.length === 1 ? 'anotada' : 'anotadas'}` : 'Sin usar', ''],
    ['Notas para vos', notas.length ? 1 : 0, notas.length ? `${notas.length} ${notas.length === 1 ? 'nota' : 'notas'}` : 'Ninguna', notas[0]?.texto ? `“${notas[0].texto}”` : ''],
  ];
  return `<section class="grupo"><h2>Qué usa de su espacio</h2><p style="font-size:1.1rem;margin-bottom:.9rem">${c.ultima ? `Lo último que marcó fue el ${cuando(c.ultima)}.` : 'Todavía no marcó nada.'}</p>
    ${filas.map(([t, v, r, x]) => `<div class="uso"><b>${t}</b><span class="${v ? '' : 'chico'}">${esc(r)}</span><span class="chico d">${esc(x)}</span><div class="riel"><i style="width:${v * 100}%"></i></div></div>`).join('')}
    <p class="chico" style="margin-top:.9rem">Se ve lo que marca o escribe. Las visitas no se guardan.</p>
    <a class="boton" href="/${encodeURIComponent(p.slug)}" target="_blank" rel="noopener">Abrir su espacio</a></section>`;
}
function ficha(p) {
  const cuerpo = uso(p) || `<section class="grupo"><h2>Qué busca</h2><p>${esc(p.pidio || 'Todavía no hablaron.')}</p></section>`;
  return `<div class="ancho"><div class="ficha-top"><h1>${esc(p.nombre)}<span class="dot">.</span></h1><p>${esc(p.linea)}</p></div>${pasos(p)}<div class="dos"><div>${cuerpo}</div>${costado(p)}</div></div>`;
}

let antes = null;
function pintar() {
  const id = decodeURIComponent(location.hash.slice(1)), p = de(id);
  $('#volver').hidden = !p;
  $('main').innerHTML = p ? ficha(p) : inicio();
  document.title = p ? `${p.corto} · Tablero de clientes` : 'Tablero de clientes';
  fijo = null;
  if (antes !== null && antes !== id) scrollTo(0, 0);
  antes = id;
}
function repintar(foco) { const y = scrollY; pintar(); scrollTo(0, y); if (foco) $(foco)?.focus({ preventScroll: true }); }
const pendientes = {};
const guardarNota = (id, texto) => { clearTimeout(pendientes[id]); delete pendientes[id]; const v = texto.trim() ? texto : null; if ((S['nota:' + id] ?? null) !== v) guardar('nota:' + id, v, 'Nota guardada'); };

function escuchar() {
  addEventListener('hashchange', pintar);
  addEventListener('resize', () => asomar(null));
  document.addEventListener('mouseover', (e) => { if (fijo) return; const b = e.target.closest('[data-dia]'); if (b || !$('#globo')?.hidden) asomar(b); });
  document.addEventListener('focusin', (e) => { const b = e.target.closest('[data-dia]'); if (b && !fijo && b.matches(':focus-visible')) asomar(b); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') asomar(null); });
  document.addEventListener('change', (e) => {
    const d = e.target.dataset;
    if (d.prox) { guardar('prox:' + d.prox, e.target.value || null, e.target.value ? 'Quedó en el calendario' : 'Lo saqué del calendario'); repintar('#prox-' + CSS.escape(d.prox)); }
    if (d.nota) guardarNota(d.nota, e.target.value);
  });
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.nota) { const id = t.dataset.nota; clearTimeout(pendientes[id]); pendientes[id] = setTimeout(() => guardarNota(id, t.value), 1200); }
    if (t.form?.id === 'alta') alta[t.name] = t.value;
  });
  document.addEventListener('submit', (e) => {
    e.preventDefault();
    if (e.target.id === 'alta') {
      const v = Object.fromEntries(new FormData(e.target)), nombre = v.nombre.trim(); if (!nombre) return;
      const id = 'n' + Date.now().toString(36);
      guardar('nueva:' + id, { nombre, corto: nombre.split(' ')[0], linea: `${v.oferta}${v.origen.trim() ? '. ' + v.origen.trim() : ''}` }, 'Sumaste a ' + nombre);
      if (v.cuando) guardar('prox:' + id, v.cuando);
      alta = {}; repintar();
    }
    if (e.target.id === 'liga') {
      const u = $('#liga-url').value.trim(), id = location.hash.slice(1), xs = [...(S['ligas:' + id] || []), u];
      if (!/^https:\/\//i.test(u)) return decir('El link tiene que empezar con https://');
      if (JSON.stringify(xs).length > TOPE) return decir('No entran más links acá.');
      guardar('ligas:' + id, xs, 'Link guardado'); repintar();
    }
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b?.dataset.dia) return asomar(fijo === b.dataset.dia ? null : b, true);
    if (fijo && !e.target.closest('#globo')) asomar(null);
    if (!b) return; const d = b.dataset;
    if (d.mes) { mes = mover(mes, +d.mes); $('#cal').outerHTML = calendario(); $(`[data-mes="${d.mes}"]`).focus({ preventScroll: true }); }
    if (d.visto) { guardar('visto:' + d.visto, true); repintar(); }
    if (d.sacar) { guardar('nueva:' + d.sacar, null, 'Listo'); for (const k of ['prox:', 'nota:']) if (S[k + d.sacar]) guardar(k + d.sacar, null); repintar(); }
    if (d.liga) { const k = 'ligas:' + location.hash.slice(1), xs = S[k].filter((_, i) => i !== +d.liga); guardar(k, xs.length ? xs : null, 'Listo'); repintar(); }
  });
}

(async () => {
  const r = await pedir();
  if (!r.ok || !r.base) { $('main').innerHTML = `<p class="espera">${r.error === 'sin_sesion' ? 'Tu sesión venció. Recargá la página para volver a entrar.' : 'No pude abrir el tablero. Recargá la página en un rato.'}</p>`; return; }
  B = r.base; S = r.guardado; C = r.clientes;
  escuchar(); pintar();
})();
}
