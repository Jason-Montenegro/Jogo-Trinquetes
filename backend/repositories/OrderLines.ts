import { asc, eq, inArray } from "drizzle-orm";
import { db } from "../db/index.ts";
import { detallePedido, productoEliminado } from "../db/schema.ts";

type Executor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

// what is left of a product permanently deleted after the sale; the name the
// line was sold as is in nombreProducto, for every line
export type ArchivedLineProduct = {
  image: string | null; // url of its principal image
};

export type OrderLineRow = Omit<
  typeof detallePedido.$inferSelect,
  "codigoInterno"
> & {
  codigoInterno: string; // the live product's code, or the deleted product's
  archived: ArchivedLineProduct | null; // null while the product exists
};

export const findOrderLines = async (
  trackingNumbers: string[],
  executor: Executor = db,
): Promise<OrderLineRow[]> => {
  if (trackingNumbers.length === 0) return [];
  const rows = await executor
    .select({ line: detallePedido, archive: productoEliminado })
    .from(detallePedido)
    .leftJoin(
      productoEliminado,
      eq(productoEliminado.id, detallePedido.idProductoEliminado),
    )
    .where(inArray(detallePedido.numeroGuia, trackingNumbers))
    // a product can have several lines, the newer price after the older
    .orderBy(asc(detallePedido.id));
  return rows.map(({ line, archive }) => ({
    ...line,
    codigoInterno: line.codigoInterno ?? archive?.codigoInterno ?? "",
    archived:
      line.codigoInterno === null && archive
        ? {
            image:
              archive.imagenes.find((image) => image.isPrimary)?.url ?? null,
          }
        : null,
  }));
};
