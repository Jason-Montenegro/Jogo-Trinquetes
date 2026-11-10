import { db } from "../db/index.ts";
import { asc, count, desc, eq, inArray } from "drizzle-orm";
import { pedido, detallePedido } from "../db/schema.ts";
import { findOrderLines } from "./OrderLines.ts";
import {
  type Order,
  type OrderStatus,
  type PaymentMethod,
} from "../models/Order.ts";
import OrdersPageQuery from "../dtos/OrdersPageQuery.ts";

const statusFromDb: Record<typeof pedido.$inferSelect.estado, OrderStatus> = {
  Pendiente: "pending",
  "En proceso": "processing",
  Enviado: "shipped",
  Entregado: "delivered",
  Cancelado: "cancelled",
};

const paymentMethodFromDb: Record<
  typeof pedido.$inferSelect.metodoPago,
  PaymentMethod
> = {
  Tarjeta: "card",
  Transferencia: "bank_transfer",
  SINPE: "sinpe",
  Efectivo: "cash",
};

const OrdersRepository = {
  findPage: async (
    query: OrdersPageQuery,
  ): Promise<{ items: Order[]; total: number }> => {
    return db.transaction(
      async (tx) => {
        const [countRow] = await tx.select({ total: count() }).from(pedido);
        const orders = await tx
          .select()
          .from(pedido)
          .orderBy(desc(pedido.fechaSolicitud), asc(pedido.numeroGuia))
          .limit(query.pageSize)
          .offset((query.page - 1) * query.pageSize);
        if (orders.length === 0)
          return { items: [], total: countRow?.total ?? 0 };
        const items = await findOrderLines(
          orders.map((order) => order.numeroGuia),
          tx,
        );
        return {
          total: countRow?.total ?? 0,
          items: orders.map((order): Order => ({
            trackingNumber: order.numeroGuia,
            customerUser: order.nombreUsuario,
            orderDate: new Date(order.fechaSolicitud),
            deliveryDate: order.fechaEntrega
              ? new Date(order.fechaEntrega)
              : null,
            status: statusFromDb[order.estado],
            paymentMethod: paymentMethodFromDb[order.metodoPago],
            address: {
              canton: order.nombreCanton,
              district: order.nombreDistrito,
              addressLine1: order.senias,
            },
            items: items
              .filter((item) => item.numeroGuia === order.numeroGuia)
              .map((item) => ({
                productInternalCode: item.codigoInterno,
                quantity: item.cantidad,
                unitPrice: Number(item.precioUnitario),
                allowsBackToBack: item.contraPedido,
                productDeleted: item.archived !== null,
              })),
          })),
        };
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );
  },

  findAllOrdersByClient: async (clientUsername: string): Promise<Order[]> => {
    return db.transaction(async (tx) => {
      const orders = await tx
        .select()
        .from(pedido)
        .where(eq(pedido.nombreUsuario, clientUsername));
      if (orders.length === 0) return [];

      const items = await findOrderLines(
        orders.map((order) => order.numeroGuia),
        tx,
      );

      return orders.map((order): Order => ({
        trackingNumber: order.numeroGuia,
        customerUser: order.nombreUsuario,
        orderDate: new Date(order.fechaSolicitud),
        deliveryDate: order.fechaEntrega ? new Date(order.fechaEntrega) : null,
        status: statusFromDb[order.estado],
        paymentMethod: paymentMethodFromDb[order.metodoPago],
        address: {
          canton: order.nombreCanton,
          district: order.nombreDistrito,
          addressLine1: order.senias,
        },
        items: items
          .filter((item) => item.numeroGuia === order.numeroGuia)
          .map((item) => ({
            productInternalCode: item.codigoInterno,
            quantity: item.cantidad,
            unitPrice: Number(item.precioUnitario),
            allowsBackToBack: item.contraPedido,
            productDeleted: item.archived !== null,
          })),
      }));
    });
  },

  findAllOrdersByProduct: async (
    productInternalCode: string,
  ): Promise<Order[]> => {
    return db.transaction(async (tx) => {
      const orders = await tx
        .select()
        .from(pedido)
        .where(
          inArray(
            pedido.numeroGuia,
            tx
              .select({ numeroGuia: detallePedido.numeroGuia })
              .from(detallePedido)
              .where(eq(detallePedido.codigoInterno, productInternalCode)),
          ),
        );
      if (orders.length === 0) return [];

      const items = await findOrderLines(
        orders.map((order) => order.numeroGuia),
        tx,
      );

      return orders.map((order): Order => ({
        trackingNumber: order.numeroGuia,
        customerUser: order.nombreUsuario,
        orderDate: new Date(order.fechaSolicitud),
        deliveryDate: order.fechaEntrega ? new Date(order.fechaEntrega) : null,
        status: statusFromDb[order.estado],
        paymentMethod: paymentMethodFromDb[order.metodoPago],
        address: {
          canton: order.nombreCanton,
          district: order.nombreDistrito,
          addressLine1: order.senias,
        },
        items: items
          .filter((item) => item.numeroGuia === order.numeroGuia)
          .map((item) => ({
            productInternalCode: item.codigoInterno,
            quantity: item.cantidad,
            unitPrice: Number(item.precioUnitario),
            allowsBackToBack: item.contraPedido,
            productDeleted: item.archived !== null,
          })),
      }));
    });
  },

  findOrderByTrackingNumber: async (
    trackingNumber: string,
  ): Promise<Order | null> => {
    const [order] = await db
      .select()
      .from(pedido)
      .where(eq(pedido.numeroGuia, trackingNumber));
    if (!order) return null;

    const items = await findOrderLines([trackingNumber]);

    return {
      trackingNumber: order.numeroGuia,
      customerUser: order.nombreUsuario,
      orderDate: new Date(order.fechaSolicitud),
      deliveryDate: order.fechaEntrega ? new Date(order.fechaEntrega) : null,
      status: statusFromDb[order.estado],
      paymentMethod: paymentMethodFromDb[order.metodoPago],
      address: {
        canton: order.nombreCanton,
        district: order.nombreDistrito,
        addressLine1: order.senias,
      },
      items: items
        .filter((item) => item.numeroGuia === order.numeroGuia)
        .map((item) => ({
          productInternalCode: item.codigoInterno,
          quantity: item.cantidad,
          unitPrice: Number(item.precioUnitario),
          allowsBackToBack: item.contraPedido,
          productDeleted: item.archived !== null,
        })),
    };
  },
};

export default OrdersRepository;
