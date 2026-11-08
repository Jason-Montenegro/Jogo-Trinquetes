import Dto from "./Dto.ts";
import { InvalidDeliveryAddressError } from "../errors/CheckoutErrors.ts";

// body of POST /checkout/orders
export default class CheckoutData extends Dto {
  public readonly canton: string | undefined;
  public readonly district: string | undefined;
  public readonly details: string | undefined;

  constructor(body: {
    canton?: unknown;
    district?: unknown;
    details?: unknown;
  }) {
    super();
    this.canton = this.text(
      body.canton,
      30,
      "INVALID_DELIVERY_CANTON",
      "canton",
    );
    this.district = this.text(
      body.district,
      40,
      "INVALID_DELIVERY_DISTRICT",
      "district",
    );
    this.details = this.text(
      body.details,
      255,
      "INVALID_DELIVERY_DETAILS",
      "details",
    );
  }

  private text(
    value: unknown,
    maxLength: number,
    code:
      | "INVALID_DELIVERY_CANTON"
      | "INVALID_DELIVERY_DISTRICT"
      | "INVALID_DELIVERY_DETAILS",
    field: string,
  ): string | undefined {
    const normalized =
      typeof value === "string" ? value.normalize("NFKC").trim() : "";
    if (normalized === "" || normalized.length > maxLength) {
      this.validationErrors.push(
        new InvalidDeliveryAddressError(
          code,
          `${field} is required and must be at most ${maxLength} characters`,
        ),
      );
      return undefined;
    }
    return normalized;
  }
}
