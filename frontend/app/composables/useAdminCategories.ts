import type { AdminCategory } from "~/data/adminCategories";

// Shared between the categories pages and the product form. Filled by
// useAdminCategoriesLoader().
export function useAdminCategories() {
  return useState<AdminCategory[]>("admin-categories", () => []);
}

// Every category, active or not, already sorted by the backend.
export function useAdminCategoriesLoader() {
  const api = useApi();
  const categories = useAdminCategories();

  return async function load() {
    const all = await api<ApiCategory[]>("/admin/categories");
    categories.value = all.map(fromApiCategory);
    return categories.value;
  };
}
