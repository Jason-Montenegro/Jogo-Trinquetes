import { and, count, desc, eq, inArray, like, ne } from "drizzle-orm";

import { recordAudit } from "./AuditRepository.ts";
import { db } from "../db/index.ts";
import { findOrderLines, type ArchivedLineProduct } from "./OrderLines.ts";
import {
  categoria,
  clasifica,
  cliente,
  detallePedido,
  detalleCarrito,
  distrito,
  pedido,
  producto,
} from "../db/schema.ts";
import { calculateProductPrice } from "../models/Product.ts";
import {
  FREQUENT_CLIENT,
  FREQUENT_CLIENT_ORDERS,
  REGULAR_CLIENT,
  applyDiscount,
  discountPercentageFor,
} from "../models/ClientDiscount.ts";
import {
  InsufficientStockError,
  ProductUnavailableError,
} from "../errors/CartErrors.ts";
import { UnknownDeliveryDistrictError } from "../errors/CheckoutErrors.ts";
import {
  OrderNotCancellableError,
  UnknownOrderError,
} from "../errors/OrderErrors.ts";

import {
  RESTOCK_ON_CANCEL_STATUSES,
  releaseReservedStock,
} from "./OrderStock.ts";

// the client can cancel until the order is shipped
export const CANCELLABLE_STATUSES = RESTOCK_ON_CANCEL_STATUSES;

export type OrderLine = {
  internalCode: string;
  quantity: number;
};

export type DeliveryAddress = {
  canton: string;
  district: string;
  details: string;
};

export type OrderSummary = {
  trackingNumber: string;
  status: string;
  orderDate: string;
  itemCount: number;
  total: number; // USD, IVA included
  hasBackorder: boolean;
};

export type StoredOrder = {
  trackingNumber: string;
  status: string;
  orderDate: string;
  paymentMethod: string;
  delivery: DeliveryAddress;
  discountPercentage: number; // 0 when the client had no discount
  lines: {
    internalCode: string;
    name: string; // the product name when it was sold
    archived: ArchivedLineProduct | null; // the product was deleted after the order
    quantity: number;
    unitPrice: number; // what the client paid, after the discount
    unitDiscount: number; // the list price was unitPrice + unitDiscount
    backorder: boolean;
  }[];
};

// the next tracking number of the year: JT-2026-001, JT-2026-002, ...
const nextTrackingNumber = (existing: string[], year: number): string => {
  const prefix = `JT-${year}-`;
  const highest = existing.reduce((max, number) => {
    const sequence = Number(number.slice(prefix.length));
    return Number.isInteger(sequence) ? Math.max(max, sequence) : max;
  }, 0);
  return `${prefix}${String(highest + 1).padStart(3, "0")}`;
};

const CheckoutRepository = {
  // Runs in one transaction: stock is locked and re-checked, the order and its lines are
  // written, and the bought products leave the cart. A frequent client gets its
  // discount on every line, and a regular client becomes frequent with this order
  // when it reaches FREQUENT_CLIENT_ORDERS purchases. Returns the tracking number.
  createOrder: async (
    username: string,
    address: DeliveryAddress,
    lines: OrderLine[],
  ): Promise<string> => {
    return db.transaction(async (tx) => {
      // the client row is locked so two checkouts at once count each other's order
      const [client] = await tx
        .select({ category: cliente.nombreCategoriaCliente })
        .from(cliente)
        .where(eq(cliente.nombreUsuario, username))
        .for("update");
      const discountPercentage = discountPercentageFor(client?.category ?? "");

      const sorted = [...lines].sort((a, b) =>
        a.internalCode.localeCompare(b.internalCode),
      );
      const detailRows: (typeof detallePedido.$inferInsert)[] = [];

      for (const line of sorted) {
        const [product] = await tx
          .select()
          .from(producto)
          .where(eq(producto.codigoInterno, line.internalCode))
          .for("update");
        if (!product || !product.activo)
          throw new ProductUnavailableError(line.internalCode);

        const [category] = await tx
          .select({
            name: categoria.nombreCategoria,
            active: categoria.activo,
          })
          .from(clasifica)
          .innerJoin(
            categoria,
            eq(categoria.nombreCategoria, clasifica.nombreCategoria),
          )
          .where(eq(clasifica.codigoInterno, line.internalCode));
        if (!category?.active)
          throw new ProductUnavailableError(line.internalCode);

        const stock = Math.max(0, product.cantidadDisponible);
        if (!product.permiteContraPedido && stock === 0)
          throw new ProductUnavailableError(line.internalCode);
        if (!product.permiteContraPedido && line.quantity > stock)
          throw new InsufficientStockError(line.internalCode, stock);

        // units beyond the stock on hand are sold back to back
        const fromStock = Math.min(line.quantity, stock);
        if (fromStock > 0)
          await tx
            .update(producto)
            .set({ cantidadDisponible: stock - fromStock })
            .where(eq(producto.codigoInterno, line.internalCode));

        // price and cost come from the locked row, so they match each other
        // and stay as they were sold even if the product changes later
        const pricing = calculateProductPrice(
          Number(product.costoItem),
          Number(product.costoImportacion ?? 0),
          Number(product.margenGanancia),
        );
        const sale = applyDiscount(pricing.price, discountPercentage);
        detailRows.push({
          numeroGuia: "",
          codigoInterno: line.internalCode,
          cantidad: line.quantity,
          precioUnitario: sale.price.toFixed(2),
          descuentoUnitario: sale.discount.toFixed(2),
          contraPedido: line.quantity > fromStock,
          unidadesReservadas: fromStock,
          costoUnitario: pricing.totalCost.toFixed(2),
          margenGananciaVenta: product.margenGanancia,
          nombreProducto: product.nombre,
          nombreCategoria: category.name,
        });
      }

      const [district] = await tx
        .select()
        .from(distrito)
        .where(
          and(
            eq(distrito.nombreCanton, address.canton),
            eq(distrito.nombreDistrito, address.district),
          ),
        );
      if (!district)
        throw new UnknownDeliveryDistrictError(
          address.canton,
          address.district,
        );

      const year = new Date().getFullYear();
      const existing = await tx
        .select({ number: pedido.numeroGuia })
        .from(pedido)
        .where(like(pedido.numeroGuia, `JT-${year}-%`));
      const trackingNumber = nextTrackingNumber(
        existing.map((row) => row.number),
        year,
      );

      await tx.insert(pedido).values({
        numeroGuia: trackingNumber,
        nombreUsuario: username,
        metodoPago: "Tarjeta",
        nombreCanton: address.canton,
        nombreDistrito: address.district,
        senias: address.details,
        porcentajeDescuento: discountPercentage.toFixed(2),
      });
      await tx
        .insert(detallePedido)
        .values(
          detailRows.map((row) => ({ ...row, numeroGuia: trackingNumber })),
        );

      await tx.delete(detalleCarrito).where(
        and(
          eq(detalleCarrito.nombreUsuario, username),
          inArray(
            detalleCarrito.codigoInterno,
            sorted.map((line) => line.internalCode),
          ),
        ),
      );

      if (client?.category === REGULAR_CLIENT) {
        const [purchases] = await tx
          .select({ total: count() })
          .from(pedido)
          .where(
            and(
              eq(pedido.nombreUsuario, username),
              ne(pedido.estado, "Cancelado"),
            ),
          );
        if ((purchases?.total ?? 0) >= FREQUENT_CLIENT_ORDERS) {
          await tx
            .update(cliente)
            .set({ nombreCategoriaCliente: FREQUENT_CLIENT })
            .where(eq(cliente.nombreUsuario, username));
          await recordAudit(
            username,
            "client.category_changed",
            username,
            {
              before: REGULAR_CLIENT,
              after: FREQUENT_CLIENT,
              purchases: purchases?.total,
              trackingNumber,
            },
            tx,
          );
        }
      }

      await recordAudit(
        username,
        "checkout.payment_simulated",
        trackingNumber,
        {
          method: "Tarjeta",
          discountPercentage,
          total: Number(
            detailRows
              .reduce(
                (sum, row) => sum + Number(row.precioUnitario) * row.cantidad,
                0,
              )
              .toFixed(2),
          ),
        },
        tx,
      );
      return trackingNumber;
    });
  },

  // the client's own orders, newest first
  findClientOrders: async (username: string): Promise<OrderSummary[]> => {
    const orders = await db
      .select()
      .from(pedido)
      .where(eq(pedido.nombreUsuario, username))
      .orderBy(desc(pedido.fechaSolicitud), desc(pedido.numeroGuia));
    if (orders.length === 0) return [];

    const lines = await db
      .select()
      .from(detallePedido)
      .where(
        inArray(
          detallePedido.numeroGuia,
          orders.map((order) => order.numeroGuia),
        ),
      );

    return orders.map((order): OrderSummary => {
      const mine = lines.filter((line) => line.numeroGuia === order.numeroGuia);
      return {
        trackingNumber: order.numeroGuia,
        status: order.estado,
        orderDate: order.fechaSolicitud,
        itemCount: mine.reduce((sum, line) => sum + line.cantidad, 0),
        total:
          Math.round(
            mine.reduce(
              (sum, line) => sum + Number(line.precioUnitario) * line.cantidad,
              0,
            ) * 100,
          ) / 100,
        hasBackorder: mine.some((line) => line.contraPedido),
      };
    });
  },

  // The client cancels its own order and the units taken from stock go back.
  // The order row is locked so a concurrent change of status by an
  // administrator is seen before cancelling.
  cancelClientOrder: async (
    username: string,
    trackingNumber: string,
  ): Promise<void> => {
    await db.transaction(async (tx) => {
      const [order] = await tx
        .select()
        .from(pedido)
        .where(
          and(
            eq(pedido.numeroGuia, trackingNumber),
            eq(pedido.nombreUsuario, username),
          ),
        )
        .for("update");
      if (!order) throw new UnknownOrderError(trackingNumber);
      if (!CANCELLABLE_STATUSES.includes(order.estado))
        throw new OrderNotCancellableError(trackingNumber, order.estado);

      const restocked = await releaseReservedStock(tx, trackingNumber);

      await tx
        .update(pedido)
        .set({ estado: "Cancelado" })
        .where(eq(pedido.numeroGuia, trackingNumber));
      // the order log (modificacion_pedido) only takes administrators' saves,
      // so the client's cancellation goes to the general audit log
      await recordAudit(
        username,
        "order.updated",
        trackingNumber,
        {
          status: { before: order.estado, after: "Cancelado" },
          cancelledByClient: true,
          restocked,
        },
        tx,
      );
    });
  },

  // only the client who placed the order can read it
  findClientOrder: async (
    username: string,
    trackingNumber: string,
  ): Promise<StoredOrder | null> => {
    const [order] = await db
      .select()
      .from(pedido)
      .where(
        and(
          eq(pedido.numeroGuia, trackingNumber),
          eq(pedido.nombreUsuario, username),
        ),
      );
    if (!order) return null;

    const rows = await findOrderLines([trackingNumber]);

    return {
      trackingNumber: order.numeroGuia,
      status: order.estado,
      orderDate: order.fechaSolicitud,
      paymentMethod: order.metodoPago,
      delivery: {
        canton: order.nombreCanton,
        district: order.nombreDistrito,
        details: order.senias,
      },
      discountPercentage: Number(order.porcentajeDescuento),
      lines: rows.map((row) => ({
        internalCode: row.codigoInterno,
        name: row.nombreProducto,
        archived: row.archived,
        quantity: row.cantidad,
        unitPrice: Number(row.precioUnitario),
        unitDiscount: Number(row.descuentoUnitario),
        backorder: row.contraPedido,
      })),
    };
  },
};

export default CheckoutRepository;
