import Dto from "./Dto.ts";
import {
  InvalidReportDateError,
  InvalidReportRangeError,
} from "../errors/ReportErrors.ts";
import { isCalendarDate } from "../models/SalesReport.ts";

// a report over a date range: from and to are required, YYYY-MM-DD, from <= to
export default class ReportRangeQuery extends Dto {
  public readonly from: string;
  public readonly to: string;

  constructor(query: { from?: unknown; to?: unknown }) {
    super();
    const from = this.validateDate(query.from, "INVALID_REPORT_FROM");
    const to = this.validateDate(query.to, "INVALID_REPORT_TO");
    this.from = from ?? "";
    this.to = to ?? "";
    if (from && to && from > to)
      this.validationErrors.push(
        new InvalidReportRangeError("from must not be after to"),
      );
  }

  private validateDate(
    value: unknown,
    code: "INVALID_REPORT_FROM" | "INVALID_REPORT_TO",
  ): string | undefined {
    if (typeof value === "string" && isCalendarDate(value)) return value;
    this.validationErrors.push(
      new InvalidReportDateError(code, "Dates must be YYYY-MM-DD"),
    );
    return undefined;
  }
}
