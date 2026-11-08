import AppError from "./AppError.ts";

export class InvalidStockOperationError extends AppError {
  constructor(why: string) {
    super("INVALID_STOCK_OPERATION", `Invalid stock operation: ${why}`, 400);
  }
}

export class InvalidStockQuantityError extends AppError {
  constructor(why: string) {
    super("INVALID_STOCK_QUANTITY", `Invalid stock quantity: ${why}`, 400);
  }
}

export class InvalidStockDateError extends AppError {
  constructor(why: string) {
    super("INVALID_STOCK_DATE", `Invalid stock date: ${why}`, 400);
  }
}

export class InsufficientStockError extends AppError {
  constructor(internalCode: string, available: number, requested: number) {
    super(
      "INSUFFICIENT_STOCK",
      `Product ${internalCode} has ${available} unit(s), cannot remove ${requested}`,
      409,
    );
  }
}

export class StockLimitExceededError extends AppError {
  constructor(internalCode: string) {
    super(
      "STOCK_LIMIT_EXCEEDED",
      `Product ${internalCode} cannot hold more than 2147483647 units`,
      409,
    );
  }
}

// stock only changes through POST /admin/products/:id/stock, so it has a record
export class AvailableQuantityReadOnlyError extends AppError {
  constructor(internalCode: string) {
    super(
      "AVAILABLE_QUANTITY_READ_ONLY",
      `Stock of product ${internalCode} changes only through a stock update`,
      409,
    );
  }
}
