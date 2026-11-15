// Admin reports: the backend's sales by period report and the labels the screen shows.
import { toColones } from "~/utils/apiCart";
import { todayInCostaRica } from "~/utils/apiStock";

export type ReportGroupBy = "day" | "week" | "month";

export interface ApiSalesPeriod {
  start: string; // YYYY-MM-DD
  end: string; // YYYY-MM-DD
  orders: number;
  amount: number; // USD
  previousAmount: number | null; // USD, null for the first period
  change: number | null; // %, null without a previous amount
}

export interface ApiSalesByPeriodReport {
  from: string;
  to: string;
  groupBy: ReportGroupBy;
  totalOrders: number;
  totalAmount: number; // USD
  periods: ApiSalesPeriod[];
}

export interface SalesPeriodRow {
  label: string; // "Semana 3", "07/09/2026", "Septiembre 2026"
  shortLabel: string; // under the chart bar: "S3", "07/09", "Sep"
  range: string; // "21/09 – 27/09/2026"
  orders: number;
  amount: number; // colones
  previousAmount: number | null; // colones
  change: number | null;
}

// reports with a screen, in the order of the tabs
export const adminReports = [
  { to: "/admin/reports/sales-by-period", label: "Por período" },
];

export const GROUP_BY_OPTIONS: { value: ReportGroupBy; label: string }[] = [
  { value: "day", label: "Día" },
  { value: "week", label: "Semana" },
  { value: "month", label: "Mes" },
];

export const GROUP_BY_NOUN: Record<ReportGroupBy, string> = {
  day: "día",
  week: "semana",
  month: "mes",
};

const MONTHS = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

const parts = (date: string) => {
  const [year = "", month = "", day = ""] = date.split("-");
  return { year, month, day };
};

// "2026-09-07" -> "07/09/2026"
export function formatReportDate(date: string): string {
  const { year, month, day } = parts(date);
  return `${day}/${month}/${year}`;
}

function formatRange(start: string, end: string): string {
  if (start === end) return formatReportDate(start);
  const from = parts(start);
  const fromText =
    from.year === parts(end).year
      ? `${from.day}/${from.month}`
      : formatReportDate(start);
  return `${fromText} – ${formatReportDate(end)}`;
}

export function toSalesPeriodRows(
  report: ApiSalesByPeriodReport,
): SalesPeriodRow[] {
  return report.periods.map((period, index) => {
    const { year, month, day } = parts(period.start);
    const monthName = MONTHS[Number(month) - 1] ?? "";
    const label =
      report.groupBy === "week"
        ? `Semana ${index + 1}`
        : report.groupBy === "day"
          ? formatReportDate(period.start)
          : `${capitalize(monthName)} ${year}`;
    const shortLabel =
      report.groupBy === "week"
        ? `S${index + 1}`
        : report.groupBy === "day"
          ? `${day}/${month}`
          : capitalize(monthName.slice(0, 3));
    return {
      label,
      shortLabel,
      range: formatRange(period.start, period.end),
      orders: period.orders,
      amount: toColones(period.amount),
      previousAmount:
        period.previousAmount === null
          ? null
          : toColones(period.previousAmount),
      change: period.change,
    };
  });
}

// "-7.1" -> "−7,1 %"
export function formatChange(change: number, signed = false): string {
  const text = Math.abs(change).toFixed(1).replace(".", ",");
  if (!signed || change === 0) return `${text} %`;
  return `${change > 0 ? "+" : "−"}${text} %`;
}

// bar labels: whole colones, "₡512 300"
export function formatColonesShort(amount: number): string {
  return formatPrice(Math.round(amount)).replace(/,00$/, "");
}

// the default range: the current week and the 7 before it, Monday to today
export function defaultReportRange(): { from: string; to: string } {
  const to = todayInCostaRica();
  const date = new Date(`${to}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7) - 7 * 7);
  return { from: date.toISOString().slice(0, 10), to };
}

export function reportErrorMessage(error: unknown): string {
  const errors = (
    error as
      | { data?: { error?: { code?: string; errors?: { code: string }[] } } }
      | undefined
  )?.data?.error?.errors;
  if (errors?.some((item) => item.code === "INVALID_REPORT_RANGE"))
    return "El rango es demasiado largo para agrupar así. Elige un rango más corto o agrupa por semana o mes.";
  if (errors?.length) return "Revisa las fechas del reporte.";
  return "No pudimos generar el reporte. Intenta de nuevo más tarde.";
}
