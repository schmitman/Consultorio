// Vista de mapa. Usa Leaflet y un dibujo propio de las calles (mapa.json), sin imágenes de otros sitios.
window.crearMapa = (el, D, o) => {
  const { E, color, dibujo, rubro, abrir } = o, quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const caja = L.latLngBounds(D.caja), map = L.map(el, { minZoom: 14, maxZoom: 19, maxBounds: caja.pad(.15), maxBoundsViscosity: .8, scrollWheelZoom: false, zoomControl: false, zoomAnimation: !quieto, fadeAnimation: !quieto, markerZoomAnimation: !quieto });
  map.setView(caja.getCenter(), 15);
  map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
  map.attributionControl.addAttribution('Calles: <a href="https://data.buenosaires.gob.ar/dataset/calles" target="_blank" rel="noopener">BA Data, Ciudad de Buenos Aires</a>, <a href="https://creativecommons.org/licenses/by/2.5/ar/" target="_blank" rel="noopener">CC BY</a>');
  L.control.zoom({ position: 'topright', zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar' }).addTo(map);
  const todo = L.control({ position: 'topleft' });
  todo.onAdd = () => { const d = L.DomUtil.create('div', 'leaflet-bar'); d.innerHTML = '<button type="button" class="tod">Ver todo</button>'; L.DomEvent.disableClickPropagation(d); d.firstChild.onclick = () => encuadrar(); return d; };
  todo.addTo(map);
  // la rueda del mouse acerca solo después de tocar el mapa, para no trabar la página
  map.on('click focus', () => map.scrollWheelZoom.enable()); el.addEventListener('mouseleave', () => map.scrollWheelZoom.disable());

  // ---------- calles ----------
  const lienzo = L.svg({ padding: .6 });
  for (const c of [...D.calles].sort((a, b) => a.a - b.a)) L.polyline(c.t, { renderer: lienzo, className: 'cl' + (c.a ? ' av' : ''), interactive: false, smoothFactor: .5 }).addTo(map);
  const px = () => 2 ** map.getZoom() / (156543 * Math.cos(-34.6269 * Math.PI / 180)); // píxeles por metro
  const anchos = () => { const k = px(); el.style.setProperty('--c1', Math.max(1.5, 11 * k) + 'px'); el.style.setProperty('--c2', Math.max(3, 19 * k) + 'px'); };

  // ---------- nombres de calles ----------
  const pan = map.createPane('nombres'); pan.style.zIndex = 450; pan.style.pointerEvents = 'none';
  const conTiendas = new Set(o.calles), orden = [...D.calles].sort((a, b) => b.a - a.a || conTiendas.has(b.n) - conTiendas.has(a.n));
  const nombres = () => {
    const z = map.getZoom(), vis = map.getPixelBounds().pad(.25), org = map.getPixelOrigin(), puestos = []; let h = '';
    const ocupa = [...el.querySelectorAll('.pin,.gru')].map(n => n._leaflet_pos && n._leaflet_pos.add(org)).filter(Boolean); // los nombres esquivan a los locales si hay lugar
    for (const c of orden) {
      if (z < 15 && !c.a || z < 16 && !c.a && !conTiendas.has(c.n)) continue;
      const w = c.n.length * 7 + 8;
      for (const t of c.t) {
        const p = t.map(q => map.project(q, z)), ac = [0]; for (let i = 1; i < p.length; i++) ac.push(ac[i - 1] + p[i].distanceTo(p[i - 1]));
        const L0 = ac.at(-1), en = s => { let i = 1; while (i < p.length - 1 && ac[i] < s) i++; const f = (s - ac[i - 1]) / (ac[i] - ac[i - 1] || 1); return L.point(p[i - 1].x + (p[i].x - p[i - 1].x) * f, p[i - 1].y + (p[i].y - p[i - 1].y) * f); };
        for (const libre of [1, 0]) { let hay = 0; for (let s = w / 2 + 6; s + w / 2 < L0;) {
          const m = en(s); if (!vis.contains(m)) { s += 40; continue; }
          const a = en(s - w / 2), b = en(s + w / 2), rec = a.distanceTo(b), pts = [0, .2, .4, .6, .8, 1].map(f => L.point(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f));
          if (rec < w * .985 || pts.some(q => puestos.some(r => q.distanceTo(r) < 17) || libre && ocupa.some(r => q.distanceTo(r) < 25))) { s += 26; continue; }
          puestos.push(...pts); let g = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI; if (g > 90) g -= 180; if (g < -90) g += 180;
          h += `<span class="nc${c.a ? ' a' : ''}" style="left:${(m.x - org.x).toFixed()}px;top:${(m.y - org.y).toFixed()}px;rotate:${g.toFixed(1)}deg">${E(c.n)}</span>`; s += w + 260; hay = 1;
        } if (hay) break; }
      }
    }
    pan.innerHTML = h;
  };
  let rn; const luego = () => { clearTimeout(rn); rn = setTimeout(nombres, quieto ? 80 : 380); }; // espera a que terminen de moverse los locales
  map.on('zoomstart', () => pan.innerHTML = '').on('zoomend', anchos).on('moveend', luego); anchos();

  // ---------- tiendas ----------
  const grupo = L.markerClusterGroup({ maxClusterRadius: z => z >= 19 ? 20 : z >= 18 ? 26 : z >= 17 ? 36 : 48, showCoverageOnHover: false, spiderfyOnMaxZoom: false, zoomToBoundsOnClick: false, animate: !quieto,
    iconCreateFunction: c => { const n = c.getChildCount(); return L.divIcon({ className: 'gru' + (n >= 30 ? ' g' : ''), html: `<i>${n}</i><span class="sr"> locales</span>`, iconSize: [48, 48] }); } });
  map.addLayer(grupo);
  const marcas = {};
  const deTienda = t => marcas[t.id] ??= (D.lugares[t.id] || []).map(([a, b, dir]) => {
    const m = L.marker([a, b], { title: `${t.nombre}, ${dir}`, icon: L.divIcon({ className: 'pin', html: `<i style="--c:${color(t)}">${dibujo(t)}</i>`, iconSize: [40, 40] }) });
    m.t = t; m.dir = dir; return m.on('click', () => abrir(t.id));
  });
  grupo.on('clusterclick', e => {
    const c = e.layer, ms = c.getAllChildMarkers(), z = map.getZoom(), b = c.getBounds();
    if (z >= 18 || z >= 17 && ms.length <= 8 || b.getSouthWest().distanceTo(b.getNorthEast()) < 12) {
      ms.sort((x, y) => x.t.nombre.localeCompare(y.t.nombre, 'es'));
      L.popup({ offset: [0, -14], maxWidth: 290, autoPanPadding: [14, 14] }).setLatLng(c.getLatLng()).setContent(`<b>${ms.length} locales acá</b><ul>${ms.map(m => `<li><button type="button" data-t="${E(m.t.id)}">${E(m.t.nombre)}<small>${E(rubro(m.t))}, ${E(m.dir)}</small></button></li>`).join('')}</ul>`).openOn(map);
    } else { const n = map.getBoundsZoom(b.pad(.1)); map.setView(b.getCenter(), Math.min(19, Math.max(z + (z < 16 ? 2 : 1), Math.min(n, z + 3)))); }
  });
  let clave = null, puestas = [];
  // con muchas tiendas arranca en el centro de la zona y deja afuera a las pocas más alejadas; "Ver todo" las muestra
  const encuadrar = centro => {
    if (!puestas.length) return; let p = puestas.map(m => m.getLatLng());
    if (centro && p.length > 60) { const r = k => { const v = p.map(q => q[k]).sort((a, b) => a - b); return [v[Math.floor(v.length * .06)], v[Math.floor(v.length * .94)]]; }, [a, b] = r('lat'), [c, d] = r('lng'); p = [[a, c], [b, d]]; }
    map.fitBounds(L.latLngBounds(p), { padding: [30, 30], maxZoom: 18 });
  };
  return {
    map,
    // l: tiendas que cumplen los filtros; va: dice si una dirección entra en la calle elegida
    actualizar(l, va) {
      const ms = l.flatMap(t => { const x = deTienda(t), y = x.filter(m => va(m.dir)); return y.length ? y : x; }), k = ms.map(m => m.options.title).sort().join('|');
      map.invalidateSize({ animate: false }); if (k === clave) return; clave = k; puestas = ms;
      map.closePopup(); grupo.clearLayers(); grupo.addLayers(ms); encuadrar(1); luego();
    }
  };
};
