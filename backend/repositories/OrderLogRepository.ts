import {
  and,
  asc,
  desc,
  eq,
  gte,
  inArray,
  lte,
  max,
  min,
  sql,
  type SQLWrapper,
} from "drizzle-orm";
import { alias, unionAll } from "drizzle-orm/pg-core";
import { db } from "../db/index.ts";
import {
  cambioPedido,
  cliente,
  modificacionPedido,
  movimientoCredito,
  usuario,
} from "../db/schema.ts";
import { type OrderStatusName } from "../dtos/AdminOrderUpdateData.ts";
import { type ItemChangeDetail } from "./AdminOrderItems.ts";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Change<T> = { before: T; after: T };

// what an administrator changed in one save of an order
export type OrderModification = {
  trackingNumber: string;
  client: string; // the username the order belongs to
  admin: string;
  status?: Change<OrderStatusName>;
  deliveryDate?: Change<string | null>;
  items: ItemChangeDetail[];
};

// one save of an order, as the order detail screen shows it
export type OrderHistoryEntry = {
  id: number;
  actor: string;
  date: string; // ISO 8601
  changes: {
    status?: Change<string>;
    deliveryDate?: Change<string | null>;
    items?: ({
      code: string;
      name: string;
      unitPrice: number;
    } & Change<number>)[];
    adjustment?: number; // USD; positive when the client owes the store, negative in their favour
  };
};

export type CreditMovement = {
  id: number;
  date: string; // ISO 8601
  trackingNumber: string | null;
  reason: string;
  amount: number; // USD; positive in the client's favour
  balance: number; // the client's credit after this movement
  registeredBy: string | null; // null when no administrator made it
};

export type CreditAccount = {
  username: string;
  name: string;
  email: string;
  credit: number; // USD; positive when the store owes the client, negative when the client owes it
  movements: CreditMovement[]; // newest first
};

// one row of the order log report; credit rows sum the movements of one save
export type OrderLogEntry = {
  modificationId: number;
  date: string; // ISO 8601
  trackingNumber: string;
  admin: { username: string; email: string };
} & (
  | {
      kind: "product";
      change: "added" | "removed" | "quantity";
      product: { code: string; name: string; unitPrice: number };
      before: number; // quantity
      after: number;
    }
  | {
      kind: "credit";
      change: "credit" | "debt"; // the store owes the client more, or the client owes more
      before: number; // the client's credit
      after: number;
    }
  | { kind: "status"; before: string; after: string }
  | { kind: "deliveryDate"; before: string | null; after: string | null }
);

export type OrderLogFilter = {
  from: string | null; // YYYY-MM-DD, Costa Rica time
  to: string | null;
  trackingNumber: string | null; // prefix
  admin: string | null;
  page: number;
  pageSize: number;
};

const cents = (amount: number) => Math.round(amount * 100);
// timestamps leave the database as ISO 8601 in UTC
const iso = (column: SQLWrapper) =>
  sql<string>`to_char(${column} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

const creditReason = (item: ItemChangeDetail) =>
  item.before === 0
    ? `${item.name} agregado (×${item.after})`
    : item.after === 0
      ? `${item.name} retirado del pedido`
      : `${item.name}: cantidad ${item.before} → ${item.after}`;

const OrderLogRepository = {
  // writes the save, one change per field or line, and the credit each line change
  // causes: removed units are owed to the client, added units are owed by them
  record: async (tx: Transaction, change: OrderModification): Promise<void> => {
    const [modification] = await tx
      .insert(modificacionPedido)
      .values({
        numeroGuia: change.trackingNumber,
        registradoPor: change.admin,
      })
      .returning({ id: modificacionPedido.id });
    const idModificacion = modification!.id;

    const rows: (typeof cambioPedido.$inferInsert)[] = [];
    if (change.status)
      rows.push({
        idModificacion,
        tipo: "Estado",
        estadoAnterior: change.status.before,
        estadoNuevo: change.status.after,
      });
    if (change.deliveryDate)
      rows.push({
        idModificacion,
        tipo: "Entrega",
        fechaEntregaAnterior: change.deliveryDate.before,
        fechaEntregaNueva: change.deliveryDate.after,
      });
    for (const item of change.items)
      rows.push({
        idModificacion,
        tipo: "Producto",
        codigoInterno: item.code,
        nombreProducto: item.name,
        precioUnitario: item.unitPrice.toFixed(2),
        cantidadAnterior: item.before,
        cantidadNueva: item.after,
      });
    if (rows.length === 0) return;
    const inserted = await tx
      .insert(cambioPedido)
      .values(rows)
      .returning({ id: cambioPedido.id, tipo: cambioPedido.tipo });

    // the product changes come back in the order they were inserted
    const productChanges = inserted.filter((row) => row.tipo === "Producto");
    for (const [index, item] of change.items.entries()) {
      const amountCents = (item.before - item.after) * cents(item.unitPrice);
      if (amountCents === 0) continue; // a free product moves no credit
      // one statement per movement: the database sets each balance from the previous one
      await tx.insert(movimientoCredito).values({
        nombreUsuario: change.client,
        monto: (amountCents / 100).toFixed(2),
        saldo: "0", // replaced by the database
        motivo: creditReason(item),
        numeroGuia: change.trackingNumber,
        idCambio: productChanges[index]!.id,
        registradoPor: change.admin,
      });
    }
  },

  // per order: what the client owes the store because of admin changes (negative
  // when the store owes the client), the opposite of the credit those changes moved
  balances: async (trackingNumbers: string[]): Promise<Map<string, number>> => {
    if (trackingNumbers.length === 0) return new Map();
    const rows = await db
      .select({
        trackingNumber: movimientoCredito.numeroGuia,
        total: sql<string>`sum(${movimientoCredito.monto})`,
      })
      .from(movimientoCredito)
      .where(inArray(movimientoCredito.numeroGuia, trackingNumbers))
      .groupBy(movimientoCredito.numeroGuia);
    return new Map(
      rows.map((row) => [row.trackingNumber!, -Number(row.total) || 0]),
    );
  },

  // the saves of one order, newest first
  history: async (trackingNumber: string): Promise<OrderHistoryEntry[]> => {
    const modifications = await db
      .select({
        id: modificacionPedido.id,
        registradoPor: modificacionPedido.registradoPor,
        fecha: iso(modificacionPedido.fecha),
      })
      .from(modificacionPedido)
      .where(eq(modificacionPedido.numeroGuia, trackingNumber))
      .orderBy(desc(modificacionPedido.id));
    if (modifications.length === 0) return [];
    const ids = modifications.map((row) => row.id);
    const [changes, movements] = await Promise.all([
      db
        .select()
        .from(cambioPedido)
        .where(inArray(cambioPedido.idModificacion, ids))
        .orderBy(asc(cambioPedido.id)),
      db
        .select({
          idModificacion: cambioPedido.idModificacion,
          amount: movimientoCredito.monto,
        })
        .from(movimientoCredito)
        .innerJoin(
          cambioPedido,
          eq(cambioPedido.id, movimientoCredito.idCambio),
        )
        .where(inArray(cambioPedido.idModificacion, ids)),
    ]);

    return modifications.map((modification): OrderHistoryEntry => {
      const mine = changes.filter(
        (row) => row.idModificacion === modification.id,
      );
      const entry: OrderHistoryEntry = {
        id: modification.id,
        actor: modification.registradoPor,
        date: modification.fecha,
        changes: {},
      };
      for (const row of mine) {
        if (row.tipo === "Estado")
          entry.changes.status = {
            before: row.estadoAnterior!,
            after: row.estadoNuevo!,
          };
        else if (row.tipo === "Entrega")
          entry.changes.deliveryDate = {
            before: row.fechaEntregaAnterior,
            after: row.fechaEntregaNueva,
          };
        else
          (entry.changes.items ??= []).push({
            code: row.codigoInterno!,
            name: row.nombreProducto!,
            unitPrice: Number(row.precioUnitario),
            before: row.cantidadAnterior!,
            after: row.cantidadNueva!,
          });
      }
      const creditCents = movements
        .filter((row) => row.idModificacion === modification.id)
        .reduce((sum, row) => sum + cents(Number(row.amount)), 0);
      if (creditCents !== 0) entry.changes.adjustment = -creditCents / 100;
      return entry;
    });
  },

  creditAccount: async (username: string): Promise<CreditAccount | null> => {
    const [account] = await db
      .select({
        username: cliente.nombreUsuario,
        name: cliente.nombreCompleto,
        email: usuario.correo,
        credit: cliente.credito,
      })
      .from(cliente)
      .innerJoin(usuario, eq(usuario.nombreUsuario, cliente.nombreUsuario))
      .where(eq(cliente.nombreUsuario, username));
    if (!account) return null;
    const movements = await db
      .select({
        id: movimientoCredito.id,
        fecha: iso(movimientoCredito.fecha),
        numeroGuia: movimientoCredito.numeroGuia,
        motivo: movimientoCredito.motivo,
        monto: movimientoCredito.monto,
        saldo: movimientoCredito.saldo,
        registradoPor: movimientoCredito.registradoPor,
      })
      .from(movimientoCredito)
      .where(eq(movimientoCredito.nombreUsuario, username))
      .orderBy(desc(movimientoCredito.id));
    return {
      ...account,
      credit: Number(account.credit),
      movements: movements.map((row) => ({
        id: row.id,
        date: row.fecha,
        trackingNumber: row.numeroGuia,
        reason: row.motivo,
        amount: Number(row.monto),
        balance: Number(row.saldo),
        registeredBy: row.registradoPor,
      })),
    };
  },

  // every change made by administrators, newest first. Each save lists its product
  // changes, then the credit they moved (one row), then its status and delivery date
  log: async (
    filter: OrderLogFilter,
  ): Promise<{ items: OrderLogEntry[]; total: number }> => {
    const localDate = sql`(${modificacionPedido.fecha} AT TIME ZONE 'America/Costa_Rica')::date`;
    // the saves the filters keep
    const saves = db.$with("saves").as(
      db
        .select({
          id: modificacionPedido.id,
          fecha: modificacionPedido.fecha,
          numeroGuia: modificacionPedido.numeroGuia,
          registradoPor: modificacionPedido.registradoPor,
        })
        .from(modificacionPedido)
        .where(
          and(
            filter.from ? gte(localDate, filter.from) : undefined,
            filter.to ? lte(localDate, filter.to) : undefined,
            filter.trackingNumber
              ? sql`starts_with(${modificacionPedido.numeroGuia}, ${filter.trackingNumber})`
              : undefined,
            filter.admin
              ? eq(modificacionPedido.registradoPor, filter.admin)
              : undefined,
          ),
        ),
    );
    const saveIds = db.select({ id: saves.id }).from(saves);

    // the first and last credit movement of each save
    const creditSpan = db.$with("credit_span").as(
      db
        .select({
          idModificacion: cambioPedido.idModificacion,
          primero: min(movimientoCredito.id).as("primero"),
          ultimo: max(movimientoCredito.id).as("ultimo"),
        })
        .from(movimientoCredito)
        .innerJoin(
          cambioPedido,
          eq(cambioPedido.id, movimientoCredito.idCambio),
        )
        .where(inArray(cambioPedido.idModificacion, saveIds))
        .groupBy(cambioPedido.idModificacion),
    );
    const first = alias(movimientoCredito, "movimiento_primero");
    const last = alias(movimientoCredito, "movimiento_ultimo");

    // one row per change, plus one credit row per save with the client's balance
    // before its first movement and after its last one; orden sorts them in a save
    const none = <T>(name: string) => sql<T | null>`NULL`.as(name);
    const logRows = db.$with("log_rows").as(
      unionAll(
        db
          .select({
            idModificacion: cambioPedido.idModificacion,
            orden:
              sql<number>`CASE ${cambioPedido.tipo} WHEN 'Producto' THEN 1 WHEN 'Estado' THEN 3 ELSE 4 END`.as(
                "orden",
              ),
            sub: cambioPedido.id,
            tipo: sql<
              "Producto" | "Estado" | "Entrega" | "Crédito"
            >`${cambioPedido.tipo}`.as("tipo"),
            codigoInterno: cambioPedido.codigoInterno,
            nombreProducto: cambioPedido.nombreProducto,
            precioUnitario: cambioPedido.precioUnitario,
            cantidadAnterior: cambioPedido.cantidadAnterior,
            cantidadNueva: cambioPedido.cantidadNueva,
            estadoAnterior: cambioPedido.estadoAnterior,
            estadoNuevo: cambioPedido.estadoNuevo,
            fechaEntregaAnterior: cambioPedido.fechaEntregaAnterior,
            fechaEntregaNueva: cambioPedido.fechaEntregaNueva,
            saldoAnterior: sql<string | null>`NULL::numeric`.as(
              "saldo_anterior",
            ),
            saldoNuevo: sql<string | null>`NULL::numeric`.as("saldo_nuevo"),
          })
          .from(cambioPedido)
          .where(inArray(cambioPedido.idModificacion, saveIds)),
        db
          .select({
            idModificacion: creditSpan.idModificacion,
            orden: sql<number>`2`.as("orden"),
            sub: sql<number>`0`.as("sub"),
            tipo: sql<"Crédito">`'Crédito'`.as("tipo"),
            codigoInterno: none<string>("codigo_interno"),
            nombreProducto: none<string>("nombre_producto"),
            precioUnitario: none<string>("precio_unitario"),
            cantidadAnterior: none<number>("cantidad_anterior"),
            cantidadNueva: none<number>("cantidad_nueva"),
            estadoAnterior: none<OrderStatusName>("estado_anterior"),
            estadoNuevo: none<OrderStatusName>("estado_nuevo"),
            fechaEntregaAnterior: none<string>("fecha_entrega_anterior"),
            fechaEntregaNueva: none<string>("fecha_entrega_nueva"),
            saldoAnterior: sql<string>`${first.saldo} - ${first.monto}`.as(
              "saldo_anterior",
            ),
            saldoNuevo: sql<string>`${last.saldo}`.as("saldo_nuevo"),
          })
          .from(creditSpan)
          .innerJoin(first, eq(first.id, creditSpan.primero))
          .innerJoin(last, eq(last.id, creditSpan.ultimo)),
      ),
    );

    const rows = await db
      .with(saves, creditSpan, logRows)
      .select({
        idModificacion: logRows.idModificacion,
        tipo: logRows.tipo,
        codigoInterno: logRows.codigoInterno,
        nombreProducto: logRows.nombreProducto,
        precioUnitario: logRows.precioUnitario,
        cantidadAnterior: logRows.cantidadAnterior,
        cantidadNueva: logRows.cantidadNueva,
        estadoAnterior: logRows.estadoAnterior,
        estadoNuevo: logRows.estadoNuevo,
        fechaEntregaAnterior: logRows.fechaEntregaAnterior,
        fechaEntregaNueva: logRows.fechaEntregaNueva,
        saldoAnterior: logRows.saldoAnterior,
        saldoNuevo: logRows.saldoNuevo,
        fecha: iso(saves.fecha),
        numeroGuia: saves.numeroGuia,
        registradoPor: saves.registradoPor,
        correo: usuario.correo,
        total: sql<number>`count(*) OVER ()`.mapWith(Number),
      })
      .from(logRows)
      .innerJoin(saves, eq(saves.id, logRows.idModificacion))
      .innerJoin(usuario, eq(usuario.nombreUsuario, saves.registradoPor))
      .orderBy(
        desc(saves.fecha),
        desc(saves.id),
        asc(logRows.orden),
        asc(logRows.sub),
      )
      .limit(filter.pageSize)
      .offset((filter.page - 1) * filter.pageSize);

    let total = rows[0]?.total ?? 0;
    if (rows.length === 0 && filter.page > 1) {
      // past the last page: count the rows to report the total anyway
      total = (await OrderLogRepository.log({ ...filter, page: 1 })).total;
    }

    const items = rows.map((row): OrderLogEntry => {
      const base = {
        modificationId: row.idModificacion,
        date: row.fecha,
        trackingNumber: row.numeroGuia,
        admin: { username: row.registradoPor, email: row.correo },
      };
      switch (row.tipo) {
        case "Producto": {
          const before = row.cantidadAnterior!;
          const after = row.cantidadNueva!;
          return {
            ...base,
            kind: "product",
            change:
              before === 0 ? "added" : after === 0 ? "removed" : "quantity",
            product: {
              code: row.codigoInterno!,
              name: row.nombreProducto!,
              unitPrice: Number(row.precioUnitario),
            },
            before,
            after,
          };
        }
        case "Crédito": {
          const before = Number(row.saldoAnterior);
          const after = Number(row.saldoNuevo);
          return {
            ...base,
            kind: "credit",
            change: after >= before ? "credit" : "debt",
            before,
            after,
          };
        }
        case "Estado":
          return {
            ...base,
            kind: "status",
            before: row.estadoAnterior!,
            after: row.estadoNuevo!,
          };
        default:
          return {
            ...base,
            kind: "deliveryDate",
            before: row.fechaEntregaAnterior,
            after: row.fechaEntregaNueva,
          };
      }
    });
    return { items, total };
  },
};

export default OrderLogRepository;
