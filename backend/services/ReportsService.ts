import ReportsRepository from "../repositories/ReportsRepository.ts";
import SalesByPeriodQuery from "../dtos/SalesByPeriodQuery.ts";
import SalesByClientQuery from "../dtos/SalesByClientQuery.ts";
import ReportRangeQuery from "../dtos/ReportRangeQuery.ts";
import {
  periodsBetween,
  roundCents,
  type FamilySales,
  type SalesByClientReport,
  type SalesByFamilyReport,
  type SalesByPeriodReport,
  type SalesPeriod,
} from "../models/SalesReport.ts";

// the average order: 0 when there are no orders
const averageTicket = (amount: number, orders: number) =>
  orders ? roundCents(amount / orders) : 0;

// share of a total in %, 1 decimal; 0 when the total is 0
const share = (amount: number, total: number) =>
  total ? Math.round((amount / total) * 1000) / 10 : 0;

const percentChange = (amount: number, previous: number | null) =>
  previous ? Math.round(((amount - previous) / previous) * 1000) / 10 : null;

const ReportsService = {
  salesByPeriod: async (
    query: SalesByPeriodQuery,
  ): Promise<SalesByPeriodReport> => {
    query.assertValid();
    const { from, to, groupBy } = query;
    const sales = await ReportsRepository.salesByPeriod(from, to, groupBy);
    const byKey = new Map(sales.map((row) => [row.key, row]));

    const periods: SalesPeriod[] = [];
    for (const { key, start, end } of periodsBetween(from, to, groupBy)) {
      const amount = roundCents(byKey.get(key)?.amount ?? 0);
      const previousAmount = periods.at(-1)?.amount ?? null;
      periods.push({
        start,
        end,
        orders: byKey.get(key)?.orders ?? 0,
        amount,
        previousAmount,
        change: percentChange(amount, previousAmount),
      });
    }

    return {
      from,
      to,
      groupBy,
      totalOrders: periods.reduce((total, period) => total + period.orders, 0),
      totalAmount: roundCents(
        periods.reduce((total, period) => total + period.amount, 0),
      ),
      periods,
    };
  },

  salesByClient: async (
    query: SalesByClientQuery,
  ): Promise<SalesByClientReport> => {
    query.assertValid();
    const { from, to, top, order } = query;
    const sales = await ReportsRepository.salesByClient(from, to, top, order);
    const totalAmount = roundCents(sales.totalAmount);
    return {
      from,
      to,
      top,
      order,
      totalClients: sales.totalClients,
      totalOrders: sales.totalOrders,
      totalAmount,
      averageTicket: averageTicket(totalAmount, sales.totalOrders),
      clients: sales.clients.map((client, index) => {
        const amount = roundCents(client.amount);
        return {
          rank: index + 1,
          ...client,
          amount,
          averageTicket: averageTicket(amount, client.orders),
        };
      }),
    };
  },

  salesByFamily: async (
    query: ReportRangeQuery,
  ): Promise<SalesByFamilyReport> => {
    query.assertValid();
    const { from, to } = query;
    const sales = await ReportsRepository.salesByFamily(from, to);
    const totalAmount = roundCents(
      sales.families.reduce((total, family) => total + family.amount, 0),
    );
    const sold = new Set(sales.families.map((family) => family.name));
    const families: FamilySales[] = [
      ...sales.families,
      ...sales.activeFamilies
        .filter((name) => !sold.has(name))
        .map((name) => ({ name, amount: 0, units: 0 })),
    ].map((family) => {
      const amount = roundCents(family.amount);
      return { ...family, amount, share: share(amount, totalAmount) };
    });
    families.sort(
      (left, right) =>
        Number(left.name === null) - Number(right.name === null) ||
        right.amount - left.amount ||
        (left.name ?? "").localeCompare(right.name ?? ""),
    );
    return {
      from,
      to,
      totalAmount,
      totalUnits: families.reduce((total, family) => total + family.units, 0),
      familiesWithSales: families.filter(
        (family) => family.name !== null && family.amount > 0,
      ).length,
      activeFamilies: sales.activeFamilies.length,
      families,
    };
  },
};

export default ReportsService;
