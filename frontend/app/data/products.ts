// Mock catalog until backend endpoint exists.
export type CategorySlug = "videojuegos" | "legos" | "trading-cards";

export interface Product {
  codigo: string; // producto.codigo_interno
  name: string;
  price: number;
  category: CategorySlug;
  stock: number; // producto.cantidad_disponible
  description: string;
  images: string[]; // imagen_producto, first one is the cover
}

export const categoryOptions: { slug: CategorySlug; label: string }[] = [
  { slug: "videojuegos", label: "Videojuegos" },
  { slug: "legos", label: "Legos" },
  { slug: "trading-cards", label: "Trading Cards" },
];

const img = (file: string) => `/images/products/${file}`;

export const products: Product[] = [
  {
    codigo: "VJ-0001",
    name: "Demon's Souls",
    price: 29932.2,
    category: "videojuegos",
    stock: 8,
    description:
      "Videojuego físico para PlayStation 5. Remake del clásico de acción y rol, edición estándar con caja original.",
    images: [img("demons-souls.jpg")],
  },
  {
    codigo: "VJ-0002",
    name: "Final Fantasy XVI",
    price: 37416.4,
    category: "videojuegos",
    stock: 6,
    description:
      "Videojuego físico para PlayStation 5. Rol y acción en el mundo de Valisthea, edición estándar con caja original.",
    images: [img("final-fantasy-xvi.jpg")],
  },
  {
    codigo: "VJ-0003",
    name: "God of War Ragnarök",
    price: 37416.4,
    category: "videojuegos",
    stock: 15,
    description:
      "Videojuego físico para PlayStation 5. Acción y aventura, edición estándar con caja original.",
    images: [img("god-of-war-ragnarok.jpg")],
  },
  {
    codigo: "VJ-0004",
    name: "Horizon Forbidden West",
    price: 29932.2,
    category: "videojuegos",
    stock: 0,
    description:
      "Videojuego físico para PlayStation 5. Aventura de mundo abierto, edición estándar con caja original.",
    images: [img("horizon-forbidden-west.jpg")],
  },
  {
    codigo: "LG-0001",
    name: "LEGO Millennium Falcon",
    price: 119903.6,
    category: "legos",
    stock: 3,
    description:
      "Set de construcción LEGO Star Wars de la nave Millennium Falcon. Incluye minifiguras e instrucciones impresas.",
    images: [],
  },
  {
    codigo: "LG-0002",
    name: "LEGO Bugatti Chiron",
    price: 268032.8,
    category: "legos",
    stock: 2,
    description:
      "Set de construcción LEGO Technic del Bugatti Chiron a escala 1:8, con caja de cambios y motor W16 funcionales.",
    images: [img("lego-bugatti-chiron.jpg")],
  },
  {
    codigo: "VJ-0005",
    name: "Marvel's Spider-Man 2",
    price: 52389.4,
    category: "videojuegos",
    stock: 12,
    description:
      "Videojuego físico para PlayStation 5. Acción y aventura con Peter Parker y Miles Morales, edición estándar.",
    images: [img("spider-man-2.jpg")],
  },
  {
    codigo: "TC-0001",
    name: "Pokémon Scarlet & Violet",
    price: 3560.4,
    category: "trading-cards",
    stock: 40,
    description:
      "Sobre de expansión del juego de cartas coleccionables Pokémon Scarlet & Violet. Contiene 10 cartas al azar.",
    images: [img("pokemon-scarlet-violet.jpg")],
  },
  {
    codigo: "VJ-0006",
    name: "Ratchet & Clank: Rift Apart",
    price: 29932.2,
    category: "videojuegos",
    stock: 7,
    description:
      "Videojuego físico para PlayStation 5. Plataformas y acción entre dimensiones, edición estándar con caja original.",
    images: [img("ratchet-clank-rift-apart.jpg")],
  },
  {
    codigo: "VJ-0007",
    name: "Resident Evil 4 Remake",
    price: 33676.6,
    category: "videojuegos",
    stock: 9,
    description:
      "Videojuego físico para PlayStation 5. Remake del clásico de horror y supervivencia, edición estándar.",
    images: [img("resident-evil-4-remake.jpg")],
  },
  {
    codigo: "VJ-0008",
    name: "Returnal",
    price: 26192.4,
    category: "videojuegos",
    stock: 5,
    description:
      "Videojuego físico para PlayStation 5. Acción roguelike en tercera persona, edición estándar con caja original.",
    images: [img("returnal.jpg")],
  },
  {
    codigo: "VJ-0009",
    name: "The Last of Us Part I",
    price: 37416.4,
    category: "videojuegos",
    stock: 10,
    description:
      "Videojuego físico para PlayStation 5. Remake de la aventura de Joel y Ellie, edición estándar con caja original.",
    images: [img("the-last-of-us-part-i.jpg")],
  },
];
