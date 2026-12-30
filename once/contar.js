// Cuenta cuántas veces se ve cada tienda y cuántas se tocan sus links. Solo totales: no manda nada de quien visita.
// Cada dispositivo suma una vez por día por tienda; lo ya contado queda anotado en el navegador hasta el día siguiente.
(() => {
  const K = 'contado', hoy = () => new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
  let dia = '', ya = new Set(), cola = [], reloj = 0;
  const abrir = () => {
    const h = hoy(); if (h === dia) return; dia = h; ya = new Set();
    try { const g = JSON.parse(localStorage.getItem(K)); if (g?.d === h) ya = new Set(g.y); } catch { /* sin permiso para guardar: cuenta por página abierta */ }
  };
  const mandar = () => {
    clearTimeout(reloj); reloj = 0;
    while (cola.length) {
      const cuerpo = new Blob([JSON.stringify({ e: cola.splice(0, 50) })], { type: 'application/json' });
      try { navigator.sendBeacon('/contar', cuerpo); } catch { /* si no sale, no se cuenta */ }
    }
  };
  const sumar = (id, tipo) => {
    abrir(); const k = id + ' ' + tipo; if (ya.has(k)) return; ya.add(k); cola.push([id, tipo]);
    try { localStorage.setItem(K, JSON.stringify({ d: dia, y: [...ya] })); } catch { /* idem */ }
    if (cola.length >= 40) mandar(); else reloj ||= setTimeout(mandar, 15e3);
  };
  window.contar = (id, tipo) => { if (!id) return; sumar(id, 'vio'); if (tipo !== 'vio') sumar(id, tipo); };

  sumar('guia', 'visita');
  const tocar = e => {
    if (e.type === 'auxclick' && e.button !== 1) return;
    if (e.target.closest?.('#flores')) { sumar('guia', 'flores'); mandar(); return; } // botón a la guía de Flores: aparte de los toques a tiendas
    const l = e.target.closest?.('#cua [data-t]'); if (l) { contar(l.dataset.t, 'ficha'); return; } // tocar un local de la calle; los del mapa los avisa app.js
    const a = e.target.closest?.('a[data-c]'); if (!a) return;
    const [id, tipo] = a.dataset.c.split(' '); contar(id, 'toco'); contar(id, tipo); mandar();
  };
  addEventListener('click', tocar, true); addEventListener('auxclick', tocar, true);
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') mandar(); }, true);
  addEventListener('pagehide', mandar);

  // una tarjeta cuenta como vista cuando estuvo un segundo casi entera en la pantalla
  if (!('IntersectionObserver' in window)) return;
  const espera = new Map();
  const ojo = new IntersectionObserver(l => { for (const x of l) {
    clearTimeout(espera.get(x.target)); espera.delete(x.target);
    if (x.intersectionRatio >= .6) espera.set(x.target, setTimeout(() => { ojo.unobserve(x.target); espera.delete(x.target); if (x.target.isConnected) contar(x.target.dataset.i, 'vio'); }, 1000));
  } }, { threshold: .6 });
  const lis = document.getElementById('lis');
  const mirar = () => { ojo.disconnect(); for (const t of espera.values()) clearTimeout(t); espera.clear(); for (const a of lis.querySelectorAll('article.t')) ojo.observe(a); };
  new MutationObserver(mirar).observe(lis, { childList: true }); mirar();
})();
