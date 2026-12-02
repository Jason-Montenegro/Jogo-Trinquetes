import { count, desc, eq, inArray, sql } from "drizzle-orm";
import {
  OrderLockedError,
  InvalidOrderUpdateError,
} from "../errors/OrderErrors.ts";
import { UnknownOrderError } from "../errors/OrderErrors.ts";
import { type OrderStatusName } from "../dtos/AdminOrderUpdateData.ts";

import { changeOrderItems, type ItemChange } from "./AdminOrderItems.ts";
import {
  RESTOCK_ON_CANCEL_STATUSES,
  releaseReservedStock,
} from "./OrderStock.ts";
import { recordAudit } from "./AuditRepository.ts";
import { db } from "../db/index.ts";
import { findOrderLines } from "./OrderLines.ts";
import {
  cliente,
  imagenProducto,
  pedido,
  producto,
  usuario,
} from "../db/schema.ts";

// what the admin orders screens show: customer, delivery, lines with product names
export type AdminOrderView = {
  trackingNumber: string;
  status: string; // "Pendiente" | "En proceso" | "Enviado" | "Entregado" | "Cancelado"
  orderDate: string; // YYYY-MM-DD
  deliveryDate: string | null;
  customerUsername: string;
  customerName: string;
  customerEmail: string;
  paymentMethod: string;
  delivery: { canton: string; district: string; details: string };
  balanceAdjustment: number;
  items: {
    id: number;
    internalCode: string;
    name: string;
    image: string | null;
    productDeleted: boolean; // permanently deleted after the order; name and image come from its archive
    quantity: number;
    unitPrice: number; // USD, IVA included
    subtotal: number; // USD
    backorder: boolean;
  }[];
  total: number; // USD
};

const roundCents = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

// loads everything the views need for a set of orders, in a fixed number of queries
const buildViews = async (
  orders: (typeof pedido.$inferSelect)[],
): Promise<AdminOrderView[]> => {
  if (orders.length === 0) return [];
  const trackingNumbers = orders.map((order) => order.numeroGuia);
  const usernames = [...new Set(orders.map((order) => order.nombreUsuario))];

  const [details, clients, users] = await Promise.all([
    findOrderLines(trackingNumbers),
    db.select().from(cliente).where(inArray(cliente.nombreUsuario, usernames)),
    db.select().from(usuario).where(inArray(usuario.nombreUsuario, usernames)),
  ]);

  // archived lines carry their own name and image; only live products are looked up
  const codes = [
    ...new Set(
      details
        .filter((line) => line.archived === null)
        .map((line) => line.codigoInterno),
    ),
  ];
  const [products, images] = codes.length
    ? await Promise.all([
        db
          .select()
          .from(producto)
          .where(inArray(producto.codigoInterno, codes)),
        db
          .select()
          .from(imagenProducto)
          .where(inArray(imagenProducto.codigoInterno, codes)),
      ])
    : [[], []];

  const clientByUser = new Map(clients.map((row) => [row.nombreUsuario, row]));
  const userByName = new Map(users.map((row) => [row.nombreUsuario, row]));
  const productByCode = new Map(
    products.map((row) => [row.codigoInterno, row]),
  );

  return orders.map((order): AdminOrderView => {
    const lines = details.filter(
      (line) => line.numeroGuia === order.numeroGuia,
    );
    const client = clientByUser.get(order.nombreUsuario);
    const user = userByName.get(order.nombreUsuario);
    const items = lines.map((line) => {
      const image = line.archived
        ? line.archived.image
        : (images.find(
            (row) =>
              row.codigoInterno === line.codigoInterno && row.esPrincipal,
          )?.url ?? null);
      const unitPrice = Number(line.precioUnitario);
      return {
        id: line.id,
        internalCode: line.codigoInterno,
        name:
          line.archived?.name ??
          productByCode.get(line.codigoInterno)?.nombre ??
          line.codigoInterno,
        image,
        productDeleted: line.archived !== null,
        quantity: line.cantidad,
        unitPrice,
        subtotal: roundCents(unitPrice * line.cantidad),
        backorder: line.contraPedido,
      };
    });
    return {
      trackingNumber: order.numeroGuia,
      status: order.estado,
      orderDate: order.fechaSolicitud,
      deliveryDate: order.fechaEntrega ?? null,
      customerUsername: order.nombreUsuario,
      customerName: client?.nombreCompleto ?? order.nombreUsuario,
      customerEmail: user?.correo ?? "",
      paymentMethod: order.metodoPago,
      balanceAdjustment: Number(order.saldoAjuste),
      delivery: {
        canton: order.nombreCanton,
        district: order.nombreDistrito,
        details: order.senias,
      },
      items,
      total: roundCents(items.reduce((sum, item) => sum + item.subtotal, 0)),
    };
  });
};

const AdminOrderViewRepository = {
  findPage: async (
    page: number,
    pageSize: number,
  ): Promise<{ items: AdminOrderView[]; total: number }> => {
    const [countRow] = await db.select({ total: count() }).from(pedido);
    const total = countRow?.total ?? 0;
    const orders = await db
      .select()
      .from(pedido)
      .orderBy(desc(pedido.fechaSolicitud), desc(pedido.numeroGuia))
      .limit(pageSize)
      .offset((page - 1) * pageSize);
    return { items: await buildViews(orders), total };
  },

  // delivered and cancelled orders are locked; the lock is checked under a row lock
  update: async (
    trackingNumber: string,
    changes: {
      status: OrderStatusName;
      deliveryDate: string | null;
      items: ItemChange[];
    },
    actor: string,
  ): Promise<void> => {
    await db.transaction(async (tx) => {
      const [order] = await tx
        .select()
        .from(pedido)
        .where(eq(pedido.numeroGuia, trackingNumber))
        .for("update");
      if (!order) throw new UnknownOrderError(trackingNumber);
      if (order.estado === "Entregado" || order.estado === "Cancelado")
        throw new OrderLockedError(trackingNumber);
      if (changes.deliveryDate && changes.deliveryDate < order.fechaSolicitud)
        throw new InvalidOrderUpdateError(
          "INVALID_DELIVERY_DATE",
          "Delivery date cannot be before the order date",
        );

      if (
        order.estado === "Enviado" &&
        (changes.items.length ||
          changes.status === "Pendiente" ||
          changes.status === "En proceso")
      )
        throw new OrderLockedError(trackingNumber);

      const adjustment = changes.items.length
        ? await changeOrderItems(tx, trackingNumber, changes.items)
        : { delta: 0, details: [] };
      // shipped orders keep their stock: the units already left the warehouse
      // and are registered with a stock update if they come back
      const restocked =
        changes.status === "Cancelado" &&
        RESTOCK_ON_CANCEL_STATUSES.includes(order.estado)
          ? await releaseReservedStock(tx, trackingNumber)
          : [];
      const data: Record<string, unknown> = {};
      if (order.estado !== changes.status)
        data.status = { before: order.estado, after: changes.status };
      if (order.fechaEntrega !== changes.deliveryDate)
        data.deliveryDate = {
          before: order.fechaEntrega,
          after: changes.deliveryDate,
        };
      if (adjustment.details.length) {
        data.items = adjustment.details;
        data.adjustment = adjustment.delta;
      }
      if (restocked.length) data.restocked = restocked;
      if (!Object.keys(data).length) return;
      await tx
        .update(pedido)
        .set({
          estado: changes.status,
          fechaEntrega: changes.deliveryDate,
          saldoAjuste: sql`${pedido.saldoAjuste} + ${adjustment.delta.toFixed(2)}::numeric`,
        })
        .where(eq(pedido.numeroGuia, trackingNumber));
      await recordAudit(actor, "order.updated", trackingNumber, data, tx);
    });
  },

  findOne: async (trackingNumber: string): Promise<AdminOrderView | null> => {
    const [order] = await db
      .select()
      .from(pedido)
      .where(eq(pedido.numeroGuia, trackingNumber));
    if (!order) return null;
    const [view] = await buildViews([order]);
    return view ?? null;
  },
};

export default AdminOrderViewRepository;
