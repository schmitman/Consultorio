-- Base D1 "tiendas-guias": las tiendas de las guías (Flores, Once y las que vengan), cada una cargada una sola vez.
-- Tres capas: lo leído en las webs (tiendas, locales, en_guia, ofertas, precios, origen), lo que Mara cambió a mano (a_mano)
-- y las vistas v_*, que son lo que vale: lo leído con lo de Mara encima. La revisión automática NUNCA escribe en a_mano.
CREATE TABLE IF NOT EXISTS tiendas (          -- lo que es de la tienda, igual en todas las guías
  id TEXT PRIMARY KEY,                        -- no cambia nunca
  nombre TEXT NOT NULL,
  web TEXT, instagram TEXT, whatsapp TEXT, facebook TEXT, tiktok TEXT,
  descripcion TEXT, detalle TEXT,             -- detalle: lista JSON de lo que vende
  publico TEXT, talles TEXT,                  -- publico: lista JSON
  venta TEXT CHECK (venta IN ('menor','mayor','ambas')),  -- vacío = no lo aclara
  solo_reventa INTEGER NOT NULL DEFAULT 0,
  minimo INTEGER,                             -- pesos; 0 = no hay mínimo; vacío = no lo publica
  minimo_texto TEXT, nota_compra TEXT,
  envios TEXT, envio_marcas TEXT,             -- envio_marcas: lista JSON (interior, gratis, rapido)
  retiro TEXT, pagos TEXT, cambios TEXT,
  aviso TEXT, vende_online INTEGER,
  resenas_url TEXT, fuente TEXT, otros TEXT NOT NULL DEFAULT '{}',
  creada TEXT NOT NULL, actualizada TEXT NOT NULL
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS locales (          -- una tienda puede tener varios
  tienda TEXT NOT NULL, orden INTEGER NOT NULL,
  direccion TEXT NOT NULL, zona TEXT NOT NULL, -- zona: flores, once u otra; cada guía muestra los de su zona
  calle TEXT, altura INTEGER, lat REAL, lon REAL,
  PRIMARY KEY (tienda, orden)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS en_guia (          -- en qué guías sale y cómo se la clasifica ahí
  tienda TEXT NOT NULL, guia TEXT NOT NULL,
  id_publico TEXT NOT NULL,                   -- el id que usa la guía publicada: contador y favoritas dependen de él
  forma TEXT NOT NULL DEFAULT 'ficha' CHECK (forma IN ('ficha','nombre')), -- nombre = solo nombre y link
  rubro TEXT, rubros TEXT, productos TEXT,    -- rubros y productos: listas JSON
  visible INTEGER NOT NULL DEFAULT 1, orden INTEGER NOT NULL DEFAULT 0,
  datos TEXT NOT NULL DEFAULT '{}',           -- si esta guía necesita otra versión de un dato de la tienda
  calculado TEXT NOT NULL DEFAULT '{}',       -- rango de precios y otras cuentas; se rehacen solas
  PRIMARY KEY (tienda, guia)
) WITHOUT ROWID;
CREATE UNIQUE INDEX IF NOT EXISTS en_guia_publico ON en_guia (guia, id_publico);
CREATE TABLE IF NOT EXISTS ofertas (
  tienda TEXT NOT NULL, id TEXT NOT NULL,     -- id sale del texto: la misma oferta releída no se duplica
  texto TEXT NOT NULL, url TEXT, vista TEXT NOT NULL, vence TEXT, orden INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (tienda, id)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS precios (
  tienda TEXT NOT NULL, id TEXT NOT NULL,
  item TEXT NOT NULL, ars INTEGER NOT NULL, tipo TEXT, publico TEXT,
  unidad TEXT, cantidad REAL, iva TEXT, mayor INTEGER, url TEXT, visto TEXT,
  en_ficha INTEGER NOT NULL DEFAULT 1, comparable INTEGER NOT NULL DEFAULT 1, orden INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (tienda, id)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS origen (           -- SOLO para el filtro, nunca en fichas ni textos (Mara, 30/12/2026)
  tienda TEXT PRIMARY KEY,
  nacional INTEGER NOT NULL DEFAULT 1, importado INTEGER NOT NULL DEFAULT 1, -- 2 lo dice, 1 no lo aclara, 0 es del otro origen
  fabrica INTEGER NOT NULL DEFAULT 0, nota TEXT, visto TEXT
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS origen_citas (     -- la frase textual y dónde se leyó
  tienda TEXT NOT NULL, n INTEGER NOT NULL, dato TEXT, texto TEXT NOT NULL, url TEXT,
  PRIMARY KEY (tienda, n)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS lecturas (         -- cómo le fue a la última lectura de su web
  tienda TEXT PRIMARY KEY, cuando TEXT NOT NULL, ok INTEGER NOT NULL, fallas INTEGER NOT NULL DEFAULT 0, nota TEXT
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS candidatas (       -- halladas y descartadas, para no volver a proponer lo mismo
  guia TEXT NOT NULL, id TEXT NOT NULL, nombre TEXT NOT NULL, direccion TEXT, web TEXT,
  estado TEXT NOT NULL CHECK (estado IN ('nueva','descartada')), motivo TEXT, visto TEXT,
  PRIMARY KEY (guia, id)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS a_mano (           -- lo que cambió Mara. Solo escribe el panel.
  tienda TEXT NOT NULL, guia TEXT NOT NULL DEFAULT '',  -- vacío = vale para todas las guías
  campo TEXT NOT NULL,                        -- nombre del dato, u oferta:ID, o precio:ID
  valor TEXT NOT NULL CHECK (json_valid(valor)),
  base TEXT,                                  -- qué decía lo leído cuando lo cambió: si después cambia, se le avisa
  cuando TEXT NOT NULL,
  PRIMARY KEY (tienda, guia, campo)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS historial (        -- todo cambio, de quien sea
  id INTEGER PRIMARY KEY AUTOINCREMENT, cuando TEXT NOT NULL,
  quien TEXT NOT NULL CHECK (quien IN ('mara','revision','carga')),
  tienda TEXT NOT NULL, guia TEXT NOT NULL DEFAULT '', campo TEXT NOT NULL, antes TEXT, despues TEXT
);
CREATE INDEX IF NOT EXISTS historial_tienda ON historial (tienda, id);
CREATE TABLE IF NOT EXISTS publicaciones (    -- hasta qué cambio llegó cada publicación
  id INTEGER PRIMARY KEY AUTOINCREMENT, guia TEXT NOT NULL, cuando TEXT NOT NULL, subida TEXT, hasta INTEGER NOT NULL
);

DROP VIEW IF EXISTS v_en_guia; DROP VIEW IF EXISTS v_tiendas; DROP VIEW IF EXISTS v_base; DROP VIEW IF EXISTS v_mano; DROP VIEW IF EXISTS v_ofertas; DROP VIEW IF EXISTS v_precios;
CREATE VIEW v_base AS SELECT t.id, json_object(
  'nombre',t.nombre,'web',t.web,'instagram',t.instagram,'whatsapp',t.whatsapp,'facebook',t.facebook,'tiktok',t.tiktok,
  'descripcion',t.descripcion,'detalle',json(t.detalle),'publico',json(t.publico),'talles',t.talles,'venta',t.venta,'solo_reventa',t.solo_reventa,
  'minimo',t.minimo,'minimo_texto',t.minimo_texto,'nota_compra',t.nota_compra,'envios',t.envios,'envio_marcas',json(t.envio_marcas),
  'retiro',t.retiro,'pagos',t.pagos,'cambios',t.cambios,'aviso',t.aviso,'vende_online',t.vende_online,'resenas_url',t.resenas_url,'fuente',t.fuente,
  'origen_nac',coalesce(o.nacional,1),'origen_imp',coalesce(o.importado,1),
  'direcciones',json((SELECT json_group_array(json_object('d',direccion,'z',zona)) FROM (SELECT direccion, zona FROM locales l WHERE l.tienda=t.id ORDER BY orden)))) AS datos
  FROM tiendas t LEFT JOIN origen o ON o.tienda=t.id;
CREATE VIEW v_mano AS SELECT tienda, guia, json_group_object(campo, json(valor)) AS datos FROM a_mano WHERE campo NOT LIKE '%:%' GROUP BY tienda, guia;
CREATE VIEW v_tiendas AS SELECT b.id, json_patch(b.datos, coalesce(m.datos,'{}')) AS datos FROM v_base b LEFT JOIN v_mano m ON m.tienda=b.id AND m.guia='';
CREATE VIEW v_en_guia AS SELECT g.tienda, g.guia, g.id_publico, g.forma, g.orden, g.calculado,
  json_patch(json_patch(json_patch(json_patch(b.datos, json_object('rubro',g.rubro,'rubros',json(g.rubros),'productos',json(g.productos),'visible',g.visible)), g.datos),
    coalesce(m.datos,'{}')), coalesce(mg.datos,'{}')) AS datos
  FROM en_guia g JOIN v_base b ON b.id=g.tienda LEFT JOIN v_mano m ON m.tienda=g.tienda AND m.guia='' LEFT JOIN v_mano mg ON mg.tienda=g.tienda AND mg.guia=g.guia;
CREATE VIEW v_ofertas AS
  SELECT o.tienda, o.id, o.orden, json_patch(json_object('texto',o.texto,'url',o.url,'vista',o.vista,'vence',o.vence,'oculta',0), coalesce(m.valor,'{}')) AS datos, m.cuando AS mano
    FROM ofertas o LEFT JOIN a_mano m ON m.tienda=o.tienda AND m.guia='' AND m.campo='oferta:'||o.id
  UNION ALL -- las que escribió o corrigió ella siguen aunque la revisión ya no las encuentre
  SELECT m.tienda, substr(m.campo,8), 1000, json_patch(json_object('texto','','url',null,'vista',substr(m.cuando,1,10),'vence',null,'oculta',0), m.valor), m.cuando
    FROM a_mano m WHERE m.campo LIKE 'oferta:%' AND json_extract(m.valor,'$.texto') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ofertas o WHERE o.tienda=m.tienda AND o.id=substr(m.campo,8));
CREATE VIEW v_precios AS SELECT p.*, coalesce(json_extract(m.valor,'$.oculta'),0) AS oculta
  FROM precios p LEFT JOIN a_mano m ON m.tienda=p.tienda AND m.guia='' AND m.campo='precio:'||p.id;
