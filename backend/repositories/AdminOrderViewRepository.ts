import { count, desc, eq, inArray } from "drizzle-orm";
import {
  OrderLockedError,
  InvalidOrderUpdateError,
} from "../errors/OrderErrors.ts";
import { UnknownOrderError } from "../errors/OrderErrors.ts";
import { type OrderStatusName } from "../dtos/AdminOrderUpdateData.ts";

import {
  changeOrderItems,
  currentSale,
  familiesOf,
  soldAs,
  type ItemChange,
} from "./AdminOrderItems.ts";
import {
  RESTOCK_ON_CANCEL_STATUSES,
  releaseReservedStock,
} from "./OrderStock.ts";
import OrderLogRepository, {
  type OrderModification,
} from "./OrderLogRepository.ts";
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
  // USD moved by admin changes to this order: positive when the client owes the
  // store, negative when the store owes the client
  balanceAdjustment: number;
  // USD; the client's whole credit account: positive in their favour
  customerCredit: number;
  items: {
    id: number;
    internalCode: string;
    name: string;
    image: string | null;
    productDeleted: boolean; // permanently deleted after the order; the image comes from its archive
    quantity: number;
    unitPrice: number; // USD, IVA included
    // what units added to this line cost: today's price while the order is in
    // process and the product changed since the sale, otherwise unitPrice
    addedUnitPrice: number;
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

  const [details, clients, users, balances] = await Promise.all([
    findOrderLines(trackingNumbers),
    db.select().from(cliente).where(inArray(cliente.nombreUsuario, usernames)),
    db.select().from(usuario).where(inArray(usuario.nombreUsuario, usernames)),
    OrderLogRepository.balances(trackingNumbers),
  ]);

  // every line carries the name it was sold as; archived lines also carry their
  // image, so only the images of live products are looked up
  const codes = [
    ...new Set(
      details
        .filter((line) => line.archived === null)
        .map((line) => line.codigoInterno),
    ),
  ];
  const images = codes.length
    ? await db
        .select()
        .from(imagenProducto)
        .where(inArray(imagenProducto.codigoInterno, codes))
    : [];
  // orders in process keep their lines' prices, so units added to a line can
  // cost more or less than the line; those need the products as they are today
  const inProcess = new Set(
    orders
      .filter((order) => order.estado === "En proceso")
      .map((order) => order.numeroGuia),
  );
  const pricedCodes = [
    ...new Set(
      details
        .filter((line) => !line.archived && inProcess.has(line.numeroGuia))
        .map((line) => line.codigoInterno),
    ),
  ];
  const [products, families] = pricedCodes.length
    ? await Promise.all([
        db
          .select()
          .from(producto)
          .where(inArray(producto.codigoInterno, pricedCodes)),
        familiesOf(db, pricedCodes),
      ])
    : [[], new Map<string, string>()];
  const productByCode = new Map(
    products.map((row) => [row.codigoInterno, row]),
  );

  const clientByUser = new Map(clients.map((row) => [row.nombreUsuario, row]));
  const userByName = new Map(users.map((row) => [row.nombreUsuario, row]));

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
      const product = inProcess.has(order.numeroGuia)
        ? productByCode.get(line.codigoInterno)
        : undefined;
      const today =
        product &&
        currentSale(
          product,
          families.get(product.codigoInterno) ?? line.nombreCategoria,
          Number(order.porcentajeDescuento),
        );
      return {
        id: line.id,
        internalCode: line.codigoInterno,
        name: line.nombreProducto,
        image,
        productDeleted: line.archived !== null,
        quantity: line.cantidad,
        unitPrice,
        addedUnitPrice:
          today && !soldAs(line, today)
            ? Number(today.precioUnitario)
            : unitPrice,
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
      balanceAdjustment: balances.get(order.numeroGuia) ?? 0,
      customerCredit: Number(client?.credito ?? 0),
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

  // delivered and cancelled orders are locked, and shipped orders only move forward;
  // products change only while the order is Pendiente or En proceso (the database
  // enforces the same, rvw_detalle_pedido_bloqueo). Checked under a row lock.
  // Every save is logged with its changes, and line changes move the client's credit.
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

      const items = changes.items.length
        ? (await changeOrderItems(tx, trackingNumber, changes.items, actor))
            .details
        : [];
      const modification: OrderModification = {
        trackingNumber,
        client: order.nombreUsuario,
        admin: actor,
        items,
      };
      // shipped orders keep their stock: the units already left the warehouse
      // and are registered with a stock update if they come back
      if (
        changes.status === "Cancelado" &&
        RESTOCK_ON_CANCEL_STATUSES.includes(order.estado)
      )
        await releaseReservedStock(tx, trackingNumber);
      if (order.estado !== changes.status)
        modification.status = { before: order.estado, after: changes.status };
      if ((order.fechaEntrega ?? null) !== changes.deliveryDate)
        modification.deliveryDate = {
          before: order.fechaEntrega ?? null,
          after: changes.deliveryDate,
        };
      if (!modification.status && !modification.deliveryDate && !items.length)
        return;
      await tx
        .update(pedido)
        .set({ estado: changes.status, fechaEntrega: changes.deliveryDate })
        .where(eq(pedido.numeroGuia, trackingNumber));
      await OrderLogRepository.record(tx, modification);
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

  // every order of one client, newest first
  findByClient: async (username: string): Promise<AdminOrderView[]> => {
    const orders = await db
      .select()
      .from(pedido)
      .where(eq(pedido.nombreUsuario, username))
      .orderBy(desc(pedido.fechaSolicitud), desc(pedido.numeroGuia));
    return buildViews(orders);
  },
};

export default AdminOrderViewRepository;
