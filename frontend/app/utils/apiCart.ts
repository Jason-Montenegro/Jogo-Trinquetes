// Cart helpers: what the backend sends and how errors and prices are shown.
// The API prices in USD (IVA included); the store shows colones, like the catalog.
import { USD_TO_CRC } from "~/utils/productPricing";

export interface ApiCartItem {
  internalCode: string;
  name: string;
  image: string | null;
  unitPrice: number;
  unitTax: number;
  quantity: number;
  subtotal: number;
  maxQuantity: number | null; // null: no limit
  backorderQuantity: number; // units ordered back to back (contrapedido)
  available: boolean;
}

export interface ApiCart {
  items: ApiCartItem[];
  itemCount: number;
  total: number;
  taxIncluded: number;
  hasUnavailableItems: boolean;
}

export const EMPTY_CART: ApiCart = {
  items: [],
  itemCount: 0,
  total: 0,
  taxIncluded: 0,
  hasUnavailableItems: false,
};

// same rounding as the catalog: each unit price is converted, then multiplied
export const toColones = (usd: number) =>
  Math.round(usd * USD_TO_CRC * 100) / 100;

// 37.416,40 style, as on the product detail page
// total of the purchasable items in colones, the same figure the cart page shows
export function cartTotalColones(items: ApiCartItem[]): number {
  const total = items
    .filter((item) => item.available)
    .reduce((sum, item) => sum + toColones(item.unitPrice) * item.quantity, 0);
  return Math.round(total * 100) / 100;
}

export function formatCartPrice(colones: number): string {
  const [whole = "0", cents = "00"] = colones.toFixed(2).split(".");
  return `₡${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${cents}`;
}

export function cartErrorMessage(error: unknown): string {
  const code = (error as { data?: { error?: { code?: string } } } | undefined)
    ?.data?.error?.code;
  if (code === "PRODUCT_UNAVAILABLE")
    return "Este producto ya no está disponible.";
  if (code === "INSUFFICIENT_STOCK")
    return "No hay suficientes unidades disponibles.";
  if (code === "CART_ITEM_NOT_FOUND")
    return "Este producto ya no está en tu carrito.";
  if (code === "INVALID_CART_QUANTITY") return "La cantidad no es válida.";
  if (code === "NOT_AUTHENTICATED")
    return "Inicia sesión para usar tu carrito.";
  if (code === "UNKNOWN_PRODUCT") return "Este producto ya no existe.";
  return "No se pudo actualizar el carrito. Intenta de nuevo.";
}
