// Admin sections, shared by the sidebar and the mobile navigation bar.
export const adminSections = [
  { href: "/admin/products", label: "Productos", iconClass: "fa-solid fa-box" },
  {
    href: "/admin/categories",
    label: "Categorías",
    iconClass: "fa-solid fa-tags",
  },
  { href: "/admin/orders", label: "Pedidos", iconClass: "fa-solid fa-receipt" },
  { href: "/admin/clients", label: "Clientes", iconClass: "fa-solid fa-users" },
  {
    href: "/admin/reports",
    label: "Reportes",
    iconClass: "fa-solid fa-chart-column",
  },
];

// Category names go in the URL encoded ("Trading Cards" -> "Trading%20Cards").
export function adminCategoryPath(
  name: string,
  page?: "edit" | "deactivate" | "delete",
) {
  const path = `/admin/categories/${encodeURIComponent(name)}`;
  return page ? `${path}/${page}` : path;
}

// Usernames go in the URL encoded, like category names.
export function adminClientPath(username: string) {
  return `/admin/clients/${encodeURIComponent(username)}`;
}
