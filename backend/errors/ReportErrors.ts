import AppError from "./AppError.ts";

export class InvalidReportDateError extends AppError {
  constructor(code: "INVALID_REPORT_FROM" | "INVALID_REPORT_TO", why: string) {
    super(code, `Invalid report date: ${why}`, 400);
  }
}

export class InvalidReportRangeError extends AppError {
  constructor(why: string) {
    super("INVALID_REPORT_RANGE", `Invalid report range: ${why}`, 400);
  }
}

export class InvalidReportGroupByError extends AppError {
  constructor(why: string) {
    super("INVALID_REPORT_GROUP_BY", `Invalid report grouping: ${why}`, 400);
  }
}

export class InvalidReportDaysError extends AppError {
  constructor(why: string) {
    super("INVALID_REPORT_DAYS", `Invalid number of days: ${why}`, 400);
  }
}

export class InvalidReportFilterError extends AppError {
  constructor(why: string) {
    super("INVALID_REPORT_FILTER", `Invalid report filter: ${why}`, 400);
  }
}

export class InvalidReportTopError extends AppError {
  constructor(why: string) {
    super("INVALID_REPORT_TOP", `Invalid report top: ${why}`, 400);
  }
}

export class InvalidReportOrderError extends AppError {
  constructor(why: string) {
    super("INVALID_REPORT_ORDER", `Invalid report order: ${why}`, 400);
  }
}
