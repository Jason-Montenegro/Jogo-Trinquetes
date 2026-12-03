// Checkout: what the backend sends and how errors are shown.
import { cartErrorMessage, toColones } from "~/utils/apiCart";
import type { ApiCartItem } from "~/utils/apiCart";

export interface ApiLocation {
  name: string;
  cantons: { name: string; districts: string[] }[];
}

// GET /checkout/discount: what the next order gets off
export interface ApiDiscount {
  categoryName: string; // "regular" | "frecuente"
  discountPercentage: number; // 5 for frequent clients, 0 otherwise
  frequentClientOrders: number; // purchases needed to become frequent
}

export interface ApiOrderItem {
  internalCode: string;
  name: string;
  image: string | null;
  quantity: number;
  unitPrice: number; // USD, IVA included, after the discount
  listUnitPrice: number; // USD, before the discount
  subtotal: number; // USD
  discount: number; // USD
  backorder: boolean;
}

export interface ApiOrder {
  trackingNumber: string;
  status: string;
  orderDate: string;
  paymentMethod: string;
  delivery: { canton: string; district: string; details: string };
  items: ApiOrderItem[];
  subtotal: number; // USD, before the discount
  discountPercentage: number; // 0 when the client had none
  discount: number; // USD
  total: number; // USD
  taxIncluded: number; // USD
}

// the backend takes the discount off each unit in USD and rounds it to cents
// (models/ClientDiscount.ts); the same is done here so the page shows what is charged
export function discountedUnitPrice(unitPrice: number, percentage: number) {
  const cents = Math.round(unitPrice * 100);
  return (cents - Math.round((cents * percentage) / 100)) / 100;
}

// colones before and after the discount for the purchasable cart items
export function cartTotalsWithDiscount(
  items: ApiCartItem[],
  percentage: number,
) {
  let subtotal = 0;
  let total = 0;
  for (const item of items.filter((line) => line.available)) {
    subtotal += toColones(item.unitPrice) * item.quantity;
    total +=
      toColones(discountedUnitPrice(item.unitPrice, percentage)) *
      item.quantity;
  }
  subtotal = Math.round(subtotal * 100) / 100;
  total = Math.round(total * 100) / 100;
  return {
    subtotal,
    discount: Math.round((subtotal - total) * 100) / 100,
    total,
  };
}

export function checkoutErrorMessage(error: unknown): string {
  const code = (error as { data?: { error?: { code?: string } } } | undefined)
    ?.data?.error?.code;
  if (code === "EMPTY_CART") return "Tu carrito está vacío.";
  if (code === "VALIDATION_FAILED")
    return "Revisa la dirección de entrega: cantón, distrito y señas son obligatorios.";
  if (code === "UNKNOWN_DELIVERY_DISTRICT")
    return "El distrito no corresponde al cantón seleccionado.";
  if (code === "UNKNOWN_ORDER") return "No encontramos este pedido.";
  return cartErrorMessage(error);
}

// the client can cancel until the order is shipped, like the backend
export const CANCELLABLE_ORDER_STATUSES = ["Pendiente", "En proceso"];

export function cancelOrderErrorMessage(error: unknown): string {
  const code = (error as { data?: { error?: { code?: string } } } | undefined)
    ?.data?.error?.code;
  if (code === "ORDER_NOT_CANCELLABLE")
    return "Este pedido ya no se puede cancelar porque fue enviado, entregado o cancelado.";
  if (code === "UNKNOWN_ORDER") return "No encontramos este pedido.";
  return "No pudimos cancelar el pedido. Intenta de nuevo más tarde.";
}

export interface ApiOrderSummary {
  trackingNumber: string;
  status: string;
  orderDate: string; // YYYY-MM-DD
  itemCount: number;
  total: number; // USD, IVA included
  hasBackorder: boolean;
}

// 25/11/2026 style
export function formatOrderDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return year && month && day ? `${day}/${month}/${year}` : isoDate;
}
