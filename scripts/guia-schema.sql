-- Base D1 "guia-avellaneda" (binding DB_GUIA). Aparte de la base de clientes: esta recibe datos de una página pública.
-- Solo totales por día. No hay mails, IP, dispositivos ni horarios.
CREATE TABLE IF NOT EXISTS conteo (
  dia TEXT NOT NULL,                   -- AAAA-MM-DD, hora argentina
  tienda TEXT NOT NULL,                -- id de la tienda, o "guia" para la página entera
  tipo TEXT NOT NULL,                  -- visita y once (solo con "guia"), vio, ficha, toco, whatsapp, web, instagram, otro
  n INTEGER NOT NULL,
  PRIMARY KEY (dia, tienda, tipo)
) WITHOUT ROWID;

-- Lo mismo para la guía de Once, aparte: hay tiendas con el mismo id en las dos guías.
CREATE TABLE IF NOT EXISTS conteo_once (
  dia TEXT NOT NULL,
  tienda TEXT NOT NULL,
  tipo TEXT NOT NULL,                  -- como en conteo; con "guia": visita y flores (toques al botón de la guía de Flores)
  n INTEGER NOT NULL,
  PRIMARY KEY (dia, tienda, tipo)
) WITHOUT ROWID;

-- Y para Ropa argentina.
CREATE TABLE IF NOT EXISTS conteo_nacional (
  dia TEXT NOT NULL,
  tienda TEXT NOT NULL,                -- id de la marca, o "guia"
  tipo TEXT NOT NULL,                  -- como en conteo; con "guia": solo visita
  n INTEGER NOT NULL,
  PRIMARY KEY (dia, tienda, tipo)
) WITHOUT ROWID;

-- Avisos de errores que dejan desde el bichito de la guía. Solo lo que escriben: no hay IP, mail ni nada que diga quién fue.
CREATE TABLE IF NOT EXISTS avisos (
  id INTEGER PRIMARY KEY,
  cuando TEXT NOT NULL,                -- fecha y hora en UTC
  texto TEXT NOT NULL,                 -- hasta 600 caracteres
  parte TEXT NOT NULL,                 -- tarjetas, lista, mapa, ficha
  tienda TEXT NOT NULL,                -- id de la tienda abierta, o vacío
  equipo TEXT NOT NULL                 -- por ejemplo "Chrome en Android, pantalla de 390"
);

-- Lo mismo para Ropa argentina, aparte: así el panel dice de qué guía es cada aviso.
CREATE TABLE IF NOT EXISTS avisos_nacional (
  id INTEGER PRIMARY KEY,
  cuando TEXT NOT NULL,
  texto TEXT NOT NULL,
  parte TEXT NOT NULL,                 -- soga, fichas, ficha
  tienda TEXT NOT NULL,                -- id de la marca que se estaba mirando, o vacío
  equipo TEXT NOT NULL
);
