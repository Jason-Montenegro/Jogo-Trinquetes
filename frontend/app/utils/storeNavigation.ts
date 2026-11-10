// Public store navigation, shared by the header, mobile menu and footer.

export const storeLinks = [
  { href: "/", label: "Inicio" },
  { href: "/catalogo", label: "Catálogo" },
  { href: "/sobre-nosotros", label: "Sobre nosotros" },
];

export const storeAuthLinks = [
  { href: "/login", label: "Iniciar sesion" },
  { href: "/register", label: "Crear cuenta" },
];

export const storeAdminLinks = [
  { href: "/admin", label: "Panel de administrador" },
  { href: "/logout", label: "Cerrar sesión" },
];

export const storeClientLinks = [
  { href: "/cuenta", label: "Mi cuenta" },
  { href: "/logout", label: "Cerrar sesión" },
];

// "Trading Cards" -> "trading-cards", "Juegos de mesa" -> "juegos-de-mesa"
export function categorySlug(name: string) {
  return name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function catalogCategoryRoute(category: string) {
  return { path: "/catalogo", query: { categoria: categorySlug(category) } };
}
