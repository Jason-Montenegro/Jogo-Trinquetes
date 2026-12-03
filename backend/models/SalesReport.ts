// Sales by period: calendar periods (day, ISO week starting Monday, month)
// and the dates in them, as "YYYY-MM-DD" strings in UTC so time zones never shift a day.

export const GROUP_BY_VALUES = ["day", "week", "month"] as const;
export type GroupBy = (typeof GROUP_BY_VALUES)[number];

// a report never has more periods than this (a little over a year by day)
export const MAX_REPORT_PERIODS = 400;

export type SalesPeriod = {
  start: string; // YYYY-MM-DD, first day of the period inside the requested range
  end: string; // YYYY-MM-DD, last day of the period inside the requested range
  orders: number; // orders placed in the period, cancelled ones excluded
  amount: number; // USD, sum of quantity × unit price of their lines
  previousAmount: number | null; // amount of the period before; null for the first one
  change: number | null; // % change from the period before, 1 decimal; null without a previous amount
};

export type SalesByPeriodReport = {
  from: string;
  to: string;
  groupBy: GroupBy;
  totalOrders: number;
  totalAmount: number; // USD
  periods: SalesPeriod[]; // oldest first, empty periods included
};

// Sales by client: what each client bought in a date range, cancelled orders left out.

export const SORT_ORDERS = ["desc", "asc"] as const;
export type SortOrder = (typeof SORT_ORDERS)[number];

// the largest Top N; without one the report lists every client with purchases
export const MAX_REPORT_TOP = 1000;

export type ClientSales = {
  rank: number; // position in the report, from 1
  username: string;
  name: string;
  email: string;
  amount: number; // USD, sum of quantity × unit price of the lines of their orders
  orders: number;
  averageTicket: number; // USD, amount ÷ orders
  lastPurchase: string; // YYYY-MM-DD, their latest order inside the range
};

export type SalesByClientReport = {
  from: string;
  to: string;
  top: number | null; // null: every client with purchases
  order: SortOrder; // desc: biggest buyers first; asc: smallest first
  totalClients: number; // clients with purchases in the range, also those beyond the top
  totalOrders: number;
  totalAmount: number; // USD
  averageTicket: number; // USD, totalAmount ÷ totalOrders; 0 without orders
  clients: ClientSales[];
};

// Sales by family: what each family sold in a date range, cancelled orders left out.
// A sale belongs to the family its product had when it was sold (detalle_pedido).

export type FamilySales = {
  name: string | null; // null: lines sold before families were recorded ("Sin categoría")
  amount: number; // USD, sum of quantity × unit price
  units: number;
  share: number; // % of the period's amount, 1 decimal
};

export type SalesByFamilyReport = {
  from: string;
  to: string;
  totalAmount: number; // USD
  totalUnits: number;
  familiesWithSales: number; // named families that sold something
  activeFamilies: number; // families active today
  // by amount, biggest first; active families without sales close the list with 0,
  // and the lines without a family go last
  families: FamilySales[];
};

const toDate = (value: string) => new Date(`${value}T00:00:00Z`);
const toText = (date: Date) => date.toISOString().slice(0, 10);

export const isCalendarDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(toDate(value).getTime()) &&
  toText(toDate(value)) === value;

// first day of the period that contains the date
export const periodStart = (value: string, groupBy: GroupBy): string => {
  const date = toDate(value);
  if (groupBy === "week")
    date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  if (groupBy === "month") date.setUTCDate(1);
  return toText(date);
};

// first day of the following period, for a period start
export const nextPeriodStart = (start: string, groupBy: GroupBy): string => {
  const date = toDate(start);
  if (groupBy === "day") date.setUTCDate(date.getUTCDate() + 1);
  if (groupBy === "week") date.setUTCDate(date.getUTCDate() + 7);
  if (groupBy === "month") date.setUTCMonth(date.getUTCMonth() + 1);
  return toText(date);
};

const previousDay = (value: string): string => {
  const date = toDate(value);
  date.setUTCDate(date.getUTCDate() - 1);
  return toText(date);
};

// the periods that touch [from, to], cut to the range
export const periodsBetween = (
  from: string,
  to: string,
  groupBy: GroupBy,
): { key: string; start: string; end: string }[] => {
  const periods = [];
  for (
    let key = periodStart(from, groupBy);
    key <= to && periods.length <= MAX_REPORT_PERIODS;
    key = nextPeriodStart(key, groupBy)
  ) {
    const last = previousDay(nextPeriodStart(key, groupBy));
    periods.push({
      key,
      start: key < from ? from : key,
      end: last > to ? to : last,
    });
  }
  return periods;
};

export const roundCents = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;
