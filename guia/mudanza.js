// Quien llega desde la dirección vieja trae sus tiendas guardadas en el link (#guardadas=a,b). Se suman una sola vez por dispositivo.
(() => {
  const m = location.hash.match(/^#guardadas=([\w,-]*)(?:&ver=(.*))?$/);
  if (!m) return;
  try {
    if (!localStorage.getItem('mudanza')) {
      const ya = JSON.parse(localStorage.getItem('guardadas') || '[]');
      localStorage.setItem('guardadas', JSON.stringify([...new Set([...ya, ...m[1].split(',').filter(Boolean)])]));
      localStorage.setItem('mudanza', '1');
    }
  } catch { /* sin permiso para guardar: la guía anda igual */ }
  history.replaceState(null, '', location.pathname + location.search + (m[2] ? '#' + m[2] : ''));
})();
