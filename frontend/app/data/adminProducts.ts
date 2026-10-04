export const ADMIN_PRODUCT_CATEGORIES = [
  "Videojuegos",
  "Legos",
  "Trading Cards",
] as const;
export type AdminProductCategory = (typeof ADMIN_PRODUCT_CATEGORIES)[number];

export const ADMIN_PRODUCT_STATUSES = ["Activo", "Inactivo"] as const;
export type AdminProductStatus = (typeof ADMIN_PRODUCT_STATUSES)[number];

export interface AdminProduct {
  id: string;
  name: string;
  sku: string;
  platform?: string;
  category: AdminProductCategory;
  stock: number;
  price: number;
  status: AdminProductStatus;
  image: string | null;
  // All images, principal first. Falls back to `image`.
  images?: string[];
  description?: string;
  cost?: number;
  importPercent?: number;
  profitPercent?: number;
}

// Temporary mock data taken from the Figma wireframe. Replace with the API.

const img = (file: string) => `/images/admin/products/${file}`;

export const adminProducts: AdminProduct[] = [
  {
    id: "ps5-007",
    name: "Demon's Souls",
    sku: "PS5-007",
    platform: "PS5",
    category: "Videojuegos",
    stock: 13,
    price: 65.07,
    cost: 39.99,
    importPercent: 20,
    profitPercent: 20,
    status: "Activo",
    image: img("demons-souls.png"),
  },
  {
    id: "ps5-005",
    name: "Final Fantasy XVI",
    sku: "PS5-005",
    platform: "PS5",
    category: "Videojuegos",
    stock: 11,
    price: 81.34,
    cost: 49.99,
    importPercent: 20,
    profitPercent: 20,
    status: "Activo",
    image: img("final-fantasy-xvi.png"),
  },
  {
    id: "ps5-001",
    name: "God of War Ragnarök",
    sku: "PS5-001",
    platform: "PS5",
    category: "Videojuegos",
    stock: 15,
    price: 81.34,
    cost: 49.99,
    importPercent: 20,
    profitPercent: 20,
    status: "Activo",
    image: img("god-of-war-ragnarok.png"),
  },
  {
    id: "ps5-003",
    name: "Horizon Forbidden West",
    sku: "PS5-003",
    platform: "PS5",
    category: "Videojuegos",
    stock: 0,
    price: 65.07,
    cost: 39.99,
    importPercent: 20,
    profitPercent: 20,
    status: "Activo",
    image: img("horizon-forbidden-west.png"),
  },
  {
    id: "leg-001",
    name: "LEGO Millennium Falcon",
    sku: "LEG-001",
    category: "Legos",
    stock: 20,
    price: 260.66,
    cost: 160.19,
    importPercent: 20,
    profitPercent: 20,
    status: "Activo",
    image: null,
  },
  {
    id: "leg-002",
    name: "LEGO Bugatti Chiron",
    sku: "LEG-002",
    category: "Legos",
    stock: 21,
    price: 582.68,
    cost: 358.09,
    importPercent: 20,
    profitPercent: 20,
    status: "Activo",
    image: img("lego-bugatti-chiron.png"),
  },
  {
    id: "ps5-002",
    name: "Marvel's Spider-Man 2",
    sku: "PS5-002",
    platform: "PS5",
    category: "Videojuegos",
    stock: 9,
    price: 113.89,
    cost: 69.99,
    importPercent: 20,
    profitPercent: 20,
    status: "Activo",
    image: img("spider-man-2.png"),
  },
  {
    id: "pkm-001",
    name: "Pokémon Scarlet & Violet",
    sku: "PKM-001",
    category: "Trading Cards",
    stock: 22,
    price: 7.74,
    cost: 4.76,
    importPercent: 20,
    profitPercent: 20,
    status: "Activo",
    image: img("pokemon-scarlet-violet.png"),
  },
  {
    id: "ps5-008",
    name: "Ratchet & Clank: Rift Apart",
    sku: "PS5-008",
    platform: "PS5",
    category: "Videojuegos",
    stock: 14,
    price: 65.07,
    cost: 39.99,
    importPercent: 20,
    profitPercent: 20,
    status: "Activo",
    image: img("ratchet-clank-rift-apart.png"),
  },
  {
    id: "ps5-006",
    name: "Resident Evil 4 Remake",
    sku: "PS5-006",
    platform: "PS5",
    category: "Videojuegos",
    stock: 12,
    price: 73.21,
    cost: 44.99,
    importPercent: 20,
    profitPercent: 20,
    status: "Activo",
    image: img("resident-evil-4-remake.png"),
  },
  {
    id: "ps5-009",
    name: "The Last of Us Part I",
    sku: "PS5-009",
    platform: "PS5",
    category: "Videojuegos",
    stock: 15,
    price: 81.34,
    cost: 49.99,
    importPercent: 20,
    profitPercent: 20,
    status: "Activo",
    image: img("the-last-of-us-part-1.png"),
  },
  {
    id: "ygo-001",
    name: "Yu-Gi-Oh! Legacy of Destruction",
    sku: "YGO-001",
    category: "Trading Cards",
    stock: 23,
    price: 6.88,
    cost: 4.23,
    importPercent: 20,
    profitPercent: 20,
    status: "Inactivo",
    image: img("yugioh-legacy-of-destruction.png"),
  },
];

// Detail-only fields. Temporary mock data, replace with the API.

export const USD_TO_CRC = 460;
export const VAT_PERCENT = 13;

export interface AdminProductDetail extends AdminProduct {
  externalSku: string;
  description: string;
  gallery: string[];
  cost: number;
  importPercent: number;
  profitPercent: number;
}

export interface AdminProductPricing {
  importCost: number;
  totalCost: number;
  salePrice: number;
  finalPrice: number;
  finalPriceCrc: number;
}

// Cents, so floating point noise never reaches the screen.
const toCents = (value: number) => Math.round(value * 100) / 100;

// Import and profit are both applied over the running cost, then VAT on top.
// The final price is truncated (not rounded) to cents to match the wireframe.
export function calculateAdminProductPricing(
  product: Pick<AdminProductDetail, "cost" | "importPercent" | "profitPercent">,
): AdminProductPricing {
  const importCost = product.cost * (product.importPercent / 100);
  const totalCost = product.cost + importCost;
  const salePrice = totalCost * (1 + product.profitPercent / 100);
  const finalPrice =
    Math.floor(salePrice * (1 + VAT_PERCENT / 100) * 100 + 1e-6) / 100;
  return {
    importCost: toCents(importCost),
    totalCost: toCents(totalCost),
    salePrice: toCents(salePrice),
    finalPrice,
    finalPriceCrc: toCents(finalPrice * USD_TO_CRC),
  };
}

const godOfWar = (file: string) => img(file);

export function getAdminProductDetail(
  products: AdminProduct[],
  id: string,
): AdminProductDetail | null {
  const product = products.find((p) => p.id === id);
  if (!product) return null;

  const base = {
    ...product,
    importPercent: 20,
    profitPercent: 20,
    // Mock cost backed out of the listed price (1.2 * 1.2 * 1.13).
    cost: toCents(product.price / 1.6272),
    externalSku: `${product.sku}-WAJH-ZX6C`,
    description: "",
    gallery: product.image ? [product.image] : [],
  };

  if (product.id === "ps5-001") {
    return {
      ...base,
      cost: 49.99,
      description:
        "Videojuego físico para PlayStation 5. Acción y aventura. Edición estándar con caja original.",
      gallery: [
        godOfWar("god-of-war-ragnarok.png"),
        godOfWar("god-of-war-ragnarok-2.png"),
        godOfWar("god-of-war-ragnarok-3.png"),
      ],
    };
  }
  return base;
}
