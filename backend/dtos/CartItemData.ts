import Dto from "./Dto.ts";
import { InvalidProductInternalCodeError } from "../errors/ProductDataErrors.ts";
import { InvalidCartQuantityError } from "../errors/CartErrors.ts";

// body of POST /cart/items and PATCH /cart/items/:internalCode
export default class CartItemData extends Dto {
  public readonly internalCode: string | undefined;
  public readonly quantity: number | undefined;

  constructor(body: { internalCode?: unknown; quantity?: unknown }) {
    super();
    this.internalCode = this.validateInternalCode(body.internalCode);
    this.quantity = this.validateQuantity(body.quantity);
  }

  private validateInternalCode(code: unknown): string | undefined {
    if (
      typeof code !== "string" ||
      !/^[A-Za-z0-9_-]{1,50}$/.test(code.trim())
    ) {
      this.validationErrors.push(
        new InvalidProductInternalCodeError(
          "Internal code must be 1-50 letters, digits, '-' or '_'",
        ),
      );
      return undefined;
    }
    return code.trim();
  }

  private validateQuantity(quantity: unknown): number | undefined {
    if (quantity === undefined) return 1; // adding one unit is the default
    if (
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      this.validationErrors.push(
        new InvalidCartQuantityError("Quantity must be a positive integer"),
      );
      return undefined;
    }
    return quantity;
  }
}
