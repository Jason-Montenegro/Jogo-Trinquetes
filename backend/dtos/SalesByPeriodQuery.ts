import Dto from "./Dto.ts";
import {
  InvalidReportDateError,
  InvalidReportGroupByError,
  InvalidReportRangeError,
} from "../errors/ReportErrors.ts";
import {
  GROUP_BY_VALUES,
  MAX_REPORT_PERIODS,
  isCalendarDate,
  periodsBetween,
  type GroupBy,
} from "../models/SalesReport.ts";

// query of GET /api/v1/admin/reports/sales-by-period
export default class SalesByPeriodQuery extends Dto {
  public readonly from: string;
  public readonly to: string;
  public readonly groupBy: GroupBy;

  constructor(query: { from?: unknown; to?: unknown; groupBy?: unknown }) {
    super();
    const from = this.validateDate(query.from, "INVALID_REPORT_FROM");
    const to = this.validateDate(query.to, "INVALID_REPORT_TO");
    const groupBy = this.validateGroupBy(query.groupBy);
    this.from = from ?? "";
    this.to = to ?? "";
    this.groupBy = groupBy ?? "week";
    if (from && to && groupBy) this.validateRange(from, to, groupBy);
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

  private validateGroupBy(value: unknown): GroupBy | undefined {
    if (value === undefined || value === "") return "week";
    if (GROUP_BY_VALUES.includes(value as GroupBy)) return value as GroupBy;
    this.validationErrors.push(
      new InvalidReportGroupByError(
        `groupBy must be one of: ${GROUP_BY_VALUES.join(", ")}`,
      ),
    );
    return undefined;
  }

  private validateRange(from: string, to: string, groupBy: GroupBy) {
    if (from > to) {
      this.validationErrors.push(
        new InvalidReportRangeError("from must not be after to"),
      );
    } else if (periodsBetween(from, to, groupBy).length > MAX_REPORT_PERIODS) {
      this.validationErrors.push(
        new InvalidReportRangeError(
          `The range has more than ${MAX_REPORT_PERIODS} periods`,
        ),
      );
    }
  }
}
