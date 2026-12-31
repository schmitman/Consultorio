// Números de las guías de tiendas (Flores, Once y Ropa argentina), solo para Mara. Los datos salen de /api/cliente/guia.
(() => {
  const caja = document.getElementById('panel'), $ = (s) => caja.querySelector(s);
  const E = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const N = (n) => Number(n || 0).toLocaleString('es-AR');
  const plano = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const traer = window.traerNumeros || (async (dias, guia) => (await fetch(`/api/cliente/guia?guia=${guia}&dias=${dias}`, { headers: { accept: 'application/json' } })).json());
  const LAPSOS = [[7, '7 días'], [30, '30 días'], [0, 'Todo']];
  const GUIAS = {
    flores: { boton: 'Flores', titulo: 'La guía de Flores', ficha: 'Abrieron<br>su ficha', otra: 'Once', nota: ', que se cuentan desde el 30/12/2026', vieron: 'su tarjeta estuvo al menos un segundo en la pantalla, o abrieron su ficha.' },
    once: { boton: 'Once', titulo: 'La guía de Once', ficha: 'Tocaron<br>su local', otra: 'Flores', nota: '', vieron: 'su tarjeta estuvo al menos un segundo en la pantalla, o tocaron su local en la calle dibujada o en el mapa.' },
    nacional: { boton: 'Ropa argentina', titulo: 'Ropa argentina', ficha: 'Tocaron<br>su prenda', vieron: 'su tarjeta estuvo al menos un segundo en la pantalla, o tocaron su prenda en la soga.' },
  };
  const LINKS = [['whatsapp', 'WhatsApp'], ['web', 'web'], ['instagram', 'Instagram'], ['otro', 'otras redes']];
  const ORDEN = { toco: 'Más tocadas', vio: 'Más vistas', nombre: 'A a Z' };
  const FALLA = {
    sin_sesion: 'Se venció el ingreso. Volvé a abrir esta página para entrar con tu mail.',
    solo_mara: 'Estos números solo los puede ver Mara.',
    sin_base: 'El contador todavía no está encendido.',
  };
  let guia = 'flores', dias = 30, datos = null, tope = 30, pedido = 0;

  caja.innerHTML = `<h1>Números de las guías</h1>
<div class="lapso" role="group" aria-label="Guía">${Object.entries(GUIAS).map(([g, { boton }]) => `<button type="button" data-g="${g}">${boton}</button>`).join('')}</div>
<p id="desde" class="chico"></p>
<div class="lapso" role="group" aria-label="Período">${LAPSOS.map(([d, t]) => `<button type="button" data-d="${d}">${t}</button>`).join('')}</div>
<p id="falla" role="status"></p>
<div id="todo" hidden><div class="total"><p id="total"></p></div>
<div class="busca"><input id="q" type="search" placeholder="Buscar una tienda" aria-label="Buscar una tienda"><select id="ord" aria-label="Ordenar">${Object.entries(ORDEN).map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></div>
<table><thead><tr><th scope="col">Tienda</th><th scope="col">La<br>vieron</th><th scope="col" id="tficha"></th><th scope="col">Tocaron<br>un link</th></tr></thead><tbody id="filas"></tbody></table>
<p id="nada" class="chico" hidden></p><button type="button" class="mas" id="mas" hidden>Ver más</button></div>
<section class="nota"><h2>Cómo leer esto</h2>
<p><b>La vieron:</b> <span id="vieron"></span> <b>Tocaron un link:</b> fueron a su WhatsApp, su web o sus redes.</p>
<p>Cada celular o computadora suma una vez por día en cada tienda, y una vez por día en el botón que lleva a la otra guía, si la guía lo tiene. Si la misma persona vuelve mañana, suma de nuevo.</p>
<p>Tocar WhatsApp no quiere decir que haya escrito ni comprado. Tampoco se sabe si alguien fue al local después de ver la guía.</p></section>`;

  function pintar() {
    const G = GUIAS[guia];
    for (const b of caja.querySelectorAll('.lapso button')) b.setAttribute('aria-pressed', String(b.dataset.g ? b.dataset.g === guia : Number(b.dataset.d) === dias));
    $('#tficha').innerHTML = G.ficha; $('#vieron').textContent = G.vieron;
    if (!datos?.ok) { $('#todo').hidden = true; $('#falla').hidden = false; $('#desde').textContent = ''; $('#falla').textContent = datos ? FALLA[datos.error] || 'No se pudieron cargar los números. Probá de nuevo en un rato.' : 'Cargando…'; return; }
    const o = $('#ord').value, q = plano($('#q').value.trim());
    const suma = (k) => datos.tiendas.reduce((a, t) => a + (t[k] || 0), 0);
    $('#falla').hidden = true; $('#todo').hidden = false;
    $('#desde').textContent = datos.desde ? `Se cuenta desde el ${datos.desde.split('-').reverse().map(Number).join('/')}.` : 'Todavía no hay nada contado.';
    $('#total').innerHTML = `${G.titulo} tuvo <b>${N(datos.visitas)}</b> ${datos.visitas === 1 ? 'visita' : 'visitas'}. Hubo <b>${N(suma('toco'))}</b> ${suma('toco') === 1 ? 'pase' : 'pases'} a una tienda, en ${N(datos.tiendas.filter((t) => t.toco).length)} de las ${N(datos.total)}.${datos.otra === undefined ? '' : ` Además, hubo <b>${N(datos.otra)}</b> ${datos.otra === 1 ? 'toque' : 'toques'} al botón de la guía de ${G.otra}${G.nota}.`}`;
    const l = datos.tiendas.filter((t) => plano(t.nombre).includes(q))
      .sort((a, b) => (o === 'nombre' ? 0 : (b[o] || 0) - (a[o] || 0) || (b.vio || 0) - (a.vio || 0)) || a.nombre.localeCompare(b.nombre, 'es'));
    $('#filas').innerHTML = l.slice(0, tope).map((t) => {
      const d = LINKS.filter(([k]) => t[k]).map(([k, n]) => `${n} ${N(t[k])}`).join(', ');
      return `<tr><th scope="row">${E(t.nombre)}</th><td>${N(t.vio)}</td><td>${N(t.ficha)}</td><td class="toco">${N(t.toco)}</td></tr><tr class="det"><td colspan="4">${d ? d[0].toUpperCase() + d.slice(1) : 'Nadie tocó sus links'}</td></tr>`;
    }).join('');
    $('#nada').hidden = !!l.length; $('#nada').textContent = q ? 'Ninguna tienda con ese nombre tiene visitas en este período.' : 'Sin visitas en este período.';
    $('#mas').hidden = l.length <= tope;
  }
  async function cargar() {
    const p = ++pedido; datos = null; pintar();
    let r; try { r = await traer(dias, guia); } catch { r = { ok: false }; }
    if (p === pedido) { datos = r; pintar(); }
  }
  caja.addEventListener('click', (e) => {
    const g = e.target.closest('[data-g]'), b = e.target.closest('[data-d]');
    if (g && g.dataset.g !== guia) { guia = g.dataset.g; tope = 30; $('#q').value = ''; cargar(); }
    if (b) { dias = Number(b.dataset.d); tope = 30; cargar(); }
    if (e.target.id === 'mas') { tope += 100; pintar(); }
  });
  $('#q').addEventListener('input', () => { tope = 30; pintar(); });
  $('#ord').addEventListener('change', pintar);
  cargar();
})();
