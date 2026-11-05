import AppError from "./AppError.ts";

export class InvalidPageQueryError extends AppError {
  constructor(why: string) {
    super("INVALID_QUERY_PAGE", `Invalid page query: ${why}`, 400);
  }
}

export class InvalidPageSizeQueryError extends AppError {
  constructor(why: string) {
    super("INVALID_QUERY_PAGE_SIZE", `Invalid page size query: ${why}`, 400);
  }
}

export class InvalidSearchQueryError extends AppError {
  constructor(why: string) {
    super("INVALID_QUERY_SEARCH", `Invalid search query: ${why}`, 400);
  }
}

export class InvalidCategoryQueryError extends AppError {
  constructor(why: string) {
    super("INVALID_QUERY_CATEGORY", `Invalid category query: ${why}`, 400);
  }
}

export class InvalidSortQueryError extends AppError {
  constructor(why: string) {
    super("INVALID_QUERY_SORT", `Invalid sort query: ${why}`, 400);
  }
}

export class InvalidOrderQueryError extends AppError {
  constructor(why: string) {
    super("INVALID_QUERY_ORDER", `Invalid order query: ${why}`, 400);
  }
}

export class InvalidStatusQueryError extends AppError {
  constructor(why: string) {
    super("INVALID_QUERY_STATUS", `Invalid status query: ${why}`, 400);
  }
}

export class UnknownProductError extends AppError {
  constructor(internalCode: string) {
    super("UNKNOWN_PRODUCT", `Unknown product: ${internalCode}`, 404);
  }
}

export class ProductAlreadyExistsError extends AppError {
  constructor(internalCode: string) {
    super(
      "PRODUCT_ALREADY_EXISTS",
      `Product with internal code ${internalCode} already exists`,
      409,
    );
  }
}

export class InvalidPopularProductLimitError extends AppError {
  constructor(limit: number) {
    super(
      "INVALID_POPULAR_PRODUCT_LIMIT",
      `Invalid popular product limit: the limit must be a positive integer between 1 and 12, but received ${limit}`,
      400,
    );
  }
}

export class UnknownCategoryError extends AppError {
  constructor(category: string) {
    super("UNKNOWN_CATEGORY", `Unknown category: ${category}`, 404);
  }
}

export class ProductHasOrdersError extends AppError {
  constructor(internalCode: string) {
    super(
      "PRODUCT_HAS_ORDERS",
      `Product ${internalCode} belongs to an order and cannot be deleted; deactivate it instead`,
      409,
    );
  }
}
