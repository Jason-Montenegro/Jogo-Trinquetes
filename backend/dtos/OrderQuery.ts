import Dto from "./Dto.ts";
import { InvalidUsernameError } from "../errors/UserErrors.ts";
import {
  InvalidOrderTrackingNumberError,
  InvalidOrderQueryBodyError,
} from "../errors/OrderErrors.ts";
import { InvalidProductInternalCodeError } from "../errors/ProductDataErrors.ts";

export type OrderQueryParams = {
  clientUsername?: string;
  productInternalCode?: string;
  trackingNumber?: string;
};

export default class OrderQuery extends Dto {
  public readonly clientUsername: string | undefined;
  public readonly productInternalCode: string | undefined;
  public readonly trackingNumber: string | undefined;

  constructor(body: OrderQueryParams) {
    super();
    this.clientUsername =
      body.clientUsername && this.validateClientUsername(body.clientUsername)
        ? body.clientUsername.normalize("NFKC").trim().toLowerCase()
        : undefined;
    this.productInternalCode =
      body.productInternalCode &&
      this.validateProductInternalCode(body.productInternalCode)
        ? body.productInternalCode.normalize("NFKC").trim()
        : undefined;
    this.trackingNumber =
      body.trackingNumber && this.validateTrackingNumber(body.trackingNumber)
        ? body.trackingNumber.normalize("NFKC").trim()
        : undefined;
    if (Object.entries(body).length === 0) {
      this.validationErrors.push(
        new InvalidOrderQueryBodyError(
          "At least one query parameter is required",
        ),
      );
    }
  }

  static #USERNAME_ALLOWED = /^[A-Za-z0-9._-]+$/;
  static #USERNAME_CONSECUTIVE_SYMBOLS = /[._-]{2}/;
  static #USERNAME_EDGE_SYMBOL = /^[._-]|[._-]$/;
  static #MIN_USERNAME_LENGTH = 3;
  static #MAX_USERNAME_LENGTH = 30;
  private validateClientUsername(username: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(new InvalidUsernameError(message));
      return false;
    };

    if (typeof username !== "string") return fail("Username must be a string");
    const normalized = username.normalize("NFKC").trim().toLowerCase();
    if (
      normalized.length < OrderQuery.#MIN_USERNAME_LENGTH ||
      normalized.length > OrderQuery.#MAX_USERNAME_LENGTH
    )
      return fail(
        `Username must be between ${OrderQuery.#MIN_USERNAME_LENGTH} and ${OrderQuery.#MAX_USERNAME_LENGTH} characters long`,
      );
    if (!OrderQuery.#USERNAME_ALLOWED.test(normalized))
      return fail(
        "Username can only contain letters, digits, '.', '-' and '_'",
      );
    if (OrderQuery.#USERNAME_CONSECUTIVE_SYMBOLS.test(normalized))
      return fail("Username cannot contain consecutive symbols");
    if (OrderQuery.#USERNAME_EDGE_SYMBOL.test(normalized))
      return fail("Username cannot start or end with a symbol");

    return true;
  }

  static #MIN_INTERNAL_CODE_LENGTH = 1;
  static #MAX_INTERNAL_CODE_LENGTH = 50;
  static #INTERNAL_CODE_PATTERN = /^[A-Za-z0-9_-]+$/;
  protected validateProductInternalCode(internalCode: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(new InvalidProductInternalCodeError(message));
      return false;
    };
    if (typeof internalCode !== "string")
      return fail("Internal code must be a string");
    const normalized = internalCode.normalize("NFKC").trim();
    if (normalized === "") return fail("Internal code is required");
    if (
      normalized.length < OrderQuery.#MIN_INTERNAL_CODE_LENGTH ||
      normalized.length > OrderQuery.#MAX_INTERNAL_CODE_LENGTH
    )
      return fail(
        `Internal code must be between ${OrderQuery.#MIN_INTERNAL_CODE_LENGTH} and ${OrderQuery.#MAX_INTERNAL_CODE_LENGTH} characters long`,
      );
    if (!OrderQuery.#INTERNAL_CODE_PATTERN.test(normalized))
      return fail(
        "Internal code can only contain letters, digits, '-' and '_'",
      );
    return true;
  }

  static #MIN_TRACKING_NUMBER_LENGTH = 1;
  static #MAX_TRACKING_NUMBER_LENGTH = 50;
  static #TRACKING_NUMBER_PATTERN = /^[A-Za-z0-9_-]+$/;
  private validateTrackingNumber(trackingNumber: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(new InvalidOrderTrackingNumberError(message));
      return false;
    };

    if (typeof trackingNumber !== "string")
      return fail("Tracking number must be a string");
    const normalized = trackingNumber.normalize("NFKC").trim();
    if (normalized === "") return fail("Tracking number is required");
    if (
      normalized.length < OrderQuery.#MIN_TRACKING_NUMBER_LENGTH ||
      normalized.length > OrderQuery.#MAX_TRACKING_NUMBER_LENGTH
    )
      return fail(
        `Tracking number must be between ${OrderQuery.#MIN_TRACKING_NUMBER_LENGTH} and ${OrderQuery.#MAX_TRACKING_NUMBER_LENGTH} characters long`,
      );
    if (!OrderQuery.#TRACKING_NUMBER_PATTERN.test(normalized))
      return fail(
        "Tracking number can only contain letters, digits, '-' and '_'",
      );

    return true;
  }
}
