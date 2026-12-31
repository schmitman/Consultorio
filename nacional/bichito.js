// Botón del bichito: deja avisar un error de la guía. Manda el texto, la parte de la guía, la marca que se está mirando y el ancho de la pantalla.
(() => {
  const $ = (id) => document.getElementById(id), cuadro = $('bicd'), f = $('bicf'), av = $('bica'), c = f.elements, enviar = f.querySelector('.bot');
  const K = 'avisos', TOPE = 10, hoy = () => new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
  const DICE = {
    corto: 'Contanos un poco más, así lo encontramos.',
    lleno: 'Hoy ya no entran más avisos. Probá mañana.',
    falla: 'No salió. Tu texto sigue acá: probá de nuevo en un rato.',
  };
  let marca = '', parte = 'soga', mandados = 0;
  const cuantos = () => { try { const g = JSON.parse(localStorage.getItem(K)); if (g?.d === hoy()) return g.n; return 0; } catch { return mandados; } };
  const anotar = () => { const n = cuantos() + 1; mandados = n; try { localStorage.setItem(K, JSON.stringify({ d: hoy(), n })); } catch { /* sin permiso para guardar */ } };
  const decir = (t) => { av.textContent = t; av.hidden = !t; };
  // La marca que se tocó en la soga, si su ficha está a la vista. Si no, la soga o las fichas, según lo que ocupa la pantalla.
  const mirando = () => { const y = document.querySelector('.t.ya'), r = y?.getBoundingClientRect(); return r && r.bottom > 60 && r.top < innerHeight - 60 ? y : null; };

  const afuera = (e) => { const r = cuadro.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };

  function abrir() {
    const y = mirando(); marca = y ? y.id.slice(2) : ''; parte = y ? 'ficha' : $('lis').getBoundingClientRect().top < innerHeight / 2 ? 'fichas' : 'soga';
    f.hidden = false; $('bicg').hidden = true; decir('');
    $('bics').hidden = !y; $('bics').textContent = y ? `Marca: ${y.querySelector('h3').textContent}` : '';
    cuadro.showModal(); c.texto.focus();
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-bic]')) abrir();
    else if (e.target.closest('[data-bicx]') || e.target === cuadro && afuera(e)) cuadro.close();
  });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const texto = c.texto.value.trim();
    if (texto.length < 4) { decir(DICE.corto); return c.texto.focus(); }
    if (cuantos() >= TOPE) return decir(DICE.lleno);
    enviar.disabled = true; decir('Enviando…');
    let r;
    try { r = await (await fetch('/avisar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ texto, parte, marca, ancho: innerWidth, web: c.web.value }) })).json(); } catch { r = {}; }
    enviar.disabled = false;
    if (!r.ok) return decir(DICE[r.error] || DICE.falla);
    anotar(); c.texto.value = ''; decir(''); f.hidden = true; $('bicg').hidden = false; $('bicg').querySelector('button').focus();
  });

  $('bic').hidden = false;
})();
