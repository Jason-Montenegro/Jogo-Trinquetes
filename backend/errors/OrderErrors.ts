import AppError from "../errors/AppError.ts";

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
