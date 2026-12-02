import Dto from "./Dto.ts";
import SalesByPeriodQuery from "./SalesByPeriodQuery.ts";
import { InvalidReportDaysError } from "../errors/ReportErrors.ts";

export const DEFAULT_IDLE_DAYS = 30;
const MAX_IDLE_DAYS = 3650;

// query of GET /api/v1/admin/reports/top-products
export default class TopProductsQuery extends Dto {
  public readonly from: string;
  public readonly to: string;
  // a product without sales in this many days, today included, is idle
  public readonly days: number;

  constructor(query: { from?: unknown; to?: unknown; days?: unknown }) {
    super();
    const range = new SalesByPeriodQuery({
      from: query.from,
      to: query.to,
      groupBy: "month",
    });
    this.validationErrors.push(...range.validationErrors);
    this.from = range.from;
    this.to = range.to;
    this.days = this.validateDays(query.days);
  }

  private validateDays(value: unknown): number {
    if (value === undefined || value === "") return DEFAULT_IDLE_DAYS;
    const days = typeof value === "string" ? Number(value) : NaN;
    if (
      !/^\d+$/.test(String(value)) ||
      !Number.isInteger(days) ||
      days < 1 ||
      days > MAX_IDLE_DAYS
    ) {
      this.validationErrors.push(
        new InvalidReportDaysError(
          `days must be a whole number between 1 and ${MAX_IDLE_DAYS}`,
        ),
      );
      return DEFAULT_IDLE_DAYS;
    }
    return days;
  }
}
