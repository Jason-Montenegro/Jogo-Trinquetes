import Dto from "./Dto.ts";

import internalCodeGenerator from "../models/ProductCodeGenerator.ts";

import {
  InvalidProductInternalCodeError,
  InvalidProductExternalCodeError,
  InvalidProductCategoryError,
  InvalidProductNameError,
  InvalidProductAvailableQuantityError,
  InvalidProductDescriptionError,
  InvalidProductItemCostError,
  InvalidProductImportationCostError,
  InvalidProductProfitMarginError,
  InvalidProductStockThresholdError,
  InvalidProductAllowsBackToBackError,
  InvalidProductActiveError,
  NoFieldsToUpdateError,
} from "../errors/ProductDataErrors.ts";

abstract class ProductDataBase extends Dto {
  static #MIN_INTERNAL_CODE_LENGTH = 1;
  static #MAX_INTERNAL_CODE_LENGTH = 50;
  static #INTERNAL_CODE_PATTERN = /^[A-Za-z0-9_-]+$/;
  protected validateInternalCode(internalCode: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(new InvalidProductInternalCodeError(message));
      return false;
    };
    if (typeof internalCode !== "string")
      return fail("Internal code must be a string");
    const normalized = internalCode.normalize("NFKC").trim();
    if (normalized === "") return fail("Internal code is required");
    if (
      normalized.length < ProductDataBase.#MIN_INTERNAL_CODE_LENGTH ||
      normalized.length > ProductDataBase.#MAX_INTERNAL_CODE_LENGTH
    )
      return fail(
        `Internal code must be between ${ProductDataBase.#MIN_INTERNAL_CODE_LENGTH} and ${ProductDataBase.#MAX_INTERNAL_CODE_LENGTH} characters long`,
      );
    if (!ProductDataBase.#INTERNAL_CODE_PATTERN.test(normalized))
      return fail(
        "Internal code can only contain letters, digits, '-' and '_'",
      );
    return true;
  }

  static #MIN_EXTERNAL_CODE_LENGTH = 1;
  static #MAX_EXTERNAL_CODE_LENGTH = 50;
  static #EXTERNAL_CODE_PATTERN = /^[A-Za-z0-9_-]+$/;
  protected validateExternalCode(externalCode: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(new InvalidProductExternalCodeError(message));
      return false;
    };
    if (typeof externalCode !== "string")
      return fail("External code must be a string");
    const normalized = externalCode.normalize("NFKC").trim();
    if (normalized === "") return fail("External code is required");
    if (
      normalized.length < ProductDataBase.#MIN_EXTERNAL_CODE_LENGTH ||
      normalized.length > ProductDataBase.#MAX_EXTERNAL_CODE_LENGTH
    )
      return fail(
        `External code must be between ${ProductDataBase.#MIN_EXTERNAL_CODE_LENGTH} and ${ProductDataBase.#MAX_EXTERNAL_CODE_LENGTH} characters long`,
      );
    if (!ProductDataBase.#EXTERNAL_CODE_PATTERN.test(normalized))
      return fail(
        "External code can only contain letters, digits, '-' and '_'",
      );
    return true;
  }

  static #MIN_NAME_LENGTH = 1;
  static #MAX_NAME_LENGTH = 150;
  static #NAME_PATTERN = /^\P{C}+$/u;
  protected validateName(name: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(new InvalidProductNameError(message));
      return false;
    };
    if (typeof name !== "string") return fail("Name must be a string");
    const normalized = name.normalize("NFKC").trim();
    if (normalized === "") return fail("Name is required");
    if (
      normalized.length < ProductDataBase.#MIN_NAME_LENGTH ||
      normalized.length > ProductDataBase.#MAX_NAME_LENGTH
    )
      return fail(
        `Name must be between ${ProductDataBase.#MIN_NAME_LENGTH} and ${ProductDataBase.#MAX_NAME_LENGTH} characters long`,
      );
    if (!ProductDataBase.#NAME_PATTERN.test(normalized))
      return fail("Name cannot contain control characters");
    return true;
  }

  protected validateCategory(category: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(new InvalidProductCategoryError(message));
      return false;
    };
    if (typeof category !== "string") return fail("Category must be a string");
    const normalized = category.normalize("NFKC").trim();
    if (normalized === "") return fail("Category is required");
    if (!internalCodeGenerator.has(normalized))
      return fail(
        `Category must be one of: ${[...internalCodeGenerator.keys()].join(", ")}`,
      );
    return true;
  }

  // limits taken from the database schema
  static #MAX_INTEGER = 2_147_483_647; // integer
  static #MAX_MONEY = 9_999_999_999.99; // numeric(12, 2)
  static #MAX_PERCENT = 999.99; // numeric(5, 2)
  protected validateAvailableQuantity(availableQuantity: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(
        new InvalidProductAvailableQuantityError(message),
      );
      return false;
    };
    if (
      typeof availableQuantity !== "number" ||
      !Number.isFinite(availableQuantity)
    )
      return fail("Available quantity must be a number");
    if (!Number.isInteger(availableQuantity))
      return fail("Available quantity must be a whole number");
    if (
      availableQuantity < 0 ||
      availableQuantity > ProductDataBase.#MAX_INTEGER
    )
      return fail(
        `Available quantity must be between 0 and ${ProductDataBase.#MAX_INTEGER}`,
      );
    return true;
  }

  protected validateDescription(description: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(new InvalidProductDescriptionError(message));
      return false;
    };
    if (typeof description !== "string")
      return fail("Description must be a string");
    const normalized = description.normalize("NFKC").trim();
    if (normalized === "") return fail("Description is required");
    return true;
  }

  protected validateItemCost(itemCost: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(new InvalidProductItemCostError(message));
      return false;
    };
    if (typeof itemCost !== "number" || !Number.isFinite(itemCost))
      return fail("Item cost must be a number");
    const normalized = Number(itemCost.toFixed(2));
    if (normalized < 0 || normalized > ProductDataBase.#MAX_MONEY)
      return fail(
        `Item cost must be between 0 and ${ProductDataBase.#MAX_MONEY}`,
      );
    return true;
  }

  protected validateImportationCost(importationCost: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(
        new InvalidProductImportationCostError(message),
      );
      return false;
    };
    if (
      typeof importationCost !== "number" ||
      !Number.isFinite(importationCost)
    )
      return fail("Importation cost must be a number");
    const normalized = Number(importationCost.toFixed(2));
    if (normalized < 0 || normalized > ProductDataBase.#MAX_MONEY)
      return fail(
        `Importation cost must be between 0 and ${ProductDataBase.#MAX_MONEY}`,
      );
    return true;
  }

  protected validateProfitMargin(profitMargin: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(new InvalidProductProfitMarginError(message));
      return false;
    };
    if (typeof profitMargin !== "number" || !Number.isFinite(profitMargin))
      return fail("Profit margin must be a number");
    const normalized = Number(profitMargin.toFixed(2));
    if (normalized < 0 || normalized > ProductDataBase.#MAX_PERCENT)
      return fail(
        `Profit margin must be between 0 and ${ProductDataBase.#MAX_PERCENT}`,
      );
    return true;
  }

  protected validateStockThreshold(stockThreshold: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(
        new InvalidProductStockThresholdError(message),
      );
      return false;
    };
    if (typeof stockThreshold !== "number" || !Number.isFinite(stockThreshold))
      return fail("Stock threshold must be a number");
    if (!Number.isInteger(stockThreshold))
      return fail("Stock threshold must be a whole number");
    const normalized = Number(stockThreshold.toFixed(0));
    if (normalized < 0 || normalized > ProductDataBase.#MAX_INTEGER)
      return fail(
        `Stock threshold must be between 0 and ${ProductDataBase.#MAX_INTEGER}`,
      );
    return true;
  }

  protected validateAllowsBackToBack(allowsBackToBack: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(
        new InvalidProductAllowsBackToBackError(message),
      );
      return false;
    };
    if (typeof allowsBackToBack !== "boolean")
      return fail("allowsBackToBack must be true or false");
    return true;
  }

  protected validateActive(active: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(new InvalidProductActiveError(message));
      return false;
    };
    if (typeof active !== "boolean")
      return fail("active must be true or false");
    return true;
  }
}

type ProductDataBody = {
  internalCode?: unknown; // SKU
  externalCode?: unknown; // codigo_item
  category?: unknown; // familia
  name?: unknown; // descripcion_corta
  availableQuantity?: unknown; // cantidad_disponible
  description?: unknown; // descripcion
  itemCost?: unknown; // costo_item USD
  importationCost?: unknown; // % costo_importacion
  profitMargin?: unknown; // % margen_ganancia
  stockThreshold?: unknown; // umbral_stock
  allowsBackToBack?: unknown; // venta a contra pedido
  active?: unknown; // only used on updates
};

export class ProductIdData extends ProductDataBase {
  public readonly internalCode: string;

  constructor(internalCode: unknown) {
    super();
    this.internalCode = this.validateInternalCode(internalCode)
      ? (internalCode as string).normalize("NFKC").trim()
      : "";
  }
}

export class CreateProductData extends ProductDataBase {
  public readonly allowsBackToBack: boolean; // venta a contra pedido
  public readonly availableQuantity: number; // cantidad_disponible
  public readonly category: string; // familia
  public readonly description: string; // descripcion
  public readonly externalCode: string | null; // codigo_item
  public readonly importationCost: number; // % costo_importacion
  public readonly internalCode: string; // SKU
  public readonly itemCost: number; // costo_item USD
  public readonly name: string; // descripcion_corta
  public readonly profitMargin: number; // % margen_ganancia
  public readonly stockThreshold: number; // umbral_stock

  constructor(body: ProductDataBody) {
    super();
    this.externalCode =
      body.externalCode !== undefined &&
      this.validateExternalCode(body.externalCode)
        ? (body.externalCode as string)?.normalize("NFKC").trim()
        : null;
    this.category = this.validateCategory(body.category)
      ? (body.category as string).normalize("NFKC").trim()
      : "";
    this.name = this.validateName(body.name)
      ? (body.name as string)?.normalize("NFKC").trim()
      : "";
    this.availableQuantity = this.validateAvailableQuantity(
      body.availableQuantity,
    )
      ? (body.availableQuantity as number)
      : 0;
    this.description = this.validateDescription(body.description)
      ? (body.description as string)?.normalize("NFKC").trim()
      : "";
    this.itemCost = this.validateItemCost(body.itemCost)
      ? (body.itemCost as number)
      : 0;
    this.importationCost = this.validateImportationCost(body.importationCost)
      ? (body.importationCost as number)
      : 0;
    this.profitMargin = this.validateProfitMargin(body.profitMargin)
      ? (body.profitMargin as number)
      : 0;
    this.stockThreshold = this.validateStockThreshold(body.stockThreshold)
      ? (body.stockThreshold as number)
      : 0;
    this.allowsBackToBack = this.validateAllowsBackToBack(body.allowsBackToBack)
      ? (body.allowsBackToBack as boolean)
      : false;
    // internal code is optional: when omitted it is generated from the category,
    // only once everything else is valid so no code number is wasted
    if (body.internalCode !== undefined)
      this.internalCode = this.validateInternalCode(body.internalCode)
        ? (body.internalCode as string).normalize("NFKC").trim()
        : "";
    else
      this.internalCode = this.isValid()
        ? (internalCodeGenerator.get(this.category)?.() ?? "")
        : "";
  }

  public isValid(): boolean {
    return super.isValid() && this.internalCode !== "";
  }
}

export class UpdateProductData extends ProductDataBase {
  public readonly allowsBackToBack: boolean | null; // venta a contra pedido
  public readonly availableQuantity: number | null; // cantidad_disponible
  public readonly category: string | null; // familia
  public readonly description: string | null; // descripcion
  public readonly externalCode: string | null; // codigo_item
  public readonly importationCost: number | null; // % costo_importacion
  public readonly internalCode: string; // SKU
  public readonly itemCost: number | null; // costo_item USD
  public readonly name: string | null; // descripcion_corta
  public readonly profitMargin: number | null; // % margen_ganancia
  public readonly stockThreshold: number | null; // umbral_stock
  public readonly active: boolean | null; // only used on updates

  constructor(internalCode: unknown, body: ProductDataBody) {
    super();
    this.internalCode = this.validateInternalCode(internalCode)
      ? (internalCode as string)?.normalize("NFKC").trim()
      : "";
    this.externalCode =
      body.externalCode !== undefined &&
      this.validateExternalCode(body.externalCode)
        ? (body.externalCode as string)?.normalize("NFKC").trim()
        : null;
    this.category =
      body.category !== undefined && this.validateCategory(body.category)
        ? (body.category as string).normalize("NFKC").trim()
        : null;
    this.name =
      body.name !== undefined && this.validateName(body.name)
        ? (body.name as string)?.normalize("NFKC").trim()
        : null;
    this.availableQuantity =
      body.availableQuantity !== undefined &&
      this.validateAvailableQuantity(body.availableQuantity)
        ? (body.availableQuantity as number)
        : null;
    this.description =
      body.description !== undefined &&
      this.validateDescription(body.description)
        ? (body.description as string)?.normalize("NFKC").trim()
        : null;
    this.itemCost =
      body.itemCost !== undefined && this.validateItemCost(body.itemCost)
        ? (body.itemCost as number)
        : null;
    this.importationCost =
      body.importationCost !== undefined &&
      this.validateImportationCost(body.importationCost)
        ? (body.importationCost as number)
        : null;
    this.profitMargin =
      body.profitMargin !== undefined &&
      this.validateProfitMargin(body.profitMargin)
        ? (body.profitMargin as number)
        : null;
    this.stockThreshold =
      body.stockThreshold !== undefined &&
      this.validateStockThreshold(body.stockThreshold)
        ? (body.stockThreshold as number)
        : null;
    this.allowsBackToBack =
      body.allowsBackToBack !== undefined &&
      this.validateAllowsBackToBack(body.allowsBackToBack)
        ? (body.allowsBackToBack as boolean)
        : null;
    this.active =
      body.active !== undefined && this.validateActive(body.active)
        ? (body.active as boolean)
        : null;
    if (Object.values(body).every((value) => value === undefined)) {
      this.validationErrors.push(new NoFieldsToUpdateError());
    }
  }

  public isValid(): boolean {
    return super.isValid() && this.internalCode !== "";
  }
}
