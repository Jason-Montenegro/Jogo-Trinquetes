import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "../db/index.ts";
import {
  auditoria,
  categoria,
  clasifica,
  cliente,
  producto,
} from "../db/schema.ts";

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
