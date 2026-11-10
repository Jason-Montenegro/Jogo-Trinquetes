import { and, eq } from "drizzle-orm";

import { db } from "../db/index.ts";
import { carrito, detalleCarrito } from "../db/schema.ts";

export type CartRow = {
  internalCode: string;
  quantity: number;
};

const CartRepository = {
  findItems: async (username: string): Promise<CartRow[]> => {
    const rows = await db
      .select()
      .from(detalleCarrito)
      .where(eq(detalleCarrito.nombreUsuario, username));
    return rows.map((row) => ({
      internalCode: row.codigoInterno,
      quantity: row.cantidad,
    }));
  },

  // creates the cart the first time the client adds something
  // and stores the absolute quantity of the product
  setQuantity: async (
    username: string,
    internalCode: string,
    quantity: number,
  ): Promise<void> => {
    await db.transaction(async (tx) => {
      await tx
        .insert(carrito)
        .values({ nombreUsuario: username })
        .onConflictDoNothing();
      await tx
        .insert(detalleCarrito)
        .values({
          nombreUsuario: username,
          codigoInterno: internalCode,
          cantidad: quantity,
        })
        .onConflictDoUpdate({
          target: [detalleCarrito.nombreUsuario, detalleCarrito.codigoInterno],
          set: { cantidad: quantity },
        });
    });
  },

  findItem: async (
    username: string,
    internalCode: string,
  ): Promise<CartRow | null> => {
    const [row] = await db
      .select()
      .from(detalleCarrito)
      .where(
        and(
          eq(detalleCarrito.nombreUsuario, username),
          eq(detalleCarrito.codigoInterno, internalCode),
        ),
      );
    return row
      ? { internalCode: row.codigoInterno, quantity: row.cantidad }
      : null;
  },

  remove: async (username: string, internalCode: string): Promise<void> => {
    await db
      .delete(detalleCarrito)
      .where(
        and(
          eq(detalleCarrito.nombreUsuario, username),
          eq(detalleCarrito.codigoInterno, internalCode),
        ),
      );
  },
};

export default CartRepository;
