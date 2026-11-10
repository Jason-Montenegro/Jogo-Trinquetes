import Dto from "./Dto.ts";
import {
  InvalidPageQueryError,
  InvalidPageSizeQueryError,
  InvalidSearchQueryError,
  InvalidCategoryQueryError,
  InvalidSortQueryError,
  InvalidOrderQueryError,
  InvalidStatusQueryError,
} from "../errors/ProductQueryErrors.ts";

import internalCodeGenerator from "../models/ProductCodeGenerator.ts";

export type ProductStatus = "active" | "inactive" | "all";
export type ProductSort = "createdAt" | "name" | "price" | "availableQuantity";
export type SortOrder = "asc" | "desc";
export enum QueryScope {
  Admin = "admin",
  Public = "public",
}

// values arrive from the query string, so numbers come in as strings
export type ProductQueryBody = {
  page?: unknown;
  pageSize?: unknown;
  search?: string;
  category?: string;
  status?: ProductStatus;
  sort?: ProductSort;
  order?: SortOrder;
};

export default class ProductQuery extends Dto {
  public readonly page: number;
  public readonly pageSize: number;
  public readonly search: string | undefined;
  public readonly searchByCode: boolean;
  public readonly category: string | undefined;
  public readonly status: ProductStatus; // the public catalog only sees active products
  public readonly hideInactiveCategories: boolean; // and only the ones in active categories
  public readonly sort: ProductSort;
  public readonly order: SortOrder;

  static readonly MAX_SEARCH_LENGTH = 150;

  static #STATUSES: ProductStatus[] = ["active", "inactive", "all"];
  static #PUBLIC_SORTS: ProductSort[] = ["createdAt", "name", "price"];
  static #ADMIN_SORTS: ProductSort[] = [
    ...this.#PUBLIC_SORTS,
    "availableQuantity",
  ];
  static #SORT_ORDERS: SortOrder[] = ["asc", "desc"];

  static #DEFAULT_PAGE_SIZE = 12;

  // "2" -> 2, anything else is left as is so the validators reject it
  static #toNumber(value: unknown): unknown {
    return typeof value === "string" && value.trim() !== ""
      ? Number(value)
      : value;
  }

  constructor(body: ProductQueryBody, scope: QueryScope) {
    super();
    const page = ProductQuery.#toNumber(body.page);
    const pageSize = ProductQuery.#toNumber(body.pageSize);
    this.page =
      page !== undefined && this.validatePage(page) ? (page as number) : 1;
    this.pageSize =
      pageSize !== undefined && this.validatePageSize(pageSize)
        ? (pageSize as number)
        : ProductQuery.#DEFAULT_PAGE_SIZE;
    this.search =
      body.search !== undefined && this.validateSearchName(body.search)
        ? (body.search as string).normalize("NFKC").trim()
        : "";
    this.category =
      body.category !== undefined && this.validateCategory(body.category)
        ? (body.category as string).normalize("NFKC").trim()
        : "";
    this.searchByCode = scope === QueryScope.Admin; // admins can search by product code, but the public catalog cannot
    this.hideInactiveCategories = scope === QueryScope.Public;
    this.status =
      scope === QueryScope.Admin &&
      body.status !== undefined &&
      this.validateStatus(body.status)
        ? (body.status as ProductStatus)
        : "active";
    this.sort =
      body.sort !== undefined && this.validateSort(body.sort, scope)
        ? (body.sort as ProductSort)
        : "createdAt";
    // newest first by default, alphabetical / cheapest first for the other sorts
    this.order =
      body.order !== undefined && this.validateOrder(body.order)
        ? (body.order as SortOrder)
        : this.sort === "createdAt"
          ? "desc"
          : "asc";
  }

  private validatePage(page: unknown): boolean {
    const fail = (why: string) => {
      this.validationErrors.push(new InvalidPageQueryError(why));
      return false;
    };
    if (typeof page !== "number") return fail("Page must be a number");
    if (!Number.isInteger(page)) return fail("Page must be an integer");
    if (page < 1) return fail("Page must be a positive integer");
    return true;
  }

  static #MAX_PAGE_SIZE = 100;
  private validatePageSize(pageSize: unknown): boolean {
    const fail = (why: string) => {
      this.validationErrors.push(new InvalidPageSizeQueryError(why));
      return false;
    };
    if (typeof pageSize !== "number") return fail("Page size must be a number");
    if (!Number.isInteger(pageSize))
      return fail("Page size must be an integer");
    if (pageSize < 1) return fail("Page size must be a positive integer");
    if (pageSize > ProductQuery.#MAX_PAGE_SIZE)
      return fail(`Page size must not exceed ${ProductQuery.#MAX_PAGE_SIZE}`);
    return true;
  }

  static #SEARCH_PATTERN = /^\P{C}*$/u;
  private validateSearchName(searchName: unknown): boolean {
    const fail = (why: string) => {
      this.validationErrors.push(new InvalidSearchQueryError(why));
      return false;
    };
    if (typeof searchName !== "string") return fail("Search must be a string");
    const normalized = searchName.normalize("NFKC").trim();
    if (normalized.length > ProductQuery.MAX_SEARCH_LENGTH)
      return fail(
        `Search must not exceed ${ProductQuery.MAX_SEARCH_LENGTH} characters`,
      );
    if (!ProductQuery.#SEARCH_PATTERN.test(normalized))
      return fail("Search cannot contain control characters");
    return true;
  }

  private validateCategory(category: unknown): boolean {
    const fail = (why: string) => {
      this.validationErrors.push(new InvalidCategoryQueryError(why));
      return false;
    };
    if (typeof category !== "string") return fail("Category must be a string");
    const normalized = category.normalize("NFKC").trim();
    if (normalized === "") return fail("Category cannot be empty");
    if (!internalCodeGenerator.has(normalized))
      return fail(
        `Category must be one of: ${[...internalCodeGenerator.keys()].join(", ")}`,
      );
    return true;
  }

  private validateStatus(status: unknown): boolean {
    const fail = (why: string) => {
      this.validationErrors.push(new InvalidStatusQueryError(why));
      return false;
    };
    if (typeof status !== "string") return fail("Status must be a string");
    if (!ProductQuery.#STATUSES.includes(status as ProductStatus))
      return fail(
        `Status must be one of: ${ProductQuery.#STATUSES.join(", ")}`,
      );
    return true;
  }

  private validateSort(sort: unknown, scope: QueryScope): boolean {
    const fail = (why: string) => {
      this.validationErrors.push(new InvalidSortQueryError(why));
      return false;
    };
    const allowed =
      scope === QueryScope.Admin
        ? ProductQuery.#ADMIN_SORTS
        : ProductQuery.#PUBLIC_SORTS;
    if (typeof sort !== "string") return fail("Sort must be a string");
    if (!allowed.includes(sort as ProductSort))
      return fail(`Sort must be one of: ${allowed.join(", ")}`);
    return true;
  }

  private validateOrder(order: unknown): boolean {
    const fail = (why: string) => {
      this.validationErrors.push(new InvalidOrderQueryError(why));
      return false;
    };
    if (typeof order !== "string") return fail("Order must be a string");
    if (!ProductQuery.#SORT_ORDERS.includes(order as SortOrder))
      return fail(
        `Order must be one of: ${ProductQuery.#SORT_ORDERS.join(", ")}`,
      );
    return true;
  }
}
