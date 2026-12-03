import { asc, count, eq, sql } from "drizzle-orm";
import { db } from "../db/index.ts";
import { cliente, pedido, usuario } from "../db/schema.ts";

// a row of the admin clients screen
export type AdminClientSummary = {
  username: string;
  name: string;
  email: string;
  phoneNumber: string;
  category: string; // "regular" | "frecuente"
  orders: number; // every order the client placed, cancelled ones included
};

const summaryColumns = {
  username: cliente.nombreUsuario,
  name: cliente.nombreCompleto,
  email: usuario.correo,
  phoneNumber: cliente.telefono,
  category: cliente.nombreCategoriaCliente,
  orders: count(pedido.numeroGuia),
};

const toSummary = (row: {
  username: string;
  name: string;
  email: string;
  phoneNumber: string | null;
  category: string;
  orders: number;
}): AdminClientSummary => ({
  ...row,
  phoneNumber: row.phoneNumber ?? "",
  orders: Number(row.orders),
});

const summaries = () =>
  db
    .select(summaryColumns)
    .from(cliente)
    .innerJoin(usuario, eq(usuario.nombreUsuario, cliente.nombreUsuario))
    .leftJoin(pedido, eq(pedido.nombreUsuario, cliente.nombreUsuario))
    .groupBy(
      cliente.nombreUsuario,
      cliente.nombreCompleto,
      usuario.correo,
      cliente.telefono,
      cliente.nombreCategoriaCliente,
    )
    .$dynamic();

const ClientRepository = {
  // every client, by name; administrators have no client row and are left out
  findAll: async (): Promise<AdminClientSummary[]> => {
    const rows = await summaries().orderBy(
      sql`lower(${cliente.nombreCompleto})`,
      asc(cliente.nombreUsuario),
    );
    return rows.map(toSummary);
  },

  findOne: async (username: string): Promise<AdminClientSummary | null> => {
    const [row] = await summaries()
      .where(eq(cliente.nombreUsuario, username))
      .limit(1);
    return row ? toSummary(row) : null;
  },
};

export default ClientRepository;
