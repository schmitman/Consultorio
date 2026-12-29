-- Tablero de Mara (/interno), en la misma base D1 "clientes-carrera". Los datos se cargan aparte: este repo es público.
-- clave "base": personas, agenda y resumen. El resto lo carga Mara desde la página: prox:, nota:, ligas:, nueva:, visto:
CREATE TABLE IF NOT EXISTS interno (
  clave TEXT PRIMARY KEY,
  valor TEXT NOT NULL,                 -- JSON
  actualizado TEXT NOT NULL
);
