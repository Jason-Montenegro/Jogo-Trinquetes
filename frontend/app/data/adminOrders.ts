export const ADMIN_ORDER_STATUS_LABELS = {
  pending: "Pendiente",
  processing: "En proceso",
  shipped: "Enviado",
  delivered: "Entregado",
  cancelled: "Cancelado",
} as const;
export type AdminOrderStatus = keyof typeof ADMIN_ORDER_STATUS_LABELS;

export interface AdminOrderItem {
  id?: number;
  name: string;
  image: string;
  // permanently deleted after the order; shown from its archive
  productDeleted?: boolean;
  quantity: number;
  subtotal: number;
}

export interface AdminOrder {
  trackingNumber: string;
  customerName: string;
  customerEmail: string;
  // ISO date (YYYY-MM-DD).
  orderDate: string;
  deliveryDate: string | null;
  // una línea por elemento
  address: string[];
  status: AdminOrderStatus;
  items: AdminOrderItem[];
  balanceAdjustment?: number;
  total: number;
  paymentMethod: string;
}

// entregados y cancelados ya no se modifican
export const isOrderLocked = (order: AdminOrder) =>
  order.status === "delivered" || order.status === "cancelled";

// ejemplos preliminares
export const ADMIN_ORDERS: AdminOrder[] = [
  {
    trackingNumber: "JT-2026-001",
    customerName: "Juan González",
    customerEmail: "juan@ejemplo.com",
    orderDate: "2026-10-17",
    deliveryDate: null,
    address: [
      "San José · Central · La Uruca",
      "200 m al norte de la plaza, casa 12.",
    ],
    status: "pending",
    items: [
      {
        name: "God of War Ragnarök (PS5)",
        image: "/images/landing/god-of-war-ragnarok.jpg",
        quantity: 1,
        subtotal: 37416.4,
      },
    ],
    total: 37416.4,
    paymentMethod: "Tarjeta · pago emulado",
  },
  {
    trackingNumber: "JT-2026-002",
    customerName: "María Rodríguez",
    customerEmail: "maria@ejemplo.com",
    orderDate: "2026-10-16",
    deliveryDate: null,
    address: ["Heredia · Central · San Francisco", "Del parque 100 m al este."],
    status: "processing",
    items: [
      {
        name: "Marvel's Spider-Man 2 (PS5)",
        image: "/images/landing/spider-man-2-ps5.jpg",
        quantity: 1,
        subtotal: 37416.4,
      },
    ],
    total: 37416.4,
    paymentMethod: "Tarjeta · pago emulado",
  },
  {
    trackingNumber: "JT-2026-003",
    customerName: "Daniel Rojas",
    customerEmail: "daniel@ejemplo.com",
    orderDate: "2026-10-15",
    deliveryDate: "2026-10-19",
    address: ["Cartago · Central · Oriental", "Frente a la escuela, casa 4."],
    status: "delivered",
    items: [
      {
        name: "Sobre Pokémon Scarlet & Violet",
        image: "/images/landing/pokemon-scarlet-violet.jpg",
        quantity: 1,
        subtotal: 37416.4,
      },
    ],
    total: 37416.4,
    paymentMethod: "Tarjeta · pago emulado",
  },
  {
    trackingNumber: "JT-2026-004",
    customerName: "Ana López",
    customerEmail: "ana@ejemplo.com",
    orderDate: "2026-10-14",
    deliveryDate: null,
    address: ["Alajuela · Central · Carrizal", "Contiguo a la iglesia."],
    status: "cancelled",
    items: [
      {
        name: "LEGO Technic Bugatti Chiron",
        image: "/images/landing/lego-bugatti-chiron.jpg",
        quantity: 1,
        subtotal: 37416.4,
      },
    ],
    total: 37416.4,
    paymentMethod: "Tarjeta · pago emulado",
  },
];
