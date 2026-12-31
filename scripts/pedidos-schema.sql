-- Base D1 "pedidos-tiendas-ue" (binding DB_PEDIDOS): lo que mandan las tiendas desde "Sumá tu tienda".
-- Va APARTE de tiendas-guias a propósito: acá hay CUIT y contactos. Los respaldos y los archivos públicos salen de tiendas-guias y nunca leen esta base,
-- y el formulario público no tiene cómo tocar las tiendas aprobadas. Los sitios públicos solo insertan; leer y resolver es del panel de Mara.
CREATE TABLE IF NOT EXISTS pedidos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cuando TEXT NOT NULL,                       -- fecha y hora en UTC
  estado TEXT NOT NULL DEFAULT 'nuevo' CHECK (estado IN ('nuevo','aprobado','rechazado')),
  guias TEXT NOT NULL CHECK (json_valid(guias)),     -- lista JSON: ["flores"], ["once","nacional"]
  tienda TEXT NOT NULL CHECK (json_valid(tienda)),   -- lo que se puede publicar
  privado TEXT CHECK (privado IS NULL OR json_valid(privado)), -- CUIT, nombre de la empresa y contacto. Nunca sale del panel
  resuelto TEXT, tienda_id TEXT, motivo TEXT         -- tienda_id: con cuál quedó en tiendas-guias
);
-- Los datos de la empresa de cada tienda aprobada, para siempre unidos a ella por su id de tiendas-guias. Solo los ve Mara.
CREATE TABLE IF NOT EXISTS empresas (
  tienda_id TEXT PRIMARY KEY,
  cuit TEXT, razon_social TEXT, contacto TEXT, mail TEXT, telefono TEXT,
  acepto TEXT,                                -- qué versión del aviso aceptó al mandar sus datos
  pedido INTEGER, actualizada TEXT NOT NULL
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS pedidos_estado ON pedidos (estado, id);
-- Un solo dato por ahora: 'cuit_aviso', el CUIT que muestra el aviso del formulario. Lo carga Mara en su panel; no va en archivos ni en el repositorio.
CREATE TABLE IF NOT EXISTS ajustes (clave TEXT PRIMARY KEY, valor TEXT NOT NULL, cuando TEXT NOT NULL) WITHOUT ROWID;
