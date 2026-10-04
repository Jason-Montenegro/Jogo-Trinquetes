import ProductData from "../dtos/ProductData.ts";
import internalCodeGenerator, {
  type AllowedProductCategory,
} from "./ProductCodeGenerator.ts";
import { MissingProductDataError } from "../errors/ProductErrors.ts";

export type Category = string;

export type Image = {
  id: string;
  url: string;
  altText: string;
  isPrimary: boolean;
};

// a product as stored, with its relations
export type ProductRecord = {
  internalCode: string;
  externalCode: string | null;
  name: string;
  description: string;
  category: Category | null;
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
  category: Category | null;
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

// limits taken from the database schema
const MAX_MONEY = 9_999_999_999.99; // numeric(12, 2)
const MAX_PERCENT = 999.99; // numeric(5, 2)
const MAX_INTEGER = 2_147_483_647;

// validation functions for product fields
const isText =
  (maxLength: number) =>
  (value: unknown): boolean =>
    typeof value === "string" &&
    value.trim() !== "" &&
    value.length <= maxLength;
const isNumberUpTo =
  (max: number) =>
  (value: unknown): boolean =>
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= max;
const isCount = (value: unknown): boolean =>
  isNumberUpTo(MAX_INTEGER)(value) && Number.isInteger(value);
const isBoolean = (value: unknown): boolean => typeof value === "boolean";
const isCategory = (value: unknown): boolean =>
  internalCodeGenerator.has(value as AllowedProductCategory);

type ValidationRule = (value: unknown) => boolean;
const FIELD_RULES: [keyof ProductData, ValidationRule][] = [
  ["externalCode", isText(50)],
  ["category", isCategory],
  ["name", isText(150)],
  ["description", isText(Infinity)],
  ["itemCost", isNumberUpTo(MAX_MONEY)],
  ["importationCost", isNumberUpTo(MAX_MONEY)],
  ["profitMargin", isNumberUpTo(MAX_PERCENT)],
  ["availableQuantity", isCount],
  ["stockThreshold", isCount],
  ["allowsBackToBack", isBoolean],
];

const roundCents = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

export default class Product {
  public readonly internalCode: string;
  public readonly externalCode: string;
  public readonly category: Category;
  public readonly name: string;
  public readonly availableQuantity: number;
  public readonly description: string;

  public readonly itemCost: number;
  public readonly importationCost: number;
  public readonly profitMargin: number;
  public readonly tax: number = TAX_RATE;

  public readonly stockThreshold: number;
  public readonly allowsBackToBack: boolean;
  protected images?: Image[];

  constructor(data: ProductData) {
    // validation throws on missing or invalid data
    Product.validateData(data);

    this.internalCode =
      data.internalCode ??
      internalCodeGenerator.get(data.category! as AllowedProductCategory)!();
    this.externalCode = data.externalCode!;
    this.category = data.category!;
    this.name = data.name!;
    this.availableQuantity = data.availableQuantity!;
    this.description = data.description!;

    this.itemCost = data.itemCost!;
    this.importationCost = data.importationCost!;
    this.profitMargin = data.profitMargin!;

    this.stockThreshold = data.stockThreshold!;
    this.allowsBackToBack = data.allowsBackToBack!;
  }

  static validateData(data: ProductData): void {
    const invalidFields = [...data.missingFields];

    for (const [field, isValid] of FIELD_RULES) {
      if (!isValid(data[field])) invalidFields.push(field);
    }
    // internalCode is optional: it is generated from the category when omitted
    if (data.internalCode !== undefined && !isText(50)(data.internalCode)) {
      invalidFields.push("internalCode");
    }

    if (invalidFields.length > 0)
      throw new MissingProductDataError([...new Set(invalidFields)]);
  }

  // validation for update requests: only the fields present in the body are checked
  static validateUpdate(data: ProductData): void {
    const rules: [keyof ProductData, ValidationRule][] = [
      ...FIELD_RULES,
      ["active", isBoolean],
    ];

    const provided = rules.filter(([field]) => data[field] !== undefined);
    if (provided.length === 0)
      throw new MissingProductDataError(["at least one field to update"]);

    const invalid = provided
      .filter(([field, isValid]) => !isValid(data[field]))
      .map(([field]) => field as string);
    if (invalid.length > 0) throw new MissingProductDataError(invalid);
  }

  // every step is rounded to cents so the parts always add up to the total
  static calculatePrice(
    itemCost: number,
    importationCostPercent: number,
    profitMarginPercent: number,
  ): PriceBreakdown {
    const importationCost = roundCents(
      (itemCost * importationCostPercent) / 100,
    );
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
  }

  static toAdminView(record: ProductRecord): AdminProductView {
    return {
      ...record,
      primaryImage: record.images.find((image) => image.isPrimary) ?? null,
      pricing: Product.calculatePrice(
        record.itemCost,
        record.importationCost,
        record.profitMargin,
      ),
    };
  }

  static toPublicView(record: ProductRecord): PublicProductView {
    const { currency, priceWithoutTax, taxRate, taxAmount, price } =
      Product.calculatePrice(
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
}
