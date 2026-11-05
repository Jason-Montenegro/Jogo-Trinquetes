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
import type {
  Category,
  CategoryDeactivation,
} from "../repositories/CategoryRepository.ts";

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
  const { default: OrdersRouter } = await import("../routes/orders.route.ts");
  const { default: ProductsRouter } =
    await import("../routes/products.route.ts");
  const { errorHandler, notFoundHandler } =
    await import("../errors/handleError.ts");
  const { default: SessionToken } = await import("../models/SessionToken.ts");
  adminCookie = "session=" + SessionToken.create("testadmin");
  clientCookie = "session=" + SessionToken.create("testclient");
  const app = express();
  app.use(cookieParser());
  app.use("/api/v1/admin", AdminRouter);
  app.use("/api/v1/orders", OrdersRouter);
  app.use("/api/v1/products", ProductsRouter);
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
    `TRUNCATE usuario, categoria_cliente, categoria, provincia, producto, promocion, producto_eliminado RESTART IDENTITY CASCADE`,
  );
  await sql`INSERT INTO usuario VALUES ('testadmin', 'admin@example.invalid', 'unused'), ('testclient', 'client@example.invalid', 'unused')`;
  await sql`INSERT INTO administrador VALUES ('testadmin')`;
  await sql`INSERT INTO categoria_cliente VALUES ('regular')`;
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
    await sql`INSERT INTO producto (codigo_interno, codigo_externo, nombre, descripcion, costo_importacion, costo_item, margen_ganancia, cantidad_disponible, umbral_stock, permite_contra_pedido, activo)
      VALUES (${code}, 'EXT-1', ${code}, 'Test product', 10.25, 20.50, 30.75, 4, 1, true, ${active})`;
    await sql`INSERT INTO clasifica VALUES (${code}, ${category})`;
  }
  await sql`INSERT INTO imagen_producto VALUES ('DELETE-001', '/uploads/products/history-test.png', 'Historical image', true)`;
  await sql`INSERT INTO carrito VALUES ('testclient')`;
  await sql`INSERT INTO detalle_carrito VALUES ('testclient', 'DELETE-001', 1)`;
  for (const [guide, date, status, payment] of [
    ["ORDER-A", "2026-11-03", "Pendiente", "SINPE"],
    ["ORDER-B", "2026-11-03", "Entregado", "Tarjeta"],
    ["ORDER-C", "2026-11-02", "Cancelado", "Efectivo"],
  ]) {
    await sql`INSERT INTO pedido (numero_guia, nombre_usuario, fecha_solicitud, estado, metodo_pago, nombre_canton, nombre_distrito, senias)
      VALUES (${guide!}, 'testclient', ${date!}, ${status!}, ${payment!}, 'Central', 'Carmen', 'Test address')`;
    await sql`INSERT INTO detalle_pedido VALUES (${guide!}, 'ORDERED-001', 2, 31.25, false)`;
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
  await sql`DELETE FROM detalle_pedido`;
  await sql`DELETE FROM pedido`;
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

test("ordered products cannot be permanently deleted", async () => {
  const result = await request(
    "/admin/products/ORDERED-001/permanent",
    "DELETE",
  );
  assert.equal(result.status, 409);
  assert.equal(result.body.error.code, "PRODUCT_HAS_ORDERS");
  assert.equal(
    (await sql`SELECT count(*)::int AS total FROM detalle_pedido`)[0]!.total,
    3,
  );
  assert.equal(
    (await sql`SELECT count(*)::int AS total FROM producto_eliminado`)[0]!
      .total,
    0,
  );
  assert.equal(
    (
      await sql`SELECT activo FROM producto WHERE codigo_interno = 'ORDERED-001'`
    )[0]!.activo,
    true,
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

test("category deactivation affects only its active products and is repeatable", async () => {
  const result = await request<CategoryDeactivation>(
    "/admin/categories/Games/deactivate",
    "PATCH",
  );
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, {
    name: "Games",
    active: false,
    deactivatedProducts: 3,
  });
  const products =
    await sql`SELECT activo FROM producto INNER JOIN clasifica USING (codigo_interno) WHERE nombre_categoria = 'Games'`;
  assert.ok(products.every((product) => product.activo === false));
  assert.equal(
    (
      await sql`SELECT activo FROM producto WHERE codigo_interno = 'OTH-001'`
    )[0]!.activo,
    true,
  );
  assert.equal(
    (await sql`SELECT count(*)::int AS total FROM detalle_pedido`)[0]!.total,
    3,
  );
  assert.equal(
    (
      await request<CategoryDeactivation>(
        "/admin/categories/Games/deactivate",
        "PATCH",
      )
    ).body.deactivatedProducts,
    0,
  );
  const categories = await request<Category[]>("/products/categories");
  assert.ok(
    !categories.body.some(
      (category: { name: string }) => category.name === "Games",
    ),
  );
});

test("empty and unknown categories have controlled responses", async () => {
  assert.deepEqual(
    (await request("/admin/categories/Empty/deactivate", "PATCH")).body,
    { name: "Empty", active: false, deactivatedProducts: 0 },
  );
  assert.equal(
    (await request("/admin/categories/Missing/deactivate", "PATCH")).status,
    404,
  );
  assert.equal(
    (await request("/admin/categories/%20/deactivate", "PATCH")).status,
    400,
  );
  const { default: categories } =
    await import("../repositories/CategoryRepository.ts");
  assert.equal(await categories.findByName("Missing"), null);
});

test("inactive categories reject new products and reactivation but allow inactive edits", async () => {
  await request<CategoryDeactivation>(
    "/admin/categories/Games/deactivate",
    "PATCH",
  );
  const input = {
    category: "Games",
    name: "New product",
    description: "New description",
    itemCost: 20,
    importationCost: 0,
    profitMargin: 10,
    availableQuantity: 2,
    stockThreshold: 1,
    allowsBackToBack: false,
    internalCode: "NEW-001",
  };
  const create = await request("/admin/products", "POST", adminCookie, input);
  assert.equal(create.status, 409);
  assert.equal(create.body.error.code, "CATEGORY_INACTIVE");
  const reactivate = await request(
    "/admin/products/GAM-001",
    "PUT",
    adminCookie,
    { active: true },
  );
  assert.equal(reactivate.status, 409);
  const edit = await request<AdminProductView>(
    "/admin/products/GAM-001",
    "PUT",
    adminCookie,
    {
      category: "Games",
      description: "Still inactive",
    },
  );
  assert.equal(edit.status, 200);
  assert.equal(edit.body.active, false);
  const moved = await request<AdminProductView>(
    "/admin/products/GAM-001",
    "PUT",
    adminCookie,
    {
      category: "Other",
      active: true,
    },
  );
  assert.equal(moved.status, 200);
  assert.equal(moved.body.category, "Other");
  assert.equal(moved.body.active, true);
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

test("a product update failure also rolls back category deactivation", async () => {
  await sql.unsafe(`CREATE FUNCTION fail_product_update() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'forced update failure'; END $$;
    CREATE TRIGGER fail_product_update BEFORE UPDATE ON producto FOR EACH ROW WHEN (OLD.codigo_interno = 'ROLL-001') EXECUTE FUNCTION fail_product_update()`);
  try {
    assert.equal(
      (await request("/admin/categories/Rollback/deactivate", "PATCH")).status,
      500,
    );
    assert.equal(
      (
        await sql`SELECT activo FROM categoria WHERE nombre_categoria = 'Rollback'`
      )[0]!.activo,
      true,
    );
    assert.equal(
      (
        await sql`SELECT activo FROM producto WHERE codigo_interno = 'ROLL-001'`
      )[0]!.activo,
      true,
    );
  } finally {
    await sql.unsafe(
      `DROP TRIGGER fail_product_update ON producto; DROP FUNCTION fail_product_update()`,
    );
  }
});
