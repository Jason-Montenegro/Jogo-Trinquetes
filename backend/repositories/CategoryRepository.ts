import { eq, inArray } from "drizzle-orm";
import { db } from "../db/index.ts";
import { categoria, clasifica, producto } from "../db/schema.ts";
import { type CategoryRecord } from "../models/Category.ts";

type CategoryRow = typeof categoria.$inferSelect;

const toRecord = (row: CategoryRow): CategoryRecord => ({
  name: row.nombreCategoria,
  abbreviation: row.abreviatura,
  importationCost: Number(row.costoImportacion),
  profitMargin: Number(row.margenGanancia),
  active: row.activa,
});

const CategoryRepository = {
  findAll: async (): Promise<CategoryRecord[]> => {
    const rows = await db.select().from(categoria);
    return rows.map(toRecord);
  },

  findByName: async (name: string): Promise<CategoryRecord | null> => {
    const [row] = await db
      .select()
      .from(categoria)
      .where(eq(categoria.nombreCategoria, name));
    return row ? toRecord(row) : null;
  },

  create: async (category: Omit<CategoryRecord, "active">): Promise<void> => {
    await db.insert(categoria).values({
      nombreCategoria: category.name,
      abreviatura: category.abbreviation,
      costoImportacion: String(category.importationCost),
      margenGanancia: String(category.profitMargin),
    });
  },

  // the new name reaches clasifica through ON UPDATE CASCADE, and the
  // percentages are copied to every product of the category in the same
  // transaction, so a product never keeps the old ones
  update: async (
    name: string,
    category: Pick<CategoryRecord, "name" | "importationCost" | "profitMargin">,
  ): Promise<void> => {
    const percentages = {
      costoImportacion: String(category.importationCost),
      margenGanancia: String(category.profitMargin),
    };
    await db.transaction(async (tx) => {
      await tx
        .update(categoria)
        .set({ nombreCategoria: category.name, ...percentages })
        .where(eq(categoria.nombreCategoria, name));
      await tx
        .update(producto)
        .set(percentages)
        .where(
          inArray(
            producto.codigoInterno,
            tx
              .select({ code: clasifica.codigoInterno })
              .from(clasifica)
              .where(eq(clasifica.nombreCategoria, category.name)),
          ),
        );
    });
  },

  setActive: async (name: string, active: boolean): Promise<void> => {
    await db
      .update(categoria)
      .set({ activa: active })
      .where(eq(categoria.nombreCategoria, name));
  },

  // the products move to the fallback category and take its percentages,
  // all in one transaction; returns how many products were moved
  delete: async (name: string, fallback: CategoryRecord): Promise<number> => {
    return db.transaction(async (tx) => {
      const moved = await tx
        .update(clasifica)
        .set({ nombreCategoria: fallback.name })
        .where(eq(clasifica.nombreCategoria, name))
        .returning({ code: clasifica.codigoInterno });
      if (moved.length > 0)
        await tx
          .update(producto)
          .set({
            costoImportacion: String(fallback.importationCost),
            margenGanancia: String(fallback.profitMargin),
          })
          .where(
            inArray(
              producto.codigoInterno,
              moved.map((row) => row.code),
            ),
          );
      await tx.delete(categoria).where(eq(categoria.nombreCategoria, name));
      return moved.length;
    });
  },
};

export default CategoryRepository;
