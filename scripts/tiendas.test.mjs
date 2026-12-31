// node --test scripts/tiendas.test.mjs  (Node 22.13+). Tiendas inventadas. El esquema es el mismo de la base tiendas-guias.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onRequest } from '../functions/api/cliente/tiendas.js';
import { onRequest as pagina } from '../functions/cliente/guia/tiendas/[[ruta]].js';

const H = 'https://maraschmitman.com', EQUIPO = 'https://prueba.cloudflareaccess.com';
const par = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const otra = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', par.publicKey)), kid: 'k1' };
globalThis.fetch = async () => Response.json({ keys: [jwk] });
const b64 = (x) => Buffer.from(x).toString('base64url');
const token = async (email, { aud = 'a', exp = 600, llave = par } = {}) => { const t = `${b64('{"alg":"RS256","kid":"k1"}')}.${b64(JSON.stringify({ iss: EQUIPO, aud: [aud], email, exp: Date.now() / 1000 + exp }))}`; return `${t}.${b64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', llave.privateKey, new TextEncoder().encode(t))))}`; };
const MARA = await token('mara@ejemplo.com');

function base() {
  const sql = new DatabaseSync(':memory:');
  sql.exec(readFileSync(new URL('./tiendas-schema.sql', import.meta.url), 'utf8'));
  sql.exec(`INSERT INTO tiendas (id, nombre, web, whatsapp, minimo, creada, actualizada) VALUES ('uno', 'Uno', 'https://uno.com.ar/', '+54 9 11 1111-1111', 50000, '2026-12-31', '2026-12-31'), ('dos', 'Dos', NULL, NULL, NULL, '2026-12-31', '2026-12-31');
INSERT INTO locales (tienda, orden, direccion, zona) VALUES ('uno', 0, 'Nazca 100', 'flores'), ('uno', 1, 'Larrea 200', 'once');
INSERT INTO en_guia (tienda, guia, id_publico, rubro, rubros) VALUES ('uno', 'flores', 'uno', 'jeans', '["jeans"]'), ('uno', 'once', 'uno', 'telas', '["telas"]'), ('dos', 'flores', 'dos', 'hombre', '["hombre"]');
INSERT INTO ofertas (tienda, id, texto, vista) VALUES ('uno', 'aa11', '10% de descuento', '2026-12-31');
INSERT INTO precios (tienda, id, item, ars) VALUES ('uno', 'bb22', 'Jean', 20000);`);
  const arma = (q, a = []) => ({ bind: (...x) => arma(q, x), first: async () => sql.prepare(q).get(...a) ?? null, all: async () => ({ results: sql.prepare(q).all(...a) }), _: () => sql.prepare(q).run(...a) });
  return { sql, prepare: (q) => arma(q), batch: async (l) => { sql.exec('BEGIN'); try { l.forEach((s) => s._()); sql.exec('COMMIT'); } catch (e) { sql.exec('ROLLBACK'); throw e; } } };
}
const entorno = (db) => ({ DB_TIENDAS: db, ACCESS_TEAM_DOMAIN: EQUIPO, ACCESS_AUD: 'a', MARA_EMAILS: 'mara@ejemplo.com', ASSETS: { fetch: async (u) => new Response(`archivo ${new URL(u).pathname}`) } });
const pedir = async (db, { q = '', tk = MARA, cuerpo, origin = H, tipo = 'application/json', metodo } = {}) => {
  const r = await onRequest({ env: entorno(db), request: new Request(`${H}/api/cliente/tiendas${q}`, { method: metodo || (cuerpo ? 'POST' : 'GET'), body: cuerpo && (typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)), headers: { ...(tk ? { 'cf-access-jwt-assertion': tk } : {}), ...(cuerpo ? { origin, 'content-type': tipo } : {}) } }) });
  return { s: r.status, d: await r.json(), r };
};
const guardar = (db, cambios, tienda = 'uno', o = {}) => pedir(db, { cuerpo: { tienda, cambios }, ...o });
const manos = (db) => db.sql.prepare('SELECT guia, campo, valor FROM a_mano ORDER BY guia, campo').all().map((x) => [x.guia, x.campo, JSON.parse(x.valor)]);

test('sin la sesión de Mara no se ve ni se escribe nada', async () => {
  const db = base(), falsos = { 'sin sesión': null, basura: 'a.b.c', vencida: await token('mara@ejemplo.com', { exp: -600 }), 'de otra aplicación': await token('mara@ejemplo.com', { aud: 'z' }), 'firmada por otro': await token('mara@ejemplo.com', { llave: otra }) };
  const cliente = await token('cliente@ejemplo.com');
  for (const [n, tk] of [...Object.entries(falsos), ['de un cliente', cliente]]) {
    const s = tk === cliente ? 403 : 401;
    for (const r of [await pedir(db, { tk }), await pedir(db, { tk, q: '?id=uno' }), await guardar(db, [{ campo: 'nombre', valor: 'X' }], 'uno', { tk })]) { assert.equal(r.s, s, n); assert.deepEqual(Object.keys(r.d), ['ok', 'error']); }
    for (const ruta of [[], ['tiendas.js']]) { const p = await pagina({ env: entorno(db), params: { ruta }, request: new Request(`${H}/cliente/guia/tiendas/`, { headers: tk ? { 'cf-access-jwt-assertion': tk } : {} }) }); assert.equal(p.status, 403, n); assert.equal(await p.text(), 'Esta página es privada.'); }
  }
  assert.deepEqual(manos(db), []); assert.equal(db.sql.prepare('SELECT COUNT(*) AS n FROM historial').get().n, 0);
  const p = await pagina({ env: entorno(db), params: {}, request: new Request(`${H}/cliente/guia/tiendas/`, { headers: { 'cf-access-jwt-assertion': MARA } }) }); assert.equal(p.status, 200); assert.match(p.headers.get('cache-control'), /no-store/);
});
test('otro sitio no puede guardar con la sesión de ella', async () => {
  const db = base(), c = [{ campo: 'nombre', valor: 'X' }];
  assert.equal((await guardar(db, c, 'uno', { origin: 'https://otro.com' })).s, 403); assert.equal((await guardar(db, c, 'uno', { tipo: 'text/plain' })).s, 415);
  assert.equal((await pedir(db, { metodo: 'DELETE' })).s, 405); assert.deepEqual(manos(db), []);
});
test('la lista y la ficha', async () => {
  const db = base(), l = (await pedir(db)).d; assert.deepEqual(l.rubros, { flores: ['hombre', 'jeans'], once: ['telas'] });
  assert.deepEqual(l.tiendas[1], { i: 'uno', n: 'Uno', d: 'Nazca 100', g: { flores: [1, 'jeans', 'ficha'], once: [1, 'telas', 'ficha'] }, w: 1, o: 1, m: 0, h: null }); assert.equal(l.tiendas[0].w, 0);
  const f = (await pedir(db, { q: '?id=uno' })).d; assert.equal(f.vale.minimo, 50000); assert.deepEqual(f.vale.direcciones, [{ d: 'Nazca 100', z: 'flores' }, { d: 'Larrea 200', z: 'once' }]);
  assert.equal((await pedir(db, { q: '?id=nada' })).s, 404); assert.equal((await pedir(db, { q: "?id=a'b" })).s, 404);
});
test('guarda, avisa qué decía antes y vuelve atrás', async () => {
  const db = base();
  let f = (await guardar(db, [{ campo: 'minimo', valor: 70000 }, { campo: 'whatsapp', valor: null }, { guia: 'once', campo: 'visible', valor: 0 }, { campo: 'oferta:aa11', valor: { oculta: 1 } }, { campo: 'oferta:mabc123', valor: { texto: '2x1', url: null, vence: '2027-01-10' } }, { campo: 'precio:bb22', valor: { oculta: 1 } }, { campo: 'direcciones', valor: [{ d: 'Nazca 102', z: 'flores' }] }])).d;
  assert.equal(f.vale.minimo, 70000); assert.equal(f.base.minimo, 50000); assert.equal(f.vale.whatsapp ?? null, null); assert.deepEqual(f.guias.map((g) => [g.guia, g.vale.visible]), [['flores', 1], ['once', 0]]);
  assert.equal(f.mano.find((m) => m.campo === 'minimo').base, 50000); assert.deepEqual(f.ofertas.map((o) => [o.id, o.d.texto, o.d.oculta]), [['aa11', '10% de descuento', 1], ['mabc123', '2x1', 0]]); assert.equal(f.precios[0].oculta, 1); assert.equal(f.historial.length, 7);
  const l = (await pedir(db)).d.tiendas[1]; assert.equal(l.d, 'Nazca 102'); assert.equal(l.w, 0); assert.equal(l.g.once[0], 0); assert.equal(l.m, 7); assert.equal(l.h, 7);
  f = (await guardar(db, [{ campo: 'minimo', volver: true }, { campo: 'whatsapp', valor: '+54 9 11 1111-1111' }, { guia: 'once', campo: 'visible', valor: 1 }])).d;
  assert.equal(f.vale.minimo, 50000); assert.equal(f.vale.whatsapp, '+54 9 11 1111-1111'); assert.deepEqual(manos(db).map((m) => m[1]), ['direcciones', 'oferta:aa11', 'oferta:mabc123', 'precio:bb22']); assert.equal(f.historial.length, 10);
  assert.equal((await guardar(db, [{ campo: 'minimo', valor: 50000 }])).d.historial.length, 10); // igual a lo que hay: no anota nada
});
test('la revisión automática cambia lo leído y no lo de ella', async () => {
  const db = base(); await guardar(db, [{ campo: 'minimo', valor: 70000 }]); db.sql.exec("UPDATE tiendas SET minimo = 90000, nombre = 'Uno SA' WHERE id = 'uno'");
  const f = (await pedir(db, { q: '?id=uno' })).d; assert.equal(f.vale.minimo, 70000); assert.equal(f.vale.nombre, 'Uno SA'); assert.equal(f.base.minimo, 90000); assert.equal(f.mano[0].base, 50000);
});
test('no entra nada raro, y si un dato está mal no se guarda ninguno', async () => {
  const db = base(), malos = [['', 'nombre', ''], ['', 'nombre', 'x'.repeat(121)], ['', 'web', 'javascript:alert(1)'], ['', 'web', 'hola'], ['', 'whatsapp', 'abc'], ['', 'minimo', -1], ['', 'minimo', '5'], ['', 'venta', 'x'], ['', 'id', 'x'], ['', 'solo_reventa', 1], ['', '__proto__', 1], ['', 'constructor', 1], ['nacional', 'visible', 0], ['flores', 'minimo', 1], ['flores', 'visible', 2], ['', 'direcciones', [{ d: '', z: 'flores' }]], ['', 'origen_nac', 3], ['', 'oferta:zz99', { oculta: 1 }], ['', 'oferta:aa11', { texto: 'x', vence: '2027-02-40' }], ['', 'oferta:aa11', { texto: 'x', url: 'data:text/html,x' }], ['', 'precio:nada', { oculta: 1 }], ['', 'precio:bb22', { ars: 1 }]];
  for (const [guia, campo, valor] of malos) { const r = await guardar(db, [{ campo: 'pagos', valor: 'Efectivo' }, { guia, campo, valor }]); assert.equal(r.s, 400, `${campo} ${JSON.stringify(valor)}`); }
  assert.equal((await pedir(db, { cuerpo: 'hola' })).s, 400); assert.equal((await pedir(db, { cuerpo: `"${'x'.repeat(31000)}"` })).s, 413); assert.equal((await guardar(db, [{ campo: 'nombre', valor: 'X' }], 'nada')).s, 404);
  assert.deepEqual(manos(db), []);
  await guardar(db, [{ campo: 'descripcion', valor: "Robert'); DROP TABLE tiendas;--<b>\u202e" }]); assert.equal(manos(db)[0][2], "Robert'); DROP TABLE tiendas;--<b>"); assert.equal((await pedir(db)).d.tiendas.length, 2);
});
test('sin base o con la base caída, avisa y no muestra detalles', async () => {
  assert.equal((await pedir(undefined)).s, 503); const e = console.error; console.error = () => {};
  assert.deepEqual((await pedir({ prepare() { throw new Error('caída'); } })).d, { ok: false, error: 'interno' }); console.error = e;
});

// ---------- pedidos de "Sumá tu tienda" ----------
const { onRequest: pedidos } = await import('../functions/api/cliente/pedidos.js');
const { cuit, guardarPedido, revisarPedido } = await import('../functions/_lib/pedidos.js');
const { armarBase } = { armarBase: (archivo) => { const sql = new DatabaseSync(':memory:'); sql.exec(readFileSync(new URL(archivo, import.meta.url), 'utf8')); const a = (q, x = []) => ({ bind: (...y) => a(q, y), first: async () => sql.prepare(q).get(...x) ?? null, all: async () => ({ results: sql.prepare(q).all(...x) }), run: async () => sql.prepare(q).run(...x) }); return { sql, prepare: (q) => a(q), batch: async (l) => { for (const s of l) await s.run(); } }; } };
const PEDIDO = { guias: ['flores'], tienda: { nombre: 'Tres', web: 'tres.com.ar', whatsapp: '+54 9 11 3333-3333', rubro: 'jeans', direcciones: [{ d: 'Cuenca 300', z: 'flores' }] }, privado: { cuit: '20-00000000-1', razon_social: 'Tres SRL', contacto: 'Ana', mail: 'ana@tres.com.ar' } };
const con = (t, p, cuerpo, { tk = MARA, origin = H } = {}) => pedidos({ env: { ...entorno(t), DB_PEDIDOS: p }, request: new Request(`${H}/api/cliente/pedidos`, { method: cuerpo ? 'POST' : 'GET', body: cuerpo && JSON.stringify(cuerpo), headers: { ...(tk ? { 'cf-access-jwt-assertion': tk } : {}), ...(cuerpo ? { origin, 'content-type': 'application/json' } : {}) } }) }).then(async (r) => ({ s: r.status, d: await r.json() }));

test('CUIT y datos del pedido', () => {
  assert.equal(cuit('20-00000000-1'), '20000000001'); assert.equal(cuit('30-00000000-7'), '30000000007'); for (const m of ['20-00000000-2', '123', '', null, '99-11111111-2']) assert.equal(cuit(m), undefined);
  const r = revisarPedido(PEDIDO); assert.equal(r.tienda.web, 'https://tres.com.ar/'); assert.doesNotMatch(JSON.stringify(r.tienda), /cuit|2000000|SRL|Ana|ana@/);
  for (const [k, e] of [[{ guias: ['otra'] }, 'guias'], [{ tienda: { nombre: 'X' } }, 'web'], [{ tienda: { web: 'x.com' } }, 'nombre'], [{ privado: { cuit: '1' } }, 'cuit'], [{ privado: { ...PEDIDO.privado, mail: 'x' } }, 'mail'], [{ privado: { ...PEDIDO.privado, contacto: '' } }, 'contacto'], [{ privado: { ...PEDIDO.privado, mail: '' } }, 'mail_o_telefono'], [{ privado: {} }, 'cuit']]) assert.equal(revisarPedido({ ...PEDIDO, ...k }).error, e);
});
test('los pedidos: cerrados, se aprueban una vez y el CUIT no pasa a las tiendas', async () => {
  const t = base(), p = armarBase('./pedidos-schema.sql'); await guardarPedido(p, revisarPedido(PEDIDO));
  assert.equal((await con(t, p, null, { tk: null })).s, 401); assert.equal((await con(t, p, { id: 1, hacer: 'aprobar' }, { tk: await token('cliente@ejemplo.com') })).s, 403); assert.equal((await con(t, p, { id: 1, hacer: 'aprobar' }, { origin: 'https://otro.com' })).s, 403);
  assert.equal((await con(t, p)).d.pedidos[0].privado.cuit, '20000000001');
  assert.equal((await con(t, p, { id: 1, hacer: 'aprobar' })).d.error, 'rubro');
  assert.equal((await con(t, p, { id: 1, hacer: 'aprobar', rubros: { flores: 'jeans' } })).d.pedidos[0].tienda_id, 'tres'); assert.equal((await con(t, p, { id: 1, hacer: 'aprobar', rubros: { flores: 'jeans' } })).s, 409);
  const f = (await pedir(t, { q: '?id=tres' })).d; assert.equal(f.vale.web, 'https://tres.com.ar/'); assert.equal(f.guias[0].vale.rubro, 'jeans'); assert.equal(f.vale.direcciones[0].d, 'Cuenca 300');
  const todo = t.sql.prepare("SELECT name FROM sqlite_schema WHERE type = 'table'").all().map(({ name }) => JSON.stringify(t.sql.prepare(`SELECT * FROM ${name}`).all())).join(''); assert.match(todo, /tres\.com\.ar/); assert.doesNotMatch(todo, /20000000001|Tres SRL|ana@/);
  assert.deepEqual((await con(t, p)).d.empresas, { tres: { cuit: '20000000001', razon_social: 'Tres SRL', contacto: 'Ana', mail: 'ana@tres.com.ar', telefono: null, acepto: null } }); // sigue unida a la tienda después de aprobarla
  const b = (await con(t, p, { id: 1, hacer: 'borrar_privado' })).d; assert.equal(b.pedidos[0].privado, null); assert.deepEqual(b.empresas, {});
});
test('el CUIT del aviso: lo carga solo Mara y se revisa', async () => {
  const t = base(), p = armarBase('./pedidos-schema.sql'), a = (cuit, o) => con(t, p, { hacer: 'aviso', cuit }, o);
  assert.equal((await con(t, p)).d.aviso, '');
  assert.equal((await a('20-00000000-1', { tk: null })).s, 401); assert.equal((await a('20-00000000-1', { tk: await token('cliente@ejemplo.com') })).s, 403); assert.equal((await a('20-00000000-1', { origin: 'https://otro.com' })).s, 403);
  assert.equal((await a('20-00000000-2')).d.error, 'cuit'); assert.equal((await a(20000000001)).s, 404); assert.equal((await con(t, p)).d.aviso, '');
  assert.equal((await a(' 20-00000000-1 ')).d.aviso, '20000000001'); assert.equal((await a('abc')).s, 400); assert.equal((await con(t, p)).d.aviso, '20000000001'); assert.equal((await a('')).d.aviso, '');
});
test('un pedido de una tienda que ya está no la duplica', async () => {
  const t = base(), p = armarBase('./pedidos-schema.sql'); await guardarPedido(p, revisarPedido({ ...PEDIDO, guias: ['nacional'], tienda: { nombre: 'Uno Jeans', web: 'http://www.uno.com.ar/inicio', minimo: 1, envios: 'A todo el país' } })); await guardar(t, [{ campo: 'nombre', valor: 'Uno (de Mara)' }]);
  assert.deepEqual((await con(t, p)).d.pedidos[0].parecidas, [{ id: 'uno', nombre: 'Uno (de Mara)', por: 'web' }]);
  const no = await con(t, p, { id: 1, hacer: 'aprobar', rubros: { nacional: 'jeans' } }); assert.equal(no.s, 409); assert.equal(no.d.error, 'ya_esta');
  await con(t, p, { id: 1, hacer: 'aprobar', rubros: { nacional: 'jeans' }, con: 'uno' });
  const f = (await pedir(t, { q: '?id=uno' })).d; assert.equal(t.sql.prepare('SELECT COUNT(*) AS n FROM tiendas').get().n, 2); assert.equal(f.vale.nombre, 'Uno (de Mara)'); assert.equal(f.vale.minimo, 50000); assert.equal(f.vale.envios, 'A todo el país'); assert.equal(f.guias.length, 3);
  await guardarPedido(p, revisarPedido(PEDIDO)); assert.equal((await con(t, p, { id: 2, hacer: 'rechazar', motivo: 'No vende ropa' })).d.pedidos.find((x) => x.id === 2).estado, 'rechazado'); assert.equal((await con(t, p, { id: 2, hacer: 'reabrir' })).d.pedidos[0].estado, 'nuevo');
});
test('lo que promete el formulario: origen al filtro, aceptación guardada y borrado de los datos privados', async () => {
  const t = base(), p = armarBase('./pedidos-schema.sql'), x = revisarPedido(PEDIDO); Object.assign(x.tienda, { origen_nac: 2, origen_imp: 0, origen_url: 'https://tres.com.ar/nosotros' }); Object.assign(x.privado, { nota: 'Hola', acepto: '2026-12-31' });
  await guardarPedido(p, x); const r = (await con(t, p, { id: 1, hacer: 'aprobar', rubros: { flores: 'jeans' } })).d; assert.equal(r.empresas.tres.acepto, '2026-12-31'); assert.equal(r.pedidos[0].privado.nota, 'Hola');
  const f = (await pedir(t, { q: '?id=tres' })).d; assert.deepEqual([f.vale.origen_nac, f.vale.origen_imp, f.citas[0].url], [2, 0, 'https://tres.com.ar/nosotros']);
  assert.equal((await con(t, p, { tienda: 'tres', hacer: 'borrar_empresa' }, { tk: null })).s, 401); assert.equal((await con(t, p)).d.empresas.tres.razon_social, 'Tres SRL');
  const b = (await con(t, p, { tienda: 'tres', hacer: 'borrar_empresa' })).d; assert.deepEqual(b.empresas, {}); assert.equal(b.pedidos[0].privado, null); assert.equal((await pedir(t, { q: '?id=tres' })).s, 200);
  for (const nombre of ['Cuatro', 'Cinco']) await guardarPedido(p, revisarPedido({ ...PEDIDO, tienda: { nombre, web: `${nombre}.com.ar` } })); await con(t, p, { id: 2, hacer: 'rechazar' }); await con(t, p, { id: 3, hacer: 'rechazar' }); p.sql.exec("UPDATE pedidos SET resuelto = '2026-01-01T00:00:00Z' WHERE id = 2");
  const l = (await con(t, p)).d.pedidos; assert.equal(l.find((y) => y.id === 2).privado, null); assert.equal(l.find((y) => y.id === 3).privado.cuit, '20000000001');
});
