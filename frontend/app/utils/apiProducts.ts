import type {
  AdminProduct,
  AdminProductCategory,
  AdminProductInput,
} from "~/data/adminProducts";

// What the backend sends for a product (AdminProductView).
export interface ApiImage {
  id: string;
  url: string;
  isPrimary: boolean;
}

export interface ApiProduct {
  internalCode: string;
  externalCode: string | null;
  name: string;
  description: string;
  category: string | null;
  itemCost: number;
  importationCost: number;
  profitMargin: number;
  availableQuantity: number;
  allowsBackToBack: boolean;
  active: boolean;
  images: ApiImage[];
  primaryImage: ApiImage | null;
  pricing: { price: number };
}

export interface ApiPage<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// The backend spells "Videojuegos" as "Video Juegos".
const CATEGORY_TO_API: Record<AdminProductCategory, string> = {
  Videojuegos: "Video Juegos",
  Legos: "Legos",
  "Trading Cards": "Trading Cards",
};

export function fromApiProduct(api: ApiProduct): AdminProduct {
  const category =
    (Object.keys(CATEGORY_TO_API) as AdminProductCategory[]).find(
      (key) => CATEGORY_TO_API[key] === api.category,
    ) ?? "Videojuegos";
  // Principal image first.
  const images = [
    ...(api.primaryImage ? [api.primaryImage] : []),
    ...api.images.filter((image) => !image.isPrimary),
  ].map((image) => image.url);

  return {
    id: api.internalCode,
    name: api.name,
    sku: api.externalCode ?? api.internalCode,
    category,
    stock: api.availableQuantity,
    price: api.pricing.price,
    status: api.active ? "Activo" : "Inactivo",
    image: images[0] ?? null,
    images,
    description: api.description,
    cost: api.itemCost,
    importPercent: api.importationCost,
    profitPercent: api.profitMargin,
    allowsBackToBack: api.allowsBackToBack,
  };
}

// On create the backend also needs stockThreshold, which the form does not
// have yet; updates leave it untouched.
export function toApiBody(input: AdminProductInput, creating: boolean) {
  return {
    externalCode: input.sku,
    category: CATEGORY_TO_API[input.category],
    name: input.name,
    description: input.description ?? "",
    itemCost: input.cost ?? 0,
    importationCost: input.importPercent ?? 0,
    profitMargin: input.profitPercent ?? 0,
    availableQuantity: input.stock,
    allowsBackToBack: input.allowsBackToBack ?? false,
    ...(creating ? { stockThreshold: 0 } : {}),
  };
}

// Image ids are the file name at the end of the url.
export const imageIdFromUrl = (url: string) => url.split("/").pop() ?? url;

// What the public catalog sends (PublicProductView).
export interface ApiPublicProduct {
  internalCode: string;
  name: string;
  description: string;
  category: string | null;
  availableQuantity: number;
  allowsBackToBack: boolean;
  images: ApiImage[];
  primaryImage: ApiImage | null;
  pricing: { price: number };
}

export interface PublicProduct {
  codigo: string;
  name: string;
  description: string;
  category: string | null; // backend category name
  price: number; // colones
  stock: number;
  allowsBackToBack: boolean; // contrapedido
  images: string[]; // cover first
}

// The API prices in USD (IVA included); the store shows colones.
export function fromApiPublic(api: ApiPublicProduct): PublicProduct {
  const images = [
    ...(api.primaryImage ? [api.primaryImage] : []),
    ...api.images.filter((image) => !image.isPrimary),
  ].map((image) => image.url);
  return {
    codigo: api.internalCode,
    name: api.name,
    description: api.description,
    category: api.category,
    price: Math.round(api.pricing.price * USD_TO_CRC * 100) / 100,
    stock: api.availableQuantity,
    allowsBackToBack: api.allowsBackToBack,
    images,
  };
}
