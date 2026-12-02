import ReportsRepository from "../repositories/ReportsRepository.ts";
import SalesByPeriodQuery from "../dtos/SalesByPeriodQuery.ts";
import SalesByClientQuery from "../dtos/SalesByClientQuery.ts";
import {
  periodsBetween,
  roundCents,
  type SalesByClientReport,
  type SalesByPeriodReport,
  type SalesPeriod,
} from "../models/SalesReport.ts";

// the average order: 0 when there are no orders
const averageTicket = (amount: number, orders: number) =>
  orders ? roundCents(amount / orders) : 0;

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
};

export default ReportsService;
