import AppError from "./AppError.ts";

export class EmptyCartError extends AppError {
  constructor() {
    super("EMPTY_CART", "The cart is empty", 409);
  }
}

export class UnknownDeliveryDistrictError extends AppError {
  constructor(canton: string, district: string) {
    super(
      "UNKNOWN_DELIVERY_DISTRICT",
      `Unknown district ${district} in canton ${canton}`,
      400,
    );
  }
}

export class InvalidDeliveryAddressError extends AppError {
  constructor(
    code:
      | "INVALID_DELIVERY_CANTON"
      | "INVALID_DELIVERY_DISTRICT"
      | "INVALID_DELIVERY_DETAILS",
    why: string,
  ) {
    super(code, `Invalid delivery address: ${why}`, 400);
  }
}
