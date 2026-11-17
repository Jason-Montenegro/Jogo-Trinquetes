import { and, between, countDistinct, eq, ne, sql } from "drizzle-orm";
import { db } from "../db/index.ts";
import { detallePedido, pedido } from "../db/schema.ts";
import { type GroupBy } from "../models/SalesReport.ts";

export type PeriodSales = {
  key: string; // YYYY-MM-DD, first day of the calendar period
  orders: number;
  amount: number; // USD
};

const ReportsRepository = {
  // orders and amount per calendar period, only for periods with sales;
  // cancelled orders are left out. The amount uses the unit price stored
  // in each line, so later price changes do not alter past sales.
  salesByPeriod: async (
    from: string,
    to: string,
    groupBy: GroupBy,
  ): Promise<PeriodSales[]> => {
    // postgres truncates weeks to Monday, like periodStart
    const key = sql<string>`to_char(date_trunc(${groupBy}::text, ${pedido.fechaSolicitud}::timestamp), 'YYYY-MM-DD')`;
    const rows = await db
      .select({
        key,
        orders: countDistinct(pedido.numeroGuia),
        amount: sql<string>`sum(${detallePedido.cantidad} * ${detallePedido.precioUnitario})`,
      })
      .from(pedido)
      .innerJoin(detallePedido, eq(detallePedido.numeroGuia, pedido.numeroGuia))
      .where(
        and(
          ne(pedido.estado, "Cancelado"),
          between(pedido.fechaSolicitud, from, to),
        ),
      )
      .groupBy(sql`1`);
    return rows.map((row) => ({
      key: row.key,
      orders: Number(row.orders),
      amount: Number(row.amount),
    }));
  },
};

export default ReportsRepository;
