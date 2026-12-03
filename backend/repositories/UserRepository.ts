import { db } from "../db/index.ts";
import { eq, or, sql, type SQL } from "drizzle-orm";

import { administrador, usuario, cliente } from "../db/schema.ts";
import { type User } from "../models/User.ts";
import { type Client } from "../models/Client.ts";

// passwords are hashed once stored
const findOneWhere = async (where: SQL | undefined): Promise<User | null> => {
  const [row] = await db
    .select({
      name: usuario.nombreUsuario,
      email: usuario.correo,
      password: usuario.contrasena,
      admin: administrador.nombreUsuario,
    })
    .from(usuario)
    .leftJoin(
      administrador,
      eq(administrador.nombreUsuario, usuario.nombreUsuario),
    )
    .where(where)
    .limit(1);
  if (!row) return null;
  return {
    name: row.name,
    email: row.email,
    password: row.password,
    role: row.admin ? "admin" : "client",
  };
};

const sameEmail = (email: string) =>
  sql`lower(${usuario.correo}) = ${email.toLowerCase()}`;

const UserRepository = {
  findByLogin: async (login: string): Promise<User | null> =>
    findOneWhere(or(eq(usuario.nombreUsuario, login), sameEmail(login))),

  findByUsername: async (username: string): Promise<User | null> =>
    findOneWhere(eq(usuario.nombreUsuario, username)),

  // null for admins, they have no client row
  findClientByUsername: async (username: string): Promise<Client | null> => {
    const [row] = await db
      .select({
        username: usuario.nombreUsuario,
        email: usuario.correo,
        legalId: cliente.identificacion,
        fullName: cliente.nombreCompleto,
        phoneNumber: cliente.telefono,
        categoryName: cliente.nombreCategoriaCliente,
      })
      .from(cliente)
      .innerJoin(usuario, eq(usuario.nombreUsuario, cliente.nombreUsuario))
      .where(eq(cliente.nombreUsuario, username))
      .limit(1);
    if (!row) return null;
    return { ...row, phoneNumber: row.phoneNumber ?? "" };
  },

  exists: async (username: string, email: string): Promise<boolean> => {
    return (
      (await findOneWhere(
        or(eq(usuario.nombreUsuario, username), sameEmail(email)),
      )) !== null
    );
  },

  // true when a user other than username already has the email
  emailTakenByOther: async (
    email: string,
    username: string,
  ): Promise<boolean> => {
    const user = await findOneWhere(sameEmail(email));
    return user !== null && user.name !== username;
  },

  updateContact: async (
    username: string,
    contact: { email: string; phoneNumber: string },
  ): Promise<void> => {
    await db.transaction(async (tx) => {
      await tx
        .update(usuario)
        .set({ correo: contact.email })
        .where(eq(usuario.nombreUsuario, username));
      await tx
        .update(cliente)
        .set({ telefono: contact.phoneNumber })
        .where(eq(cliente.nombreUsuario, username));
    });
  },

  createAdmin: async (user: {
    username: string;
    email: string;
    passwordHash: string;
  }): Promise<void> => {
    await db.transaction(async (tx) => {
      await tx.insert(usuario).values({
        nombreUsuario: user.username,
        correo: user.email,
        contrasena: user.passwordHash,
      });
      await tx.insert(administrador).values({ nombreUsuario: user.username });
    });
  },

  createClient: async (user: {
    username: string;
    passwordHash: string;
    email: string;
    fullName: string;
    phoneNumber: string;
    legalId: string;
  }): Promise<void> => {
    await db.transaction(async (tx) => {
      // insert in the user table
      await tx.insert(usuario).values({
        nombreUsuario: user.username,
        correo: user.email,
        contrasena: user.passwordHash,
      });
      // insert in the cliente table
      await tx.insert(cliente).values({
        nombreUsuario: user.username,
        identificacion: user.legalId,
        nombreCompleto: user.fullName,
        telefono: user.phoneNumber,
        nombreCategoriaCliente: "regular",
      });
    });
  },
};

export default UserRepository;
