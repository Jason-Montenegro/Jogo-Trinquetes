// Public store navigation, shared by the header, mobile menu and footer.

export const storeLinks = [
  { href: "/", label: "Inicio" },
  { href: "/catalogo", label: "Catálogo" },
  { href: "/sobre-nosotros", label: "Sobre nosotros" },
];

export const storeAccountLinks = [
  { href: "/login", label: "Iniciar sesion" },
  { href: "/register", label: "Crear cuenta" },
];

export const storeCategories = [
  { label: "Videojuegos", slug: "videojuegos" },
  { label: "Legos", slug: "legos" },
  { label: "Trading Cards", slug: "trading-cards" },
];

export function catalogCategoryRoute(slug: string) {
  return { path: "/catalogo", query: { categoria: slug } };
}
