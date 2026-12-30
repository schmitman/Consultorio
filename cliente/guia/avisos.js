// Avisos de errores que dejan en la guía, solo para Mara. Los datos salen de /api/cliente/guia-avisos.
(() => {
  const caja = document.getElementById('avisos');
  const E = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const pedir = window.traerAvisos || (async (borrar) => (await fetch('/api/cliente/guia-avisos', borrar ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ borrar }) } : {})).json());
  const dia = (t) => new Date(t).toLocaleString('es-AR', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Argentina/Buenos_Aires' });
  let datos = null, seguro = 0;
  function pintar() {
    const l = datos?.ok ? datos.avisos : [];
    caja.innerHTML = `<h2>Avisos de errores en la guía de Flores${l.length ? ` (${l.length})` : ''}</h2>` + (
      !datos ? '<p class="chico">Cargando…</p>'
        : !datos.ok ? '<p class="chico">No se pudieron cargar los avisos. Volvé a abrir esta página.</p>'
          : !l.length ? '<p class="chico">Nadie avisó de ningún error.</p>'
            : `<ul>${l.map((a) => `<li><p class="tx">${E(a.texto)}</p><p class="chico">${dia(a.cuando)}, en ${E(a.donde)}. ${E(a.equipo)}.</p><button type="button" class="borra" data-id="${a.id}">${seguro === a.id ? '¿Seguro? Tocá de nuevo para borrarlo' : 'Borrar'}</button></li>`).join('')}</ul>`);
  }
  async function cargar(borrar) {
    let r; try { r = await pedir(borrar); } catch { r = { ok: false }; }
    datos = r; seguro = 0; pintar();
  }
  caja.addEventListener('click', (e) => {
    const id = Number(e.target.dataset?.id);
    if (!id) return;
    if (seguro === id) cargar(id); else { seguro = id; pintar(); caja.querySelector(`[data-id="${id}"]`)?.focus(); }
  });
  pintar(); cargar();
})();
