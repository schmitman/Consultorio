// Si alguien dejó la guía abierta y mientras tanto se publicó una versión nueva, al volver a la pestaña la página se actualiza sola.
// No lo hace si hay una ficha o el aviso de error abiertos, ni si hay algo escrito en el buscador. Una sola vez por versión.
(() => {
  const mia = document.documentElement.dataset.v; let visto = Date.now();
  const mirar = async () => {
    if (document.visibilityState !== 'visible' || Date.now() - visto < 60e3) return; visto = Date.now();
    try {
      const r = await fetch('version.txt', { cache: 'no-store' }); if (!r.ok) return; const v = (await r.text()).trim();
      if (!/^[0-9a-f]{8}$/.test(v) || v === mia || sessionStorage.getItem('al-dia') === v) return;
      if (document.querySelector('dialog[open]') || document.getElementById('q').value) return;
      sessionStorage.setItem('al-dia', v); location.reload();
    } catch { /* sin conexión o sin permiso para guardar: queda como está */ }
  };
  addEventListener('visibilitychange', mirar); addEventListener('pageshow', mirar);
})();
