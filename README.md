# Sitio de consultoría de carrera · Mara Schmitman

maraschmitman.com, publicado con Cloudflare Pages desde la raíz de este repo (sin build en Cloudflare).

## Estructura
- `nuevodiseno-src/`: código fuente (React + Vite + Tailwind v4). Acá se edita el sitio.
- `index.html`, `assets/`, `img/`: el sitio compilado. **No se editan a mano**: los genera el workflow.
- `_redirects`: los links viejos a `/nuevodiseno/` redirigen a la portada.
- `anterior/`: versión anterior del sitio, guardada como respaldo (`noindex`, sin links desde el sitio nuevo).

## Publicación
Cada push que toque `nuevodiseno-src/` dispara `.github/workflows/nuevodiseno.yml`: revisa tipos, compila y commitea el resultado en la raíz. Cloudflare Pages publica cada rama en `<rama>.maraschmitman.pages.dev` y `main` en maraschmitman.com.

La lista de espera del chat se guarda con la Pages Function `functions/api/lista-espera.js` (`POST /api/lista-espera`). El secreto y la URL de Apps Script salen de `LISTA_ESPERA_SECRET` y `LISTA_ESPERA_URL` en el proyecto Pages. Si no están definidas, la función usa un respaldo.

El retorno de Mercado Pago vive en `/agendar/gracias`. Esa página lee `status` / `collection_status` y `payment_id`, consulta `GET /api/pago-estado` y, si el pago está aprobado, dispara el evento GA4 `pago_aprobado` (con deduplicación por `payment_id`). El clic al link de pago sigue midiendo `pago_mercadopago`.

Para verificar el pago contra Mercado Pago hace falta `MP_ACCESS_TOKEN` en Pages. El webhook `POST /api/mercadopago` registra el mismo evento por Measurement Protocol cuando están `MP_ACCESS_TOKEN` y `GA_API_SECRET`. `MP_WEBHOOK_SECRET` es opcional y valida la firma.

## Espacio de clientes
Cada cliente entra por `maraschmitman.com/<Nombre>` con su mail; Mara entra por `/cliente` y ve a todos, sin poder modificar.

- **Ingreso:** Cloudflare Access pide el mail y manda un código. `functions/_lib/acceso.js` valida el token en cada pedido y, si falta o no es válido, no sale ningún dato (también en `.pages.dev`).
- **Datos:** base D1 con binding `DB_CLIENTES` (`scripts/cliente-schema.sql`). **Nunca van a este repo, que es público**: ni nombres, ni mails, ni informes.
- **Variables de Pages:** `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, `MARA_EMAILS`. Sin ellas o sin la base, el sitio funciona igual y el espacio queda cerrado.
- **Pantallas:** `cliente/` se edita a mano (no lo genera el workflow). `_routes.json` deja la portada, la agenda y los archivos estáticos fuera de las Functions; si se suma una página nueva al sitio, conviene agregarla ahí.
- **Pruebas:** `node --test scripts/cliente.test.mjs`.

## Tablero interno
`maraschmitman.com/interno` es el tablero de Mara: panorama, agenda y ficha de cada cliente. Solo entra ella.

- **Ingreso:** tiene su propia aplicación en Cloudflare Access (cubre `/interno` y `/api/interno`), con su propia audiencia en la variable `ACCESS_AUD_INTERNO`. El ingreso de los clientes no sirve acá. `functions/interno/[[ruta]].js` y `functions/api/interno.js` validan el token en cada pedido: sin la sesión de Mara no salen ni la página ni los datos, tampoco en `.pages.dev`.
- **Datos:** tabla `interno` de la base `DB_CLIENTES` (`scripts/interno-schema.sql`). **Nunca van a este repo.** Las personas, la agenda y el resumen están en la clave `base`; el resto lo carga Mara desde la página.
- **Agenda:** cada fila de `agenda` es `[fecha, detalle, texto, id de la persona, "firme" o "propuesta", fecha final]`. El calendario dibuja lo propuesto con borde punteado, para no tomarlo por cita. `interno/grafico.js` arma el cuadro de etapas.
- **Pruebas:** `node --test scripts/interno.test.mjs`.

## Panel de las guías de tiendas
Las guías (avellanedaynazca.com.ar, tiendasdeonce.com.ar y ropaargentina.com) viven desde el 1/1/2027 en un repositorio propio, `schmitman/guias-de-tiendas`. Acá quedan:
- **Panel:** `/cliente/guia/` y `/cliente/guia/tiendas/`, solo para Mara, detrás de Cloudflare Access. Lee las bases D1 con bindings `DB_GUIA` (contador y avisos), `DB_TIENDAS` y `DB_PEDIDOS`. Los números no están en este repo.
- **`avellaneda/`:** solo pasa a la dirección nueva de la guía de Flores y lleva las tiendas guardadas. `functions/avellaneda/contar.js` queda para quien tenga la página vieja abierta. `_redirects` lleva `/guia`, `/once` y `/nacional` a cada sitio.
- **Copias compartidas con `guias-de-tiendas`** (si cambia una, se cambia en los dos): en `functions/_lib/`, `avisos.js`, `contador.js`, `conteo.js`, `pedidos.js`, `tiendas.js` y las listas `tiendas-guia.js`, `tiendas-once.js` y `marcas-nacional.js`; en `scripts/`, `guia-schema.sql` y `pedidos-schema.sql`. Las listas las escribe la publicación de las guías.
- **Pruebas:** `node --test scripts/guia.test.mjs scripts/guia-avisos.test.mjs scripts/tiendas.test.mjs`.

## Contenido
Textos, programas, preguntas frecuentes y prensa viven en `nuevodiseno-src/src/content.ts`.
