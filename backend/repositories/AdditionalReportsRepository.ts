import {
  and,
  asc,
  between,
  desc,
  eq,
  exists,
  isNull,
  lt,
  max,
  ne,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { db } from "../db/index.ts";
import {
  categoria,
  cliente,
  clasifica,
  detallePedido,
  pedido,
  producto,
  productoEliminado,
  productoEstadoInventario,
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
      const family = sql<string>`coalesce(${detallePedido.nombreCategoria}, ${productoEliminado.categorias} ->> 0, 'Sin familia')`;
      const sales = await tx
        .select({
          username: pedido.nombreUsuario,
          family,
          cents: sql<string>`sum(${detallePedido.cantidad} * ${detallePedido.precioUnitario} * 100)::text`,
        })
        .from(pedido)
        .innerJoin(
          detallePedido,
          eq(detallePedido.numeroGuia, pedido.numeroGuia),
        )
        .leftJoin(
          productoEliminado,
          eq(productoEliminado.id, detallePedido.idProductoEliminado),
        )
        .where(
          and(
            ne(pedido.estado, "Cancelado"),
            between(pedido.fechaSolicitud, from, to),
          ),
        )
        .groupBy(pedido.nombreUsuario, family);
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

type InventoryState = {
  code: string;
  name: string;
  family: string;
  quantity: number;
  minimum: number;
  unitCost: string;
};

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function inventoryStates(
  tx: Transaction,
  cutoff: SQL,
): Promise<InventoryState[]> {
  const latest = tx
    .selectDistinctOn([productoEstadoInventario.codigoInterno], {
      code: productoEstadoInventario.codigoInterno,
      name: productoEstadoInventario.nombreProducto,
      // a raw SQL column of a subquery needs an alias for the outer query to use it
      family:
        sql<string>`coalesce(${productoEstadoInventario.nombreCategoria}, 'Sin familia')`.as(
          "family",
        ),
      quantity: productoEstadoInventario.cantidadDisponible,
      minimum: productoEstadoInventario.umbralStock,
      unitCost: productoEstadoInventario.costoUnitario,
      deleted: productoEstadoInventario.eliminado,
    })
    .from(productoEstadoInventario)
    .where(lt(productoEstadoInventario.fecha, cutoff))
    .orderBy(
      productoEstadoInventario.codigoInterno,
      desc(productoEstadoInventario.fecha),
      desc(productoEstadoInventario.id),
    )
    .as("latest_inventory_state");
  return tx
    .select({
      code: latest.code,
      name: latest.name,
      family: latest.family,
      quantity: latest.quantity,
      minimum: latest.minimum,
      unitCost: latest.unitCost,
    })
    .from(latest)
    .where(eq(latest.deleted, false));
}

const toCents = (amount: string) => Math.round(Number(amount) * 100);

export async function inventoryValue(from: string, to: string) {
  const start = sql`(${from}::date::timestamp AT TIME ZONE 'America/Costa_Rica')`;
  const end = sql`((${to}::date + INTERVAL '1 day') AT TIME ZONE 'America/Costa_Rica')`;
  return db.transaction(
    async (tx) => {
      const history = await tx
        .select({ id: productoEstadoInventario.id })
        .from(productoEstadoInventario)
        .where(
          and(
            eq(productoEstadoInventario.eliminado, false),
            lt(productoEstadoInventario.fecha, end),
          ),
        )
        .limit(1);
      const startStates = new Map(
        (await inventoryStates(tx, start)).map((state) => [state.code, state]),
      );
      const endStates = new Map(
        (await inventoryStates(tx, end)).map((state) => [state.code, state]),
      );
      const codes = new Set([...startStates.keys(), ...endStates.keys()]);
      const familyCents = new Map<string, { start: number; end: number }>();
      const rows = [...codes].map((code) => {
        const initial = startStates.get(code);
        const final = endStates.get(code);
        const current = (final ?? initial)!;
        const startValueCents = initial
          ? initial.quantity * toCents(initial.unitCost)
          : 0;
        const unitCostCents = toCents(current.unitCost);
        const valueCents = final ? final.quantity * unitCostCents : 0;
        const totals = familyCents.get(current.family) ?? { start: 0, end: 0 };
        familyCents.set(current.family, {
          start: totals.start + startValueCents,
          end: totals.end + valueCents,
        });
        return {
          code,
          name: current.name,
          family: current.family,
          startQuantity: initial?.quantity ?? 0,
          startValue: startValueCents / 100,
          quantity: final?.quantity ?? 0,
          minimum: current.minimum,
          unitCost: unitCostCents / 100,
          value: valueCents / 100,
          lowStock: final ? final.quantity < final.minimum : false,
          deleted: !final,
        };
      });
      rows.sort(
        (left, right) =>
          left.family.localeCompare(right.family) ||
          left.name.localeCompare(right.name) ||
          left.code.localeCompare(right.code),
      );
      const families = Array.from(familyCents, ([family, cents]) => ({
        family,
        startValue: cents.start / 100,
        value: cents.end / 100,
      }));
      const sum = (key: "start" | "end") =>
        [...familyCents.values()].reduce(
          (total, cents) => total + cents[key],
          0,
        );
      return {
        from,
        to,
        historyAvailable: history.length > 0,
        rows,
        families,
        startTotal: sum("start") / 100,
        total: sum("end") / 100,
      };
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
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

export async function marginByFamily(from: string, to: string) {
  return db.transaction(
    async (tx) => {
      const code = sql<string>`coalesce(${detallePedido.codigoInterno}, ${productoEliminado.codigoInterno})`;
      const family = sql<string>`coalesce(${detallePedido.nombreCategoria}, ${productoEliminado.categorias} ->> 0, 'Sin familia')`;
      const saleCents = sql<string>`sum(${detallePedido.cantidad} * round(${detallePedido.precioUnitario} / (1 + ${TAX_RATE}::numeric / 100), 2) * 100)::text`;
      const costCents = sql<string>`sum(${detallePedido.cantidad} * ${detallePedido.costoUnitario} * 100)::text`;
      const configuredMargin = sql<
        string | null
      >`(sum(${detallePedido.cantidad} * ${detallePedido.costoUnitario} * ${detallePedido.margenGananciaVenta}) / nullif(sum(${detallePedido.cantidad} * ${detallePedido.costoUnitario}), 0))::text`;
      const filters = and(
        ne(pedido.estado, "Cancelado"),
        between(pedido.fechaSolicitud, from, to),
      );
      const lines = await tx
        .select({
          code,
          name: detallePedido.nombreProducto,
          family,
          sale: saleCents,
          cost: costCents,
          configured: configuredMargin,
        })
        .from(pedido)
        .innerJoin(
          detallePedido,
          eq(detallePedido.numeroGuia, pedido.numeroGuia),
        )
        .leftJoin(
          productoEliminado,
          eq(productoEliminado.id, detallePedido.idProductoEliminado),
        )
        .where(filters)
        .groupBy(code, detallePedido.nombreProducto, family);
      const familyRows = await tx
        .select({
          family,
          sale: saleCents,
          cost: costCents,
          configured: configuredMargin,
        })
        .from(pedido)
        .innerJoin(
          detallePedido,
          eq(detallePedido.numeroGuia, pedido.numeroGuia),
        )
        .leftJoin(
          productoEliminado,
          eq(productoEliminado.id, detallePedido.idProductoEliminado),
        )
        .where(filters)
        .groupBy(family);
      const products = lines.map((line) => {
        const sale = Math.round(Number(line.sale));
        const cost = Math.round(Number(line.cost));
        return withMargin(
          { code: line.code, name: line.name, family: line.family, sale, cost },
          line.configured === null ? null : Number(line.configured),
        );
      });
      const familyCents = familyRows.map((row) => ({
        family: row.family,
        sale: Math.round(Number(row.sale)),
        cost: Math.round(Number(row.cost)),
        configured: row.configured === null ? null : Number(row.configured),
      }));
      const total = familyCents.reduce(
        (sum, row) => ({
          sale: sum.sale + row.sale,
          cost: sum.cost + row.cost,
        }),
        { sale: 0, cost: 0 },
      );
      return {
        families: familyCents
          .map(({ configured, ...row }) => withMargin(row, configured))
          .sort(
            (left, right) =>
              right.sale - left.sale || left.family.localeCompare(right.family),
          ),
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
      const code = sql<string>`coalesce(${detallePedido.codigoInterno}, ${productoEliminado.codigoInterno})`;
      const family = sql<string>`coalesce(${detallePedido.nombreCategoria}, ${productoEliminado.categorias} ->> 0, 'Sin familia')`;
      const deleted = sql<boolean>`${productoEliminado.id} IS NOT NULL`;
      const sales = await tx
        .select({
          code,
          name: detallePedido.nombreProducto,
          family,
          deleted,
          units: sql<string>`sum(${detallePedido.cantidad})::text`,
          cents: sql<string>`sum(${detallePedido.cantidad} * ${detallePedido.precioUnitario} * 100)::text`,
        })
        .from(pedido)
        .innerJoin(
          detallePedido,
          eq(detallePedido.numeroGuia, pedido.numeroGuia),
        )
        .leftJoin(
          productoEliminado,
          eq(productoEliminado.id, detallePedido.idProductoEliminado),
        )
        .where(
          and(
            ne(pedido.estado, "Cancelado"),
            between(pedido.fechaSolicitud, from, to),
          ),
        )
        .groupBy(code, detallePedido.nombreProducto, family, deleted);
      const familyLookup = tx
        .select({
          code: clasifica.codigoInterno,
          family: sql<string | null>`min(${clasifica.nombreCategoria})`.as(
            "family",
          ),
        })
        .from(clasifica)
        .groupBy(clasifica.codigoInterno)
        .as("product_families");
      const lastSales = tx
        .select({
          code: detallePedido.codigoInterno,
          lastSaleTimestamp: max(pedido.fechaSolicitud).as(
            "last_sale_timestamp",
          ),
        })
        .from(detallePedido)
        .innerJoin(pedido, eq(pedido.numeroGuia, detallePedido.numeroGuia))
        .where(ne(pedido.estado, "Cancelado"))
        .groupBy(detallePedido.codigoInterno)
        .as("last_sales");
      const activeProductFamily = tx
        .select({ value: sql`1` })
        .from(clasifica)
        .innerJoin(
          categoria,
          eq(categoria.nombreCategoria, clasifica.nombreCategoria),
        )
        .where(
          and(
            eq(clasifica.codigoInterno, producto.codigoInterno),
            eq(categoria.activo, true),
          ),
        );
      const idleRows = await tx
        .select({
          code: producto.codigoInterno,
          name: producto.nombre,
          family: sql<string>`coalesce(${familyLookup.family}, 'Sin familia')`,
          stock: producto.cantidadDisponible,
          lastSale: sql<
            string | null
          >`to_char(${lastSales.lastSaleTimestamp}, 'YYYY-MM-DD')`,
        })
        .from(producto)
        .leftJoin(familyLookup, eq(familyLookup.code, producto.codigoInterno))
        .leftJoin(lastSales, eq(lastSales.code, producto.codigoInterno))
        .where(
          and(
            eq(producto.activo, true),
            exists(activeProductFamily),
            or(
              isNull(lastSales.lastSaleTimestamp),
              lt(lastSales.lastSaleTimestamp, since),
            ),
          ),
        );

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
        idle: idleRows
          .map((row) => ({
            code: row.code,
            name: row.name,
            family: row.family,
            stock: Number(row.stock),
            lastSale: row.lastSale,
            daysWithoutSales: row.lastSale
              ? daysBetween(row.lastSale, today)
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
