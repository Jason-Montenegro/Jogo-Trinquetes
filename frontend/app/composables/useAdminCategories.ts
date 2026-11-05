import type {
  AdminCategory,
  AdminCategoryInput,
  AdminCategoryNotice,
} from "~/data/adminCategories";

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

export function useAdminCategoryNotice() {
  return useState<AdminCategoryNotice | null>(
    "admin-category-notice",
    () => null,
  );
}

export function useAdminCategoryActions() {
  const api = useApi();
  const load = useAdminCategoriesLoader();
  const path = (name: string) =>
    `/admin/categories/${encodeURIComponent(name)}`;

  // The list is loaded again after every change, so it keeps the order and
  // the state the backend has.
  async function create(input: AdminCategoryInput) {
    await api("/admin/categories", {
      method: "POST",
      body: toApiCategoryBody(input),
    });
    await load();
  }

  async function update(name: string, input: AdminCategoryInput) {
    await api(path(name), { method: "PUT", body: toApiCategoryBody(input) });
    await load();
  }

  async function setActive(name: string, active: boolean) {
    await api(`${path(name)}/${active ? "activate" : "deactivate"}`, {
      method: "PATCH",
    });
    await load();
  }

  // Its products move to "Sin categoría"; the answer says how many.
  async function remove(name: string) {
    const deleted = await api<ApiDeletedCategory>(path(name), {
      method: "DELETE",
    });
    await load();
    return deleted;
  }

  return {
    create,
    update,
    remove,
    deactivate: (name: string) => setActive(name, false),
    reactivate: (name: string) => setActive(name, true),
  };
}
