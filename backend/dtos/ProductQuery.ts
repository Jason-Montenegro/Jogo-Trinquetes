import { type Request } from "express";

import { InvalidQueryError } from "../errors/ProductErrors.ts";

export type ProductStatus = "active" | "inactive" | "all";
export type ProductSort = "createdAt" | "name" | "price" | "availableQuantity";
export type SortOrder = "asc" | "desc";
export type QueryScope = "admin" | "public";

const DEFAULT_PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 100;
const MAX_SEARCH_LENGTH = 150;

const STATUSES: ProductStatus[] = ["active", "inactive", "all"];
const PUBLIC_SORTS: ProductSort[] = ["createdAt", "name", "price"];
const ADMIN_SORTS: ProductSort[] = [...PUBLIC_SORTS, "availableQuantity"];
const SORT_ORDERS: SortOrder[] = ["asc", "desc"];

export default class ProductQuery {
  public readonly page: number;
  public readonly pageSize: number;
  public readonly search: string | undefined;
  public readonly searchByCode: boolean;
  public readonly category: string | undefined;
  public readonly status: ProductStatus; // the public catalog only sees active products
  public readonly sort: ProductSort;
  public readonly order: SortOrder;

  constructor(req: Request, scope: QueryScope) {
    const query = req.query;
    const invalidFields: string[] = [];

    // check if a field is a valid string value
    const text = (field: string): string | undefined => {
      const value = query[field];
      if (value === undefined) return undefined;
      if (typeof value !== "string") {
        invalidFields.push(field);
        return undefined;
      }
      return value.trim() === "" ? undefined : value.trim();
    };
    // check if a field is a valid positive integer value
    const positiveInteger = (field: string, fallback: number): number => {
      const value = text(field);
      if (value === undefined) return fallback;
      const number = Number(value);
      if (!Number.isInteger(number) || number < 1) {
        invalidFields.push(field);
        return fallback;
      }
      return number;
    };
    // check if a field is one of the allowed values in its kind
    const oneOf = <T extends string>(
      field: string,
      allowed: T[],
      fallback: T,
    ): T => {
      const value = text(field);
      if (value === undefined) return fallback;
      if (!allowed.includes(value as T)) {
        invalidFields.push(field);
        return fallback;
      }
      return value as T;
    };

    this.page = positiveInteger("page", 1);
    this.pageSize = positiveInteger("pageSize", DEFAULT_PAGE_SIZE);
    if (this.pageSize > MAX_PAGE_SIZE) invalidFields.push("pageSize");

    this.search = text("search");
    if (this.search && this.search.length > MAX_SEARCH_LENGTH)
      invalidFields.push("search");
    this.searchByCode = scope === "admin";
    this.category = text("category");

    this.status =
      scope === "admin" ? oneOf("status", STATUSES, "active") : "active";
    this.sort = oneOf(
      "sort",
      scope === "admin" ? ADMIN_SORTS : PUBLIC_SORTS,
      "createdAt",
    );
    // newest first by default, alphabetical / cheapest first otherwise
    this.order = oneOf(
      "order",
      SORT_ORDERS,
      this.sort === "createdAt" ? "desc" : "asc",
    );
    // validation could return early, but the overhead is not relevant enough
    if (invalidFields.length > 0)
      throw new InvalidQueryError([...new Set(invalidFields)]);
  }
}
