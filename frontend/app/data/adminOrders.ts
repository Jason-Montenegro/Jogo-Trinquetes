export const ADMIN_ORDER_STATUS_LABELS = {
  pending: "Pendiente",
  processing: "En proceso",
  shipped: "Enviado",
  delivered: "Entregado",
  cancelled: "Cancelado",
} as const;
export type AdminOrderStatus = keyof typeof ADMIN_ORDER_STATUS_LABELS;

export interface AdminOrder {
  trackingNumber: string;
  customerName: string;
  // ISO date (YYYY-MM-DD).
  orderDate: string;
  status: AdminOrderStatus;
  total: number;
}

// ejemplos preliminares
export const ADMIN_ORDERS: AdminOrder[] = [
  {
    trackingNumber: "JT-2026-001",
    customerName: "Juan González",
    orderDate: "2026-10-17",
    status: "pending",
    total: 37416.4,
  },
  {
    trackingNumber: "JT-2026-002",
    customerName: "María Rodríguez",
    orderDate: "2026-10-16",
    status: "processing",
    total: 37416.4,
  },
  {
    trackingNumber: "JT-2026-003",
    customerName: "Daniel Rojas",
    orderDate: "2026-10-15",
    status: "delivered",
    total: 37416.4,
  },
  {
    trackingNumber: "JT-2026-004",
    customerName: "Ana López",
    orderDate: "2026-10-14",
    status: "cancelled",
    total: 37416.4,
  },
];
