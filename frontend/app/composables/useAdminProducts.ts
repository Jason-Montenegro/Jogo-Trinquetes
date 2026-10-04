import { adminProducts, type AdminProduct } from "~/data/adminProducts";

// Shared between the list and the form until there is an API.
export function useAdminProducts() {
  return useState<AdminProduct[]>("admin-products", () =>
    adminProducts.map((product) => ({ ...product })),
  );
}
