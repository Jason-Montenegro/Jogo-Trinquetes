// Admin sections, shared by the sidebar and the mobile navigation bar.
export const adminSections = [
  { href: "/admin/products", label: "Productos", iconClass: "fa-solid fa-box" },
  {
    href: "/admin/categories",
    label: "Categorías",
    iconClass: "fa-solid fa-tags",
  },
  { href: "/admin/orders", label: "Pedidos", iconClass: "fa-solid fa-receipt" },
];

// Category names go in the URL encoded ("Sin categoría" -> "Sin%20categor%C3%ADa").
export function adminCategoryPath(
  name: string,
  page?: "edit" | "deactivate" | "delete",
) {
  const path = `/admin/categories/${encodeURIComponent(name)}`;
  return page ? `${path}/${page}` : path;
}
