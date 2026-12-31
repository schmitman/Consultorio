// Mirar y editar las tiendas de las guías, y resolver los pedidos de "Sumá tu tienda". Solo Mara.
// Datos: /api/cliente/tiendas y /api/cliente/pedidos. La vista previa cambia window.pedirTiendas por datos de prueba.
(() => {
  const app = document.getElementById('app'), $ = (s, d = app) => d.querySelector(s);
  const E = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const N = (n) => Number(n || 0).toLocaleString('es-AR'), plano = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const dia = (s) => (s ? s.slice(0, 10).split('-').reverse().map(Number).join('/') : '');
  const web = (u) => (/^https?:\/\//.test(u || '') ? u : '');
  const pedir = window.pedirTiendas || (async (ruta, cuerpo) => (await fetch(`/api/cliente/${ruta}`, cuerpo ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) } : { headers: { accept: 'application/json' } })).json());
  const GUIA = { flores: 'Flores', once: 'Once', nacional: 'Ropa argentina' }, ZONA = { flores: 'Flores', once: 'Once', otra: 'Otro barrio' };
  const FALLA = { cuit: 'Ese CUIT no es válido. Fijate si hay un número cambiado.', sin_sesion: 'Se venció el ingreso. Recargá la página para entrar con tu mail.', solo_mara: 'Esta parte solo la puede ver Mara.', sin_base: 'La base de tiendas todavía no está conectada.', dato: 'Hay un dato que no se puede guardar así. No se guardó nada.', ya_esta: 'Esa tienda ya está en la base. Elegí sumarla a la que ya existe.', estado: 'Ese pedido ya estaba resuelto.', rubro: 'Falta elegir el rubro.' };
  const falla = (r) => FALLA[r?.error] || 'No se pudo. Probá de nuevo en un rato; lo que escribiste sigue acá.';
  const VENTA = [[null, 'No lo aclara'], ['menor', 'Solo por menor'], ['mayor', 'Solo por mayor'], ['ambas', 'Por menor y por mayor']];
  const ORI = [[2, 'Sí, lo dice'], [1, 'No lo aclara'], [0, 'No: vende solo de lo otro']];
  // campo: [nombre, tipo, ayuda, largo máximo]
  const C = {
    nombre: ['Nombre', 'texto', '', 120], web: ['Web', 'link', '', 400], whatsapp: ['WhatsApp', 'tel', '', 40], instagram: ['Instagram', 'link', '', 400], facebook: ['Facebook', 'link', '', 400], tiktok: ['TikTok', 'link', '', 400],
    descripcion: ['Qué vende', 'largo', 'Es el texto que se lee en la guía.', 700], aviso: ['Aviso', 'largo', 'Algo que conviene saber antes de ir o de comprar.', 500],
    venta: ['Cómo vende', 'elige', '', VENTA], minimo: ['Compra mínima, en pesos', 'pesos', '0 si no hay mínimo. Vacío si no lo dice.'], minimo_texto: ['Mínimo, explicado', 'texto', '', 300], nota_compra: ['Cómo se compra', 'largo', '', 700],
    envios: ['Envíos', 'largo', '', 500], retiro: ['Retiro en el local', 'texto', '', 400], pagos: ['Pagos', 'texto', '', 400], cambios: ['Cambios', 'texto', '', 400], talles: ['Talles', 'texto', '', 300],
    origen_nac: ['¿Vende nacional?', 'elige', '', ORI], origen_imp: ['¿Vende importado?', 'elige', '', ORI],
  };
  const TITULO = { ...Object.fromEntries(Object.entries(C).map(([k, v]) => [k, v[0]])), direcciones: 'Dirección', visible: 'Se muestra', rubro: 'Rubro', ofertas: 'Ofertas', precios: 'Precios', origen: 'Origen', nueva: 'Tienda nueva', pedido: 'Entró por un pedido', en_guia: 'Sumada a la guía' };
  const VER = { todas: 'Todas', mias: 'Con cambios tuyos', pend: 'Con cambios sin publicar', ocultas: 'Ocultas', ofertas: 'Con ofertas', sinwa: 'Sin WhatsApp', nombre: 'Solo nombre y link' };
  let L = null, R = {}, hasta = {}, F = null, P = null, guia = '', ver = 'todas', tope = 40, hoja = 'tiendas', turno = 0;
  const D = {}; // borradores por tienda: { id: { 'guia|campo': valor } }

  app.innerHTML = `${window.pedirTiendas ? '<p class="ej">Vista previa. Tocá y cambiá lo que quieras: nada se guarda ni llega a las guías.</p>' : ''}<main class="dos"><div class="cab"><h1>Tiendas</h1><a class="lk" href="/cliente/guia/" id="anum">Ver los números</a></div>
<div class="seg" role="group" aria-label="Parte del panel" style="max-width:26rem"><button type="button" data-h="tiendas">Tiendas</button><button type="button" data-h="pedidos">Pedidos<span id="nped"></span></button></div>
<p id="falla" class="mal" role="alert" hidden></p>
<div id="tiendas"><div class="pend" id="pend" hidden></div><div class="cols"><div class="izq"><div class="seg" role="group" aria-label="Guía" id="gs"></div>
<div class="busca"><input id="q" type="search" placeholder="Buscar por nombre o calle" aria-label="Buscar por nombre o calle"><select id="ver" aria-label="Cuáles mostrar">${Object.entries(VER).map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></div>
<p class="chico" id="cuantas" role="status">Cargando…</p><ul class="lista" id="lista"></ul><button type="button" class="bt" id="mas" hidden style="margin-top:1rem">Ver más</button></div>
<div class="der" id="der"><p class="vacio">Elegí una tienda para verla y editarla.</p></div></div></div>
<div id="pedidos" hidden></div></main><div class="barra" id="barra" hidden><p id="btx" role="status"></p><button type="button" class="bt" id="desc">Descartar</button><button type="button" class="bt si" id="guar">Guardar</button></div>`;
  if (window.pedirTiendas) $('#anum').hidden = true;

  // ---------- lista ----------
  const sinPublicar = (t) => t.h && Object.keys(t.g).some((g) => t.h > (hasta[g] || 0));
  const PASA = { todas: () => 1, mias: (t) => t.m, pend: sinPublicar, ocultas: (t) => Object.entries(t.g).some(([g, x]) => (!guia || g === guia) && !x[0]), ofertas: (t) => t.o, sinwa: (t) => !t.w, nombre: (t) => Object.values(t.g).some((x) => x[2] === 'nombre') };
  function lista() {
    if (!L) return;
    const gs = [...new Set(L.flatMap((t) => Object.keys(t.g)))].sort((a, b) => Object.keys(GUIA).indexOf(a) - Object.keys(GUIA).indexOf(b));
    $('#gs').innerHTML = [['', 'Todas'], ...gs.map((g) => [g, GUIA[g] || g])].map(([g, t]) => `<button type="button" data-g="${E(g)}" aria-pressed="${g === guia}">${E(t)}</button>`).join('');
    const q = plano($('#q').value).trim(), l = L.filter((t) => (!guia || t.g[guia]) && PASA[ver](t) && (!q || plano(`${t.n} ${t.d || ''}`).includes(q))).sort((a, b) => a.n.localeCompare(b.n, 'es'));
    $('#cuantas').textContent = l.length === 1 ? '1 tienda' : `${N(l.length)} tiendas`;
    $('#lista').innerHTML = l.slice(0, tope).map((t) => { const g = Object.entries(t.g), off = g.every(([, x]) => !x[0]); return `<li class="${off ? 'off' : ''}"><button type="button" data-t="${E(t.i)}"${F?.id === t.i ? ' aria-current="true"' : ''}><b>${E(t.n)}</b><span>${E([t.d, g.map(([k, x]) => (GUIA[k] || k) + (x[0] ? '' : ' (oculta)')).join(' y ')].filter(Boolean).join(' · '))}</span>${D[t.i] ? '<span class="m">Con cambios sin guardar</span>' : t.m ? '<span class="m">Con cambios tuyos</span>' : ''}</button></li>`; }).join('');
    $('#mas').hidden = l.length <= tope;
    const p = L.filter(sinPublicar).length; $('#pend').hidden = !p || ver === 'pend';
    if (p) $('#pend').innerHTML = `<p><b>${p === 1 ? '1 tienda tiene' : `${N(p)} tiendas tienen`} cambios tuyos sin publicar.</b> En la guía se ven cuando se publique la próxima versión.</p><button type="button" class="lk" data-ver="pend">Verlas</button>`;
  }

  // ---------- ficha ----------
  const cl = (g, c) => `${g}|${c}`, mano = (g, c) => F.mano.find((m) => m.guia === g && m.campo === c);
  const guardado = (g, c) => (g ? F.guias.find((x) => x.guia === g).vale[c] : F.vale[c]) ?? null, borr = (g, c) => D[F.id]?.[cl(g, c)];
  const valor = (g, c) => { const b = borr(g, c); return b === undefined ? guardado(g, c) : b?.volver ? b.base : b; };
  const dice = (c, v) => { if (v === null || v === undefined || v === '') return 'nada'; if (c === 'direcciones') return v.map((x) => x.d).join(' y ') || 'nada'; if (c === 'visible') return v ? 'sí' : 'no'; if (c === 'minimo') return v ? `$${N(v)}` : 'sin mínimo'; if (Array.isArray(C[c]?.[3])) return C[c][3].find(([k]) => k === v)?.[1] || String(v); return typeof v === 'object' ? (v.oculta ? 'oculta' : v.texto || (Array.isArray(v) ? v.join('; ') : '')) : `“${String(v).length > 160 ? `${String(v).slice(0, 160)}…` : v}”`; };
  function notas(g, c) {
    const b = borr(g, c), m = mano(g, c), base = (g ? F.guias.find((x) => x.guia === g).base[c] : F.base[c]) ?? null, bot = `<button type="button" class="lk" data-volver="${E(cl(g, c))}">Volver a lo de antes</button>`;
    if (b !== undefined) return `<p class="nota">${b?.volver ? 'Vuelve a lo que decía. ' : ''}Sin guardar.</p>`;
    if (!m) return '';
    return `<p class="nota">Lo cambiaste el ${dia(m.cuando)}. Antes decía: ${E(dice(c, m.base))}. ${bot}</p>${JSON.stringify(m.base ?? null) !== JSON.stringify(base) ? `<p class="nota ojo">Ahora su web dice: ${E(dice(c, base))}. En la guía queda lo tuyo.</p>` : ''}`;
  }
  function campo(c, g = '', opc) {
    const [t, tipo, ay, x] = C[c] || ['Rubro', 'elige', '', opc], v = valor(g, c), id = `c-${g}-${c}`, at = `id="${id}" data-c="${E(cl(g, c))}"`;
    const e = tipo === 'elige' ? `<select ${at} data-tipo="json">${x.map(([k, n]) => `<option value="${E(JSON.stringify(k))}"${k === v ? ' selected' : ''}>${E(n)}</option>`).join('')}</select>`
      : tipo === 'largo' ? `<textarea ${at} maxlength="${x}">${E(v)}</textarea>`
        : `<input ${at} ${tipo === 'pesos' ? 'data-tipo="pesos" inputmode="numeric"' : `maxlength="${x}"${tipo === 'link' ? ' inputmode="url" autocapitalize="none"' : tipo === 'tel' ? ' inputmode="tel"' : ''}`} value="${E(tipo === 'pesos' && v !== null ? N(v) : v)}">`;
    const ir = tipo === 'link' && web(v) ? ` <a class="chico" href="${E(v)}" target="_blank" rel="noopener noreferrer">Abrir</a>` : '';
    return `<div class="c${mano(g, c) || borr(g, c) !== undefined ? ' mio' : ''}" data-caja="${E(cl(g, c))}"><label for="${id}">${t}</label>${e}${ay ? `<p class="pie">${ay}</p>` : ''}${ir ? `<p>${ir}</p>` : ''}<div class="ns">${notas(g, c)}</div></div>`;
  }
  const fechaCorta = (s) => (s ? ` Vale hasta el ${dia(s)}.` : '');
  const ofertas = () => { const l = F.ofertas.map((o) => ({ id: o.id, ...o.d, mia: !!o.mano })); for (const [k, v] of Object.entries(D[F.id] || {})) if (k.startsWith('|oferta:')) { const id = k.slice(8), i = l.findIndex((o) => o.id === id); if (v?.volver) { if (id[0] === 'm') l.splice(i, 1); else l[i] = { ...l[i], ...(v.web || {}), oculta: 0, sin: 1 }; } else if (i < 0) l.push({ id, vista: '', ...v, sin: 1 }); else l[i] = { ...l[i], ...v, oculta: v.oculta || 0, sin: 1 }; } return l; };
  let edOf = '';
  function filaOferta(o) {
    if (edOf === o.id) return `<div class="fila" data-of="${E(o.id)}"><div class="c" style="margin:0"><label for="of-t">Oferta</label><textarea id="of-t" maxlength="300">${E(o.texto)}</textarea></div><div class="g2"><div class="c" style="margin:0"><label for="of-u">Link, si tiene</label><input id="of-u" inputmode="url" autocapitalize="none" value="${E(o.url)}"></div><div class="c" style="margin:0"><label for="of-v">Vale hasta, si lo dice</label><input id="of-v" type="date" value="${E(o.vence)}"></div></div><div class="ac"><button type="button" class="lk" data-ofok>Listo</button><button type="button" class="lk" data-ofno>Cancelar</button></div></div>`;
    return `<div class="fila${o.oculta ? ' off' : ''}" data-of="${E(o.id)}"><p class="tx">${E(o.texto)}</p><p class="chico">${o.sin ? 'Sin guardar.' : o.id[0] === 'm' ? 'La sumaste vos.' : `Vista en su web el ${dia(o.vista)}.${o.mia && !o.oculta ? ' La corregiste vos.' : ''}`}${o.oculta ? ' No se muestra.' : ''}${fechaCorta(o.vence)}</p><div class="ac">${o.oculta ? '<button type="button" class="lk" data-ofver>Mostrar</button>' : `<button type="button" class="lk" data-ofed>Corregir</button><button type="button" class="lk" data-ofoc>${o.id[0] === 'm' ? 'Borrar' : 'Ocultar'}</button>`}</div></div>`;
  }
  const DIRS = () => { const v = valor('', 'direcciones') || [], zs = [...new Set([...F.guias.map((g) => (ZONA[g.guia] ? g.guia : 'otra')), ...v.map((x) => x.z)])]; return `<div class="c${mano('', 'direcciones') || borr('', 'direcciones') !== undefined ? ' mio' : ''}" data-caja="|direcciones"><span class="et">${v.length > 1 ? 'Direcciones' : 'Dirección'}</span>${v.map((x, i) => `<div class="dir"><input data-dir="${i}" maxlength="120" aria-label="Dirección ${i + 1}" value="${E(x.d)}">${zs.length > 1 ? `<select data-zona="${i}" aria-label="Barrio de la dirección ${i + 1}">${zs.map((z) => `<option value="${z}"${z === x.z ? ' selected' : ''}>${ZONA[z] || z}</option>`).join('')}</select>` : v.length > 1 ? `<button type="button" class="lk" data-dirno="${i}">Quitar</button>` : ''}</div>`).join('')}<button type="button" class="lk" data-dirmas>Agregar otra dirección</button><div class="ns">${notas('', 'direcciones')}</div></div>`; };
  function ficha() {
    const f = F, nomb = f.guias.every((g) => g.forma === 'nombre'), e = P?.empresas?.[f.id], esOnce = f.guias.some((g) => g.guia === 'once'), po = (k) => { const b = borr('', `precio:${k.id}`); return b === undefined ? k.oculta : b?.volver ? 0 : 1; };
    $('#der').innerHTML = `<article class="ficha"><header><button type="button" class="lk volver" data-atras>← Todas las tiendas</button><h2 tabindex="-1" id="fh">${E(valor('', 'nombre'))}</h2>${web(guardado('', 'web')) ? `<p><a href="${E(guardado('', 'web'))}" target="_blank" rel="noopener noreferrer">Abrir su web</a></p>` : ''}${nomb ? '<p class="chico">En la guía sale solo con el nombre y el link, porque no se confirmó su dirección.</p>' : ''}</header>
<section><h3>En qué guías sale</h3>${f.guias.map((g) => { const v = valor(g.guia, 'visible'), rs = [...new Set([...(R[g.guia] || []), valor(g.guia, 'rubro')])].filter(Boolean); return `<div class="guia"><div><label class="sw"><input type="checkbox" id="v-${g.guia}" data-vis="${g.guia}"${v ? ' checked' : ''}>${E(GUIA[g.guia] || g.guia)}</label><p class="chico">${v ? 'Se muestra.' : 'Oculta. No se borra.'}</p><div class="ns">${notas(g.guia, 'visible')}</div></div>${g.forma === 'nombre' ? '' : campo('rubro', g.guia, rs.map((r) => [r, r[0].toUpperCase() + r.slice(1)]))}</div>`; }).join('')}</section>
<section><h3>Contacto</h3>${campo('nombre')}${DIRS()}<div class="g2">${campo('whatsapp')}${campo('instagram')}</div>${campo('web')}</section>
<section><h3>Qué se lee en la guía</h3>${campo('descripcion')}${campo('aviso')}</section>
<section><h3>Cómo se compra</h3><div class="g2">${campo('venta')}${campo('minimo')}</div>${campo('nota_compra')}${campo('envios')}</section>
<section id="ofs"><h3>Ofertas</h3>${ofertas().map(filaOferta).join('') || '<p class="chico">No hay ofertas cargadas.</p>'}${edOf === 'nueva' ? filaOferta({ id: 'nueva', texto: '', url: '', vence: '' }) : '<button type="button" class="lk" data-ofmas>Sumar una oferta</button>'}${esOnce ? '<p class="chico">La guía de Once todavía no muestra ofertas.</p>' : ''}</section>
<details${ficha.ab?.has('pr') ? ' open' : ''} data-ab="pr"><summary>Precios (${f.precios.length})</summary>${f.precios.length ? `<p class="chico" style="margin-bottom:.4rem">Se leen de su web. Podés ocultar uno que esté mal.</p><ul class="precios">${f.precios.map((p) => `<li class="${po(p) ? 'off' : ''}"><span>${E(p.item)}</span><span>$${N(p.ars)}</span><button type="button" class="lk" data-pr="${E(p.id)}">${po(p) ? 'Mostrar' : 'Ocultar'}</button></li>`).join('')}</ul>` : '<p class="chico">Su web no muestra precios.</p>'}</details>
<details${ficha.ab?.has('or') ? ' open' : ''} data-ab="or"><summary>Origen de lo que vende</summary><p class="chico" style="margin-bottom:.9rem">Solo se usa para el filtro. No aparece en la guía.</p><div class="g2">${campo('origen_nac')}${campo('origen_imp')}</div>${f.citas.map((c) => `<p class="chico">Su web dice: “${E(c.texto)}”${web(c.url) ? ` <a href="${E(c.url)}" target="_blank" rel="noopener noreferrer">Ver dónde</a>` : ''}</p>`).join('')}</details>
<details${ficha.ab?.has('md') ? ' open' : ''} data-ab="md"><summary>Más datos</summary>${['minimo_texto', 'retiro', 'pagos', 'cambios', 'talles', 'facebook', 'tiktok'].map((c) => campo(c)).join('')}</details>
${e ? `<section><h3>Datos de la empresa</h3><div class="priv"><p class="chico">Solo los ves vos. No salen en la guía.</p>${empresa(e)}${f.guias.some((g) => g.vale.visible) ? '' : '<p style="margin-top:.6rem">Esta tienda ya no sale en ninguna guía. A quienes se suman se les dice que, si salen, borramos estos datos.</p>'}${ficha.seg ? '<p style="margin-top:.6rem"><b>¿Los borro para siempre?</b></p><button type="button" class="bt" data-empsi>Sí, borrar</button> <button type="button" class="lk" data-empno>No</button>' : '<button type="button" class="lk" data-emp>Borrar estos datos</button>'}</div></section>` : ''}
<details${ficha.ab?.has('hi') ? ' open' : ''} data-ab="hi"><summary>Historial</summary>${f.historial.length ? `<ul class="hist">${f.historial.map((h) => { const c = h.campo.split(':')[0], n = c === 'oferta' ? 'Oferta' : c === 'precio' ? 'Precio' : TITULO[c] || c; return `<li><b>${E(n)}</b>${h.guia ? ` en ${E(GUIA[h.guia] || h.guia)}` : ''}: de ${E(dice(c, h.antes))} a ${E(dice(c, h.despues))}<br><span class="chico">${dia(h.cuando)}, ${h.quien === 'mara' ? 'vos' : 'revisión de su web'}</span></li>`; }).join('')}</ul>` : '<p class="chico">Todavía no hubo cambios.</p>'}</details></article>`;
    barra();
  }
  const empresa = (e) => `<dl>${[['CUIT', (e.cuit || '').replace(/^(\d\d)(\d{8})(\d)$/, '$1-$2-$3'), 1], ['Empresa', e.razon_social], ['Responsable', e.contacto], ['Mail', e.mail], ['Teléfono', e.telefono]].filter(([, v]) => v).map(([k, v, c]) => `<dt>${k}</dt><dd>${E(v)}${c ? ` <button type="button" class="lk cop" data-cop="${E(e.cuit)}">Copiar</button>` : ''}</dd>`).join('')}</dl>${e.nota ? `<p style="margin-top:.5rem"><b>Te escribió:</b> <span style="white-space:pre-wrap">${E(e.nota)}</span></p>` : ''}`;

  // ---------- borradores ----------
  const igual = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  function poner(g, c, v, redibuja) {
    const d = (D[F.id] ??= {}), k = cl(g, c);
    if (!c.includes(':') && igual(v, guardado(g, c))) delete d[k]; else d[k] = v;
    if (!Object.keys(d).length) delete D[F.id];
    if (redibuja) ficha(); else { const caja = [...app.querySelectorAll('[data-caja]')].find((x) => x.dataset.caja === k); if (caja) { caja.classList.toggle('mio', borr(g, c) !== undefined || !!mano(g, c)); $('.ns', caja).innerHTML = notas(g, c); } barra(); }
  }
  function barra(msg) {
    const n = F && hoja === 'tiendas' ? Object.keys(D[F.id] || {}).length : 0; $('#barra').hidden = !n && !msg; $('#guar').hidden = $('#desc').hidden = !n;
    $('#btx').textContent = msg || (n === 1 ? '1 cambio sin guardar' : `${n} cambios sin guardar`);
    clearTimeout(barra.t); if (msg && !n) barra.t = setTimeout(() => barra(), 5000);
  }
  async function guardar() {
    const id = F.id, d = D[id]; if (!d) return; $('#guar').disabled = $('#desc').disabled = true;
    const cambios = Object.entries(d).map(([k, v]) => { const i = k.indexOf('|'), x = { guia: k.slice(0, i), campo: k.slice(i + 1) }; return v?.volver ? { ...x, volver: true } : { ...x, valor: x.campo === 'direcciones' ? v.filter((y) => y.d.trim()) : v }; });
    let r; try { r = await pedir('tiendas', { tienda: id, cambios }); } catch { r = null; }
    $('#guar').disabled = $('#desc').disabled = false;
    if (!r?.ok) { barra(`${r?.error === 'dato' && r.campo ? `${TITULO[r.campo.split(':')[0]] || 'Un dato'}: revisalo, así no se puede guardar.` : falla(r)}`); if (r?.campo) [...app.querySelectorAll('[data-caja]')].find((x) => x.dataset.caja === cl(r.guia || '', r.campo))?.scrollIntoView({ block: 'center' }); return; }
    delete D[id]; if (F?.id === id) { F = r; ficha(); }
    const t = L.find((x) => x.i === id); if (t) Object.assign(t, { n: r.vale.nombre, d: r.vale.direcciones?.[0]?.d || null, w: r.vale.whatsapp ? 1 : 0, m: r.mano.length, h: r.historial.some((h) => h.quien === 'mara') ? Math.max(t.h || 0, ...L.map((x) => x.h || 0)) + 1 : t.h, g: Object.fromEntries(r.guias.map((g) => [g.guia, [g.vale.visible, g.vale.rubro, g.forma]])) });
    lista(); barra('Guardado. En la guía se ve cuando se publique la próxima versión.');
  }
  async function abrir(id, foco) {
    const t = ++turno; edOf = ''; ficha.seg = 0; ficha.ab = new Set(); document.body.classList.add('con-ficha'); $('#der').innerHTML = '<p class="vacio cargando">Cargando…</p>'; F = null; barra();
    let r; try { r = await pedir(`tiendas?id=${encodeURIComponent(id)}`); } catch { r = null; }
    if (t !== turno) return; if (!r?.ok) { $('#der').innerHTML = `<p class="vacio cargando">${E(r?.error === 'no_esta' ? 'Esa tienda no está en la base.' : falla(r))}</p><button type="button" class="lk volver" data-atras>← Todas las tiendas</button>`; return; }
    F = r; ficha(); lista(); if (foco) { if (innerWidth < 900) scrollTo(0, 0); else $('#der').scrollIntoView({ block: 'nearest' }); $('#fh').focus({ preventScroll: true }); }
  }
  let lugar = 0;
  const ruta = () => { const h = decodeURIComponent(location.hash.slice(1)); if (h === 'pedidos') return mostrar('pedidos'); mostrar('tiendas'); if (h.startsWith('t-')) { if (F?.id !== h.slice(2)) abrir(h.slice(2), true); } else { turno++; F = null; document.body.classList.remove('con-ficha'); $('#der').innerHTML = '<p class="vacio">Elegí una tienda para verla y editarla.</p>'; lista(); barra(); if (innerWidth < 900) scrollTo(0, lugar); } };
  const ir = (h) => { if (location.hash.slice(1) === h) ruta(); else location.hash = h; };

  // ---------- pedidos ----------
  function mostrar(h) { hoja = h; for (const b of app.querySelectorAll('[data-h]')) b.setAttribute('aria-pressed', String(b.dataset.h === h)); $('#tiendas').hidden = h !== 'tiendas'; $('#pedidos').hidden = h !== 'pedidos'; if (h === 'pedidos') { document.body.classList.remove('con-ficha'); pedidos(); } barra(); }
  const EST = { nuevo: 'Nuevo', aprobado: 'Aprobado', rechazado: 'Rechazado' };
  const guiones = (c) => c ? `${c.slice(0, 2)}-${c.slice(2, 10)}-${c[10]}` : '';
  function avisar(b) { // el CUIT que muestra el formulario
    const x = $('#acuit'), p = $('#av-n'), antes = P.aviso; b.disabled = true;
    return pedir('pedidos', { hacer: 'aviso', cuit: x.value }).catch(() => null).then((r) => { b.disabled = false; p.className = r?.ok ? 'nota' : 'nota mal'; if (r?.ok) { P = r; x.value = guiones(r.aviso); } p.textContent = !r?.ok ? falla(r) : r.aviso ? 'Guardado. Es el que muestra el formulario.' : antes ? 'Listo, lo sacamos. El formulario no recibe pedidos.' : 'Falta cargarlo. Sin este dato el formulario no recibe pedidos.'; });
  }
  function pedidos(msg) {
    const n = P?.pedidos?.filter((p) => p.estado === 'nuevo').length || 0; $('#nped').textContent = n ? ` (${n})` : '';
    if (hoja !== 'pedidos') return;
    if (!P?.ok) { $('#pedidos').innerHTML = `<p class="vacio">${P ? E(falla(P)) : 'Cargando…'}</p>`; return; }
    $('#pedidos').innerHTML = `<p style="margin:.6rem 0 1rem;max-width:40rem">Las tiendas que piden sumarse. Ninguna aparece en la guía hasta que la apruebes.</p><div class="c av"><label for="acuit">Tu CUIT, para el aviso del formulario</label><div><input id="acuit" inputmode="numeric" maxlength="16" autocomplete="off" aria-describedby="av-n" value="${guiones(P.aviso)}"><button type="button" class="bt" id="avg">Guardar</button></div><p class="nota" id="av-n" role="status">${P.aviso ? 'Es el que muestra el formulario.' : 'Falta cargarlo. Sin este dato el formulario no recibe pedidos.'}</p></div>${msg ? `<p class="mal" role="alert" style="margin-bottom:1rem">${E(msg)}</p>` : ''}${P.pedidos.length ? '' : '<p class="vacio">Todavía no hay pedidos.</p>'}<div style="max-width:46rem">${P.pedidos.map((p) => { const t = p.tienda, nu = p.estado === 'nuevo', ya = p.parecidas || [], obliga = ya.some((x) => x.por !== 'whatsapp');
      return `<article class="ped" data-p="${p.id}"><div><h2>${E(t.nombre)}</h2><p class="chico">${EST[p.estado]}, llegó el ${dia(p.cuando)}. Para ${E(p.guias.map((g) => GUIA[g] || g).join(' y '))}.${p.motivo ? ` Motivo: ${E(p.motivo)}` : ''}</p></div>${t.descripcion ? `<p>${E(t.descripcion)}</p>` : ''}
<dl>${[['Dirección', (t.direcciones || []).map((x) => x.d).join(' y ')], ['Web', t.web, 1], ['Instagram', t.instagram, 1], ['WhatsApp', t.whatsapp], ['Vende', t.venta && VENTA.find(([k]) => k === t.venta)[1]], ['Mínimo', t.minimo === undefined ? '' : t.minimo ? `$${N(t.minimo)}` : 'Sin mínimo'], ['Envíos', t.envios], ['Origen', t.origen_nac === undefined ? '' : `${{ '2,0': 'Dice que vende nacional', '0,2': 'Dice que vende importado', '2,2': 'Dice que vende nacional e importado' }[`${t.origen_nac},${t.origen_imp}`] || 'No lo aclara'} (solo para el filtro)`], ['Dónde lo dice', t.origen_url, 1]].filter(([, v]) => v).map(([k, v, l]) => `<dt>${k}</dt><dd>${l && web(v) ? `<a href="${E(v)}" target="_blank" rel="noopener noreferrer">${E(v.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a>` : E(v)}</dd>`).join('')}</dl>
${p.privado ? `<div class="priv" style="margin:0"><p class="chico">Datos de la empresa. Solo los ves vos y no salen en la guía.</p>${empresa(p.privado)}</div>` : ''}
${nu ? `${ya.length ? `<div class="ya"><p><b>${obliga ? 'Esta tienda ya está' : 'Puede que ya esté'}:</b> ${ya.map((x) => `${E(x.nombre)} tiene ${x.por === 'web' ? 'la misma web' : `el mismo ${x.por === 'instagram' ? 'Instagram' : 'WhatsApp'}`}`).join(' y ')}.</p><button type="button" class="bt" data-con="${E(ya[0].id)}">Sumar los datos a ${E(ya[0].nombre)}</button></div>` : ''}
${p.guias.map((g) => `<div class="c" style="margin:0"><label for="r-${p.id}-${g}">Rubro en ${E(GUIA[g] || g)}</label><select id="r-${p.id}-${g}" data-r="${g}"><option value="">Elegí uno</option>${[...new Set([...(R[g] || []), ...(R[g]?.length ? [] : [t.rubro])])].filter(Boolean).map((r) => `<option${plano(r) === plano(t.rubro) ? ' selected' : ''}>${E(r)}</option>`).join('')}</select></div>`).join('')}
<div class="ac">${obliga ? '' : '<button type="button" class="bt si" data-ap>Aprobar</button>'}<button type="button" class="bt" data-re>Rechazar</button></div>` : `<div class="ac">${p.tienda_id ? `<a class="lk" href="#t-${E(p.tienda_id)}">Ver la tienda</a>` : ''}${p.estado === 'rechazado' ? '<button type="button" class="lk" data-abre>Volver a mirarlo</button>' : ''}</div>`}</article>`; }).join('')}</div>`;
  }
  async function resolver(art, cuerpo) {
    for (const b of art.querySelectorAll('button')) b.disabled = true; let r; try { r = await pedir('pedidos', { id: Number(art.dataset.p), ...cuerpo }); } catch { r = null; }
    if (r?.ok) { P = r; pedidos(); if (cuerpo.hacer === 'aprobar') { barra('Aprobada. Aparece en la guía cuando se publique la próxima versión.'); traerLista(); } } else pedidos(falla(r));
  }

  // ---------- eventos ----------
  app.addEventListener('input', (e) => {
    const x = e.target;
    if (x.id === 'q') { tope = 40; return lista(); }
    if (x.dataset.c && x.tagName !== 'SELECT') { const [g, c] = x.dataset.c.split('|'); const t = x.value.trim(); if (x.dataset.tipo === 'pesos') { const n = t.replace(/[^\d]/g, ''); return poner(g, c, n === '' ? null : Number(n)); } poner(g, c, t || null); }
    if (x.dataset.dir) { const v = structuredClone(valor('', 'direcciones') || []); v[x.dataset.dir].d = x.value; poner('', 'direcciones', v); }
  });
  app.addEventListener('change', (e) => {
    const x = e.target;
    if (x.id === 'ver') { ver = x.value; tope = 40; lista(); }
    if (x.dataset.c && x.tagName === 'SELECT') { const [g, c] = x.dataset.c.split('|'); poner(g, c, JSON.parse(x.value)); }
    if (x.dataset.tipo === 'pesos') { const v = valor('', 'minimo'); x.value = v === null ? '' : N(v); }
    if (x.dataset.vis) { poner(x.dataset.vis, 'visible', x.checked ? 1 : 0, true); $(`#v-${x.dataset.vis}`).focus(); }
    if (x.dataset.zona) { const v = structuredClone(valor('', 'direcciones')); v[x.dataset.zona].z = x.value; poner('', 'direcciones', v); }
  });
  app.addEventListener('toggle', (e) => { if (e.target.dataset?.ab) (ficha.ab ??= new Set())[e.target.open ? 'add' : 'delete'](e.target.dataset.ab); }, true);
  app.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, of = b.closest('[data-of]')?.dataset.of, art = b.closest('[data-p]');
    if (d.h) return ir(d.h === 'pedidos' ? 'pedidos' : '');
    if (d.g !== undefined && b.closest('#gs')) { guia = d.g; tope = 40; return lista(); }
    if (d.ver) { ver = d.ver; $('#ver').value = ver; return lista(); }
    if (b.id === 'mas') { tope += 80; return lista(); }
    if (d.t) { lugar = scrollY; return ir(`t-${d.t}`); }
    if ('atras' in d) return ir('');
    if (b.id === 'guar') return guardar();
    if (b.id === 'avg') return avisar(b);
    if (b.id === 'desc') { delete D[F.id]; edOf = ''; ficha(); return lista(); }
    if (d.volver) { const i = d.volver.indexOf('|'), g = d.volver.slice(0, i), c = d.volver.slice(i + 1), base = (g ? F.guias.find((x) => x.guia === g).base[c] : F.base[c]) ?? null; return poner(g, c, { volver: true, base }, true); }
    if ('dirmas' in d) { const v = structuredClone(valor('', 'direcciones') || []); v.push({ d: '', z: v.at(-1)?.z || (ZONA[F.guias[0].guia] ? F.guias[0].guia : 'otra') }); poner('', 'direcciones', v, true); return $(`[data-dir="${v.length - 1}"]`).focus(); }
    if (d.dirno) { const v = structuredClone(valor('', 'direcciones')); v.splice(Number(d.dirno), 1); return poner('', 'direcciones', v, true); }
    if ('ofmas' in d) { edOf = 'nueva'; ficha(); return $('#of-t').focus(); }
    if ('ofed' in d) { edOf = of; ficha(); return $('#of-t').focus(); }
    if ('ofno' in d) { edOf = ''; return ficha(); }
    if ('ofok' in d) { const texto = $('#of-t').value.trim(); if (!texto) return $('#of-t').focus(); const id = of === 'nueva' ? `m${Math.random().toString(36).slice(2, 10).padEnd(8, '0')}` : of; edOf = ''; return poner('', `oferta:${id}`, { texto, url: $('#of-u').value.trim() || null, vence: $('#of-v').value || null, oculta: 0 }, true); }
    if ('ofoc' in d) { const k = `|oferta:${of}`, m = mano('', `oferta:${of}`); if (of[0] === 'm') { if (!m) { delete D[F.id][k]; if (!Object.keys(D[F.id]).length) delete D[F.id]; return ficha(); } return poner('', `oferta:${of}`, { volver: true }, true); } const o = ofertas().find((x) => x.id === of), propia = m?.valor.texto || D[F.id]?.[k]?.texto; return poner('', `oferta:${of}`, propia ? { texto: o.texto, url: o.url ?? null, vence: o.vence ?? null, oculta: 1 } : { oculta: 1 }, true); }
    if ('ofver' in d) { const o = ofertas().find((x) => x.id === of), m = mano('', `oferta:${of}`), k = `|oferta:${of}`; if (!m) { delete D[F.id][k]; if (!Object.keys(D[F.id]).length) delete D[F.id]; return ficha(); } return poner('', `oferta:${of}`, m.valor.texto ? { texto: o.texto, url: o.url ?? null, vence: o.vence ?? null, oculta: 0 } : { volver: true }, true); }
    if (d.cop) return navigator.clipboard?.writeText(d.cop).then(() => { b.textContent = 'Copiado'; setTimeout(() => { b.textContent = 'Copiar'; }, 2000); }, () => { b.textContent = 'No se pudo copiar'; });
    if ('emp' in d || 'empno' in d) { ficha.seg = 'emp' in d ? 1 : 0; return ficha(); }
    if ('empsi' in d) { const id = F.id; b.disabled = true; return pedir('pedidos', { tienda: id, hacer: 'borrar_empresa' }).catch(() => null).then((r) => { ficha.seg = 0; if (r?.ok) P = r; if (F?.id === id) ficha(); barra(r?.ok ? 'Listo, se borraron los datos de la empresa.' : falla(r)); }); }
    if (d.pr) { const c = `precio:${d.pr}`, m = mano('', c), x = borr('', c); if (x !== undefined) { delete D[F.id][`|${c}`]; if (!Object.keys(D[F.id]).length) delete D[F.id]; return ficha(); } return poner('', c, m ? { volver: true } : { oculta: 1 }, true); }
    if (art) {
      const rub = () => Object.fromEntries([...art.querySelectorAll('[data-r]')].map((s) => [s.dataset.r, s.value])), falta = () => { const s = [...art.querySelectorAll('[data-r]')].find((x) => !x.value); s?.focus(); return s; };
      if ('ap' in d) { if (!falta()) resolver(art, { hacer: 'aprobar', rubros: rub() }); } else if (d.con) { if (!falta()) resolver(art, { hacer: 'aprobar', rubros: rub(), con: d.con }); } else if ('re' in d) resolver(art, { hacer: 'rechazar' }); else if ('abre' in d) resolver(art, { hacer: 'reabrir' });
    }
  });
  app.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'acuit') avisar($('#avg')); });
  addEventListener('hashchange', ruta);
  addEventListener('beforeunload', (e) => { if (Object.keys(D).length && !window.pedirTiendas) e.preventDefault(); });
  async function traerLista() { let r; try { r = await pedir('tiendas'); } catch { r = null; } if (!r?.ok) { $('#falla').hidden = false; $('#falla').textContent = falla(r); $('#cuantas').textContent = ''; return; } L = r.tiendas; R = r.rubros; hasta = r.hasta || {}; lista(); }
  (async () => { const p = pedir('pedidos').catch(() => null); await traerLista(); ruta(); P = (await p) || { ok: false }; pedidos(); if (F && P.empresas?.[F.id] && !D[F.id]) ficha(); })();
})();
