export type CategorySlug = "videojuegos" | "legos" | "trading-cards";

export const categoryOptions: { slug: CategorySlug; label: string }[] = [
  { slug: "videojuegos", label: "Videojuegos" },
  { slug: "legos", label: "Legos" },
  { slug: "trading-cards", label: "Trading Cards" },
];

// The backend spells "Videojuegos" as "Video Juegos".
const API_CATEGORY_NAMES: Record<CategorySlug, string> = {
  videojuegos: "Video Juegos",
  legos: "Legos",
  "trading-cards": "Trading Cards",
};

export const categoryApiName = (slug: CategorySlug | "") =>
  slug ? API_CATEGORY_NAMES[slug] : undefined;

export const categoryFromApiName = (name: string | null) =>
  categoryOptions.find((option) => API_CATEGORY_NAMES[option.slug] === name);
