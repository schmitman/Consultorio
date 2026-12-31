// Avisos de errores que dejan en las guías de Flores y de Ropa argentina, solo para Mara. Los datos salen de /api/cliente/guia-avisos.
(() => {
  const caja = document.getElementById('avisos');
  const E = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const pedir = window.traerAvisos || (async (borrar, guia) => (await fetch('/api/cliente/guia-avisos', borrar ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ borrar, guia }) } : {})).json());
  const dia = (t) => new Date(t).toLocaleString('es-AR', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Argentina/Buenos_Aires' });
  let datos = null, seguro = '';
  const clave = (a) => `${a.guia}:${a.id}`;
  function pintar() {
    const l = datos?.ok ? datos.avisos : [];
    caja.innerHTML = `<h2>Avisos de errores en las guías${l.length ? ` (${l.length})` : ''}</h2>` + (
      !datos ? '<p class="chico">Cargando…</p>'
        : !datos.ok ? '<p class="chico">No se pudieron cargar los avisos. Volvé a abrir esta página.</p>'
          : !l.length ? '<p class="chico">Nadie avisó de ningún error.</p>'
            : `<ul>${l.map((a) => `<li><p class="tx">${E(a.texto)}</p><p class="chico">${dia(a.cuando)}, en ${E(a.donde)}. ${E(a.equipo)}.</p><button type="button" class="borra" data-id="${clave(a)}">${seguro === clave(a) ? '¿Seguro? Tocá de nuevo para borrarlo' : 'Borrar'}</button></li>`).join('')}</ul>`);
  }
  async function cargar(borrar, guia) {
    let r; try { r = await pedir(borrar, guia); } catch { r = { ok: false }; }
    datos = r; seguro = ''; pintar();
  }
  caja.addEventListener('click', (e) => {
    const id = e.target.dataset?.id;
    if (!id) return;
    if (seguro === id) { const [guia, n] = id.split(':'); cargar(Number(n), guia); } else { seguro = id; pintar(); caja.querySelector(`[data-id="${id}"]`)?.focus(); }
  });
  pintar(); cargar();
})();
