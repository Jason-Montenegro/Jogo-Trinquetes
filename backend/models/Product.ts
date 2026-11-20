// a product as stored, with its relations
export type ProductRecord = {
  internalCode: string;
  externalCode: string | null;
  name: string;
  description: string;
  category: string | null;
  itemCost: number;
  importationCost: number;
  profitMargin: number;
  availableQuantity: number;
  stockThreshold: number;
  allowsBackToBack: boolean;
  active: boolean;
  createdAt: string;
  images: Image[];
};

export type Image = {
  id: string;
  url: string;
  altText: string;
  isPrimary: boolean;
};

// all amounts in USD; percentages as 0-100
export type PriceBreakdown = {
  currency: "USD";
  itemCost: number;
  importationCostPercent: number;
  importationCost: number;
  totalCost: number;
  profitMarginPercent: number;
  profit: number;
  priceWithoutTax: number;
  taxRate: number;
  taxAmount: number;
  price: number;
};

export type PublicPrice = Pick<
  PriceBreakdown,
  "currency" | "priceWithoutTax" | "taxRate" | "taxAmount" | "price"
>;

export type AdminProductView = ProductRecord & {
  primaryImage: Image | null;
  pricing: PriceBreakdown;
};

export type PublicProductView = {
  internalCode: string;
  name: string;
  description: string;
  category: string | null;
  availableQuantity: number;
  allowsBackToBack: boolean;
  images: Image[];
  primaryImage: Image | null;
  pricing: PublicPrice;
};

export type Page<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export const TAX_RATE = 13; // IVA, Costa Rica

const roundCents = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

// every step is rounded to cents so the parts always add up to the total
export const calculateProductPrice = (
  itemCost: number,
  importationCostPercent: number,
  profitMarginPercent: number,
): PriceBreakdown => {
  const importationCost = roundCents((itemCost * importationCostPercent) / 100);
  const totalCost = roundCents(itemCost + importationCost);
  const profit = roundCents((totalCost * profitMarginPercent) / 100);
  const priceWithoutTax = roundCents(totalCost + profit);
  const taxAmount = roundCents((priceWithoutTax * TAX_RATE) / 100);

  return {
    currency: "USD",
    itemCost,
    importationCostPercent,
    importationCost,
    totalCost,
    profitMarginPercent,
    profit,
    priceWithoutTax,
    taxRate: TAX_RATE,
    taxAmount,
    price: roundCents(priceWithoutTax + taxAmount),
  };
};

export function toAdminProductView(record: ProductRecord): AdminProductView {
  return {
    ...record,
    primaryImage: record.images.find((image) => image.isPrimary) ?? null,
    pricing: calculateProductPrice(
      record.itemCost,
      record.importationCost,
      record.profitMargin,
    ),
  };
}

export function toPublicProductView(record: ProductRecord): PublicProductView {
  const { currency, priceWithoutTax, taxRate, taxAmount, price } =
    calculateProductPrice(
      record.itemCost,
      record.importationCost,
      record.profitMargin,
    );
  return {
    internalCode: record.internalCode,
    name: record.name,
    description: record.description,
    category: record.category,
    availableQuantity: record.availableQuantity,
    allowsBackToBack: record.allowsBackToBack,
    images: record.images,
    primaryImage: record.images.find((image) => image.isPrimary) ?? null,
    pricing: { currency, priceWithoutTax, taxRate, taxAmount, price },
  };
}
