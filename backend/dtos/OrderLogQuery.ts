import Dto from "./Dto.ts";
import OrdersPageQuery from "./OrdersPageQuery.ts";
import {
  InvalidReportDateError,
  InvalidReportFilterError,
  InvalidReportRangeError,
} from "../errors/ReportErrors.ts";
import { isCalendarDate } from "../models/SalesReport.ts";

// query of GET /api/v1/admin/reports/order-log; every filter is optional
export default class OrderLogQuery extends Dto {
  public readonly from: string | null;
  public readonly to: string | null;
  public readonly trackingNumber: string | null;
  public readonly admin: string | null;
  public readonly page: number;
  public readonly pageSize: number;

  constructor(query: {
    from?: unknown;
    to?: unknown;
    trackingNumber?: unknown;
    admin?: unknown;
    page?: unknown;
    pageSize?: unknown;
  }) {
    super();
    this.from = this.validateDate(query.from, "INVALID_REPORT_FROM");
    this.to = this.validateDate(query.to, "INVALID_REPORT_TO");
    if (this.from && this.to && this.from > this.to)
      this.validationErrors.push(
        new InvalidReportRangeError("from must not be after to"),
      );
    this.trackingNumber = this.validateText(
      query.trackingNumber,
      "trackingNumber",
      50,
    );
    this.admin = this.validateText(query.admin, "admin", 30);
    const paging = new OrdersPageQuery(query);
    this.validationErrors.push(...paging.validationErrors);
    this.page = paging.page;
    this.pageSize = paging.pageSize;
  }

  private validateDate(
    value: unknown,
    code: "INVALID_REPORT_FROM" | "INVALID_REPORT_TO",
  ): string | null {
    if (value === undefined || value === "") return null;
    if (typeof value === "string" && isCalendarDate(value)) return value;
    this.validationErrors.push(
      new InvalidReportDateError(code, "Dates must be YYYY-MM-DD"),
    );
    return null;
  }

  private validateText(
    value: unknown,
    name: string,
    maxLength: number,
  ): string | null {
    if (value === undefined) return null;
    const text = typeof value === "string" ? value.trim() : null;
    if (text === "") return null;
    if (text !== null && text.length <= maxLength) return text;
    this.validationErrors.push(
      new InvalidReportFilterError(
        `${name} must be text of at most ${maxLength} characters`,
      ),
    );
    return null;
  }
}
