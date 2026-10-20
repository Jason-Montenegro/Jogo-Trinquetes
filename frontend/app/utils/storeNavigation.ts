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
  { href: "/account", label: "Mi cuenta" },
  { href: "/logout", label: "Cerrar sesión" },
];

export const storeCategories = [
  { label: "Videojuegos", slug: "videojuegos" },
  { label: "Legos", slug: "legos" },
  { label: "Trading Cards", slug: "trading-cards" },
];

export function catalogCategoryRoute(slug: string) {
  return { path: "/catalogo", query: { categoria: slug } };
}
