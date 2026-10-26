import AppError from "../errors/AppError.ts";

export class InvalidProductInternalCodeError extends AppError {
  constructor(why: string) {
    super(
      "INVALID_PRODUCT_INTERNAL_CODE",
      `Invalid product internal code: ${why}`,
      400,
    );
  }
}

export class InvalidProductExternalCodeError extends AppError {
  constructor(why: string) {
    super(
      "INVALID_PRODUCT_EXTERNAL_CODE",
      `Invalid product external code: ${why}`,
      400,
    );
  }
}

export class InvalidProductCategoryError extends AppError {
  constructor(why: string) {
    super("INVALID_PRODUCT_CATEGORY", `Invalid product category: ${why}`, 400);
  }
}

export class InvalidProductNameError extends AppError {
  constructor(why: string) {
    super("INVALID_PRODUCT_NAME", `Invalid product name: ${why}`, 400);
  }
}

export class InvalidProductAvailableQuantityError extends AppError {
  constructor(why: string) {
    super(
      "INVALID_PRODUCT_AVAILABLE_QUANTITY",
      `Invalid product available quantity: ${why}`,
      400,
    );
  }
}

export class InvalidProductDescriptionError extends AppError {
  constructor(why: string) {
    super(
      "INVALID_PRODUCT_DESCRIPTION",
      `Invalid product description: ${why}`,
      400,
    );
  }
}

export class InvalidProductItemCostError extends AppError {
  constructor(why: string) {
    super(
      "INVALID_PRODUCT_ITEM_COST",
      `Invalid product item cost: ${why}`,
      400,
    );
  }
}

export class InvalidProductImportationCostError extends AppError {
  constructor(why: string) {
    super(
      "INVALID_PRODUCT_IMPORTATION_COST",
      `Invalid product importation cost: ${why}`,
      400,
    );
  }
}

export class InvalidProductProfitMarginError extends AppError {
  constructor(why: string) {
    super(
      "INVALID_PRODUCT_PROFIT_MARGIN",
      `Invalid product profit margin: ${why}`,
      400,
    );
  }
}

export class InvalidProductStockThresholdError extends AppError {
  constructor(why: string) {
    super(
      "INVALID_PRODUCT_STOCK_THRESHOLD",
      `Invalid product stock threshold: ${why}`,
      400,
    );
  }
}

export class InvalidProductAllowsBackToBackError extends AppError {
  constructor(why: string) {
    super(
      "INVALID_PRODUCT_ALLOWS_BACK_TO_BACK",
      `Invalid product allows back to back: ${why}`,
      400,
    );
  }
}

export class InvalidProductActiveError extends AppError {
  constructor(why: string) {
    super("INVALID_PRODUCT_ACTIVE", `Invalid product active: ${why}`, 400);
  }
}

export class NoFieldsToUpdateError extends AppError {
  constructor() {
    super("NO_FIELDS_TO_UPDATE", "No fields to update", 400);
  }
}
