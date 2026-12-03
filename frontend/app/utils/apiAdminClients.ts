import type { ApiAdminOrder } from "~/utils/apiAdminOrders";

// GET /admin/clients
export interface ApiAdminClient {
  username: string;
  name: string;
  email: string;
  phoneNumber: string;
  category: string; // "regular" | "frecuente"
  orders: number; // every order, cancelled ones included
}

// GET /admin/clients/:username
export interface ApiAdminClientDetail {
  client: ApiAdminClient;
  orders: ApiAdminOrder[]; // newest first
}

const CATEGORY_LABELS: Record<string, string> = {
  regular: "Regular",
  frecuente: "Frecuente",
};

export const clientCategoryLabel = (category: string) =>
  CATEGORY_LABELS[category] ??
  category.charAt(0).toUpperCase() + category.slice(1);
