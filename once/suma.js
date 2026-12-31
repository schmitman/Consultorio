// Formulario "Sumá tu tienda". Revisa en el momento, avisa si la tienda ya está y manda el pedido a /sumar.
(() => {
  const cuit = (v) => { const n = v.replace(/[\s.-]/g, ''); if (!/^(20|23|24|25|26|27|30|33|34)\d{9}$/.test(n)) return ''; const r = 11 - [5, 4, 3, 2, 7, 6, 5, 4, 3, 2].reduce((a, p, i) => a + p * n[i], 0) % 11; return (r === 11 ? 0 : r) === +n[10] ? n : ''; };
  const url = (v) => { v = v.trim(); if (!v) return ''; try { const u = new URL(/^[a-z]+:/i.test(v) ? v : `https://${v}`); return /^https?:$/.test(u.protocol) && /\.[a-z]{2,}$/i.test(u.hostname) ? u.href : null; } catch { return null; } };
  const ig = (v) => { v = v.trim(); if (!v) return ''; const m = v.match(/^(?:(?:https?:\/\/)?(?:www\.)?instagram\.com\/)?@?([\w.]{1,30})\/?(?:\?.*)?$/i); return m ? `https://www.instagram.com/${m[1].toLowerCase()}/` : null; };
  const PLAT = ['instagram.com', 'facebook.com', 'linktr.ee', 'wa.me', 'modatex.com.ar', 'pedix.app'];
  const clave = (u) => { if (!u) return ''; const x = new URL(u), h = x.hostname.toLowerCase().replace(/^www\./, ''); return PLAT.includes(h) ? `${h}/${x.pathname.replace(/^\/+|\/+$/g, '').toLowerCase()}` : h; };
  const tel = (v) => v.replace(/\D/g, '');
  const NO = {
    acepto: 'La página cambió mientras la tenías abierta. Volvé a cargarla y probá otra vez.', rapido: 'Esperá unos segundos y mandalo de nuevo.', apagado: 'Todavía no estamos recibiendo pedidos por acá.',
    lleno: 'Hoy ya no entran más pedidos. Probá mañana.', repetido: 'Hoy ya recibimos varios pedidos con ese CUIT. Si falta algo, escribinos al mail de abajo.', falla: 'No salió. Lo que escribiste sigue acá: probá de nuevo en un rato.',
  };
  const DICE = {
    nombre: 'Falta el nombre de la tienda.', rubro: 'Elegí un rubro.', dir: 'Falta la dirección del local.', dir2: 'Falta la dirección del otro local.', web: 'Poné la web o el Instagram.', weburl: 'Revisá la dirección de la web.', instagram: 'Revisá el usuario de Instagram.',
    whatsapp: 'Revisá el número: van entre 8 y 15 cifras.', minimo: 'Poné el monto solo con números.', origen_url: 'Pegá el link de la página donde lo cuentan.', cuit: 'Ese CUIT no es válido. Fijate si hay un número cambiado.', cuit0: 'Falta el CUIT.', razon_social: 'Falta el nombre de la empresa.', contacto: 'Falta el nombre de quien nos escribe.', mail: 'Dejanos un mail o un teléfono.', mailmal: 'Revisá el mail.', telefono: 'Revisá el teléfono.', acepto: 'Para mandar el pedido hace falta marcar este casillero.',
  };
  const DE_SERVIDOR = { direcciones: 'dir', razon_social: 'razon_social', mail_o_telefono: 'mail', guias: 'dir' };

  for (const f of document.querySelectorAll('form.suma')) {
    const G = f.dataset.guia, c = f.elements, desde = Date.now(), aviso = f.querySelector('.av'), caja = f.closest('.pag'), cartel = caja.querySelector('.cartel');
    let ya = null, pide = null;
    const val = (k) => (c[k]?.value || '').trim();
    const marcar = (k, t) => { const i = c[k], el = i instanceof RadioNodeList ? i[0] : i; const e = f.querySelector(`[data-e="${k}"]`); if (e) { e.textContent = t || ''; e.hidden = !t; } if (el) t ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid'); };
    const ver = () => {
      const m = c.venta && ['mayor', 'ambas'].includes(val('venta')); if (c.minimo) f.querySelector('.fmin').hidden = !m;
      if (c.otra) f.querySelector('.fdir2').hidden = !c.otra.checked;
      if (cartel) cartel.textContent = val('nombre').slice(0, 26) || 'Tu tienda';
    };
    // ¿Ya está? Misma web, Instagram o WhatsApp. El nombre solo avisa, porque hay negocios distintos que se llaman igual.
    const buscar = () => {
      if (!ya) return null;
      const w = url(val('web')), i = ig(val('instagram')), a = w && clave(w), b = i && clave(i), t = tel(val('whatsapp')).slice(-8), n = val('nombre').toLowerCase();
      return ya.find((x) => (a && x[3] === a) || (b && x[4] === b)) || ya.find((x) => t.length === 8 && x[5] === t) || (n.length > 2 && ya.find((x) => x[1].toLowerCase() === n)) || null;
    };
    const repetida = () => {
      const x = buscar(), q = f.querySelector('.ya'); q.hidden = !x; f.querySelector('.fnota').hidden = !x; if (!x) return;
      q.querySelector('b').textContent = `${x[1]}${x[2] ? `, en ${x[2]},` : ''} ya está en la guía.`;
      const l = q.querySelector('a'); if (l) l.href = `/#t-${x[0]}`;
    };
    f.addEventListener('focusin', () => { pide ??= Promise.resolve(window.SUMA_YA?.[G] || fetch(f.dataset.ya).then((r) => r.json())).then((l) => { ya = l; repetida(); }).catch(() => { pide = null; }); });
    f.addEventListener('input', (e) => { ver(); marcar(e.target.name, ''); if (e.target.name === 'mail' || e.target.name === 'telefono') marcar('mail', ''); if (e.target.name === 'instagram') marcar('web', ''); });
    f.addEventListener('change', (e) => { ver(); if (e.target.name === 'cuit' && val('cuit')) { const n = cuit(val('cuit')); if (n) c.cuit.value = `${n.slice(0, 2)}-${n.slice(2, 10)}-${n[10]}`; marcar('cuit', n ? '' : DICE.cuit); } if (['web', 'instagram', 'whatsapp', 'nombre'].includes(e.target.name)) repetida(); });

    function leer() {
      const mal = [], falta = (k, t) => mal.push([k, t]);
      const w = url(val('web')), i = ig(val('instagram')), wa = val('whatsapp'), n = cuit(val('cuit')), mail = val('mail'), t = val('telefono'), venta = val('venta'), otra = G === 'flores' ? 'once' : 'flores';
      if (!val('nombre')) falta('nombre', DICE.nombre);
      if (!val('rubro')) falta('rubro', DICE.rubro);
      if (c.dir && G !== 'nacional' && !val('dir')) falta('dir', DICE.dir);
      if (c.otra?.checked && !val('dir2')) falta('dir2', DICE.dir2);
      if (w === null) falta('web', DICE.weburl); else if (i === null) falta('instagram', DICE.instagram); else if (!w && !i) falta('web', DICE.web);
      if (wa && !(/^\+?[\d ()-]+$/.test(wa) && tel(wa).length >= 8 && tel(wa).length <= 15)) falta('whatsapp', DICE.whatsapp);
      const conMin = ['mayor', 'ambas'].includes(venta) && val('minimo'), min = conMin ? Number(val('minimo').replace(/[$.\s]/g, '')) : undefined;
      if (conMin && !(Number.isInteger(min) && min >= 0 && min <= 1e9)) falta('minimo', DICE.minimo);
      if (c.origen_url && !url(val('origen_url'))) falta('origen_url', DICE.origen_url);
      if (!n) falta('cuit', val('cuit') ? DICE.cuit : DICE.cuit0);
      if (!val('razon_social')) falta('razon_social', DICE.razon_social);
      if (!val('contacto')) falta('contacto', DICE.contacto);
      if (mail && !/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(mail)) falta('mail', DICE.mailmal); else if (!mail && !t) falta('mail', DICE.mail);
      if (t && tel(t).length < 8) falta('telefono', DICE.telefono);
      if (!c.acepto.checked) falta('acepto', DICE.acepto);
      const dirs = []; if (val('dir')) dirs.push({ d: val('dir'), z: G === 'nacional' ? 'otra' : G }); if (c.otra?.checked) dirs.push({ d: val('dir2'), z: otra });
      const x = buscar(), limpio = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== undefined && v !== null));
      return { mal, d: limpio({
        guias: c.otra?.checked ? [G, otra] : [G],
        tienda: limpio({ nombre: val('nombre'), rubro: val('rubro'), descripcion: val('descripcion'), direcciones: dirs, web: w, instagram: i, whatsapp: wa, venta, minimo: min, envios: val('envios') }),
        privado: limpio({ cuit: n, razon_social: val('razon_social'), contacto: val('contacto'), mail, telefono: t }),
        origen: val('origen'), origen_url: c.origen_url ? url(val('origen_url')) : '', nota: x ? val('nota') : '', corrige: x && (val('nota') || x[1].toLowerCase() !== val('nombre').toLowerCase() || (w && clave(w) === x[3]) || (i && clave(i) === x[4])) ? x[0] : '', // con el nombre solo no alcanza
       
        acepto: c.acepto.checked ? f.dataset.texto : '', url2: val('url2'), ms: Date.now() - desde,
      }) };
    }
    const decir = (t) => { aviso.textContent = t; aviso.hidden = !t; };
    const enfocar = (k) => { const e = c[k]; (e instanceof RadioNodeList ? e[0] : e)?.focus(); };
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); repetida();
      const { mal, d } = leer();
      for (const s of f.querySelectorAll('[data-e]')) marcar(s.dataset.e, '');
      if (mal.length) { mal.forEach(([k, t]) => marcar(k, t)); decir(mal.length === 1 ? 'Falta revisar un dato.' : `Falta revisar ${mal.length} datos.`); return enfocar(mal[0][0]); }
      const b = f.querySelector('.bot'); let r;
      b.disabled = true; decir('Enviando…');
      try { r = window.SUMA_EJEMPLO ? window.SUMA_EJEMPLO(f, d) : await (await fetch('/sumar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) })).json(); } catch { r = {}; }
      b.disabled = false;
      if (!r.ok) { const k = r.error === 'dato' && (DE_SERVIDOR[r.campo] || r.campo); if (k && DICE[k]) { marcar(k, DICE[k]); decir('Falta revisar un dato.'); return enfocar(k); } return decir(NO[r.error] || NO.falla); }
      const g = caja.querySelector('.gracias');
      decir(''); f.reset(); ver(); repetida(); f.hidden = true; g.hidden = false; g.querySelector('h2').focus();
    });
    ver();
    // El CUIT de quien guarda los datos lo carga Mara en su panel. Sin él, el formulario no recibe pedidos.
    const q = f.querySelector('.cuit');
    if (q) fetch('/sumar').then((r) => r.json()).then((r) => { if (!r.ok) throw 0; q.textContent = r.cuit; }).catch(() => { f.querySelector('.bot').disabled = true; decir(NO.apagado); });
  }
})();
