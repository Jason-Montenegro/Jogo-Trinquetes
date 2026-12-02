import AppError from "../errors/AppError.ts";

export class OrderItemsError extends AppError {
  constructor(message: string) {
    super("INVALID_ORDER_ITEMS", message, 400);
  }
}

export class InvalidOrderTrackingNumberError extends AppError {
  constructor(why: string) {
    super(
      "INVALID_ORDER_TRACKING_NUMBER",
      `Invalid order tracking number: ${why}`,
      400,
    );
  }
}

export class InvalidOrderQueryBodyError extends AppError {
  constructor(why: string) {
    super("INVALID_ORDER_QUERY_BODY", `Invalid order query body: ${why}`, 400);
  }
}

export class UnknownOrderError extends AppError {
  constructor(trackingNumber: string) {
    super("UNKNOWN_ORDER", `Unknown order: ${trackingNumber}`, 404);
  }
}

export class OrderLockedError extends AppError {
  constructor(trackingNumber: string) {
    super(
      "ORDER_LOCKED",
      `Order ${trackingNumber} cannot be modified in its current state`,
      409,
    );
  }
}

export class InvalidOrderUpdateError extends AppError {
  constructor(
    code: "INVALID_ORDER_STATUS" | "INVALID_DELIVERY_DATE",
    why: string,
  ) {
    super(code, `Invalid order update: ${why}`, 400);
  }
}

export class OrderNotCancellableError extends AppError {
  constructor(trackingNumber: string, status: string) {
    super(
      "ORDER_NOT_CANCELLABLE",
      `Order ${trackingNumber} is ${status} and can no longer be cancelled`,
      409,
    );
  }
}
