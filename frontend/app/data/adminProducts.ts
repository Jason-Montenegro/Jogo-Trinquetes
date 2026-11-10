export const ADMIN_PRODUCT_STATUSES = ["Activo", "Inactivo"] as const;
export type AdminProductStatus = (typeof ADMIN_PRODUCT_STATUSES)[number];

export interface AdminProduct {
  id: string;
  name: string;
  sku: string;
  platform?: string;
  category: string;
  stock: number;
  price: number;
  status: AdminProductStatus;
  image: string | null;
  // All images, principal first. Falls back to `image`.
  images?: string[];
  description?: string;
  cost?: number;
  importPercent?: number;
  profitPercent?: number;
  allowsBackToBack?: boolean;
}

// What the product form produces; the page adds `id` and `status`. The
// percentages are not part of it, they come from the category.
export type AdminProductInput = Omit<
  AdminProduct,
  "id" | "status" | "importPercent" | "profitPercent"
>;
