import { ProductIdData } from "./ProductData.ts";
import {
  InvalidStockDateError,
  InvalidStockOperationError,
  InvalidStockQuantityError,
} from "../errors/StockErrors.ts";
import {
  MAX_STOCK,
  STOCK_OPERATIONS,
  todayInCostaRica,
  type StockOperation,
} from "../models/StockUpdate.ts";

type StockUpdateBody = {
  operation?: unknown; // "add" | "remove"
  quantity?: unknown; // positive integer
  date?: unknown; // YYYY-MM-DD
};

// the internal code comes from the URL and is validated like any product code
export default class StockUpdateData extends ProductIdData {
  public readonly operation: StockOperation;
  public readonly quantity: number;
  public readonly date: string;

  static #DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

  constructor(internalCode: unknown, body: StockUpdateBody) {
    super(internalCode);
    this.operation = this.validateOperation(body.operation)
      ? (body.operation as StockOperation)
      : "add";
    this.quantity = this.validateQuantity(body.quantity)
      ? (body.quantity as number)
      : 0;
    this.date = this.validateDate(body.date) ? (body.date as string) : "";
  }

  private validateOperation(operation: unknown): boolean {
    if (STOCK_OPERATIONS.includes(operation as StockOperation)) return true;
    this.validationErrors.push(
      new InvalidStockOperationError(
        `Operation must be one of: ${STOCK_OPERATIONS.join(", ")}`,
      ),
    );
    return false;
  }

  private validateQuantity(quantity: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(new InvalidStockQuantityError(message));
      return false;
    };
    if (typeof quantity !== "number" || !Number.isInteger(quantity))
      return fail("Quantity must be a whole number");
    if (quantity < 1 || quantity > MAX_STOCK)
      return fail(`Quantity must be between 1 and ${MAX_STOCK}`);
    return true;
  }

  // a calendar date that already happened
  private validateDate(date: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(new InvalidStockDateError(message));
      return false;
    };
    if (typeof date !== "string" || !StockUpdateData.#DATE_PATTERN.test(date))
      return fail("Date must have the format YYYY-MM-DD");
    const parsed = new Date(`${date}T00:00:00Z`);
    if (
      Number.isNaN(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== date
    )
      return fail("Date does not exist");
    if (date > todayInCostaRica()) return fail("Date cannot be in the future");
    return true;
  }
}
