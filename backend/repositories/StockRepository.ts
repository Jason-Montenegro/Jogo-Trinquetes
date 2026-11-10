import { desc, eq } from "drizzle-orm";
import { db } from "../db/index.ts";
import { actualizacionStock, producto } from "../db/schema.ts";
import {
  MAX_STOCK,
  stockDelta,
  type StockOperation,
  type StockUpdateRecord,
} from "../models/StockUpdate.ts";

type StockUpdateRow = typeof actualizacionStock.$inferSelect;

const OPERATION_BY_COLUMN = {
  Entrada: "add",
  Salida: "remove",
} as const satisfies Record<StockUpdateRow["operacion"], StockOperation>;

const COLUMN_BY_OPERATION = {
  add: "Entrada",
  remove: "Salida",
} as const satisfies Record<StockOperation, StockUpdateRow["operacion"]>;

const toRecord = (row: StockUpdateRow): StockUpdateRecord => ({
  id: row.id,
  operation: OPERATION_BY_COLUMN[row.operacion],
  quantity: row.cantidad,
  date: row.fechaActualizacion,
  recordedAt: row.fechaRegistro,
  recordedBy: row.registradoPor,
});

export type StockUpdateResult =
  | { status: "recorded"; update: StockUpdateRecord; availableQuantity: number }
  | { status: "not_found" }
  | { status: "insufficient"; availableQuantity: number }
  | { status: "limit_exceeded" };

const StockRepository = {
  // the record and the new available quantity are stored together or not at
  // all; the product lock keeps two updates from reading the same quantity
  record: async (
    internalCode: string,
    update: { operation: StockOperation; quantity: number; date: string },
    recordedBy: string,
  ): Promise<StockUpdateResult> => {
    return db.transaction(async (tx) => {
      const [product] = await tx
        .select({ quantity: producto.cantidadDisponible })
        .from(producto)
        .where(eq(producto.codigoInterno, internalCode))
        .for("update");
      if (!product) return { status: "not_found" };

      const availableQuantity =
        product.quantity + stockDelta(update.operation, update.quantity);
      if (availableQuantity < 0)
        return { status: "insufficient", availableQuantity: product.quantity };
      if (availableQuantity > MAX_STOCK) return { status: "limit_exceeded" };

      await tx
        .update(producto)
        .set({ cantidadDisponible: availableQuantity })
        .where(eq(producto.codigoInterno, internalCode));
      const [row] = await tx
        .insert(actualizacionStock)
        .values({
          codigoInterno: internalCode,
          operacion: COLUMN_BY_OPERATION[update.operation],
          cantidad: update.quantity,
          fechaActualizacion: update.date,
          registradoPor: recordedBy,
        })
        .returning();
      return { status: "recorded", update: toRecord(row!), availableQuantity };
    });
  },

  // newest first: by the date the stock moved, then by registration order
  findByProduct: async (internalCode: string): Promise<StockUpdateRecord[]> => {
    const rows = await db
      .select()
      .from(actualizacionStock)
      .where(eq(actualizacionStock.codigoInterno, internalCode))
      .orderBy(
        desc(actualizacionStock.fechaActualizacion),
        desc(actualizacionStock.id),
      );
    return rows.map(toRecord);
  },
};

export default StockRepository;
