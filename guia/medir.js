// Google Analytics de la guía. Solo se incluye cuando sitio.config.json tiene el ID de medición, y mide solo en las direcciones de esa lista.
// Manda: página vista, ficha abierta, toques en web, redes y mapa, búsquedas, filtros y vistas. Sin publicidad y sin datos de contacto.
(() => {
  const { id: ID, en } = document.currentScript.dataset, aca = en.split(' ').includes(location.hostname), $ = (i) => document.getElementById(i), K = 'sin-medir', corte = 'ga-disable-' + ID;
  let no = false; try { no = localStorage.getItem(K) === '1'; } catch { /* sin permiso para guardar */ }
  window[corte] = no;

  const boton = $('nomed'), dice = $('nomedt');
  const pintar = () => { boton.textContent = no ? 'Volver a medir mis visitas' : 'No medir mis visitas'; dice.textContent = no ? 'Listo: Google Analytics quedó apagado en este navegador.' : ''; };
  boton.onclick = () => { no = !no; window[corte] = no; try { no ? localStorage.setItem(K, '1') : localStorage.removeItem(K); } catch { /* vale hasta cerrar la página */ } pintar(); if (!no) prender(); };
  pintar();

  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  const ev = (n, d) => { if (!no && aca) gtag('event', n, d); };
  let puesto = false;
  function prender() {
    if (puesto || !aca) return; puesto = true;
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    gtag('js', new Date());
    // la dirección va sin lo que sigue al #, que es la ficha o la vista abierta
    gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false, page_location: location.origin + location.pathname + location.search });
    const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ID); document.head.append(s);
  }
  if (!no) prender();

  // fichas y toques: los mismos que cuenta el contador propio
  const antes = window.contar;
  window.contar = (id, tipo) => {
    antes?.(id, tipo);
    if (tipo === 'ficha') ev('ver_tienda', { content_type: 'ficha', content_id: id });
    else if (tipo && tipo !== 'vio' && tipo !== 'toco') ev('tocar_link', { content_type: tipo, content_id: id });
  };
  window.medirFav = (que) => ev('favoritas', { content_type: que }); // solo que se usaron, nunca qué tiendas
  const mapa = (e) => {
    if (e.type === 'auxclick' && e.button !== 1) return;
    if (e.target.closest?.('#dlg a[href^="https://www.google.com/maps"]') && location.hash.startsWith('#t-')) ev('tocar_link', { content_type: 'mapa', content_id: location.hash.slice(3) });
  };
  addEventListener('click', mapa, true); addEventListener('auxclick', mapa, true);

  // búsquedas: cuando la persona deja de escribir. Si parece un mail o un teléfono, no se manda.
  let reloj = 0, ultima = '';
  const buscar = () => {
    clearTimeout(reloj); const t = $('q').value.trim().toLowerCase().replace(/\s+/g, ' ');
    if (t.length < 3 || t.length > 60 || t === ultima || /@|(?:\d[\s().-]*){7,}/.test(t)) return;
    ultima = t; ev('search', { search_term: t, content_type: $('cnt').textContent.startsWith('0 ') ? 'sin resultados' : 'con resultados' });
  };
  $('q').addEventListener('input', () => { clearTimeout(reloj); reloj = setTimeout(buscar, 1800); });
  $('f').addEventListener('submit', () => setTimeout(buscar, 50));
  $('ej').addEventListener('click', () => setTimeout(buscar, 50));

  const filtro = (cual, valor) => ev('filtrar', { content_type: cual, content_id: valor });
  const NOM = { min: 'minimo', niv: 'precio', pub: 'para quien', ori: 'origen', ext: 'ademas' };
  $('cal').addEventListener('change', (e) => filtro('calle', e.target.value === '*' ? 'Otras calles' : e.target.value || 'Todas'));
  $('ord').addEventListener('change', (e) => filtro('orden', e.target.selectedOptions[0].textContent));
  $('fil').addEventListener('change', (e) => { const x = e.target; if (x.checked && x.name) filtro(NOM[x.name.slice(1)] || x.name, x.nextElementSibling.textContent); });
  $('rub').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setTimeout(() => { if (b.getAttribute('aria-pressed') === 'true') filtro('rubro', b.dataset.r); }); });
  for (const [i, v] of [['vta', 'tarjetas'], ['vaz', 'lista A a Z'], ['vma', 'mapa']]) $(i).addEventListener('click', () => ev('cambiar_vista', { content_type: 'vista', content_id: v }));
})();
