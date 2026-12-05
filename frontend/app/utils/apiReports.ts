import { toColones } from "~/utils/apiCart";
import { todayInCostaRica } from "~/utils/apiStock";

export type ReportGroupBy = "day" | "week" | "month";

export interface ApiSalesPeriod {
  start: string;
  end: string;
  orders: number;
  amount: number;
  previousAmount: number | null;
  change: number | null;
}

export interface ApiSalesByPeriodReport {
  from: string;
  to: string;
  groupBy: ReportGroupBy;
  totalOrders: number;
  totalAmount: number;
  periods: ApiSalesPeriod[];
}

export type ReportSortOrder = "desc" | "asc";

// one client of GET /admin/reports/sales-by-client; amounts in USD
export interface ApiClientSales {
  rank: number;
  username: string;
  name: string;
  email: string;
  amount: number;
  orders: number;
  averageTicket: number;
  lastPurchase: string; // YYYY-MM-DD
}

export interface ApiSalesByClientReport {
  from: string;
  to: string;
  top: number | null; // null: every client
  order: ReportSortOrder;
  totalClients: number; // every client with purchases, also beyond the top
  totalOrders: number;
  totalAmount: number;
  averageTicket: number;
  clients: ApiClientSales[];
}

// the "Mostrar" choices of the sales by client report, as the API takes them
export const TOP_OPTIONS = [
  { value: "5", label: "Top 5" },
  { value: "10", label: "Top 10" },
  { value: "20", label: "Top 20" },
  { value: "50", label: "Top 50" },
  { value: "all", label: "Todos" },
] as const;
export type ReportTop = (typeof TOP_OPTIONS)[number]["value"];

// one family of GET /admin/reports/sales-by-family; amounts in USD
export interface ApiFamilySales {
  name: string | null; // null: lines without a recorded family
  amount: number;
  units: number;
  share: number; // % of the period's amount
}

export interface ApiSalesByFamilyReport {
  from: string;
  to: string;
  totalAmount: number;
  totalUnits: number;
  familiesWithSales: number;
  activeFamilies: number;
  families: ApiFamilySales[]; // biggest first, lines without a family last
}

export type ApiOrderLogEntry = {
  modificationId: number;
  date: string;
  trackingNumber: string;
  admin: { username: string; email: string };
} & (
  | {
      kind: "product";
      change: "added" | "removed" | "quantity";
      product: { code: string; name: string; unitPrice: number };
      before: number;
      after: number;
    }
  | {
      kind: "credit";
      change: "credit" | "debt";
      before: number;
      after: number;
    }
  | { kind: "status"; before: string; after: string }
  | { kind: "deliveryDate"; before: string | null; after: string | null }
);

export interface ApiOrderLogReport {
  items: ApiOrderLogEntry[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export const familyLabel = (name: string | null) => name ?? "Sin categoría";

export interface SalesPeriodRow {
  label: string;
  shortLabel: string;
  range: string;
  orders: number;
  amount: number;
  previousAmount: number | null;
  change: number | null;
}

export const adminReports = [
  { to: "/admin/reports/sales-by-client", label: "Por cliente" },
  { to: "/admin/reports/sales-by-family", label: "Por familia" },
  { to: "/admin/reports/sales-by-period", label: "Por período" },
  { to: "/admin/reports/client-family", label: "Cliente por familia" },
  { to: "/admin/reports/margin", label: "Margen de ganancia" },
  { to: "/admin/reports/top-products", label: "Más vendidos" },
  { to: "/admin/reports/inventory-value", label: "Inventario valorizado" },
  { to: "/admin/reports/order-log", label: "Bitácora de pedidos" },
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

// one row of AdminReportsHorizontalBars
export interface HorizontalBarRow {
  key: string;
  label: string;
  value: number | null; // null draws no bar, only valueText
  valueText: string; // printed at the end of the bar
  target?: number | null; // a marker on the same scale, e.g. a configured value
  details: string[]; // extra lines of the hover/focus card
  muted?: boolean; // drawn in gray so another row stands out
}

const compact = new Intl.NumberFormat("es-CR", {
  notation: "compact",
  maximumFractionDigits: 1,
});

// ₡2,6 M style, for chart labels and ticks; takes colones
export function formatColonesCompact(colones: number): string {
  return `${colones < 0 ? "−" : ""}₡${compact.format(Math.abs(colones))}`;
}

// a chart tick in %: whole numbers without decimals, negative ones signed
export function formatPercentTick(value: number): string {
  const text = Number.isInteger(value)
    ? String(Math.abs(value))
    : Math.abs(value).toFixed(1).replace(".", ",");
  return `${value < 0 ? "−" : ""}${text} %`;
}

// 54,9 % style, 1 decimal
export function formatPercent(value: number): string {
  return `${Math.abs(value).toFixed(1).replace(".", ",")} %`;
}

export function formatChange(change: number, signed = false): string {
  const text = formatPercent(change);
  if (!signed || change === 0) return text;
  return `${change > 0 ? "+" : "−"}${text}`;
}

export function formatColonesShort(amount: number): string {
  return formatPrice(Math.round(amount)).replace(/,00$/, "");
}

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
  if (errors?.some((item) => item.code === "INVALID_REPORT_DAYS"))
    return "Los días sin ventas deben ser un número entero entre 1 y 3650.";
  if (errors?.length) return "Revisa las fechas del reporte.";
  return "No pudimos generar el reporte. Intenta de nuevo más tarde.";
}
