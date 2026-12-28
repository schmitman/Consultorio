-- Base D1 "clientes-carrera" (binding DB_CLIENTES). Los datos se cargan aparte: este repo es público.
CREATE TABLE IF NOT EXISTS clientes (
  slug TEXT PRIMARY KEY COLLATE NOCASE,
  email TEXT NOT NULL UNIQUE,          -- en minúsculas
  nombre TEXT NOT NULL,
  contenido TEXT NOT NULL,             -- JSON: informe, plan, pitch, posiciones, kit
  activo INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS estado (
  slug TEXT NOT NULL REFERENCES clientes(slug) ON DELETE CASCADE,
  clave TEXT NOT NULL,
  valor TEXT NOT NULL,
  actualizado TEXT NOT NULL,
  PRIMARY KEY (slug, clave)
);
