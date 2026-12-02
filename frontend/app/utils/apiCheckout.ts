// Checkout: what the backend sends and how errors are shown.
import { cartErrorMessage } from "~/utils/apiCart";

export interface ApiLocation {
  name: string;
  cantons: { name: string; districts: string[] }[];
}

export interface ApiOrderItem {
  internalCode: string;
  name: string;
  image: string | null;
  quantity: number;
  unitPrice: number; // USD, IVA included
  subtotal: number; // USD
  backorder: boolean;
}

export interface ApiOrder {
  trackingNumber: string;
  status: string;
  orderDate: string;
  paymentMethod: string;
  delivery: { canton: string; district: string; details: string };
  items: ApiOrderItem[];
  total: number; // USD
  taxIncluded: number; // USD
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
