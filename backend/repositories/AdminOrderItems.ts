import { and, asc, eq, inArray } from "drizzle-orm";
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

export async function changeOrderItems(
  tx: Transaction,
  number: string,
  changes: ItemChange[],
) {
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
    .where(eq(detallePedido.numeroGuia, number));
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

  const changed = lines.filter(
    (line) => edits.has(line.id) && edits.get(line.id) !== line.cantidad,
  );
  const codes = [
    ...new Set([
      ...changed.flatMap((line) =>
        line.codigoInterno ? [line.codigoInterno] : [],
      ),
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
  const details: ItemChangeDetail[] = [];
  let deltaCents = 0;

  for (const line of changed) {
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

  // added products get the discount the client had when the order was placed
  const [order] = await tx
    .select({ discountPercentage: pedido.porcentajeDescuento })
    .from(pedido)
    .where(eq(pedido.numeroGuia, number));
  const discountPercentage = Number(order?.discountPercentage ?? 0);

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
    const reserved = Math.min(quantity, product.cantidadDisponible);
    if (reserved < quantity && !product.permiteContraPedido)
      throw new OrderItemsError(`Existencias insuficientes: ${code}`);
    const pricing = calculateProductPrice(
      Number(product.costoItem),
      Number(product.costoImportacion ?? 0),
      Number(product.margenGanancia),
    );
    const sale = applyDiscount(pricing.price, discountPercentage);
    const price = sale.price;
    await tx
      .update(producto)
      .set({ cantidadDisponible: product.cantidadDisponible - reserved })
      .where(eq(producto.codigoInterno, code));
    await tx.insert(detallePedido).values({
      numeroGuia: number,
      codigoInterno: code,
      cantidad: quantity,
      precioUnitario: price.toFixed(2),
      descuentoUnitario: sale.discount.toFixed(2),
      unidadesReservadas: reserved,
      contraPedido: reserved < quantity,
      costoUnitario: pricing.totalCost.toFixed(2),
      margenGananciaVenta: product.margenGanancia,
      nombreProducto: product.nombre,
      nombreCategoria: activeCategory.name,
    });
    deltaCents += quantity * Math.round(price * 100);
    details.push({
      code,
      name: product.nombre,
      unitPrice: price,
      before: 0,
      after: quantity,
    });
  }

  if (!Number.isSafeInteger(deltaCents))
    throw new OrderItemsError("Order adjustment exceeds its limit");
  return { delta: deltaCents / 100, details };
}
