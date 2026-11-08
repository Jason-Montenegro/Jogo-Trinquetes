import ProductRepository from "../repositories/ProductRepository.ts";
import CategoryRepository from "../repositories/CategoryRepository.ts";
import CartRepository from "../repositories/CartRepository.ts";
import CartItemData from "../dtos/CartItemData.ts";
import { toPublicProductView, type ProductRecord } from "../models/Product.ts";
import { UnknownProductError } from "../errors/ProductQueryErrors.ts";
import {
  CartItemNotFoundError,
  InsufficientStockError,
  ProductUnavailableError,
} from "../errors/CartErrors.ts";

export type CartItemView = {
  internalCode: string;
  name: string;
  image: string | null;
  unitPrice: number; // IVA included, in USD
  unitTax: number; // the IVA part of unitPrice
  quantity: number;
  subtotal: number;
  maxQuantity: number | null; // null: no limit (sold back to back)
  backorderQuantity: number; // units above the stock on hand, sold back to back
  available: boolean;
};

export type CartView = {
  items: CartItemView[];
  itemCount: number; // units, not lines
  total: number; // only available items, IVA included
  taxIncluded: number;
  hasUnavailableItems: boolean;
};

const roundCents = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

// same rule as the public catalog: the product and its category must be active,
// and there must be stock unless the product is sold back to back
const purchasability = async (product: ProductRecord) => {
  const category = product.category
    ? await CategoryRepository.findByName(product.category)
    : null;
  const listed = product.active && category?.active === true;
  // back-to-back products have no stock limit; the others are limited to the units on hand
  const maxQuantity = product.allowsBackToBack
    ? null
    : product.availableQuantity;
  const hasUnits = product.allowsBackToBack || product.availableQuantity > 0;
  return { available: listed && hasUnits, maxQuantity };
};

// units that go past the stock on hand; they are ordered back to back (contrapedido)
const backorderUnits = (product: ProductRecord, quantity: number): number => {
  if (!product.allowsBackToBack) return 0;
  return Math.max(0, quantity - Math.max(0, product.availableQuantity));
};

const findPurchasableProduct = async (internalCode: string) => {
  const product = await ProductRepository.findById(internalCode);
  if (!product) throw new UnknownProductError(internalCode);
  return { product, ...(await purchasability(product)) };
};

const toCartView = (items: CartItemView[]): CartView => {
  const purchasable = items.filter((item) => item.available);
  return {
    items,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    total: roundCents(
      purchasable.reduce((sum, item) => sum + item.subtotal, 0),
    ),
    taxIncluded: roundCents(
      purchasable.reduce((sum, item) => sum + item.unitTax * item.quantity, 0),
    ),
    hasUnavailableItems: items.some((item) => !item.available),
  };
};

const CartService = {
  getCart: async (username: string): Promise<CartView> => {
    const rows = await CartRepository.findItems(username);
    const items: CartItemView[] = [];

    for (const row of rows) {
      const product = await ProductRepository.findById(row.internalCode);
      if (!product) continue; // deleted products leave the cart through the database
      const { available, maxQuantity } = await purchasability(product);
      const view = toPublicProductView(product);
      items.push({
        internalCode: product.internalCode,
        name: product.name,
        image: view.primaryImage?.url ?? null,
        unitPrice: view.pricing.price,
        unitTax: view.pricing.taxAmount,
        quantity: row.quantity,
        subtotal: roundCents(view.pricing.price * row.quantity),
        maxQuantity,
        backorderQuantity: backorderUnits(product, row.quantity),
        available,
      });
    }

    return toCartView(items);
  },

  addItem: async (username: string, data: CartItemData): Promise<CartView> => {
    data.assertValid();
    const code = data.internalCode as string;
    const quantity = data.quantity as number;

    const { available, maxQuantity } = await findPurchasableProduct(code);
    if (!available) throw new ProductUnavailableError(code);

    const current = await CartRepository.findItem(username, code);
    const newQuantity = (current?.quantity ?? 0) + quantity;
    if (maxQuantity !== null && newQuantity > maxQuantity)
      throw new InsufficientStockError(code, maxQuantity);

    await CartRepository.setQuantity(username, code, newQuantity);
    return CartService.getCart(username);
  },

  updateQuantity: async (
    username: string,
    data: CartItemData,
  ): Promise<CartView> => {
    data.assertValid();
    const code = data.internalCode as string;
    const quantity = data.quantity as number;

    const current = await CartRepository.findItem(username, code);
    if (!current) throw new CartItemNotFoundError(code);

    const { available, maxQuantity } = await findPurchasableProduct(code);
    if (!available) throw new ProductUnavailableError(code);
    if (maxQuantity !== null && quantity > maxQuantity)
      throw new InsufficientStockError(code, maxQuantity);

    await CartRepository.setQuantity(username, code, quantity);
    return CartService.getCart(username);
  },

  removeItem: async (
    username: string,
    internalCode: string,
  ): Promise<CartView> => {
    await CartRepository.remove(username, internalCode);
    return CartService.getCart(username);
  },
};

export default CartService;
