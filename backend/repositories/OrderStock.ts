import { and, asc, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "../db/index.ts";
import { detallePedido, producto } from "../db/schema.ts";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

// Until it is shipped, an order holds the units it took from stock, so
// cancelling it in these states returns them to their products.
export const RESTOCK_ON_CANCEL_STATUSES = ["Pendiente", "En proceso"];

// Returns the units taken from stock by a cancelled order to their products,
// like lowering a quantity does. Units on backorder were never taken, and
// lines of deleted products have no product to return them to. Runs inside
// the caller's transaction, after the order row is locked.
export async function releaseReservedStock(
  tx: Transaction,
  trackingNumber: string,
): Promise<{ code: string; units: number }[]> {
  const lines = await tx
    .select()
    .from(detallePedido)
    .where(
      and(
        eq(detallePedido.numeroGuia, trackingNumber),
        isNotNull(detallePedido.codigoInterno),
      ),
    )
    // in code order, so concurrent cancellations lock products in the same order
    .orderBy(asc(detallePedido.codigoInterno));
  const restocked: { code: string; units: number }[] = [];
  for (const line of lines) {
    // older lines without the count reserved all units unless on backorder
    const units =
      line.unidadesReservadas ?? (line.contraPedido ? 0 : line.cantidad);
    if (units <= 0) continue;
    await tx
      .update(producto)
      .set({
        cantidadDisponible: sql`${producto.cantidadDisponible} + ${units}`,
      })
      .where(eq(producto.codigoInterno, line.codigoInterno!));
    await tx
      .update(detallePedido)
      .set({ unidadesReservadas: 0 })
      .where(eq(detallePedido.id, line.id));
    restocked.push({ code: line.codigoInterno!, units });
  }
  return restocked;
}
