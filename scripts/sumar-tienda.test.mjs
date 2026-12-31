// node --test scripts/sumar-tienda.test.mjs  (Node 22.13+). Datos inventados.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { DatabaseSync } from 'node:sqlite';
import { onRequestPost as sumarNacional } from '../nacional/functions/sumar.js';
import { aviso, recibir, TEXTO, TOPE_DIARIO } from '../functions/_lib/sumar.js';
const leer = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const H = 'https://avellanedaynazca.com.ar';
const base = (conCuit = true) => { const sql = new DatabaseSync(':memory:'); sql.exec(leer('./pedidos-schema.sql')); if (conCuit) sql.exec("INSERT INTO ajustes VALUES ('cuit_aviso', '20000000001', '')"); return { sql, prepare: (q) => { const st = sql.prepare(q); let a = []; const o = { bind: (...x) => { a = x; return o; }, first: async () => st.get(...a) ?? null, run: async () => st.run(...a) }; return o; } }; };
const bien = (o = {}) => ({ guias: ['flores'], tienda: { nombre: 'Tienda Inventada', web: 'https://ejemplo.com.ar/', rubro: 'jeans', direcciones: [{ d: 'Nazca 1', z: 'flores' }], venta: 'mayor', minimo: 80000 }, privado: { cuit: '30-00000000-7', razon_social: 'Inventada SRL', contacto: 'Ana', mail: 'ana@ejemplo.com' }, acepto: TEXTO, ms: 9000, url2: '', ...o });
const mandar = async (db, cuerpo, { origin = H, tipo = 'application/json', guias = ['flores', 'once'], SUMAR = 'si' } = {}) => { const r = await recibir({ env: { DB_PEDIDOS: db, SUMAR }, request: new Request(`${H}/sumar`, { method: 'POST', body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo), headers: { origin, 'content-type': tipo } }) }, guias); return { s: r.status, d: await r.json() }; };
const filas = (db) => db.sql.prepare('SELECT * FROM pedidos').all();

test('la versión del texto es la misma en la página y en el servidor', () => { for (const g of ['guia/suma-tu-tienda', 'once/suma-tu-tienda', 'nacional/suma-tu-marca']) assert.ok(leer(`../${g}.html`).includes(`data-texto="${TEXTO}"`)); });
test('guarda lo público y lo privado por separado, sin el origen a la vista', async () => {
  const db = base(); assert.deepEqual(await mandar(db, bien({ origen: 'aca', nota: 'Cambió la dirección', corrige: 'a20' })), { s: 200, d: { ok: true } });
  const [f] = filas(db), t = JSON.parse(f.tienda), p = JSON.parse(f.privado);
  assert.equal(f.estado, 'nuevo'); assert.deepEqual([t.origen_nac, t.origen_imp, t.minimo], [2, 0, 80000]); assert.doesNotMatch(f.tienda, /30000000007|Inventada SRL|ana@/);
  assert.deepEqual(p, { cuit: '30000000007', razon_social: 'Inventada SRL', contacto: 'Ana', mail: 'ana@ejemplo.com', nota: 'Cambió la dirección', corrige: 'a20', acepto: TEXTO });
});
test('apagado hasta que se encienda', async () => { assert.equal((await mandar(base(), bien(), { SUMAR: '' })).s, 503); assert.equal((await mandar(undefined, bien())).s, 503); });
test('robots y pedidos raros no entran', async () => {
  const db = base();
  assert.equal((await mandar(db, bien({ url2: 'x' }))).s, 200); assert.equal((await mandar(db, bien({ ms: 500 }))).d.error, 'rapido'); assert.equal((await mandar(db, bien({ ms: undefined }))).d.error, 'rapido');
  assert.equal((await mandar(db, bien({ acepto: true }))).d.error, 'acepto'); assert.equal((await mandar(db, bien(), { origin: 'https://otro.com' })).s, 403); assert.equal((await mandar(db, bien(), { tipo: 'text/plain' })).s, 415);
  assert.equal((await mandar(db, 'hola')).s, 400); assert.equal((await mandar(db, 'null')).s, 400); assert.equal((await mandar(db, 'x'.repeat(8001))).s, 413);
  assert.equal((await mandar(db, bien({ guias: ['nacional'] }))).d.campo, 'guias'); assert.equal((await mandar(db, bien({ origen: 'toString' }))).d.campo, 'origen');
  const b = bien(); b.privado.cuit = '30-00000000-8'; assert.equal((await mandar(db, b)).d.campo, 'cuit'); const c = bien(); c.tienda.direcciones = []; assert.equal((await mandar(db, c)).d.campo, 'direcciones');
  assert.equal(filas(db).length, 0);
});
test('repetidos y topes', async () => {
  const db = base(); await mandar(db, bien()); assert.equal((await mandar(db, bien({ ms: 99999 }))).s, 200); assert.equal(filas(db).length, 1);
  for (const n of ['B', 'C']) { const b = bien(); b.tienda.nombre = n; assert.equal((await mandar(db, b)).s, 200); }
  const b = bien(); b.tienda.nombre = 'D'; assert.equal((await mandar(db, b)).d.error, 'repetido'); assert.equal(filas(db).length, 3);
  const x = db.sql.prepare("INSERT INTO pedidos (cuando, guias, tienda, privado) VALUES (?, '[]', '{}', '{}')"); for (let i = 3; i < TOPE_DIARIO; i++) x.run(new Date().toISOString());
  const o = bien(); o.privado.cuit = '20-00000000-1'; assert.equal((await mandar(db, o)).d.error, 'lleno');
});
test('a los 90 días se borra lo privado de los rechazados', async () => {
  const db = base(), x = db.sql.prepare("INSERT INTO pedidos (cuando, estado, guias, tienda, privado, resuelto) VALUES ('2026-01-01', ?, '[]', '{}', '{\"cuit\":\"1\"}', ?)"), hace = (d) => new Date(Date.now() - d * 864e5).toISOString();
  x.run('rechazado', hace(91)); x.run('rechazado', hace(10)); x.run('aprobado', hace(91)); await mandar(db, bien());
  assert.deepEqual(filas(db).slice(0, 3).map((f) => f.privado === null), [true, false, false]);
});
test('la guía nacional pide la página donde lo cuentan', async () => {
  const db = base(), n = bien({ guias: ['nacional'] }); n.tienda.direcciones = [];
  assert.equal((await mandar(db, n, { guias: ['nacional'] })).d.campo, 'origen_url'); assert.equal((await mandar(db, { ...n, origen_url: 'marca.com.ar/nosotros' }, { guias: ['nacional'] })).s, 200);
  assert.equal(JSON.parse(filas(db)[0].tienda).origen_url, 'https://marca.com.ar/nosotros');
  const post = (o) => sumarNacional({ env: { DB_PEDIDOS: db, SUMAR: 'si' }, request: new Request(`${H}/sumar`, { method: 'POST', body: JSON.stringify(o), headers: { origin: H, 'content-type': 'application/json' } }) }).then((r) => r.json());
  n.tienda.nombre = 'Otra'; assert.deepEqual(await post({ ...n, origen_url: 'marca.com.ar/otra' }), { ok: true }); assert.deepEqual(JSON.parse(filas(db)[1].guias), ['nacional']);
  assert.equal((await post(bien())).campo, 'guias'); // por este sitio solo se piden marcas para esta guía
});
test('sin el CUIT de Mara no recibe nada, y con él lo muestra', async () => {
  const no = base(false), ver = async (db, SUMAR = 'si') => { const r = await aviso({ env: { DB_PEDIDOS: db, SUMAR } }); return { s: r.status, d: await r.json() }; };
  assert.equal((await mandar(no, bien())).d.error, 'apagado'); assert.equal(filas(no).length, 0); assert.equal((await ver(no)).s, 503); assert.equal((await ver(base(), '')).s, 503);
  assert.deepEqual((await ver(base())).d, { ok: true, cuit: '20-00000000-1' });
});
