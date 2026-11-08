import AppError from "./AppError.ts";

export class InvalidCartQuantityError extends AppError {
  constructor(why: string) {
    super("INVALID_CART_QUANTITY", `Invalid cart quantity: ${why}`, 400);
  }
}

export class CartItemNotFoundError extends AppError {
  constructor(internalCode: string) {
    super(
      "CART_ITEM_NOT_FOUND",
      `Product ${internalCode} is not in the cart`,
      404,
    );
  }
}

export class ProductUnavailableError extends AppError {
  constructor(internalCode: string) {
    super(
      "PRODUCT_UNAVAILABLE",
      `Product ${internalCode} is not available for purchase`,
      409,
    );
  }
}

export class InsufficientStockError extends AppError {
  constructor(internalCode: string, maxQuantity: number) {
    super(
      "INSUFFICIENT_STOCK",
      `Product ${internalCode} allows at most ${maxQuantity} units in the cart`,
      409,
    );
  }
}
