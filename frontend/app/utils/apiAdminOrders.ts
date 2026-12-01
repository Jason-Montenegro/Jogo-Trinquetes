// Admin order screens: turns the backend's order view into the shape the screens use.
import type { AdminOrder, AdminOrderStatus } from "~/data/adminOrders";
import { toColones } from "~/utils/apiCart";

export interface ApiAdminOrderItem {
  id: number;
  internalCode: string;
  name: string;
  image: string | null;
  productDeleted: boolean; // name and image come from the deleted product's archive
  quantity: number;
  unitPrice: number; // USD
  subtotal: number; // USD
  backorder: boolean;
}

export interface ApiAdminOrder {
  balanceAdjustment: number;
  trackingNumber: string;
  status: string; // Spanish, as stored
  orderDate: string; // YYYY-MM-DD
  deliveryDate: string | null;
  customerUsername: string;
  customerName: string;
  customerEmail: string;
  paymentMethod: string;
  delivery: { canton: string; district: string; details: string };
  items: ApiAdminOrderItem[];
  total: number; // USD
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

// the screens show colones, like the catalog and cart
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
