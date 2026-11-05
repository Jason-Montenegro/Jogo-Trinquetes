import Dto from "./Dto.ts";
import {
  InvalidPageQueryError,
  InvalidPageSizeQueryError,
} from "../errors/ProductQueryErrors.ts";

export type OrdersPageQueryBody = {
  page?: unknown;
  pageSize?: unknown;
};

export default class OrdersPageQuery extends Dto {
  public readonly page: number;
  public readonly pageSize: number;

  static #DEFAULT_PAGE_SIZE = 12;
  static #MAX_PAGE_SIZE = 100;

  static #toNumber(value: unknown): unknown {
    return typeof value === "string" && value.trim() !== ""
      ? Number(value)
      : value;
  }

  constructor(body: OrdersPageQueryBody) {
    super();
    const page = OrdersPageQuery.#toNumber(body.page);
    const pageSize = OrdersPageQuery.#toNumber(body.pageSize);
    this.page =
      page !== undefined && this.validatePage(page) ? (page as number) : 1;
    this.pageSize =
      pageSize !== undefined && this.validatePageSize(pageSize)
        ? (pageSize as number)
        : OrdersPageQuery.#DEFAULT_PAGE_SIZE;
    if (!Number.isSafeInteger((this.page - 1) * this.pageSize)) {
      this.validationErrors.push(
        new InvalidPageQueryError("Page offset is too large"),
      );
    }
  }

  private validatePage(page: unknown): boolean {
    if (typeof page !== "number" || !Number.isSafeInteger(page) || page < 1) {
      this.validationErrors.push(
        new InvalidPageQueryError("Page must be a positive safe integer"),
      );
      return false;
    }
    return true;
  }

  private validatePageSize(pageSize: unknown): boolean {
    if (
      typeof pageSize !== "number" ||
      !Number.isInteger(pageSize) ||
      pageSize < 1 ||
      pageSize > OrdersPageQuery.#MAX_PAGE_SIZE
    ) {
      this.validationErrors.push(
        new InvalidPageSizeQueryError(
          `Page size must be an integer between 1 and ${OrdersPageQuery.#MAX_PAGE_SIZE}`,
        ),
      );
      return false;
    }
    return true;
  }
}
