// En qué etapa está cada persona (filas) y hace cuánto no hay un mail con ella (columnas).
function GRAFICO(E, ps, { dias, esc }) {
  const cols = [['Esta semana', 0, 7], ['Hasta un mes', 8, 30], ['Más de un mes', 31, Infinity]];
  const cuanto = (n) => (n <= 0 ? 'hoy' : n === 1 ? 'ayer' : `${n} días`);
  const nombre = (p) => `<a href="#${esc(p.id)}">${esc(p.corto)}${p.ultimo ? ` <small>${cuanto(dias(p.ultimo))}</small>` : ''}</a>`;
  const filas = E.map((e, i) => { const xs = ps.filter((p) => p.nivel === i + 1);
    return `<div class="mapa-fila${xs.length ? '' : ' nadie'}" role="row"><b role="rowheader">${esc(e)}</b>${cols.map(([t, a, b], k) => `<div role="cell" class="c${k}">${xs.filter((p) => { const n = Math.max(0, dias(p.ultimo)); return n >= a && n <= b; }).sort((x, y) => dias(x.ultimo) - dias(y.ultimo)).map(nombre).join('')}</div>`).join('')}</div>`; }).reverse();
  const nuevos = ps.filter((p) => !p.nivel);
  return `<div class="mapa" role="table" aria-label="Etapa de cada persona y tiempo desde el último mail"><div class="mapa-fila cabeza" role="row"><b role="columnheader">Último mail</b>${cols.map(([t], k) => `<div role="columnheader" class="c${k}">${t}</div>`).join('')}</div>${filas.join('')}
    ${nuevos.length ? `<div class="mapa-fila sueltos" role="row"><b role="rowheader">Por contactar</b><div role="cell">${nuevos.map(nombre).join('')}</div></div>` : ''}</div>`;
}
