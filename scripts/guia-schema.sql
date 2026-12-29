-- Base D1 "guia-avellaneda" (binding DB_GUIA). Aparte de la base de clientes: esta recibe datos de una página pública.
-- Solo totales por día. No hay mails, IP, dispositivos ni horarios.
CREATE TABLE IF NOT EXISTS conteo (
  dia TEXT NOT NULL,                   -- AAAA-MM-DD, hora argentina
  tienda TEXT NOT NULL,                -- id de la tienda, o "guia" para la página entera
  tipo TEXT NOT NULL,                  -- visita, vio, ficha, toco, whatsapp, web, instagram, otro
  n INTEGER NOT NULL,
  PRIMARY KEY (dia, tienda, tipo)
) WITHOUT ROWID;
