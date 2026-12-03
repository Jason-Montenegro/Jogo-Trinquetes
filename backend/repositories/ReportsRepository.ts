import {
  and,
  asc,
  between,
  count,
  countDistinct,
  desc,
  eq,
  max,
  ne,
  sql,
  sum,
} from "drizzle-orm";
import { db } from "../db/index.ts";
import {
  categoria,
  cliente,
  detallePedido,
  pedido,
  usuario,
} from "../db/schema.ts";
import { type GroupBy, type SortOrder } from "../models/SalesReport.ts";

export type ClientSalesRow = {
  username: string;
  name: string;
  email: string;
  amount: number; // USD
  orders: number;
  lastPurchase: string; // YYYY-MM-DD
};

// the clients asked for, and totals over every client with purchases in the range
export type ClientSalesPage = {
  clients: ClientSalesRow[];
  totalClients: number;
  totalOrders: number;
  totalAmount: number; // USD
};

export type FamilySalesRow = {
  name: string | null; // null: lines without a recorded family
  amount: number; // USD
  units: number;
};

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

  // amount, orders and latest order of each client with purchases in the range,
  // cancelled orders left out, sorted by amount and cut to the top N. Like
  // salesByPeriod, the amount uses the unit price stored in each line.
  // Each order is totalled once, then each client over its orders, so no sort by
  // order is needed; names and emails join only the client rows. The window totals
  // run before the LIMIT, so they cover every client, not only the top.
  salesByClient: async (
    from: string,
    to: string,
    top: number | null,
    order: SortOrder,
  ): Promise<ClientSalesPage> => {
    const orderTotals = db.$with("order_totals").as(
      db
        .select({
          nombreUsuario: pedido.nombreUsuario,
          fechaSolicitud: pedido.fechaSolicitud,
          amount:
            sql<string>`sum(${detallePedido.cantidad} * ${detallePedido.precioUnitario})`.as(
              "amount",
            ),
        })
        .from(pedido)
        .innerJoin(
          detallePedido,
          eq(detallePedido.numeroGuia, pedido.numeroGuia),
        )
        .where(
          and(
            ne(pedido.estado, "Cancelado"),
            between(pedido.fechaSolicitud, from, to),
          ),
        )
        .groupBy(pedido.numeroGuia),
    );
    const clientTotals = db.$with("client_totals").as(
      db
        .select({
          nombreUsuario: orderTotals.nombreUsuario,
          amount: sum(orderTotals.amount).as("amount"),
          orders: count().as("orders"),
          lastPurchase: max(orderTotals.fechaSolicitud).as("last_purchase"),
        })
        .from(orderTotals)
        .groupBy(orderTotals.nombreUsuario),
    );

    const query = db
      .with(orderTotals, clientTotals)
      .select({
        username: clientTotals.nombreUsuario,
        name: cliente.nombreCompleto,
        email: usuario.correo,
        amount: clientTotals.amount,
        orders: clientTotals.orders,
        lastPurchase: clientTotals.lastPurchase,
        totalClients: sql<number>`count(*) OVER ()`.mapWith(Number),
        totalOrders: sql<number>`sum(${clientTotals.orders}) OVER ()`.mapWith(
          Number,
        ),
        totalAmount: sql<string>`sum(${clientTotals.amount}) OVER ()`,
      })
      .from(clientTotals)
      .innerJoin(cliente, eq(cliente.nombreUsuario, clientTotals.nombreUsuario))
      .innerJoin(usuario, eq(usuario.nombreUsuario, clientTotals.nombreUsuario))
      // ties keep a stable order: by name, then username
      .orderBy(
        order === "desc" ? desc(clientTotals.amount) : asc(clientTotals.amount),
        asc(cliente.nombreCompleto),
        asc(clientTotals.nombreUsuario),
      )
      .$dynamic();
    const rows = await (top === null ? query : query.limit(top));

    const first = rows[0];
    return {
      clients: rows.map((row) => ({
        username: row.username,
        name: row.name,
        email: row.email,
        amount: Number(row.amount),
        orders: Number(row.orders),
        lastPurchase: row.lastPurchase!,
      })),
      totalClients: first?.totalClients ?? 0,
      totalOrders: first?.totalOrders ?? 0,
      totalAmount: Number(first?.totalAmount ?? 0),
    };
  },

  // amount and units per family in the range, cancelled orders left out, and the
  // families active today, read together so both describe the same moment. The
  // family is the one stored in each line when it was sold.
  salesByFamily: async (
    from: string,
    to: string,
  ): Promise<{ families: FamilySalesRow[]; activeFamilies: string[] }> =>
    db.transaction(
      async (tx) => {
        const rows = await tx
          .select({
            name: detallePedido.nombreCategoria,
            amount: sql<string>`sum(${detallePedido.cantidad} * ${detallePedido.precioUnitario})`,
            units: sql<number>`sum(${detallePedido.cantidad})`.mapWith(Number),
          })
          .from(pedido)
          .innerJoin(
            detallePedido,
            eq(detallePedido.numeroGuia, pedido.numeroGuia),
          )
          .where(
            and(
              ne(pedido.estado, "Cancelado"),
              between(pedido.fechaSolicitud, from, to),
            ),
          )
          .groupBy(detallePedido.nombreCategoria);
        const active = await tx
          .select({ name: categoria.nombreCategoria })
          .from(categoria)
          .where(eq(categoria.activo, true));
        return {
          families: rows.map((row) => ({
            name: row.name,
            amount: Number(row.amount),
            units: row.units,
          })),
          activeFamilies: active.map((row) => row.name),
        };
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    ),
};

export default ReportsRepository;
