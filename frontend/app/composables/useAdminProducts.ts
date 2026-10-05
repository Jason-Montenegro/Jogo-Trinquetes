import {
  adminProducts,
  type AdminProduct,
  type AdminProductStatus,
} from "~/data/adminProducts";

// Shared between the list and the form until there is an API.
export function useAdminProducts() {
  return useState<AdminProduct[]>("admin-products", () =>
    adminProducts.map((product) => ({ ...product })),
  );
}

export function useAdminProductStatus() {
  const products = useAdminProducts();

  function setStatus(id: string, status: AdminProductStatus) {
    const product = products.value.find((p) => p.id === id);
    if (product) product.status = status;
  }

  return {
    deactivate: (id: string) => setStatus(id, "Inactivo"),
    reactivate: (id: string) => setStatus(id, "Activo"),
  };
}
