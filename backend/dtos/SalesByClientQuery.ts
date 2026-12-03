import ReportRangeQuery from "./ReportRangeQuery.ts";
import {
  InvalidReportOrderError,
  InvalidReportTopError,
} from "../errors/ReportErrors.ts";
import {
  MAX_REPORT_TOP,
  SORT_ORDERS,
  type SortOrder,
} from "../models/SalesReport.ts";

const DEFAULT_TOP = 10;

// query of GET /api/v1/admin/reports/sales-by-client
export default class SalesByClientQuery extends ReportRangeQuery {
  public readonly top: number | null; // null: every client
  public readonly order: SortOrder;

  constructor(query: {
    from?: unknown;
    to?: unknown;
    top?: unknown;
    order?: unknown;
  }) {
    super(query);
    this.top = this.validateTop(query.top);
    this.order = this.validateOrder(query.order);
  }

  // a whole number of clients, or "all"
  private validateTop(value: unknown): number | null {
    if (value === undefined || value === "") return DEFAULT_TOP;
    if (value === "all") return null;
    const top = typeof value === "string" ? Number(value) : NaN;
    if (/^\d+$/.test(String(value)) && top >= 1 && top <= MAX_REPORT_TOP)
      return top;
    this.validationErrors.push(
      new InvalidReportTopError(
        `top must be "all" or a whole number from 1 to ${MAX_REPORT_TOP}`,
      ),
    );
    return DEFAULT_TOP;
  }

  private validateOrder(value: unknown): SortOrder {
    if (value === undefined || value === "") return "desc";
    if (SORT_ORDERS.includes(value as SortOrder)) return value as SortOrder;
    this.validationErrors.push(
      new InvalidReportOrderError(
        `order must be one of: ${SORT_ORDERS.join(", ")}`,
      ),
    );
    return "desc";
  }
}
