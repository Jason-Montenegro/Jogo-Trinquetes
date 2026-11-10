import AppError from "./AppError.ts";

export class InvalidCategoryNameError extends AppError {
  constructor(why: string) {
    super("INVALID_CATEGORY_NAME", `Invalid category name: ${why}`, 400);
  }
}

export class InvalidCategoryImportationCostError extends AppError {
  constructor(why: string) {
    super(
      "INVALID_CATEGORY_IMPORTATION_COST",
      `Invalid category importation cost: ${why}`,
      400,
    );
  }
}

export class InvalidCategoryProfitMarginError extends AppError {
  constructor(why: string) {
    super(
      "INVALID_CATEGORY_PROFIT_MARGIN",
      `Invalid category profit margin: ${why}`,
      400,
    );
  }
}

export class UnknownCategoryError extends AppError {
  constructor(name: string) {
    super("UNKNOWN_CATEGORY", `Unknown category: ${name}`, 404);
  }
}

export class CategoryAlreadyExistsError extends AppError {
  constructor(name: string) {
    super(
      "CATEGORY_ALREADY_EXISTS",
      `A category with that name already exists: ${name}`,
      409,
    );
  }
}

export class CategoryHasProductsError extends AppError {
  constructor(name: string, products: number) {
    super(
      "CATEGORY_HAS_PRODUCTS",
      `Category ${name} cannot be deleted: it has ${products} product(s)`,
      409,
    );
  }
}

export class CategoryInactiveError extends AppError {
  constructor(name: string) {
    super("CATEGORY_INACTIVE", `Category ${name} is inactive`, 409);
  }
}
