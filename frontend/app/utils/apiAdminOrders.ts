import type { AdminOrder, AdminOrderStatus } from "~/data/adminOrders";
import { toColones } from "~/utils/apiCart";

import type { ApiPublicProduct } from "~/utils/apiProducts";

export type OrderAddition = {
  product: ApiPublicProduct;
  quantity: number | string;
};

export interface ApiAdminOrderItem {
  id: number;
  internalCode: string;
  name: string;
  image: string | null;
  productDeleted: boolean;
  quantity: number;
  unitPrice: number;
  // what units added to this line cost: today's price when the order is in
  // process and the product changed since it was sold, otherwise unitPrice
  addedUnitPrice: number;
  subtotal: number;
  backorder: boolean;
}

export interface ApiAdminOrder {
  balanceAdjustment: number;
  trackingNumber: string;
  status: string;
  orderDate: string;
  deliveryDate: string | null;
  customerUsername: string;
  customerName: string;
  customerEmail: string;
  paymentMethod: string;
  delivery: { canton: string; district: string; details: string };
  items: ApiAdminOrderItem[];
  total: number;
}

export interface ApiAdminOrderPage {
  items: ApiAdminOrder[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

const STATUS_FROM_DB: Record<string, AdminOrderStatus> = {
  Pendiente: "pending",
  "En proceso": "processing",
  Enviado: "shipped",
  Entregado: "delivered",
  Cancelado: "cancelled",
};

const LOGO = "/images/general/logo-jogo-trinquetes.png";

export function fromApiAdminOrder(order: ApiAdminOrder): AdminOrder {
  return {
    trackingNumber: order.trackingNumber,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    orderDate: order.orderDate,
    deliveryDate: order.deliveryDate,
    address: [
      `${order.delivery.canton} · ${order.delivery.district}`,
      order.delivery.details,
    ],
    status: STATUS_FROM_DB[order.status] ?? "pending",
    items: order.items.map((item) => ({
      id: item.id,
      name: item.name,
      image: item.image ?? LOGO,
      productDeleted: item.productDeleted,
      quantity: item.quantity,
      subtotal:
        Math.round(toColones(item.unitPrice) * item.quantity * 100) / 100,
    })),
    total: toColones(order.total),
    balanceAdjustment: toColones(order.balanceAdjustment ?? 0),
    paymentMethod: order.paymentMethod,
  };
}
