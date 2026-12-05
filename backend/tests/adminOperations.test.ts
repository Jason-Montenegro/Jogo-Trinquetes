import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { type Server } from "node:http";
import express from "express";
import cookieParser from "cookie-parser";
import postgres from "postgres";
import { type Order } from "../models/Order.ts";
import { type AdminProductView, type Page } from "../models/Product.ts";
import {
  todayInCostaRica,
  type StockHistory,
  type StockUpdateRecord,
} from "../models/StockUpdate.ts";
import type {
  AdminCategoryView,
  PublicCategoryView,
} from "../models/Category.ts";

// Requires a PostgreSQL test connection with permission to create a schema.
// Only the temporary schema created here is populated, truncated and removed.
const testUrl = process.env.TEST_DATABASE_URL;
if (!testUrl)
  throw new Error("Set TEST_DATABASE_URL to a PostgreSQL test database");
const schema = "sprint2_test_" + randomUUID().replaceAll("-", "");
let adminSql: ReturnType<typeof postgres>;
let sql: ReturnType<typeof postgres>;
let db: typeof import("../db/index.ts").db;
let listener: Server;
let baseUrl: string;
let adminCookie: string;
let clientCookie: string;

before(async () => {
  adminSql = postgres(testUrl, { max: 1, onnotice: () => {} });
  await adminSql.unsafe(`CREATE SCHEMA "${schema}"`);
  const scopedUrl = new URL(testUrl);
  scopedUrl.searchParams.set("search_path", schema);
  scopedUrl.searchParams.set("max", "1");
  process.env.DATABASE_URL = scopedUrl.toString();
  process.env.JWT_SECRET = randomUUID();
  sql = postgres(scopedUrl.toString(), { max: 1, onnotice: () => {} });
  await sql.unsafe(`SET search_path TO "${schema}"`);

  const journal = JSON.parse(
    await readFile(
      new URL("../drizzle/meta/_journal.json", import.meta.url),
      "utf8",
    ),
  ) as {
    entries: { tag: string }[];
  };
  for (const entry of journal.entries) {
    const migration = await readFile(
      new URL(`../drizzle/${entry.tag}.sql`, import.meta.url),
      "utf8",
    );
    // Original migrations qualify references with public. Isolate those too.
    await sql.unsafe(migration.replaceAll('"public".', `"${schema}".`));
  }
  ({ db } = await import("../db/index.ts"));
  await db.$client.unsafe(`SET search_path TO "${schema}"`);
  const { default: AdminRouter } = await import("../routes/admin.route.ts");
  const { default: CheckoutRouter } =
    await import("../routes/checkout.route.ts");
  const { default: OrdersRouter } = await import("../routes/orders.route.ts");
  const { default: ProductsRouter } =
    await import("../routes/products.route.ts");
  const { default: AuthRouter } = await import("../routes/auth.route.ts");
  const { errorHandler, notFoundHandler } =
    await import("../errors/handleError.ts");
  const { default: SessionToken } = await import("../models/SessionToken.ts");
  adminCookie = "session=" + SessionToken.create("testadmin");
  clientCookie = "session=" + SessionToken.create("testclient");
  const app = express();
  app.use(cookieParser());
  app.use("/api/v1/admin", AdminRouter);
  app.use("/api/v1/checkout", CheckoutRouter);
  app.use("/api/v1/orders", OrdersRouter);
  app.use("/api/v1/products", ProductsRouter);
  app.use("/api/v1/auth", AuthRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);
  listener = await new Promise<Server>((resolve) => {
    const server = app.listen(0, "127.0.0.1", () => resolve(server));
  });
  const address = listener.address();
  assert.ok(address && typeof address !== "string");
  baseUrl = `http://127.0.0.1:${address.port}/api/v1`;
});

after(async () => {
  if (listener)
    await new Promise<void>((resolve, reject) =>
      listener.close((error) => (error ? reject(error) : resolve())),
    );
  if (db) await db.$client.end();
  if (sql) await sql.end();
  if (adminSql) {
    await adminSql.unsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await adminSql.end();
  }
});

beforeEach(async () => {
  await sql.unsafe(
    `TRUNCATE usuario, categoria_cliente, categoria, provincia, producto, producto_estado_inventario, promocion, producto_eliminado, actualizacion_stock, auditoria RESTART IDENTITY CASCADE`,
  );
  await sql`INSERT INTO usuario VALUES ('testadmin', 'admin@example.invalid', 'unused'), ('testclient', 'client@example.invalid', 'unused')`;
  await sql`INSERT INTO administrador VALUES ('testadmin')`;
  await sql`INSERT INTO categoria_cliente VALUES ('regular'), ('frecuente')`;
  await sql`INSERT INTO cliente VALUES ('testclient', 'TEST-ID', 'Test Client', NULL, 'regular')`;
  await sql`INSERT INTO provincia VALUES ('San José')`;
  await sql`INSERT INTO canton VALUES ('Central', 'San José')`;
  await sql`INSERT INTO distrito VALUES ('Central', 'Carmen')`;
  await sql`INSERT INTO categoria (nombre_categoria, abreviatura) VALUES ('Games', 'GAM'), ('Other', 'OTH'), ('Empty', 'EMP'), ('Rollback', 'RBK')`;
  for (const [code, category, active] of [
    ["ORDERED-001", "Games", true],
    ["GAM-001", "Games", true],
    ["GAM-002", "Games", false],
    ["OTH-001", "Other", true],
    ["DELETE-001", "Games", true],
    ["ROLL-001", "Rollback", true],
  ] as const) {
    // one transaction: every product needs its category when it commits
    await sql.begin(async (tx) => {
      await tx`INSERT INTO producto (codigo_interno, codigo_externo, nombre, descripcion, costo_importacion, costo_item, margen_ganancia, cantidad_disponible, umbral_stock, permite_contra_pedido, activo)
        VALUES (${code}, 'EXT-1', ${code}, 'Test product', 10.25, 20.50, 30.75, 4, 1, true, ${active})`;
      await tx`INSERT INTO clasifica VALUES (${code}, ${category})`;
    });
  }
  await sql`INSERT INTO imagen_producto VALUES ('DELETE-001', '/uploads/products/history-test.png', 'Historical image', true)`;
  await sql`INSERT INTO carrito VALUES ('testclient')`;
  await sql`INSERT INTO detalle_carrito VALUES ('testclient', 'DELETE-001', 1)`;
  for (const [guide, date, status, payment] of [
    ["ORDER-A", "2026-11-03", "Pendiente", "SINPE"],
    ["ORDER-B", "2026-11-03", "Entregado", "Tarjeta"],
    ["ORDER-C", "2026-11-02", "Cancelado", "Efectivo"],
  ]) {
    // lines are only added while the order is open, so it reaches its state afterwards
    await sql`INSERT INTO pedido (numero_guia, nombre_usuario, fecha_solicitud, estado, metodo_pago, nombre_canton, nombre_distrito, senias)
      VALUES (${guide!}, 'testclient', ${date!}, 'Pendiente', ${payment!}, 'Central', 'Carmen', 'Test address')`;
    await sql`INSERT INTO detalle_pedido (numero_guia, codigo_interno, cantidad, precio_unitario, contra_pedido, costo_unitario, nombre_producto, nombre_categoria)
      VALUES (${guide!}, 'ORDERED-001', 2, 31.25, false, 22.60, 'ORDERED-001', 'Games')`;
    await sql`UPDATE pedido SET estado = ${status!} WHERE numero_guia = ${guide!}`;
  }
  const { initializeGenerators } =
    await import("../models/ProductCodeGenerator.ts");
  await initializeGenerators();
});

async function request<T = { error: { code: string } }>(
  path: string,
  method = "GET",
  cookie = adminCookie,
  body?: unknown,
) {
  const headers: Record<string, string> = {};
  if (cookie) headers.cookie = cookie;
  if (body !== undefined) headers["content-type"] = "application/json";
  const response = await fetch(baseUrl + path, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  return { status: response.status, body: (await response.json()) as T };
}

test("new endpoints require a session and an administrator", async () => {
  for (const [path, method] of [
    ["/orders", "GET"],
    ["/admin/products/DELETE-001/permanent", "DELETE"],
    ["/admin/categories/Games/deactivate", "PATCH"],
    ["/admin/products/GAM-001/stock", "GET"],
    ["/admin/products/GAM-001/stock", "POST"],
  ]) {
    const anonymous = await request(path!, method!, "");
    assert.equal(anonymous.status, 401);
    assert.equal(anonymous.body.error.code, "NOT_AUTHENTICATED");
    const client = await request(path!, method!, clientCookie);
    assert.equal(client.status, 403);
    assert.equal(client.body.error.code, "NOT_ADMIN");
  }
  assert.equal(
    (await sql`SELECT count(*)::int AS total FROM producto_eliminado`)[0]!
      .total,
    0,
  );
});

test("all orders are paginated with stable order and existing item mappings", async () => {
  const first = await request<Page<Order>>("/orders?pageSize=1");
  assert.equal(first.status, 200);
  assert.equal(first.body.total, 3);
  assert.equal(first.body.totalPages, 3);
  assert.equal(first.body.items.length, 1);
  const order = first.body.items[0];
  assert.ok(order);
  const item = order.items?.[0];
  assert.ok(item);
  assert.equal(order.trackingNumber, "ORDER-A");
  assert.equal(order.status, "pending");
  assert.equal(order.paymentMethod, "sinpe");
  assert.equal(item.unitPrice, 31.25);
  assert.equal(item.quantity, 2);
  const second = await request<Page<Order>>("/orders?page=2&pageSize=1");
  assert.deepEqual(
    second.body.items.map((order) => order.trackingNumber),
    ["ORDER-B"],
  );
  assert.deepEqual(
    (await request<Page<Order>>("/orders?page=9")).body.items,
    [],
  );
  assert.equal((await request<Page<Order>>("/orders")).body.pageSize, 12);
});

test("order pagination rejects invalid query values", async () => {
  for (const query of [
    "page=0",
    "page=-1",
    "page=1.5",
    "page=abc",
    "page=",
    "page=1&page=2",
    "pageSize=101",
    "pageSize=0",
    "pageSize=x",
    "page=9007199254740991&pageSize=100",
  ]) {
    const result = await request("/orders?" + query);
    assert.equal(result.status, 400, query);
    assert.equal(result.body.error.code, "VALIDATION_FAILED");
  }
});

test("an empty order list returns a complete empty page", async () => {
  // lines of closed orders cannot be deleted one by one, and the order log keeps them
  await sql`TRUNCATE detalle_pedido, pedido CASCADE`;
  assert.deepEqual((await request<Page<Order>>("/orders")).body, {
    items: [],
    total: 0,
    page: 1,
    pageSize: 12,
    totalPages: 0,
  });
});

test("the three existing order endpoints retain their responses", async () => {
  const client = await request<Order[]>("/orders/all/client/testclient");
  assert.equal(client.status, 200);
  assert.equal(client.body.length, 3);
  const product = await request<Order[]>("/orders/all/ORDERED-001");
  assert.equal(product.status, 200);
  assert.equal(product.body.length, 3);
  const detail = await request<Order>("/orders/ORDER-B");
  assert.equal(detail.status, 200);
  assert.equal(detail.body.trackingNumber, "ORDER-B");
  assert.equal(detail.body.status, "delivered");
  assert.equal((await request("/orders/MISSING")).status, 404);
});

test("permanent deletion archives the snapshot and removes live relations", async () => {
  const result = await request(
    "/admin/products/DELETE-001/permanent",
    "DELETE",
  );
  assert.equal(result.status, 200);
  const [history] =
    await sql`SELECT * FROM producto_eliminado WHERE codigo_interno = 'DELETE-001'`;
  assert.ok(history);
  assert.equal(history.eliminado_por, "testadmin");
  assert.equal(Number(history.costo_item), 20.5);
  assert.equal(Number(history.margen_ganancia), 30.75);
  assert.ok(history.fecha_eliminacion);
  assert.deepEqual(history.categorias, ["Games"]);
  assert.deepEqual(history.imagenes, [
    {
      url: "/uploads/products/history-test.png",
      altText: "Historical image",
      isPrimary: true,
    },
  ]);
  for (const table of [
    "producto",
    "clasifica",
    "imagen_producto",
    "detalle_carrito",
  ]) {
    assert.equal(
      (
        await sql.unsafe(
          `SELECT count(*)::int AS total FROM ${table} WHERE codigo_interno = 'DELETE-001'`,
        )
      )[0]!.total,
      0,
    );
  }
  assert.equal(
    (await request("/admin/products/DELETE-001/permanent", "DELETE")).status,
    404,
  );
  assert.equal(
    (await sql`SELECT count(*)::int AS total FROM producto_eliminado`)[0]!
      .total,
    1,
  );
});

test("permanent deletion keeps the orders and empties the carts", async () => {
  await sql`INSERT INTO detalle_carrito VALUES ('testclient', 'ORDERED-001', 3)`;
  const result = await request(
    "/admin/products/ORDERED-001/permanent",
    "DELETE",
  );
  assert.equal(result.status, 200);
  const [archive] =
    await sql`SELECT id FROM producto_eliminado WHERE codigo_interno = 'ORDERED-001'`;
  assert.ok(archive);
  // the lines keep what they were sold as, and point to the archive
  const lines =
    await sql`SELECT numero_guia, codigo_interno, id_producto_eliminado, cantidad, precio_unitario, costo_unitario, nombre_producto, nombre_categoria FROM detalle_pedido ORDER BY numero_guia`;
  assert.deepEqual(
    lines.map((line) => [
      line.numero_guia,
      line.codigo_interno,
      line.id_producto_eliminado,
      line.cantidad,
      Number(line.precio_unitario),
      Number(line.costo_unitario),
      line.nombre_producto,
      line.nombre_categoria,
    ]),
    ["ORDER-A", "ORDER-B", "ORDER-C"].map((guide) => [
      guide,
      null,
      archive.id,
      2,
      31.25,
      22.6,
      "ORDERED-001",
      "Games",
    ]),
  );
  assert.equal(
    (
      await sql`SELECT count(*)::int AS total FROM detalle_carrito WHERE codigo_interno = 'ORDERED-001'`
    )[0]!.total,
    0,
  );

  // a new product with the same code does not take over the old orders
  await sql.begin(async (tx) => {
    await tx`INSERT INTO producto (codigo_interno, nombre, descripcion, costo_item, margen_ganancia)
      VALUES ('ORDERED-001', 'Reused code', 'New product', 1, 1)`;
    await tx`INSERT INTO clasifica VALUES ('ORDERED-001', 'Games')`;
  });
  const view = await request<{
    items: { internalCode: string; name: string; productDeleted: boolean }[];
  }>("/orders/view/ORDER-A");
  assert.equal(view.status, 200);
  assert.deepEqual(
    view.body.items.map((item) => [
      item.internalCode,
      item.name,
      item.productDeleted,
    ]),
    [["ORDERED-001", "ORDERED-001", true]],
  );
  const detail = await request<Order>("/orders/ORDER-A");
  assert.equal(detail.status, 200);
  assert.equal(detail.body.items?.[0]?.productInternalCode, "ORDERED-001");
  assert.equal(detail.body.items?.[0]?.productDeleted, true);
  const ofNewProduct = await request<Order[]>("/orders/all/ORDERED-001");
  assert.equal(ofNewProduct.body.length, 0);
});

test("order lines only change product when it is renamed or deleted", async () => {
  const rejectsLink = (query: Promise<unknown>) =>
    assert.rejects(
      query,
      (error: { constraint_name?: string }) =>
        error.constraint_name === "rvw_detalle_pedido_producto_eliminado",
    );
  await rejectsLink(
    sql`UPDATE detalle_pedido SET codigo_interno = 'GAM-001' WHERE numero_guia = 'ORDER-A'`,
  );
  await rejectsLink(
    sql`UPDATE detalle_pedido SET codigo_interno = NULL, id_producto_eliminado = NULL WHERE numero_guia = 'ORDER-A'`,
  );
  // the archive of another product is rejected
  await request("/admin/products/DELETE-001/permanent", "DELETE");
  const [other] = await sql`SELECT id FROM producto_eliminado`;
  await rejectsLink(
    sql`UPDATE detalle_pedido SET id_producto_eliminado = ${other!.id} WHERE numero_guia = 'ORDER-A'`,
  );
  // other columns are not guarded, and renaming the product carries the lines along
  await sql`UPDATE detalle_pedido SET cantidad = 5 WHERE numero_guia = 'ORDER-A'`;
  await sql`UPDATE producto SET codigo_interno = 'ORDERED-002' WHERE codigo_interno = 'ORDERED-001'`;
  assert.deepEqual(
    (await sql`SELECT DISTINCT codigo_interno FROM detalle_pedido`).map(
      (line) => line.codigo_interno,
    ),
    ["ORDERED-002"],
  );
});

test("checkout stores the price, cost, name and family the product had", async () => {
  const placed = await request<{ trackingNumber: string }>(
    "/checkout/orders",
    "POST",
    clientCookie,
    { canton: "Central", district: "Carmen", details: "Test address" },
  );
  assert.equal(placed.status, 201);
  const guide = placed.body.trackingNumber;

  // 20.50 + 10.25 % importation = 22.60 cost; + 30.75 % margin + 13 % IVA = 33.39
  const sold = [33.39, 22.6, "DELETE-001", "Games"];
  const stored = async () =>
    (
      await sql`SELECT precio_unitario, costo_unitario, nombre_producto, nombre_categoria FROM detalle_pedido WHERE numero_guia = ${guide}`
    ).map((line) => [
      Number(line.precio_unitario),
      Number(line.costo_unitario),
      line.nombre_producto,
      line.nombre_categoria,
    ]);
  assert.deepEqual(await stored(), [sold]);

  // once the order is in process, later changes to the product leave the sale as it was
  await sql`UPDATE pedido SET estado = 'En proceso' WHERE numero_guia = ${guide}`;
  await sql`UPDATE producto SET nombre = 'Renamed', costo_item = 99, margen_ganancia = 50 WHERE codigo_interno = 'DELETE-001'`;
  await sql`UPDATE clasifica SET nombre_categoria = 'Other' WHERE codigo_interno = 'DELETE-001'`;
  assert.deepEqual(await stored(), [sold]);

  const order = await request<{
    items: { name: string; unitPrice: number }[];
  }>(`/checkout/orders/${guide}`, "GET", clientCookie);
  assert.equal(order.status, 200);
  assert.deepEqual(
    order.body.items.map((item) => [item.name, item.unitPrice]),
    [["DELETE-001", 33.39]],
  );
  const view = await request<{ items: { name: string; unitPrice: number }[] }>(
    `/orders/view/${guide}`,
  );
  assert.deepEqual(
    view.body.items.map((item) => [item.name, item.unitPrice]),
    [["DELETE-001", 33.39]],
  );
});

test("order lines can change while the order is pending", async () => {
  await sql`UPDATE detalle_pedido SET precio_unitario = 30, costo_unitario = 20, nombre_producto = 'Edited', nombre_categoria = 'Other', cantidad = 3 WHERE numero_guia = 'ORDER-A'`;
  const [line] =
    await sql`SELECT precio_unitario, costo_unitario, nombre_producto, nombre_categoria, cantidad FROM detalle_pedido WHERE numero_guia = 'ORDER-A'`;
  assert.deepEqual(
    [
      Number(line!.precio_unitario),
      Number(line!.costo_unitario),
      line!.nombre_producto,
      line!.nombre_categoria,
      line!.cantidad,
    ],
    [30, 20, "Edited", "Other", 3],
  );
  await sql`DELETE FROM detalle_pedido WHERE numero_guia = 'ORDER-A'`;
});

test("order lines in progress keep their sale values but can be added and removed", async () => {
  await sql`UPDATE pedido SET estado = 'En proceso' WHERE numero_guia = 'ORDER-A'`;
  for (const change of [
    sql`UPDATE detalle_pedido SET precio_unitario = 1 WHERE numero_guia = 'ORDER-A'`,
    sql`UPDATE detalle_pedido SET costo_unitario = 1 WHERE numero_guia = 'ORDER-A'`,
    sql`UPDATE detalle_pedido SET nombre_producto = 'Other name' WHERE numero_guia = 'ORDER-A'`,
    sql`UPDATE detalle_pedido SET nombre_categoria = NULL WHERE numero_guia = 'ORDER-A'`,
  ])
    await assert.rejects(
      change,
      (error: { constraint_name?: string }) =>
        error.constraint_name === "rvw_detalle_pedido_venta",
    );
  // the rest of the line can still change, and lines can come and go
  await sql`UPDATE detalle_pedido SET precio_unitario = precio_unitario, cantidad = 3, contra_pedido = true WHERE numero_guia = 'ORDER-A'`;
  const [line] =
    await sql`SELECT cantidad, contra_pedido, precio_unitario FROM detalle_pedido WHERE numero_guia = 'ORDER-A'`;
  assert.deepEqual(
    [line!.cantidad, line!.contra_pedido, Number(line!.precio_unitario)],
    [3, true, 31.25],
  );
  await sql`INSERT INTO detalle_pedido (numero_guia, codigo_interno, cantidad, precio_unitario, costo_unitario, nombre_producto)
    VALUES ('ORDER-A', 'GAM-001', 1, 33.39, 22.60, 'GAM-001')`;
  await sql`DELETE FROM detalle_pedido WHERE numero_guia = 'ORDER-A' AND codigo_interno = 'GAM-001'`;
});

test("order lines of shipped, delivered or cancelled orders never change", async () => {
  // ORDER-A is shipped here, ORDER-B is delivered and ORDER-C cancelled
  await sql`UPDATE pedido SET estado = 'Enviado' WHERE numero_guia = 'ORDER-A'`;
  for (const guide of ["ORDER-A", "ORDER-B", "ORDER-C"]) {
    for (const change of [
      sql`UPDATE detalle_pedido SET cantidad = 3 WHERE numero_guia = ${guide}`,
      sql`UPDATE detalle_pedido SET contra_pedido = true WHERE numero_guia = ${guide}`,
      sql`UPDATE detalle_pedido SET precio_unitario = 1 WHERE numero_guia = ${guide}`,
      sql`UPDATE detalle_pedido SET nombre_producto = 'Other name' WHERE numero_guia = ${guide}`,
      sql`UPDATE detalle_pedido SET numero_guia = 'ORDER-Z' WHERE numero_guia = ${guide}`,
      sql`DELETE FROM detalle_pedido WHERE numero_guia = ${guide}`,
      sql`INSERT INTO detalle_pedido (numero_guia, codigo_interno, cantidad, precio_unitario, costo_unitario, nombre_producto)
        VALUES (${guide}, 'GAM-001', 1, 33.39, 22.60, 'GAM-001')`,
    ])
      await assert.rejects(
        change,
        (error: { constraint_name?: string }) =>
          error.constraint_name === "rvw_detalle_pedido_cerrado",
      );
  }

  // renaming and permanently deleting the product still move the link
  await sql`UPDATE producto SET codigo_interno = 'ORDERED-002' WHERE codigo_interno = 'ORDERED-001'`;
  const deleted = await request(
    "/admin/products/ORDERED-002/permanent",
    "DELETE",
  );
  assert.equal(deleted.status, 200);
  const lines =
    await sql`SELECT codigo_interno, id_producto_eliminado, cantidad, precio_unitario, nombre_producto FROM detalle_pedido`;
  assert.equal(lines.length, 3);
  for (const line of lines) {
    assert.equal(line.codigo_interno, null);
    assert.ok(line.id_producto_eliminado);
    assert.deepEqual(
      [line.cantidad, Number(line.precio_unitario), line.nombre_producto],
      [2, 31.25, "ORDERED-001"],
    );
  }
});

type AdminOrderView = {
  status: string;
  balanceAdjustment: number;
  customerCredit: number;
  items: { id: number; internalCode: string; quantity: number }[];
};

type OrderLineValues = [string, number, number, number, string, string | null];
const linesOf = async (guide: string): Promise<OrderLineValues[]> =>
  (
    await sql`SELECT codigo_interno, cantidad, precio_unitario, costo_unitario, nombre_producto, nombre_categoria
      FROM detalle_pedido WHERE numero_guia = ${guide} ORDER BY id`
  ).map((line) => [
    line.codigo_interno,
    line.cantidad,
    Number(line.precio_unitario),
    Number(line.costo_unitario),
    line.nombre_producto,
    line.nombre_categoria,
  ]);
const movementsOf = async () =>
  (
    await sql`SELECT numero_guia, motivo, monto, saldo, registrado_por FROM movimiento_credito ORDER BY id`
  ).map((movement) => [
    movement.numero_guia,
    movement.motivo,
    Number(movement.monto),
    Number(movement.saldo),
    movement.registrado_por,
  ]);

test("the database prices a line exactly as checkout does", async () => {
  const { calculateProductPrice } = await import("../models/Product.ts");
  const { applyDiscount } = await import("../models/ClientDiscount.ts");
  // a fixed pseudo-random sample, with the halves of a cent where rounding differs
  let seed = 11;
  const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const amount = (max: number) =>
    (Math.floor(next() * max * 100) / 100).toFixed(2);
  const cases = Array.from({ length: 3000 }, (_, index) => ({
    index,
    item:
      index % 3
        ? amount(index % 2 ? 60 : 5000)
        : (Math.floor(next() * 400) / 4).toFixed(2),
    importation: index % 5 ? amount(100) : null,
    margin: index % 2 ? String(Math.floor(next() * 90)) : amount(999),
    discount: ["0", "5", amount(100)][index % 3]!,
  }));
  const priced = await sql`
    SELECT venta.* FROM jsonb_to_recordset(${JSON.stringify(cases)}::text::jsonb)
      AS t(index int, item numeric, importation numeric, margin numeric, discount numeric)
    CROSS JOIN LATERAL rvw_precio_venta(t.item, t.importation, t.margin, t.discount) AS venta
    ORDER BY t.index`;
  const differences = cases.filter((sample, index) => {
    const pricing = calculateProductPrice(
      Number(sample.item),
      Number(sample.importation ?? 0),
      Number(sample.margin),
    );
    const sale = applyDiscount(pricing.price, Number(sample.discount));
    const row = priced[index]!;
    return (
      Number(row.precio_unitario) !== sale.price ||
      Number(row.descuento_unitario) !== sale.discount ||
      Number(row.costo_unitario) !== pricing.totalCost
    );
  });
  assert.deepEqual(differences, []);
});

test("a pending order follows its products and the difference moves the client's credit", async () => {
  // ORDER-D is in process and keeps what it was sold with, like the delivered ORDER-B
  await sql`INSERT INTO pedido (numero_guia, nombre_usuario, fecha_solicitud, estado, metodo_pago, nombre_canton, nombre_distrito, senias)
    VALUES ('ORDER-D', 'testclient', '2026-11-04', 'En proceso', 'SINPE', 'Central', 'Carmen', 'Test address')`;
  await sql`INSERT INTO detalle_pedido (numero_guia, codigo_interno, cantidad, precio_unitario, contra_pedido, costo_unitario, nombre_producto, nombre_categoria)
    VALUES ('ORDER-D', 'ORDERED-001', 2, 31.25, false, 22.60, 'ORDERED-001', 'Games')`;
  const sold: OrderLineValues = [
    "ORDERED-001",
    2,
    31.25,
    22.6,
    "ORDERED-001",
    "Games",
  ];

  // edited in two statements, repriced once with the final values when it commits:
  // 30 + 10.25 % importation = 33.08 cost; + 50 % margin + 13 % IVA = 56.07
  await sql.begin(async (tx) => {
    await tx`UPDATE producto SET costo_item = 30 WHERE codigo_interno = 'ORDERED-001'`;
    await tx`UPDATE producto SET margen_ganancia = 50 WHERE codigo_interno = 'ORDERED-001'`;
  });
  assert.deepEqual(await linesOf("ORDER-A"), [
    ["ORDERED-001", 2, 56.07, 33.08, "ORDERED-001", "Games"],
  ]);
  assert.deepEqual(await linesOf("ORDER-B"), [sold]);
  assert.deepEqual(await linesOf("ORDER-D"), [sold]);
  // 2 × (31.25 − 56.07): the client owes the difference
  assert.deepEqual(await movementsOf(), [
    ["ORDER-A", "ORDERED-001: precio actualizado (×2)", -49.64, -49.64, null],
  ]);
  const view = await request<AdminOrderView>("/orders/view/ORDER-A");
  assert.equal(view.body.balanceAdjustment, 49.64);

  // the name and the family follow too, without moving credit
  await sql.begin(async (tx) => {
    await tx`UPDATE producto SET nombre = 'Renamed' WHERE codigo_interno = 'ORDERED-001'`;
    await tx`DELETE FROM clasifica WHERE codigo_interno = 'ORDERED-001'`;
    await tx`INSERT INTO clasifica VALUES ('ORDERED-001', 'Other')`;
  });
  assert.deepEqual(await linesOf("ORDER-A"), [
    ["ORDERED-001", 2, 56.07, 33.08, "Renamed", "Other"],
  ]);
  assert.deepEqual(await linesOf("ORDER-D"), [sold]);
  assert.equal((await movementsOf()).length, 1);

  // the client's discount stays on the new price: 56.07 − 5 % = 53.27
  await sql`UPDATE pedido SET porcentaje_descuento = 5 WHERE numero_guia = 'ORDER-A'`;
  await sql`UPDATE producto SET margen_ganancia = 50.00, costo_item = 30.00, descripcion = 'unchanged price' WHERE codigo_interno = 'ORDERED-001'`;
  assert.equal((await movementsOf()).length, 1); // nothing priced changed
  await sql`UPDATE producto SET costo_item = 30.01 WHERE codigo_interno = 'ORDERED-001'`;
  const [line] =
    await sql`SELECT precio_unitario, descuento_unitario FROM detalle_pedido WHERE numero_guia = 'ORDER-A'`;
  const { calculateProductPrice } = await import("../models/Product.ts");
  const { applyDiscount } = await import("../models/ClientDiscount.ts");
  const expected = applyDiscount(
    calculateProductPrice(30.01, 10.25, 50).price,
    5,
  );
  assert.deepEqual(
    [Number(line!.precio_unitario), Number(line!.descuento_unitario)],
    [expected.price, expected.discount],
  );
});

test("an administrator editing a pending order works at today's prices", async () => {
  // ORDER-A sold ORDERED-001 at 31.25 and it sells at 33.39 today
  const [line] =
    await sql`SELECT id FROM detalle_pedido WHERE numero_guia = 'ORDER-A'`;
  const saved = await request<AdminOrderView>(
    "/orders/view/ORDER-A",
    "PATCH",
    adminCookie,
    {
      status: "Pendiente",
      deliveryDate: null,
      items: [{ id: line!.id, quantity: 3 }],
    },
  );
  assert.equal(saved.status, 200);
  assert.deepEqual(await linesOf("ORDER-A"), [
    ["ORDERED-001", 3, 33.39, 22.6, "ORDERED-001", "Games"],
  ]);
  assert.deepEqual(await movementsOf(), [
    [
      "ORDER-A",
      "ORDERED-001: precio actualizado (×2)",
      -4.28,
      -4.28,
      "testadmin",
    ],
    ["ORDER-A", "ORDERED-001: cantidad 2 → 3", -33.39, -37.67, "testadmin"],
  ]);
  assert.equal(saved.body.balanceAdjustment, 37.67);
});

test("units added to an order in process go on a new line at today's price", async () => {
  type View = Omit<AdminOrderView, "items"> & {
    items: { id: number; unitPrice: number; addedUnitPrice: number }[];
  };
  const save = (items: unknown[], status = "En proceso") =>
    request<View>("/orders/view/ORDER-A", "PATCH", adminCookie, {
      status,
      deliveryDate: null,
      items,
    });
  const stock = async () =>
    (
      await sql`SELECT cantidad_disponible FROM producto WHERE codigo_interno = 'ORDERED-001'`
    )[0]!.cantidad_disponible;
  // ORDER-A sold ORDERED-001 at 31.25 and it sells at 33.39 today; 4 in stock
  await sql`UPDATE pedido SET estado = 'En proceso' WHERE numero_guia = 'ORDER-A'`;
  const [sold] =
    await sql`SELECT id FROM detalle_pedido WHERE numero_guia = 'ORDER-A'`;
  const before = await request<View>("/orders/view/ORDER-A");
  assert.deepEqual(
    before.body.items.map((item) => [item.unitPrice, item.addedUnitPrice]),
    [[31.25, 33.39]],
  );

  const raised = await save([{ id: sold!.id, quantity: 5 }]);
  assert.equal(raised.status, 200);
  assert.deepEqual(await linesOf("ORDER-A"), [
    ["ORDERED-001", 2, 31.25, 22.6, "ORDERED-001", "Games"],
    ["ORDERED-001", 3, 33.39, 22.6, "ORDERED-001", "Games"],
  ]);
  assert.equal(raised.body.balanceAdjustment, 100.17); // 3 × 33.39
  assert.deepEqual(
    raised.body.items.map((item) => [item.unitPrice, item.addedUnitPrice]),
    [
      [31.25, 33.39],
      [33.39, 33.39],
    ],
  );
  assert.equal(await stock(), 1);

  // more units of the old line join the line at today's price; fewer come off at
  // the price they were sold for
  await save([{ id: sold!.id, quantity: 3 }]);
  await save([{ id: sold!.id, quantity: 1 }]);
  assert.deepEqual(await linesOf("ORDER-A"), [
    ["ORDERED-001", 1, 31.25, 22.6, "ORDERED-001", "Games"],
    ["ORDERED-001", 4, 33.39, 22.6, "ORDERED-001", "Games"],
  ]);
  assert.deepEqual(
    (await movementsOf()).map((movement) => [movement[1], movement[2]]),
    [
      ["ORDERED-001 agregado (×3)", -100.17],
      ["ORDERED-001: cantidad 3 → 4", -33.39],
      ["ORDERED-001: cantidad 2 → 1", 31.25],
    ],
  );
  assert.equal(await stock(), 1); // 4 − 3 − 1 + 1

  // back in Pendiente the order catches up: one line at today's price
  const pending = await save([], "Pendiente");
  assert.equal(pending.status, 200);
  assert.deepEqual(await linesOf("ORDER-A"), [
    ["ORDERED-001", 5, 33.39, 22.6, "ORDERED-001", "Games"],
  ]);
  const [merged] =
    await sql`SELECT unidades_reservadas, contra_pedido FROM detalle_pedido WHERE numero_guia = 'ORDER-A'`;
  assert.deepEqual(
    [merged!.unidades_reservadas, merged!.contra_pedido],
    [5, false],
  );
  // 1 × 31.25 + 4 × 33.39 − 5 × 33.39
  assert.deepEqual((await movementsOf()).at(-1), [
    "ORDER-A",
    "ORDERED-001: precio actualizado (×5)",
    -2.14,
    -104.45,
    null,
  ]);
});

test("a client becomes frequent with its fourth purchase and gets 5 % off from then on", async () => {
  const discount = async () =>
    (
      await request<{ categoryName: string; discountPercentage: number }>(
        "/checkout/discount",
        "GET",
        clientCookie,
      )
    ).body;
  const buy = async () => {
    await sql`INSERT INTO detalle_carrito VALUES ('testclient', 'DELETE-001', 1) ON CONFLICT DO NOTHING`;
    const placed = await request<{ trackingNumber: string }>(
      "/checkout/orders",
      "POST",
      clientCookie,
      { canton: "Central", district: "Carmen", details: "Test address" },
    );
    assert.equal(placed.status, 201);
    return placed.body.trackingNumber;
  };
  const category = async () =>
    (
      await sql`SELECT nombre_categoria_cliente FROM cliente WHERE nombre_usuario = 'testclient'`
    )[0]!.nombre_categoria_cliente;

  // ORDER-A and ORDER-B count, the cancelled ORDER-C does not
  assert.deepEqual(await discount(), {
    categoryName: "regular",
    discountPercentage: 0,
    frequentClientOrders: 4,
  });
  await buy();
  assert.equal(await category(), "regular");

  // the fourth purchase is still at full price, and makes the client frequent
  const fourth = await buy();
  assert.equal(await category(), "frecuente");
  const [fourthLine] =
    await sql`SELECT precio_unitario, descuento_unitario FROM detalle_pedido WHERE numero_guia = ${fourth}`;
  assert.deepEqual(
    [
      Number(fourthLine!.precio_unitario),
      Number(fourthLine!.descuento_unitario),
    ],
    [33.39, 0],
  );
  assert.equal((await discount()).discountPercentage, 5);

  // 5 % of 33.39 = 1.67 off each unit
  const fifth = await buy();
  const order = await request<{
    subtotal: number;
    discountPercentage: number;
    discount: number;
    total: number;
    items: { unitPrice: number; listUnitPrice: number; discount: number }[];
  }>(`/checkout/orders/${fifth}`, "GET", clientCookie);
  assert.equal(order.status, 200);
  assert.deepEqual(
    [
      order.body.subtotal,
      order.body.discountPercentage,
      order.body.discount,
      order.body.total,
    ],
    [33.39, 5, 1.67, 31.72],
  );
  assert.deepEqual(order.body.items, [
    {
      ...order.body.items[0]!,
      unitPrice: 31.72,
      listUnitPrice: 33.39,
      discount: 1.67,
    },
  ]);

  // products an administrator adds to that order get the same discount
  const added = await request("/orders/view/" + fifth, "PATCH", adminCookie, {
    status: "Pendiente",
    deliveryDate: null,
    items: [{ internalCode: "GAM-001", quantity: 1 }],
  });
  assert.equal(added.status, 200);
  const [addedLine] =
    await sql`SELECT precio_unitario, descuento_unitario FROM detalle_pedido WHERE numero_guia = ${fifth} AND codigo_interno = 'GAM-001'`;
  assert.deepEqual(
    [Number(addedLine!.precio_unitario), Number(addedLine!.descuento_unitario)],
    [31.72, 1.67],
  );

  // reaching frequent is recorded once
  const changes =
    await sql`SELECT referencia, datos FROM auditoria WHERE accion = 'client.category_changed'`;
  assert.equal(changes.length, 1);
  assert.equal(changes[0]!.datos.trackingNumber, fourth);
});

test("admin changes to an order are logged and move the client's credit", async () => {
  // a pending order is at today's prices before it is edited (that catching up
  // moves credit too, tested apart): ORDERED-001 sells at 33.39 today
  await sql`UPDATE detalle_pedido SET precio_unitario = 33.39 WHERE numero_guia = 'ORDER-A'`;
  const [line] =
    await sql`SELECT id FROM detalle_pedido WHERE numero_guia = 'ORDER-A'`;
  // one unit of ORDERED-001 (33.39) is returned and two of GAM-001 (33.39) are added
  const first = await request<AdminOrderView>(
    "/orders/view/ORDER-A",
    "PATCH",
    adminCookie,
    {
      status: "Pendiente",
      deliveryDate: null,
      items: [
        { id: line!.id, quantity: 1 },
        { internalCode: "GAM-001", quantity: 2 },
      ],
    },
  );
  assert.equal(first.status, 200);
  assert.equal(first.body.balanceAdjustment, 33.39); // 2 × 33.39 − 33.39
  assert.equal(first.body.customerCredit, -33.39);
  const added =
    await sql`SELECT id, precio_unitario, costo_unitario, nombre_producto, nombre_categoria FROM detalle_pedido WHERE numero_guia = 'ORDER-A' AND codigo_interno = 'GAM-001'`;
  assert.deepEqual(
    added.map((row) => [
      Number(row.precio_unitario),
      Number(row.costo_unitario),
      row.nombre_producto,
      row.nombre_categoria,
    ]),
    [[33.39, 22.6, "GAM-001", "Games"]],
  );

  // the order moves on and GAM-001 is removed again, returning its two units
  const second = await request<AdminOrderView>(
    "/orders/view/ORDER-A",
    "PATCH",
    adminCookie,
    {
      status: "En proceso",
      deliveryDate: "2026-11-20",
      items: [{ id: added[0]!.id, quantity: 0 }],
    },
  );
  assert.equal(second.status, 200);
  assert.equal(second.body.balanceAdjustment, -33.39);
  assert.equal(second.body.customerCredit, 33.39);

  const history = await request<
    {
      actor: string;
      changes: {
        status?: { before: string; after: string };
        deliveryDate?: { before: string | null; after: string | null };
        items?: {
          code: string;
          name: string;
          unitPrice: number;
          before: number;
          after: number;
        }[];
        adjustment?: number;
      };
    }[]
  >("/admin/orders/ORDER-A/history");
  assert.equal(history.status, 200);
  assert.deepEqual(
    history.body.map((entry) => [entry.actor, entry.changes]),
    [
      [
        "testadmin",
        {
          status: { before: "Pendiente", after: "En proceso" },
          deliveryDate: { before: null, after: "2026-11-20" },
          items: [
            {
              code: "GAM-001",
              name: "GAM-001",
              unitPrice: 33.39,
              before: 2,
              after: 0,
            },
          ],
          adjustment: -66.78,
        },
      ],
      [
        "testadmin",
        {
          items: [
            {
              code: "ORDERED-001",
              name: "ORDERED-001",
              unitPrice: 33.39,
              before: 2,
              after: 1,
            },
            {
              code: "GAM-001",
              name: "GAM-001",
              unitPrice: 33.39,
              before: 0,
              after: 2,
            },
          ],
          adjustment: 33.39,
        },
      ],
    ],
  );

  const credit = await request<{
    credit: number;
    movements: {
      trackingNumber: string;
      reason: string;
      amount: number;
      balance: number;
      registeredBy: string;
    }[];
  }>("/admin/clients/testclient/credit");
  assert.equal(credit.status, 200);
  assert.equal(credit.body.credit, 33.39);
  assert.deepEqual(
    credit.body.movements.map((movement) => [
      movement.trackingNumber,
      movement.reason,
      movement.amount,
      movement.balance,
      movement.registeredBy,
    ]),
    [
      ["ORDER-A", "GAM-001 retirado del pedido", 66.78, 33.39, "testadmin"],
      ["ORDER-A", "GAM-001 agregado (×2)", -66.78, -33.39, "testadmin"],
      ["ORDER-A", "ORDERED-001: cantidad 2 → 1", 33.39, 33.39, "testadmin"],
    ],
  );

  type LogEntry = {
    trackingNumber: string;
    admin: { username: string; email: string };
    kind: string;
    change?: string;
    product?: { code: string };
    before: unknown;
    after: unknown;
  };
  const log = await request<{ items: LogEntry[]; total: number }>(
    "/admin/reports/order-log?trackingNumber=ORDER-&admin=testadmin",
  );
  assert.equal(log.status, 200);
  assert.equal(log.body.total, 7);
  assert.deepEqual(
    log.body.items.map((entry) => [
      entry.kind,
      entry.change ?? null,
      entry.product?.code ?? null,
      entry.before,
      entry.after,
    ]),
    [
      ["product", "removed", "GAM-001", 2, 0],
      ["credit", "credit", null, -33.39, 33.39],
      ["status", null, null, "Pendiente", "En proceso"],
      ["deliveryDate", null, null, null, "2026-11-20"],
      ["product", "quantity", "ORDERED-001", 2, 1],
      ["product", "added", "GAM-001", 0, 2],
      ["credit", "debt", null, 0, -33.39],
    ],
  );
  assert.deepEqual(log.body.items[0]!.admin, {
    username: "testadmin",
    email: "admin@example.invalid",
  });
  const secondPage = await request<{ items: LogEntry[]; total: number }>(
    "/admin/reports/order-log?page=2&pageSize=5",
  );
  assert.deepEqual(
    [secondPage.body.total, secondPage.body.items.map((entry) => entry.kind)],
    [7, ["product", "credit"]],
  );
  for (const query of [
    "trackingNumber=ORDER-B",
    "admin=someone-else",
    "from=2999-01-01",
  ]) {
    const empty = await request<{ items: LogEntry[]; total: number }>(
      "/admin/reports/order-log?" + query,
    );
    assert.deepEqual([empty.body.total, empty.body.items], [0, []], query);
  }
  const invalid = await request("/admin/reports/order-log?from=yesterday");
  assert.equal(invalid.status, 400);
  const missing = await request("/admin/clients/nobody/credit");
  assert.equal(missing.status, 404);
  assert.equal(missing.body.error.code, "UNKNOWN_CLIENT");
});

test("shipped orders reject product changes", async () => {
  const [line] =
    await sql`SELECT id FROM detalle_pedido WHERE numero_guia = 'ORDER-A'`;
  const shipped = await request("/orders/view/ORDER-A", "PATCH", adminCookie, {
    status: "Enviado",
    deliveryDate: null,
  });
  assert.equal(shipped.status, 200);
  const change = await request("/orders/view/ORDER-A", "PATCH", adminCookie, {
    status: "Enviado",
    deliveryDate: null,
    items: [{ id: line!.id, quantity: 1 }],
  });
  assert.equal(change.status, 409);
  assert.equal(change.body.error.code, "ORDER_LOCKED");
  assert.equal(
    (await sql`SELECT count(*)::int AS total FROM movimiento_credito`)[0]!
      .total,
    0,
  );
});

test("the order log and the credit account are read only", async () => {
  await sql`UPDATE detalle_pedido SET precio_unitario = 33.39 WHERE numero_guia = 'ORDER-A'`;
  await request("/orders/view/ORDER-A", "PATCH", adminCookie, {
    status: "Pendiente",
    deliveryDate: null,
    items: [{ internalCode: "GAM-001", quantity: 1 }],
  });
  const rejects = (query: Promise<unknown>, constraint: string) =>
    assert.rejects(
      query,
      (error: { constraint_name?: string }) =>
        error.constraint_name === constraint,
    );
  for (const [table, update] of [
    ["modificacion_pedido", "UPDATE modificacion_pedido SET fecha = now()"],
    ["cambio_pedido", "UPDATE cambio_pedido SET cantidad_nueva = 5"],
    ["movimiento_credito", "UPDATE movimiento_credito SET monto = monto + 1"],
  ] as const) {
    await rejects(sql.unsafe(update), `rvw_${table}_solo_lectura`);
    await rejects(
      sql.unsafe(`DELETE FROM ${table}`),
      `rvw_${table}_solo_lectura`,
    );
  }
  // the credit only moves through movements, which must match their order and change
  await rejects(
    sql`UPDATE cliente SET credito = 100 WHERE nombre_usuario = 'testclient'`,
    "rvw_cliente_credito",
  );
  await sql`INSERT INTO usuario VALUES ('otherclient', 'other@example.invalid', 'unused')`;
  await sql`INSERT INTO cliente VALUES ('otherclient', 'OTHER-ID', 'Other Client', NULL, 'regular')`;
  await rejects(
    sql`INSERT INTO movimiento_credito (nombre_usuario, monto, motivo, numero_guia) VALUES ('otherclient', 5, 'Wrong order', 'ORDER-A')`,
    "rvw_movimiento_credito_pedido",
  );
  const [change] = await sql`SELECT id FROM cambio_pedido`;
  await rejects(
    sql`INSERT INTO movimiento_credito (nombre_usuario, monto, motivo, numero_guia, id_cambio, registrado_por) VALUES ('testclient', -1, 'Wrong amount', 'ORDER-A', ${change!.id}, 'testadmin')`,
    "rvw_movimiento_credito_cambio_pedido",
  );
  // a movement of its own, such as a manual credit, still works
  await sql`INSERT INTO movimiento_credito (nombre_usuario, monto, motivo) VALUES ('otherclient', 10, 'Manual credit')`;
  assert.deepEqual(
    (
      await sql`SELECT nombre_usuario, credito FROM cliente ORDER BY nombre_usuario`
    ).map((row) => [row.nombre_usuario, Number(row.credito)]),
    [
      ["otherclient", 10],
      ["testclient", -33.39],
    ],
  );
  // renaming the client carries the log and the movements along
  await sql`UPDATE usuario SET nombre_usuario = 'renamedclient' WHERE nombre_usuario = 'testclient'`;
  assert.equal(
    (
      await sql`SELECT count(*)::int AS total FROM movimiento_credito WHERE nombre_usuario = 'renamedclient'`
    )[0]!.total,
    1,
  );
});

test("deactivation keeps its original route and does not create history", async () => {
  const result = await request<{ message: string }>(
    "/admin/products/ORDERED-001",
    "DELETE",
  );
  assert.equal(result.status, 200);
  assert.equal(result.body.message, "Product deactivated successfully");
  assert.equal(
    (
      await sql`SELECT activo FROM producto WHERE codigo_interno = 'ORDERED-001'`
    )[0]!.activo,
    false,
  );
  assert.equal(
    (await sql`SELECT count(*)::int AS total FROM producto_eliminado`)[0]!
      .total,
    0,
  );
  assert.equal((await request("/orders/ORDER-A")).status, 200);
});

test("product deletion validates codes and reports missing products", async () => {
  assert.equal(
    (await request("/admin/products/bad!/permanent", "DELETE")).status,
    400,
  );
  assert.equal(
    (await request("/admin/products/MISSING/permanent", "DELETE")).status,
    404,
  );
});

test("category deactivation hides its products without changing them and is repeatable", async () => {
  const result = await request<AdminCategoryView>(
    "/admin/categories/Games/deactivate",
    "PATCH",
  );
  assert.equal(result.status, 200);
  assert.equal(result.body.name, "Games");
  assert.equal(result.body.active, false);
  assert.equal(result.body.products, 4);
  const products =
    await sql`SELECT codigo_interno, activo FROM producto INNER JOIN clasifica USING (codigo_interno) WHERE nombre_categoria = 'Games' ORDER BY codigo_interno`;
  assert.deepEqual(
    products.map((product) => [product.codigo_interno, product.activo]),
    [
      ["DELETE-001", true],
      ["GAM-001", true],
      ["GAM-002", false],
      ["ORDERED-001", true],
    ],
  );
  assert.equal((await request("/products/GAM-001", "GET", "")).status, 404);
  assert.equal(
    (await sql`SELECT count(*)::int AS total FROM detalle_pedido`)[0]!.total,
    3,
  );
  const again = await request<AdminCategoryView>(
    "/admin/categories/Games/deactivate",
    "PATCH",
  );
  assert.equal(again.status, 200);
  assert.equal(again.body.active, false);
  const categories = await request<PublicCategoryView[]>(
    "/products/categories",
  );
  assert.ok(!categories.body.some((category) => category.name === "Games"));
});

test("empty and unknown categories have controlled responses", async () => {
  const empty = await request<AdminCategoryView>(
    "/admin/categories/Empty/deactivate",
    "PATCH",
  );
  assert.equal(empty.status, 200);
  assert.equal(empty.body.active, false);
  assert.equal(empty.body.products, 0);
  assert.equal(
    (await request("/admin/categories/Missing/deactivate", "PATCH")).status,
    404,
  );
  assert.equal(
    (await request("/admin/categories/%20/deactivate", "PATCH")).status,
    404,
  );
  const { default: categories } =
    await import("../repositories/CategoryRepository.ts");
  assert.equal(await categories.findByName("Missing"), null);
});

test("inactive categories reject new products but allow edits of their own", async () => {
  await request("/admin/categories/Games/deactivate", "PATCH");
  const input = {
    category: "Games",
    name: "New product",
    description: "New description",
    itemCost: 20,
    availableQuantity: 2,
    stockThreshold: 1,
    allowsBackToBack: false,
    internalCode: "NEW-001",
  };
  const create = await request("/admin/products", "POST", adminCookie, input);
  assert.equal(create.status, 409);
  assert.equal(create.body.error.code, "CATEGORY_INACTIVE");
  const movedIn = await request("/admin/products/OTH-001", "PUT", adminCookie, {
    category: "Games",
  });
  assert.equal(movedIn.status, 409);
  assert.equal(movedIn.body.error.code, "CATEGORY_INACTIVE");
  const reactivate = await request<AdminProductView>(
    "/admin/products/GAM-002",
    "PUT",
    adminCookie,
    { active: true },
  );
  assert.equal(reactivate.status, 200);
  assert.equal(reactivate.body.active, true);
  const edit = await request<AdminProductView>(
    "/admin/products/GAM-001",
    "PUT",
    adminCookie,
    { category: "Games", description: "Still hidden" },
  );
  assert.equal(edit.status, 200);
  assert.equal(edit.body.description, "Still hidden");
  const movedOut = await request<AdminProductView>(
    "/admin/products/GAM-001",
    "PUT",
    adminCookie,
    { category: "Other" },
  );
  assert.equal(movedOut.status, 200);
  assert.equal(movedOut.body.category, "Other");
});

test("an error after archiving rolls back both archive and deletion", async () => {
  await sql.unsafe(`CREATE FUNCTION fail_product_delete() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'forced delete failure'; END $$;
    CREATE TRIGGER fail_product_delete BEFORE DELETE ON producto FOR EACH ROW EXECUTE FUNCTION fail_product_delete()`);
  try {
    assert.equal(
      (await request("/admin/products/DELETE-001/permanent", "DELETE")).status,
      500,
    );
    assert.equal(
      (
        await sql`SELECT count(*)::int AS total FROM producto WHERE codigo_interno = 'DELETE-001'`
      )[0]!.total,
      1,
    );
    assert.equal(
      (await sql`SELECT count(*)::int AS total FROM producto_eliminado`)[0]!
        .total,
      0,
    );
    assert.equal(
      (
        await sql`SELECT count(*)::int AS total FROM imagen_producto WHERE codigo_interno = 'DELETE-001'`
      )[0]!.total,
      1,
    );
  } finally {
    await sql.unsafe(
      `DROP TRIGGER fail_product_delete ON producto; DROP FUNCTION fail_product_delete()`,
    );
  }
});

type StockResult = { update: StockUpdateRecord; availableQuantity: number };

const stockOf = async (code: string) =>
  (
    await sql`SELECT cantidad_disponible FROM producto WHERE codigo_interno = ${code}`
  )[0]!.cantidad_disponible as number;

test("stock updates change the stock and record who made them", async () => {
  const added = await request<StockResult>(
    "/admin/products/GAM-001/stock",
    "POST",
    adminCookie,
    { operation: "add", quantity: 6, date: "2026-11-01" },
  );
  assert.equal(added.status, 201);
  assert.equal(added.body.availableQuantity, 10);
  assert.equal(added.body.update.operation, "add");
  assert.equal(added.body.update.quantity, 6);
  assert.equal(added.body.update.date, "2026-11-01");
  assert.equal(added.body.update.recordedBy, "testadmin");
  const removed = await request<StockResult>(
    "/admin/products/GAM-001/stock",
    "POST",
    adminCookie,
    { operation: "remove", quantity: 3, date: todayInCostaRica() },
  );
  assert.equal(removed.status, 201);
  assert.equal(removed.body.availableQuantity, 7);
  assert.equal(await stockOf("GAM-001"), 7);
  assert.equal(
    (
      await sql`SELECT operacion, registrado_por FROM actualizacion_stock ORDER BY id`
    )
      .map((row) => `${row.operacion}:${row.registrado_por}`)
      .join(","),
    "Entrada:testadmin,Salida:testadmin",
  );
});

test("stock cannot go below zero", async () => {
  const result = await request(
    "/admin/products/GAM-001/stock",
    "POST",
    adminCookie,
    { operation: "remove", quantity: 5, date: "2026-11-01" },
  );
  assert.equal(result.status, 409);
  assert.equal(result.body.error.code, "INSUFFICIENT_STOCK");
  assert.equal(await stockOf("GAM-001"), 4);
  assert.equal(
    (await sql`SELECT count(*)::int AS total FROM actualizacion_stock`)[0]!
      .total,
    0,
  );
});

test("stock updates validate every field", async () => {
  const result = await request<{
    error: { code: string; errors: { code: string }[] };
  }>("/admin/products/GAM-001/stock", "POST", adminCookie, {
    operation: "steal",
    quantity: 0,
    date: "2026-02-30",
  });
  assert.equal(result.status, 400);
  assert.deepEqual(
    result.body.error.errors.map((error) => error.code),
    ["INVALID_STOCK_OPERATION", "INVALID_STOCK_QUANTITY", "INVALID_STOCK_DATE"],
  );
  const future = await request<{
    error: { code: string; errors: { code: string }[] };
  }>("/admin/products/GAM-001/stock", "POST", adminCookie, {
    operation: "add",
    quantity: 1.5,
    date: "2999-01-01",
  });
  assert.deepEqual(
    future.body.error.errors.map((error) => error.code),
    ["INVALID_STOCK_QUANTITY", "INVALID_STOCK_DATE"],
  );
  assert.equal(
    (
      await request("/admin/products/MISSING/stock", "POST", adminCookie, {
        operation: "add",
        quantity: 1,
        date: "2026-11-01",
      })
    ).status,
    404,
  );
});

test("stock history lists updates newest first with totals", async () => {
  for (const [operation, quantity, date] of [
    ["add", 10, "2026-10-01"],
    ["remove", 2, "2026-10-15"],
    ["add", 1, "2026-10-15"],
  ] as const)
    await request("/admin/products/GAM-001/stock", "POST", adminCookie, {
      operation,
      quantity,
      date,
    });
  const history = await request<StockHistory>("/admin/products/GAM-001/stock");
  assert.equal(history.status, 200);
  assert.equal(history.body.availableQuantity, 13);
  assert.equal(history.body.totalAdded, 11);
  assert.equal(history.body.totalRemoved, 2);
  assert.deepEqual(
    history.body.updates.map((update) => [update.date, update.operation]),
    [
      ["2026-10-15", "add"],
      ["2026-10-15", "remove"],
      ["2026-10-01", "add"],
    ],
  );
  assert.equal((await request("/admin/products/MISSING/stock")).status, 404);
});

test("product edits accept the current stock but never change it", async () => {
  const same = await request<AdminProductView>(
    "/admin/products/GAM-001",
    "PUT",
    adminCookie,
    { availableQuantity: 4, description: "Same stock" },
  );
  assert.equal(same.status, 200);
  assert.equal(same.body.description, "Same stock");
  const changed = await request("/admin/products/GAM-001", "PUT", adminCookie, {
    availableQuantity: 50,
    description: "More stock",
  });
  assert.equal(changed.status, 409);
  assert.equal(changed.body.error.code, "AVAILABLE_QUANTITY_READ_ONLY");
  assert.equal(await stockOf("GAM-001"), 4);
});

test("permanent deletion moves the stock history to the archive", async () => {
  await request("/admin/products/DELETE-001/stock", "POST", adminCookie, {
    operation: "add",
    quantity: 2,
    date: "2026-11-01",
  });
  assert.equal(
    (await request("/admin/products/DELETE-001/permanent", "DELETE")).status,
    200,
  );
  const [row] =
    await sql`SELECT s.codigo_interno, e.codigo_interno AS archived FROM actualizacion_stock s JOIN producto_eliminado e ON e.id = s.id_producto_eliminado`;
  assert.equal(row!.codigo_interno, null);
  assert.equal(row!.archived, "DELETE-001");
});

test("codes of deleted products are never generated again", async () => {
  // GAM-002 is the highest code of the category; once deleted it lives only in the archive
  assert.equal(
    (await request("/admin/products/GAM-002/permanent", "DELETE")).status,
    200,
  );
  // a restart rebuilds the generators from the database
  const { initializeGenerators } =
    await import("../models/ProductCodeGenerator.ts");
  await initializeGenerators();
  const created = await request<AdminProductView>(
    "/admin/products",
    "POST",
    adminCookie,
    {
      category: "Games",
      name: "After deletion",
      description: "New description",
      itemCost: 20,
      availableQuantity: 0,
      stockThreshold: 0,
      allowsBackToBack: false,
    },
  );
  assert.equal(created.status, 201);
  assert.equal(created.body.internalCode, "GAM-003");
});

type SalesByClient = {
  top: number | null;
  order: string;
  totalClients: number;
  totalOrders: number;
  totalAmount: number;
  averageTicket: number;
  clients: {
    rank: number;
    username: string;
    name: string;
    email: string;
    amount: number;
    orders: number;
    averageTicket: number;
    lastPurchase: string;
  }[];
};

test("sales by client rank clients by amount bought, with a top N either way", async () => {
  // testclient already has ORDER-A and ORDER-B (2 × 31.25 each) and the cancelled ORDER-C
  for (const [username, name] of [
    ["smallclient", "Ana Small"],
    ["bigclient", "Bruno Big"],
  ]) {
    await sql`INSERT INTO usuario VALUES (${username!}, ${username + "@example.invalid"}, 'unused')`;
    await sql`INSERT INTO cliente VALUES (${username!}, ${username!.toUpperCase()}, ${name!}, NULL, 'regular')`;
  }
  for (const [guide, username, date, code, quantity, price] of [
    ["ORDER-D", "smallclient", "2026-11-05", "OTH-001", 3, 33.39],
    ["ORDER-E", "smallclient", "2026-10-01", "OTH-001", 1, 500], // before the range
    ["ORDER-F", "bigclient", "2026-11-04", "GAM-001", 2, 150],
    ["ORDER-G", "bigclient", "2026-11-06", "GAM-001", 1, 150],
  ] as const) {
    await sql`INSERT INTO pedido (numero_guia, nombre_usuario, fecha_solicitud, estado, metodo_pago, nombre_canton, nombre_distrito, senias)
      VALUES (${guide}, ${username}, ${date}, 'Pendiente', 'SINPE', 'Central', 'Carmen', 'Test address')`;
    await sql`INSERT INTO detalle_pedido (numero_guia, codigo_interno, cantidad, precio_unitario, costo_unitario, nombre_producto, nombre_categoria)
      VALUES (${guide}, ${code}, ${quantity}, ${price}, 1, ${code}, 'Games')`;
  }
  const range = "from=2026-11-01&to=2026-11-30";
  const report = async (query: string) => {
    const result = await request<SalesByClient>(
      `/admin/reports/sales-by-client?${range}&${query}`,
    );
    assert.equal(result.status, 200, query);
    return result.body;
  };
  const rows = (body: SalesByClient) =>
    body.clients.map((client) => [
      client.rank,
      client.username,
      client.amount,
      client.orders,
      client.averageTicket,
      client.lastPurchase,
    ]);

  // biggest buyers first by default, ten of them at most
  const all = await report("");
  assert.deepEqual(
    [all.top, all.order, all.totalClients, all.totalOrders],
    [10, "desc", 3, 5],
  );
  assert.deepEqual([all.totalAmount, all.averageTicket], [675.17, 135.03]);
  assert.deepEqual(rows(all), [
    [1, "bigclient", 450, 2, 225, "2026-11-06"],
    [2, "testclient", 125, 2, 62.5, "2026-11-03"],
    [3, "smallclient", 100.17, 1, 100.17, "2026-11-05"],
  ]);
  assert.deepEqual(
    [all.clients[0]!.name, all.clients[0]!.email],
    ["Bruno Big", "bigclient@example.invalid"],
  );

  // the top cuts the list after sorting; the totals still cover every client
  const topTwo = await report("top=2");
  assert.deepEqual(
    topTwo.clients.map((client) => client.username),
    ["bigclient", "testclient"],
  );
  assert.deepEqual(
    [topTwo.totalClients, topTwo.totalOrders, topTwo.totalAmount],
    [3, 5, 675.17],
  );
  const smallestTwo = await report("top=2&order=asc");
  assert.deepEqual(
    smallestTwo.clients.map((client) => [client.rank, client.username]),
    [
      [1, "smallclient"],
      [2, "testclient"],
    ],
  );
  const everyone = await report("top=all&order=asc");
  assert.equal(everyone.top, null);
  assert.equal(everyone.clients.length, 3);

  const empty = await request<SalesByClient>(
    "/admin/reports/sales-by-client?from=2030-01-01&to=2030-01-31",
  );
  assert.deepEqual(
    [
      empty.body.totalClients,
      empty.body.totalOrders,
      empty.body.totalAmount,
      empty.body.averageTicket,
      empty.body.clients,
    ],
    [0, 0, 0, 0, []],
  );
});

test("sales by client validate the query", async () => {
  for (const [query, code] of [
    ["to=2026-11-30", "INVALID_REPORT_FROM"],
    ["from=2026-11-01&to=30/11/2026", "INVALID_REPORT_TO"],
    ["from=2026-11-30&to=2026-11-01", "INVALID_REPORT_RANGE"],
    ["from=2026-11-01&to=2026-11-30&top=0", "INVALID_REPORT_TOP"],
    ["from=2026-11-01&to=2026-11-30&top=2.5", "INVALID_REPORT_TOP"],
    ["from=2026-11-01&to=2026-11-30&top=1001", "INVALID_REPORT_TOP"],
    ["from=2026-11-01&to=2026-11-30&order=up", "INVALID_REPORT_ORDER"],
  ] as const) {
    const result = await request<{
      error: { code: string; errors?: { code: string }[] };
    }>("/admin/reports/sales-by-client?" + query);
    assert.equal(result.status, 400, query);
    assert.equal(result.body.error.code, "VALIDATION_FAILED", query);
    assert.ok(
      result.body.error.errors?.some((error) => error.code === code),
      query,
    );
  }
  const client = await request(
    "/admin/reports/sales-by-client?from=2026-11-01&to=2026-11-30",
    "GET",
    clientCookie,
  );
  assert.equal(client.status, 403);
});

type SalesByFamily = {
  totalAmount: number;
  totalUnits: number;
  familiesWithSales: number;
  activeFamilies: number;
  families: {
    name: string | null;
    amount: number;
    units: number;
    share: number;
  }[];
};

test("sales by family sum each family's lines with their share of the period", async () => {
  // ORDER-A and ORDER-B already sold 2 units of 31.25 each as Games; ORDER-C is cancelled
  for (const [guide, date, lines] of [
    [
      "ORDER-H",
      "2026-11-05",
      [
        ["OTH-001", 3, 33.39, "Other"],
        ["GAM-001", 1, 50, "Games"],
      ],
    ],
    // sold before families were recorded, and under a family that no longer exists
    ["ORDER-I", "2026-11-06", [["ROLL-001", 2, 10, null]]],
    ["ORDER-J", "2026-11-07", [["GAM-002", 1, 5, "Retro"]]],
    ["ORDER-K", "2026-10-01", [["OTH-001", 1, 500, "Other"]]], // before the range
  ] as const) {
    await sql`INSERT INTO pedido (numero_guia, nombre_usuario, fecha_solicitud, estado, metodo_pago, nombre_canton, nombre_distrito, senias)
      VALUES (${guide}, 'testclient', ${date}, 'Pendiente', 'SINPE', 'Central', 'Carmen', 'Test address')`;
    for (const [code, quantity, price, family] of lines)
      await sql`INSERT INTO detalle_pedido (numero_guia, codigo_interno, cantidad, precio_unitario, costo_unitario, nombre_producto, nombre_categoria)
        VALUES (${guide}, ${code}, ${quantity}, ${price}, 1, ${code}, ${family})`;
  }

  const report = await request<SalesByFamily>(
    "/admin/reports/sales-by-family?from=2026-11-01&to=2026-11-30",
  );
  assert.equal(report.status, 200);
  assert.deepEqual(
    [
      report.body.totalAmount,
      report.body.totalUnits,
      report.body.familiesWithSales,
      report.body.activeFamilies,
    ],
    [300.17, 11, 3, 4],
  );
  // biggest first, active families without sales at 0, lines without a family last
  assert.deepEqual(
    report.body.families.map((family) => [
      family.name,
      family.amount,
      family.units,
      family.share,
    ]),
    [
      ["Games", 175, 5, 58.3],
      ["Other", 100.17, 3, 33.4],
      ["Retro", 5, 1, 1.7],
      ["Empty", 0, 0, 0],
      ["Rollback", 0, 0, 0],
      [null, 20, 2, 6.7],
    ],
  );

  const empty = await request<SalesByFamily>(
    "/admin/reports/sales-by-family?from=2030-01-01&to=2030-01-31",
  );
  assert.deepEqual(
    [
      empty.body.totalAmount,
      empty.body.totalUnits,
      empty.body.familiesWithSales,
      empty.body.families.map((family) => [family.name, family.share]),
    ],
    [
      0,
      0,
      0,
      [
        ["Empty", 0],
        ["Games", 0],
        ["Other", 0],
        ["Rollback", 0],
      ],
    ],
  );

  for (const [query, code] of [
    ["to=2026-11-30", "INVALID_REPORT_FROM"],
    ["from=2026-11-30&to=2026-11-01", "INVALID_REPORT_RANGE"],
  ] as const) {
    const invalid = await request<{
      error: { code: string; errors?: { code: string }[] };
    }>("/admin/reports/sales-by-family?" + query);
    assert.equal(invalid.status, 400, query);
    assert.ok(
      invalid.body.error.errors?.some((error) => error.code === code),
      query,
    );
  }
});

test("margin report compares sales without IVA against the family margin", async () => {
  // an order in process keeps what its lines were sold with
  await sql`UPDATE pedido SET estado = 'En proceso' WHERE numero_guia = 'ORDER-A'`;
  await sql`UPDATE categoria SET margen_ganancia = 45.00 WHERE nombre_categoria = 'Games'`;
  await sql`UPDATE producto SET margen_ganancia = 45.00 WHERE codigo_interno = 'ORDERED-001'`;
  const report = await request<{
    families: {
      family: string;
      sale: number;
      cost: number;
      profit: number;
      margin: number;
      configured: number;
    }[];
    products: {
      code: string;
      family: string;
      sale: number;
      margin: number;
      configured: number;
    }[];
    total: { sale: number; cost: number; profit: number; margin: number };
  }>("/admin/reports/margin?from=2026-11-01&to=2026-11-30");
  assert.equal(report.status, 200);
  // two non-cancelled lines of 2 units: 31.25 with IVA is 27.65, cost 20.50 + 10.25 % is 22.60
  assert.deepEqual(report.body.families, [
    {
      family: "Games",
      sale: 110.6,
      cost: 90.4,
      profit: 20.2,
      margin: (20.2 / 90.4) * 100,
      configured: 30.75,
    },
  ]);
  assert.equal(report.body.products.length, 1);
  assert.equal(report.body.products[0]!.code, "ORDERED-001");
  assert.equal(report.body.products[0]!.configured, 30.75);
  assert.equal(report.body.total.sale, 110.6);

  const empty = await request<{ families: unknown[]; total: { margin: null } }>(
    "/admin/reports/margin?from=2025-01-01&to=2025-01-31",
  );
  assert.deepEqual(empty.body.families, []);
  assert.equal(empty.body.total.margin, null);
  assert.equal(
    (await request("/admin/reports/margin?from=bad&to=2026-11-30")).status,
    400,
  );
  assert.equal(
    (await request("/admin/reports/margin", "GET", clientCookie)).status,
    403,
  );
});

test("client-family matrix uses the family snapshot from each order line", async () => {
  await sql`UPDATE pedido SET estado = 'En proceso' WHERE numero_guia = 'ORDER-A'`;
  await sql`UPDATE clasifica SET nombre_categoria = 'Other' WHERE codigo_interno = 'ORDERED-001'`;
  const report = await request<{
    families: string[];
    rows: { username: string; amounts: number[]; total: number }[];
  }>("/admin/reports/client-family?from=2026-11-01&to=2026-11-30");
  assert.equal(report.status, 200);
  const games = report.body.families.indexOf("Games");
  const other = report.body.families.indexOf("Other");
  assert.notEqual(games, -1);
  assert.notEqual(other, -1);
  const row = report.body.rows[0]!;
  assert.equal(row.amounts[games], 125);
  assert.equal(row.amounts[other], 0);
  assert.equal(row.total, 125);
});

test("inventory value shows the latest recorded state on or before its cutoff", async () => {
  await sql`UPDATE producto SET cantidad_disponible = 7 WHERE codigo_interno = 'GAM-001'`;
  const today = todayInCostaRica();
  const report = await request<{
    from: string;
    to: string;
    historyAvailable: boolean;
    rows: {
      code: string;
      name: string;
      family: string;
      startQuantity: number;
      startValue: number;
      quantity: number;
      minimum: number;
      unitCost: number;
      value: number;
      lowStock: boolean;
      deleted: boolean;
    }[];
    families: { family: string; startValue: number; value: number }[];
    startTotal: number;
    total: number;
  }>(`/admin/reports/inventory-value?from=${today}&to=${today}`);
  assert.equal(report.status, 200);
  assert.equal(report.body.historyAvailable, true);
  const product = report.body.rows.find((row) => row.code === "GAM-001");
  assert.deepEqual(product, {
    code: "GAM-001",
    name: "GAM-001",
    family: "Games",
    startQuantity: 0,
    startValue: 0,
    quantity: 7,
    minimum: 1,
    unitCost: 22.6,
    value: 158.2,
    lowStock: false,
    deleted: false,
  });
  const rowsCents = report.body.rows.reduce(
    (sum, row) => sum + Math.round(row.value * 100),
    0,
  );
  const familyCents = report.body.families.reduce(
    (sum, family) => sum + Math.round(family.value * 100),
    0,
  );
  assert.equal(Math.round(report.body.total * 100), rowsCents);
  assert.equal(familyCents, rowsCents);

  const beforeHistory = await request<{
    historyAvailable: boolean;
    rows: unknown[];
    total: number;
  }>("/admin/reports/inventory-value?from=2000-01-01&to=2000-01-01");
  assert.equal(beforeHistory.status, 200);
  assert.equal(beforeHistory.body.historyAvailable, false);
  assert.deepEqual(beforeHistory.body.rows, []);
  assert.equal(beforeHistory.body.total, 0);
  assert.equal(
    (await request(`/admin/reports/inventory-value?from=bad&to=${today}`))
      .status,
    400,
  );
  assert.equal(
    (await request(`/admin/reports/inventory-value?to=${today}`)).status,
    400,
  );
  assert.equal(
    (
      await request(
        `/admin/reports/inventory-value?from=${today}&to=2000-01-01`,
      )
    ).status,
    400,
  );
});

test("a client changes its phone, and its email only with the current password", async () => {
  const { default: Password } = await import("../models/Password.ts");
  await sql`UPDATE usuario SET contrasena = ${await Password.hash("Jogo-Trinquetes-26")} WHERE nombre_usuario = 'testclient'`;
  await sql`UPDATE cliente SET telefono = '88887777' WHERE nombre_usuario = 'testclient'`;
  type Account = { account: { email: string; phoneNumber: string } };
  const update = (body: unknown, cookie = clientCookie) =>
    request<Account & { error: { code: string; errors?: { code: string }[] } }>(
      "/auth/account",
      "PATCH",
      cookie,
      body,
    );

  // the phone alone needs no password, and is normalized like on signup
  const phone = await update({
    email: "client@example.invalid",
    phoneNumber: "6012-3456",
  });
  assert.equal(phone.status, 200);
  assert.equal(phone.body.account.phoneNumber, "60123456");

  const invalid = await update({ email: "no-at-sign", phoneNumber: "1234" });
  assert.equal(invalid.status, 400);
  assert.deepEqual(invalid.body.error.errors?.map((e) => e.code).sort(), [
    "INVALID_EMAIL",
    "INVALID_PHONE_NUMBER",
  ]);

  const noPassword = await update({
    email: "new@example.invalid",
    phoneNumber: "60123456",
  });
  assert.equal(noPassword.status, 400);
  assert.deepEqual(
    noPassword.body.error.errors?.map((e) => e.code),
    ["INVALID_CURRENT_PASSWORD"],
  );

  const wrong = await update({
    email: "new@example.invalid",
    phoneNumber: "60123456",
    currentPassword: "wrong-password",
  });
  assert.equal(wrong.status, 403);
  assert.equal(wrong.body.error.code, "WRONG_CURRENT_PASSWORD");

  const taken = await update({
    email: "ADMIN@example.invalid",
    phoneNumber: "60123456",
    currentPassword: "Jogo-Trinquetes-26",
  });
  assert.equal(taken.status, 409);
  assert.equal(taken.body.error.code, "EMAIL_ALREADY_IN_USE");

  const email = await update({
    email: " New@Example.invalid ",
    phoneNumber: "60123456",
    currentPassword: "Jogo-Trinquetes-26",
  });
  assert.equal(email.status, 200);
  assert.equal(email.body.account.email, "new@example.invalid");
  const [row] =
    await sql`SELECT u.correo, c.telefono FROM usuario u JOIN cliente c USING (nombre_usuario) WHERE nombre_usuario = 'testclient'`;
  assert.deepEqual(
    { ...row },
    { correo: "new@example.invalid", telefono: "60123456" },
  );
  // the session survives the change and the audit keeps only the field names
  assert.equal(
    (await request<Account>("/auth/account", "GET", clientCookie)).body.account
      .email,
    "new@example.invalid",
  );
  const audit =
    await sql`SELECT datos FROM auditoria WHERE accion = 'account.updated' ORDER BY id`;
  assert.deepEqual(
    audit.map((entry) => entry.datos),
    [{ changed: ["phoneNumber"] }, { changed: ["email"] }],
  );

  assert.equal((await update({}, "")).status, 401);
  assert.equal((await update({}, adminCookie)).body.error.code, "NOT_CLIENT");
});

test("a client cancels its pending or in-process order and the reserved units return to stock", async () => {
  // one unit came from stock and one is on backorder
  await sql`UPDATE pedido SET estado = 'En proceso' WHERE numero_guia = 'ORDER-A'`;
  await sql`UPDATE detalle_pedido SET unidades_reservadas = 1, contra_pedido = true WHERE numero_guia = 'ORDER-A'`;
  const stock = async () =>
    (
      await sql`SELECT cantidad_disponible FROM producto WHERE codigo_interno = 'ORDERED-001'`
    )[0]!.cantidad_disponible;
  const cancel = (number: string, cookie = clientCookie) =>
    request<{ status: string; error: { code: string } }>(
      `/checkout/orders/${number}/cancel`,
      "POST",
      cookie,
    );

  const cancelled = await cancel("ORDER-A");
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.body.status, "Cancelado");
  assert.equal(await stock(), 5);
  const [line] =
    await sql`SELECT unidades_reservadas FROM detalle_pedido WHERE numero_guia = 'ORDER-A'`;
  assert.equal(line!.unidades_reservadas, 0);
  const [audit] =
    await sql`SELECT actor, accion, datos FROM auditoria WHERE referencia = 'ORDER-A'`;
  assert.deepEqual(
    { ...audit },
    {
      actor: "testclient",
      accion: "order.updated",
      datos: {
        status: { before: "En proceso", after: "Cancelado" },
        cancelledByClient: true,
        restocked: [{ code: "ORDERED-001", units: 1 }],
      },
    },
  );

  // cancelling twice, or a delivered order, changes nothing
  for (const number of ["ORDER-A", "ORDER-B", "ORDER-C"]) {
    const refused = await cancel(number);
    assert.equal(refused.status, 409);
    assert.equal(refused.body.error.code, "ORDER_NOT_CANCELLABLE");
  }
  assert.equal(await stock(), 5);

  assert.equal(
    (await cancel("ORDER-UNKNOWN")).body.error.code,
    "UNKNOWN_ORDER",
  );
  assert.equal((await cancel("ORDER-A", "")).status, 401);
  assert.equal((await cancel("ORDER-A", adminCookie)).status, 403);
});

test("an older pending line without a reserved count returns all its units", async () => {
  const cancelled = await request<{ status: string }>(
    "/checkout/orders/ORDER-A/cancel",
    "POST",
    clientCookie,
  );
  assert.equal(cancelled.status, 200);
  const [product] =
    await sql`SELECT cantidad_disponible FROM producto WHERE codigo_interno = 'ORDERED-001'`;
  assert.equal(product!.cantidad_disponible, 6);
});

test("an administrator cancelling a pending or in-process order restocks it, but not a shipped one", async () => {
  await sql`UPDATE detalle_pedido SET unidades_reservadas = 2 WHERE numero_guia = 'ORDER-A'`;
  const stock = async () =>
    (
      await sql`SELECT cantidad_disponible FROM producto WHERE codigo_interno = 'ORDERED-001'`
    )[0]!.cantidad_disponible;
  const cancel = (number: string) =>
    request(`/orders/view/${number}`, "PATCH", adminCookie, {
      status: "Cancelado",
      deliveryDate: null,
    });

  assert.equal((await cancel("ORDER-A")).status, 200);
  assert.equal(await stock(), 6);
  const [logged] = await sql`
    SELECT m.registrado_por, c.estado_anterior, c.estado_nuevo
    FROM modificacion_pedido m JOIN cambio_pedido c ON c.id_modificacion = m.id
    WHERE m.numero_guia = 'ORDER-A' AND c.tipo = 'Estado'`;
  assert.equal(logged!.registrado_por, "testadmin");
  assert.equal(logged!.estado_anterior, "Pendiente");
  assert.equal(logged!.estado_nuevo, "Cancelado");

  // a shipped order keeps its stock: the units already left the warehouse
  // lines are only added while the order is open, so it is shipped afterwards
  await sql`INSERT INTO pedido (numero_guia, nombre_usuario, fecha_solicitud, estado, metodo_pago, nombre_canton, nombre_distrito, senias)
    VALUES ('ORDER-D', 'testclient', '2026-11-04', 'Pendiente', 'SINPE', 'Central', 'Carmen', 'Test address')`;
  await sql`INSERT INTO detalle_pedido (numero_guia, codigo_interno, cantidad, precio_unitario, contra_pedido, unidades_reservadas, costo_unitario, nombre_producto, nombre_categoria)
    VALUES ('ORDER-D', 'ORDERED-001', 3, 31.25, false, 3, 22.60, 'ORDERED-001', 'Games')`;
  await sql`UPDATE pedido SET estado = 'Enviado' WHERE numero_guia = 'ORDER-D'`;
  assert.equal((await cancel("ORDER-D")).status, 200);
  assert.equal(await stock(), 6);
});

test("top products rank by units and by amount, and list active products without recent sales", async () => {
  await sql`INSERT INTO pedido (numero_guia, nombre_usuario, fecha_solicitud, estado, metodo_pago, nombre_canton, nombre_distrito, senias)
    VALUES ('ORDER-E', 'testclient', '2026-11-05', 'En proceso', 'SINPE', 'Central', 'Carmen', 'Test address')`;
  await sql`INSERT INTO detalle_pedido (numero_guia, codigo_interno, cantidad, precio_unitario, contra_pedido, costo_unitario, nombre_producto, nombre_categoria)
    VALUES ('ORDER-E', 'GAM-001', 5, 10.00, false, 22.60, 'GAM-001', 'Games')`;
  await sql`UPDATE producto SET nombre = 'Renamed GAM-001' WHERE codigo_interno = 'GAM-001'`;
  // a product of an inactive family is not for sale, so it is not listed
  await sql`UPDATE categoria SET activo = false WHERE nombre_categoria = 'Other'`;
  type Report = {
    totalUnits: number;
    totalAmount: number;
    byUnits: { code: string; name: string; units: number }[];
    byAmount: { code: string; amount: number }[];
    idle: { code: string; lastSale: string | null }[];
    error: { errors?: { code: string }[] };
  };
  const report = (days: string) =>
    request<Report>(
      `/admin/reports/top-products?from=2026-11-01&to=2026-11-30&days=${days}`,
    );

  const wide = await report("3650");
  assert.equal(wide.status, 200);
  // the cancelled order is not a sale
  assert.equal(wide.body.totalUnits, 9);
  assert.equal(wide.body.totalAmount, 175);
  assert.deepEqual(
    wide.body.byUnits.map((row) => [row.code, row.name, row.units]),
    [
      ["GAM-001", "GAM-001", 5],
      ["ORDERED-001", "ORDERED-001", 4],
    ],
  );
  assert.deepEqual(
    wide.body.byAmount.map((row) => [row.code, row.amount]),
    [
      ["ORDERED-001", 125],
      ["GAM-001", 50],
    ],
  );
  // GAM-002 is inactive and OTH-001 belongs to an inactive family
  assert.deepEqual(
    wide.body.idle.map((row) => [row.code, row.lastSale]),
    [
      ["DELETE-001", null],
      ["ROLL-001", null],
    ],
  );

  const narrow = await report("1");
  assert.deepEqual(
    narrow.body.idle.map((row) => [row.code, row.lastSale]),
    [
      ["DELETE-001", null],
      ["ROLL-001", null],
      ["ORDERED-001", "2026-11-03"],
      ["GAM-001", "2026-11-05"],
    ],
  );

  for (const days of ["0", "3651", "2.5", "abc"]) {
    const invalid = await report(days);
    assert.equal(invalid.status, 400);
    assert.deepEqual(
      invalid.body.error.errors?.map((e) => e.code),
      ["INVALID_REPORT_DAYS"],
    );
  }
});

test("the clients list shows each client with its category and order count", async () => {
  await sql`INSERT INTO usuario VALUES ('another', 'another@example.invalid', 'unused')`;
  await sql`INSERT INTO cliente VALUES ('another', 'OTHER-ID', 'Ana Client', '8888-8888', 'frecuente')`;

  const list = await request<
    {
      username: string;
      name: string;
      email: string;
      phoneNumber: string;
      category: string;
      orders: number;
    }[]
  >("/admin/clients");
  assert.equal(list.status, 200);
  // by name, administrators left out, cancelled orders counted
  assert.deepEqual(list.body, [
    {
      username: "another",
      name: "Ana Client",
      email: "another@example.invalid",
      phoneNumber: "8888-8888",
      category: "frecuente",
      orders: 0,
    },
    {
      username: "testclient",
      name: "Test Client",
      email: "client@example.invalid",
      phoneNumber: "",
      category: "regular",
      orders: 3,
    },
  ]);

  const detail = await request<{
    client: { username: string; orders: number };
    orders: { trackingNumber: string; customerUsername: string }[];
  }>("/admin/clients/testclient");
  assert.equal(detail.status, 200);
  assert.equal(detail.body.client.orders, 3);
  assert.deepEqual(
    detail.body.orders.map((order) => order.trackingNumber),
    ["ORDER-B", "ORDER-A", "ORDER-C"],
  );
  const empty = await request<{ orders: unknown[] }>("/admin/clients/another");
  assert.deepEqual(empty.body.orders, []);

  for (const path of ["/admin/clients/nobody", "/admin/clients/testadmin"]) {
    const missing = await request(path);
    assert.equal(missing.status, 404, path);
    assert.equal(missing.body.error.code, "UNKNOWN_CLIENT");
  }
  for (const path of ["/admin/clients", "/admin/clients/testclient"]) {
    assert.equal((await request(path, "GET", clientCookie)).status, 403);
    assert.equal((await request(path, "GET", "")).status, 401);
  }
});
