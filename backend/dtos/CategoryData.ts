import Dto from "./Dto.ts";
import {
  InvalidCategoryImportationCostError,
  InvalidCategoryNameError,
  InvalidCategoryProfitMarginError,
} from "../errors/CategoryErrors.ts";
import { NoFieldsToUpdateError } from "../errors/ProductDataErrors.ts";

type CategoryDataBody = {
  name?: unknown;
  importationCost?: unknown; // % of the item cost
  profitMargin?: unknown; // %
};

abstract class CategoryDataBase extends Dto {
  static #MAX_NAME_LENGTH = 50; // varchar(50)
  static #NAME_PATTERN = /^\P{C}+$/u;
  protected validateName(name: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(new InvalidCategoryNameError(message));
      return false;
    };
    if (typeof name !== "string") return fail("Name must be a string");
    const normalized = name.normalize("NFKC").trim();
    if (normalized === "") return fail("Name is required");
    if (normalized.length > CategoryDataBase.#MAX_NAME_LENGTH)
      return fail(
        `Name must be at most ${CategoryDataBase.#MAX_NAME_LENGTH} characters long`,
      );
    if (!CategoryDataBase.#NAME_PATTERN.test(normalized))
      return fail("Name cannot contain control characters");
    return true;
  }

  // limits taken from the database schema, same as the product columns
  static #MAX_IMPORTATION_COST = 9_999_999_999.99; // numeric(12, 2)
  static #MAX_PROFIT_MARGIN = 999.99; // numeric(5, 2)
  protected validateImportationCost(importationCost: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(
        new InvalidCategoryImportationCostError(message),
      );
      return false;
    };
    if (
      typeof importationCost !== "number" ||
      !Number.isFinite(importationCost)
    )
      return fail("Importation cost must be a number");
    const normalized = Number(importationCost.toFixed(2));
    if (normalized < 0 || normalized > CategoryDataBase.#MAX_IMPORTATION_COST)
      return fail(
        `Importation cost must be between 0 and ${CategoryDataBase.#MAX_IMPORTATION_COST}`,
      );
    return true;
  }

  protected validateProfitMargin(profitMargin: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(new InvalidCategoryProfitMarginError(message));
      return false;
    };
    if (typeof profitMargin !== "number" || !Number.isFinite(profitMargin))
      return fail("Profit margin must be a number");
    const normalized = Number(profitMargin.toFixed(2));
    if (normalized < 0 || normalized > CategoryDataBase.#MAX_PROFIT_MARGIN)
      return fail(
        `Profit margin must be between 0 and ${CategoryDataBase.#MAX_PROFIT_MARGIN}`,
      );
    return true;
  }
}

export class CreateCategoryData extends CategoryDataBase {
  public readonly name: string;
  public readonly importationCost: number;
  public readonly profitMargin: number;

  constructor(body: CategoryDataBody) {
    super();
    this.name = this.validateName(body.name)
      ? (body.name as string).normalize("NFKC").trim()
      : "";
    this.importationCost = this.validateImportationCost(body.importationCost)
      ? (body.importationCost as number)
      : 0;
    this.profitMargin = this.validateProfitMargin(body.profitMargin)
      ? (body.profitMargin as number)
      : 0;
  }
}

export class UpdateCategoryData extends CategoryDataBase {
  public readonly currentName: string; // from the URL
  public readonly name: string | null;
  public readonly importationCost: number | null;
  public readonly profitMargin: number | null;

  constructor(currentName: unknown, body: CategoryDataBody) {
    super();
    this.currentName =
      typeof currentName === "string"
        ? currentName.normalize("NFKC").trim()
        : "";
    this.name =
      body.name !== undefined && this.validateName(body.name)
        ? (body.name as string).normalize("NFKC").trim()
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
    if (
      [body.name, body.importationCost, body.profitMargin].every(
        (value) => value === undefined,
      )
    )
      this.validationErrors.push(new NoFieldsToUpdateError());
  }
}
