import { and, asc, eq, inArray, min, sql } from "drizzle-orm";
import { db } from "../db/index.ts";
import {
  categoria,
  clasifica,
  detallePedido,
  pedido,
  producto,
  productoEliminado,
} from "../db/schema.ts";
import { calculateProductPrice } from "../models/Product.ts";
import { applyDiscount } from "../models/ClientDiscount.ts";
import { OrderItemsError } from "../errors/OrderErrors.ts";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type ItemChange =
  { id: number; quantity: number } | { internalCode: string; quantity: number };

// a line that changed: added when before is 0, removed when after is 0
export type ItemChangeDetail = {
  id?: number; // the existing line, absent for added products
  code: string; // the code it was sold under, also for deleted products
  name: string; // the name it was sold as
  unitPrice: number; // USD, IVA included
  before: number;
  after: number;
};

type Product = typeof producto.$inferSelect;
type Line = typeof detallePedido.$inferSelect;
type Sale = Pick<
  typeof detallePedido.$inferInsert,
  | "precioUnitario"
  | "descuentoUnitario"
  | "costoUnitario"
  | "margenGananciaVenta"
  | "nombreProducto"
  | "nombreCategoria"
>;

// what a unit of the product sells for today in an order with this discount; the
// database prices pending orders with the same arithmetic (rvw_precio_venta)
export const currentSale = (
  product: Product,
  family: string | null,
  discountPercentage: number,
): Sale => {
  const pricing = calculateProductPrice(
    Number(product.costoItem),
    Number(product.costoImportacion ?? 0),
    Number(product.margenGanancia),
  );
  const sale = applyDiscount(pricing.price, discountPercentage);
  return {
    precioUnitario: sale.price.toFixed(2),
    descuentoUnitario: sale.discount.toFixed(2),
    costoUnitario: pricing.totalCost.toFixed(2),
    margenGananciaVenta: product.margenGanancia,
    nombreProducto: product.nombre,
    nombreCategoria: family,
  };
};

// whether the line was sold with these values
export const soldAs = (line: Line, sale: Sale): boolean =>
  Number(line.precioUnitario) === Number(sale.precioUnitario) &&
  Number(line.descuentoUnitario) === Number(sale.descuentoUnitario) &&
  Number(line.costoUnitario) === Number(sale.costoUnitario) &&
  Number(line.margenGananciaVenta) === Number(sale.margenGananciaVenta) &&
  line.nombreProducto === sale.nombreProducto &&
  line.nombreCategoria === sale.nombreCategoria;

// the family each product is sold under, as the database reprices pending orders
export const familiesOf = async (
  executor: Transaction | typeof db,
  codes: string[],
): Promise<Map<string, string>> => {
  if (codes.length === 0) return new Map();
  const rows = await executor
    .select({
      code: clasifica.codigoInterno,
      family: min(clasifica.nombreCategoria),
    })
    .from(clasifica)
    .where(inArray(clasifica.codigoInterno, codes))
    .groupBy(clasifica.codigoInterno);
  return new Map(rows.map((row) => [row.code, row.family!]));
};

// Pendiente: the lines follow their products, so they are brought up to date
// first and every change is at today's values. En proceso: a line keeps what it
// was sold with, so units added to a line whose product changed since go to a
// line with today's values; removed units come off the line they were sold on.
export async function changeOrderItems(
  tx: Transaction,
  number: string,
  changes: ItemChange[],
  actor: string,
) {
  const [order] = await tx
    .select({
      status: pedido.estado,
      discountPercentage: pedido.porcentajeDescuento,
    })
    .from(pedido)
    .where(eq(pedido.numeroGuia, number));
  // added products get the discount the client had when the order was placed
  const discountPercentage = Number(order?.discountPercentage ?? 0);
  if (order?.status === "Pendiente")
    await tx.execute(
      sql`select rvw_detalle_pedido_pendiente(null, ${number}, ${actor})`,
    );

  const rows = await tx
    .select({
      line: detallePedido,
      archivedCode: productoEliminado.codigoInterno,
    })
    .from(detallePedido)
    .leftJoin(
      productoEliminado,
      eq(productoEliminado.id, detallePedido.idProductoEliminado),
    )
    .where(eq(detallePedido.numeroGuia, number))
    .orderBy(asc(detallePedido.id));
  const lines = rows.map((row) => row.line);
  const archivedCode = new Map(
    rows.map((row) => [row.line.id, row.archivedCode]),
  );
  const edits = new Map<number, number>();
  const additions = changes.filter((item) => "internalCode" in item);

  for (const item of changes) {
    if (!("id" in item)) continue;
    if (edits.has(item.id) || !lines.some((line) => line.id === item.id))
      throw new OrderItemsError("Invalid or repeated order line");
    edits.set(item.id, item.quantity);
  }

  const requested = new Map(
    additions.map((item) => [item.internalCode, item.quantity]),
  );
  if (
    requested.size !== additions.length ||
    lines.some(
      (line) => line.codigoInterno && requested.has(line.codigoInterno),
    )
  )
    throw new OrderItemsError("A product can only appear once in the order");
  if (
    !lines.some((line) => (edits.get(line.id) ?? line.cantidad) > 0) &&
    additions.length === 0
  )
    throw new OrderItemsError("The order must have at least one product");

  const isChanged = (line: Line) =>
    edits.has(line.id) && edits.get(line.id) !== line.cantidad;
  const codes = [
    ...new Set([
      ...lines
        .filter(isChanged)
        .flatMap((line) => (line.codigoInterno ? [line.codigoInterno] : [])),
      ...requested.keys(),
    ]),
  ];
  const products = codes.length
    ? await tx
        .select()
        .from(producto)
        .where(inArray(producto.codigoInterno, codes))
        .orderBy(asc(producto.codigoInterno))
        .for("update")
    : [];
  const productByCode = new Map(
    products.map((item) => [item.codigoInterno, item]),
  );
  const families = await familiesOf(tx, codes);

  // units that go to a new line at today's values, per product
  const moved = new Map<string, number>();
  if (order?.status === "En proceso")
    for (const line of lines) {
      const increase = (edits.get(line.id) ?? line.cantidad) - line.cantidad;
      const product = productByCode.get(line.codigoInterno ?? "");
      if (increase <= 0 || !product?.activo) continue;
      const today = currentSale(
        product,
        families.get(product.codigoInterno) ?? line.nombreCategoria,
        discountPercentage,
      );
      if (soldAs(line, today)) continue;
      edits.set(line.id, line.cantidad);
      // a line of the order already sold at today's values takes them
      const current = lines.find(
        (other) =>
          other.codigoInterno === line.codigoInterno && soldAs(other, today),
      );
      if (current)
        edits.set(
          current.id,
          (edits.get(current.id) ?? current.cantidad) + increase,
        );
      else
        moved.set(
          product.codigoInterno,
          (moved.get(product.codigoInterno) ?? 0) + increase,
        );
    }

  const details: ItemChangeDetail[] = [];
  let deltaCents = 0;

  for (const line of lines.filter(isChanged)) {
    const quantity = edits.get(line.id)!;
    const product = productByCode.get(line.codigoInterno ?? "");
    const originalReserved =
      line.unidadesReservadas ?? (line.contraPedido ? null : line.cantidad);
    if (product && originalReserved === null)
      throw new OrderItemsError(
        "The reserved stock for an older backorder is unknown",
      );

    const increase = Math.max(0, quantity - line.cantidad);
    if (increase > 0 && (!product || !product.activo))
      throw new OrderItemsError("This product cannot be added to the order");
    const taken = Math.min(increase, product?.cantidadDisponible ?? 0);
    if (taken < increase && !product?.permiteContraPedido)
      throw new OrderItemsError("Insufficient stock");
    const reserved = Math.min(quantity, (originalReserved ?? 0) + taken);
    if (product) {
      const stock =
        product.cantidadDisponible + (originalReserved ?? 0) - reserved;
      if (stock > 2147483647)
        throw new OrderItemsError("Stock exceeds its limit");
      // kept in step: several lines can share the product
      product.cantidadDisponible = stock;
      await tx
        .update(producto)
        .set({ cantidadDisponible: stock })
        .where(eq(producto.codigoInterno, product.codigoInterno));
    }
    if (quantity === 0) {
      await tx.delete(detallePedido).where(eq(detallePedido.id, line.id));
    } else {
      await tx
        .update(detallePedido)
        .set({
          cantidad: quantity,
          unidadesReservadas: originalReserved === null ? null : reserved,
          contraPedido:
            originalReserved === null ? line.contraPedido : reserved < quantity,
        })
        .where(eq(detallePedido.id, line.id));
    }
    deltaCents +=
      (quantity - line.cantidad) *
      Math.round(Number(line.precioUnitario) * 100);
    details.push({
      id: line.id,
      code: line.codigoInterno ?? archivedCode.get(line.id) ?? "",
      name: line.nombreProducto,
      unitPrice: Number(line.precioUnitario),
      before: line.cantidad,
      after: quantity,
    });
  }

  // a new line takes what it can from stock and the rest is a backorder
  const addLine = async (product: Product, quantity: number, sale: Sale) => {
    const reserved = Math.min(quantity, product.cantidadDisponible);
    if (reserved < quantity && !product.permiteContraPedido)
      throw new OrderItemsError(
        `Existencias insuficientes: ${product.codigoInterno}`,
      );
    product.cantidadDisponible -= reserved;
    await tx
      .update(producto)
      .set({ cantidadDisponible: product.cantidadDisponible })
      .where(eq(producto.codigoInterno, product.codigoInterno));
    await tx.insert(detallePedido).values({
      numeroGuia: number,
      codigoInterno: product.codigoInterno,
      cantidad: quantity,
      unidadesReservadas: reserved,
      contraPedido: reserved < quantity,
      ...sale,
    });
    const price = Number(sale.precioUnitario);
    deltaCents += quantity * Math.round(price * 100);
    details.push({
      code: product.codigoInterno,
      name: product.nombre,
      unitPrice: price,
      before: 0,
      after: quantity,
    });
  };

  for (const [code, quantity] of moved) {
    const product = productByCode.get(code)!;
    await addLine(
      product,
      quantity,
      currentSale(product, families.get(code) ?? null, discountPercentage),
    );
  }

  for (const [code, quantity] of requested) {
    const product = productByCode.get(code);
    const [activeCategory] = await tx
      .select({ name: categoria.nombreCategoria })
      .from(clasifica)
      .innerJoin(
        categoria,
        eq(categoria.nombreCategoria, clasifica.nombreCategoria),
      )
      .where(
        and(eq(clasifica.codigoInterno, code), eq(categoria.activo, true)),
      );
    if (!product?.activo || !activeCategory)
      throw new OrderItemsError(`Producto no disponible: ${code}`);
    await addLine(
      product,
      quantity,
      currentSale(product, activeCategory.name, discountPercentage),
    );
  }

  if (!Number.isSafeInteger(deltaCents))
    throw new OrderItemsError("Order adjustment exceeds its limit");
  return { delta: deltaCents / 100, details };
}
