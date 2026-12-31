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

## Guía de tiendas y su contador
- `guia/`: la guía de tiendas de avellanedaynazca.com.ar (se genera afuera de este repo; no se edita a mano). La publica un proyecto aparte de Cloudflare Pages, `guia-avellaneda`, con `guia` como carpeta raíz y su propia función en `guia/functions/`.
- `avellaneda/`: solo pasa a la dirección nueva y lleva las tiendas guardadas. `functions/avellaneda/contar.js` queda para quien tenga la página vieja abierta.
- **Contador:** la guía avisa a `POST /contar` (y la vieja a `/avellaneda/contar`) (`functions/avellaneda/contar.js`), que suma totales por día y por tienda en la base D1 con binding `DB_GUIA` (`scripts/guia-schema.sql`). No guarda datos de quien visita. Sin la base, no hace nada.
- **Avisos de errores:** el bichito de la guía manda a `POST /avisar` (`guia/functions/avisar.js`), que guarda el texto en la tabla `avisos` de la misma base, sin datos de quién fue. El de Ropa argentina (`nacional/functions/avisar.js`) va a la tabla `avisos_nacional`. Se leen y se borran en el panel, que dice de qué guía es cada uno.
- **Sumá tu tienda:** `/suma-tu-tienda` en las guías de Flores y Once, y `/suma-tu-marca` en Ropa argentina, mandan a `POST /sumar` (`functions/_lib/sumar.js`), que guarda el pedido en la base D1 con binding `DB_PEDIDOS` (`scripts/pedidos-schema.sql`). `GET /sumar` da el CUIT que muestra el aviso, que Mara carga en su panel. Recibe solo si el proyecto tiene la variable `SUMAR` en `si`: sacarla lo cierra. Pruebas: `node --test scripts/sumar-tienda.test.mjs`.
- **Panel:** `/cliente/guia/`, solo para Mara, detrás de Cloudflare Access. Los números no están en este repo.
- **Pruebas:** `node --test scripts/guia.test.mjs scripts/guia-avisos.test.mjs`.

## Guía de Once
- `once/`: la guía de tiendas de tiendasdeonce.com.ar (se genera afuera de este repo; no se edita a mano). La publica un proyecto aparte de Cloudflare Pages, `tiendas-de-once`, con `once` como carpeta raíz. Son solo archivos: no tiene funciones, contador ni base.
- `nacional/`: la guía Ropa argentina, de ropaargentina.com (se genera afuera de este repo; no se edita a mano, salvo `nacional/functions/`). La publica un proyecto aparte de Cloudflare Pages, `ropa-argentina`, con `nacional` como carpeta raíz. Cuenta en la tabla `conteo_nacional` y mide con Google Analytics (`nacional/medir.js`).

## Contenido
Textos, programas, preguntas frecuentes y prensa viven en `nuevodiseno-src/src/content.ts`.
