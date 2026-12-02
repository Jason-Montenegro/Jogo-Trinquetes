import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "../db/index.ts";
import {
  auditoria,
  categoria,
  clasifica,
  cliente,
  producto,
} from "../db/schema.ts";
import { TAX_RATE } from "../models/Product.ts";

export async function clientFamilyMatrix(from: string, to: string) {
  return db.transaction(
    async (tx) => {
      const customers = await tx
        .select({
          username: cliente.nombreUsuario,
          name: cliente.nombreCompleto,
        })
        .from(cliente)
        .orderBy(asc(cliente.nombreCompleto), asc(cliente.nombreUsuario));
      const categories = await tx
        .select({ name: categoria.nombreCategoria })
        .from(categoria)
        .orderBy(asc(categoria.nombreCategoria));
      const sales = await tx.execute<{
        username: string;
        family: string;
        cents: string;
      }>(sql`
      SELECT p.nombre_usuario AS username,
             coalesce(c.nombre_categoria, pe.categorias ->> 0, 'Sin familia') AS family,
             sum(d.cantidad * d.precio_unitario * 100)::text AS cents
      FROM pedido p
      JOIN detalle_pedido d USING (numero_guia)
      LEFT JOIN LATERAL (
        SELECT min(nombre_categoria) AS nombre_categoria
        FROM clasifica WHERE codigo_interno = d.codigo_interno
      ) c ON true
      LEFT JOIN producto_eliminado pe ON pe.id = d.id_producto_eliminado
      WHERE p.estado <> 'Cancelado' AND p.fecha_solicitud BETWEEN ${from}::date AND ${to}::date
      GROUP BY 1, 2
    `);
      const families = [
        ...new Set([
          ...categories.map((row) => row.name),
          ...sales.map((row) => row.family),
        ]),
      ].sort();
      const columns = new Map(families.map((family, index) => [family, index]));
      const amounts = new Map<string, number[]>();
      const totals = families.map(() => 0);

      for (const sale of sales) {
        const values = amounts.get(sale.username) ?? families.map(() => 0);
        const index = columns.get(sale.family)!;
        const cents = Number(sale.cents);
        values[index] = cents;
        totals[index] = (totals[index] ?? 0) + cents;
        amounts.set(sale.username, values);
      }
      const rows = customers.map((customer) => {
        const values = amounts.get(customer.username) ?? families.map(() => 0);
        return {
          ...customer,
          amounts: values.map((value) => value / 100),
          total: values.reduce((sum, value) => sum + value, 0) / 100,
        };
      });
      return {
        families,
        rows,
        totals: totals.map((value) => value / 100),
        total: totals.reduce((sum, value) => sum + value, 0) / 100,
      };
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}

export async function inventoryValue() {
  const productFamilies = db
    .select({
      code: clasifica.codigoInterno,
      family: sql<string>`min(${clasifica.nombreCategoria})`.as("family"),
    })
    .from(clasifica)
    .groupBy(clasifica.codigoInterno)
    .as("families");
  const products = await db
    .select({
      code: producto.codigoInterno,
      name: producto.nombre,
      family: sql<string>`coalesce(${productFamilies.family}, 'Sin familia')`,
      quantity: producto.cantidadDisponible,
      minimum: producto.umbralStock,
      costCents: sql<string>`round(${producto.costoItem} * (1 + coalesce(${producto.costoImportacion}, 0) / 100), 2) * 100`,
    })
    .from(producto)
    .leftJoin(productFamilies, eq(producto.codigoInterno, productFamilies.code))
    .orderBy(
      asc(productFamilies.family),
      asc(producto.nombre),
      asc(producto.codigoInterno),
    );

  const families = new Map<string, number>();
  let totalCents = 0;
  const rows = products.map(({ costCents, ...row }) => {
    const cents = row.quantity * Number(costCents);
    totalCents += cents;
    families.set(row.family, (families.get(row.family) ?? 0) + cents);
    return {
      ...row,
      unitCost: Number(costCents) / 100,
      value: cents / 100,
      lowStock: row.quantity < row.minimum,
    };
  });
  return {
    rows,
    families: Array.from(families, ([family, cents]) => ({
      family,
      value: cents / 100,
    })),
    total: totalCents / 100,
  };
}

type MarginTotals = { sale: number; cost: number };

// Profit margin over cost, the same base as the percentage configured in a family.
function withMargin<T extends MarginTotals>(row: T, configured: number | null) {
  const profit = row.sale - row.cost;
  return {
    ...row,
    sale: row.sale / 100,
    cost: row.cost / 100,
    profit: profit / 100,
    margin: row.cost > 0 ? (profit / row.cost) * 100 : null,
    configured,
  };
}

// Sale is the price stored in each order line without IVA. Cost is the current
// product cost with import, or the archived one for deleted products.
export async function marginByFamily(from: string, to: string) {
  return db.transaction(
    async (tx) => {
      const categories = await tx
        .select({
          name: categoria.nombreCategoria,
          margin: categoria.margenGanancia,
        })
        .from(categoria);
      const lines = await tx.execute<{
        code: string;
        name: string;
        family: string;
        sale: string;
        cost: string;
      }>(sql`
      SELECT coalesce(pr.codigo_interno, pe.codigo_interno) AS code,
             coalesce(pr.nombre, pe.nombre) AS name,
             coalesce(c.nombre_categoria, pe.categorias ->> 0, 'Sin familia') AS family,
             sum(d.cantidad * round(d.precio_unitario / (1 + ${TAX_RATE}::numeric / 100), 2) * 100)::text AS sale,
             sum(d.cantidad * round(
               coalesce(pr.costo_item, pe.costo_item)
               * (1 + coalesce(pr.costo_importacion, pe.costo_importacion, 0) / 100), 2) * 100)::text AS cost
      FROM pedido p
      JOIN detalle_pedido d USING (numero_guia)
      LEFT JOIN producto pr ON pr.codigo_interno = d.codigo_interno
      LEFT JOIN producto_eliminado pe ON pe.id = d.id_producto_eliminado
      LEFT JOIN LATERAL (
        SELECT min(nombre_categoria) AS nombre_categoria
        FROM clasifica WHERE codigo_interno = d.codigo_interno
      ) c ON true
      WHERE p.estado <> 'Cancelado' AND p.fecha_solicitud BETWEEN ${from}::date AND ${to}::date
      GROUP BY 1, 2, 3
    `);
      const configured = new Map(
        categories.map((row) => [row.name, Number(row.margin)]),
      );
      const families = new Map<string, MarginTotals>();
      const total: MarginTotals = { sale: 0, cost: 0 };
      const products = lines.map((line) => {
        const sale = Math.round(Number(line.sale));
        const cost = Math.round(Number(line.cost));
        const family = families.get(line.family) ?? { sale: 0, cost: 0 };
        family.sale += sale;
        family.cost += cost;
        families.set(line.family, family);
        total.sale += sale;
        total.cost += cost;
        return withMargin(
          { code: line.code, name: line.name, family: line.family, sale, cost },
          configured.get(line.family) ?? null,
        );
      });
      return {
        families: Array.from(families, ([family, totals]) =>
          withMargin({ family, ...totals }, configured.get(family) ?? null),
        ).sort((left, right) => right.sale - left.sale),
        products: products.sort(
          (left, right) =>
            left.family.localeCompare(right.family) ||
            right.sale - left.sale ||
            left.name.localeCompare(right.name),
        ),
        total: withMargin(total, null),
      };
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}

const TOP_SIZE = 10;
const DAY_MS = 24 * 60 * 60 * 1000;
const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);

// Best sellers by units and by amount (IVA included, like the other sales
// reports) between from and to, and the products for sale in the store
// without sales in the last `days` days, today included. Cancelled orders
// are not sales.
export async function topProducts(
  from: string,
  to: string,
  days: number,
  today: string,
) {
  const since = new Date(Date.parse(today) - (days - 1) * DAY_MS)
    .toISOString()
    .slice(0, 10);
  return db.transaction(
    async (tx) => {
      const sales = await tx.execute<{
        code: string;
        name: string;
        family: string;
        deleted: boolean;
        units: string;
        cents: string;
      }>(sql`
      SELECT coalesce(pr.codigo_interno, pe.codigo_interno) AS code,
             coalesce(pr.nombre, pe.nombre) AS name,
             coalesce(c.nombre_categoria, pe.categorias ->> 0, 'Sin familia') AS family,
             pe.id IS NOT NULL AS deleted,
             sum(d.cantidad)::text AS units,
             sum(d.cantidad * d.precio_unitario * 100)::text AS cents
      FROM pedido p
      JOIN detalle_pedido d USING (numero_guia)
      LEFT JOIN producto pr ON pr.codigo_interno = d.codigo_interno
      LEFT JOIN producto_eliminado pe ON pe.id = d.id_producto_eliminado
      LEFT JOIN LATERAL (
        SELECT min(nombre_categoria) AS nombre_categoria
        FROM clasifica WHERE codigo_interno = d.codigo_interno
      ) c ON true
      WHERE p.estado <> 'Cancelado' AND p.fecha_solicitud BETWEEN ${from}::date AND ${to}::date
      GROUP BY 1, 2, 3, 4
    `);
      const idle = await tx.execute<{
        code: string;
        name: string;
        family: string;
        stock: number;
        last_sale: string | null;
      }>(sql`
      SELECT pr.codigo_interno AS code,
             pr.nombre AS name,
             coalesce(c.nombre_categoria, 'Sin familia') AS family,
             pr.cantidad_disponible AS stock,
             to_char(max(p.fecha_solicitud), 'YYYY-MM-DD') AS last_sale
      FROM producto pr
      LEFT JOIN LATERAL (
        SELECT min(nombre_categoria) AS nombre_categoria
        FROM clasifica WHERE codigo_interno = pr.codigo_interno
      ) c ON true
      LEFT JOIN detalle_pedido d ON d.codigo_interno = pr.codigo_interno
      LEFT JOIN pedido p ON p.numero_guia = d.numero_guia AND p.estado <> 'Cancelado'
      WHERE pr.activo
        -- only products shown in the store: those with an active family
        AND EXISTS (
          SELECT 1 FROM clasifica cl
          JOIN categoria ca USING (nombre_categoria)
          WHERE cl.codigo_interno = pr.codigo_interno AND ca.activo
        )
      GROUP BY pr.codigo_interno, pr.nombre, c.nombre_categoria, pr.cantidad_disponible
      HAVING max(p.fecha_solicitud) IS NULL OR max(p.fecha_solicitud) < ${since}::date
    `);

      const rows = sales.map((row) => ({
        code: row.code,
        name: row.name,
        family: row.family,
        deleted: row.deleted,
        units: Number(row.units),
        cents: Math.round(Number(row.cents)),
      }));
      // ties go to the other measure, then to the name
      const top = (key: "units" | "cents") => {
        const other = key === "units" ? "cents" : "units";
        return [...rows]
          .sort(
            (left, right) =>
              right[key] - left[key] ||
              right[other] - left[other] ||
              left.name.localeCompare(right.name),
          )
          .slice(0, TOP_SIZE)
          .map(({ cents, ...row }) => ({ ...row, amount: cents / 100 }));
      };
      return {
        from,
        to,
        days,
        since,
        totalUnits: rows.reduce((sum, row) => sum + row.units, 0),
        totalAmount: rows.reduce((sum, row) => sum + row.cents, 0) / 100,
        productsWithSales: rows.length,
        byUnits: top("units"),
        byAmount: top("cents"),
        // never sold first, then the longest without sales
        idle: idle
          .map((row) => ({
            code: row.code,
            name: row.name,
            family: row.family,
            stock: Number(row.stock),
            lastSale: row.last_sale,
            daysWithoutSales: row.last_sale
              ? daysBetween(row.last_sale, today)
              : null,
          }))
          .sort(
            (left, right) =>
              (left.lastSale ?? "").localeCompare(right.lastSale ?? "") ||
              left.name.localeCompare(right.name),
          ),
      };
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}

export function orderHistory(number: string) {
  return db
    .select({
      id: auditoria.id,
      actor: auditoria.actor,
      date: auditoria.fecha,
      changes: auditoria.datos,
    })
    .from(auditoria)
    .where(
      and(
        eq(auditoria.referencia, number),
        eq(auditoria.accion, "order.updated"),
      ),
    )
    .orderBy(desc(auditoria.id));
}
