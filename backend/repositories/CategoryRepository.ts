import { count, eq, inArray } from "drizzle-orm";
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

export type CategoryDeactivation = {
  name: string;
  active: false;
  deactivatedProducts: number;
};

const CategoryRepository = {
  findAll: async (): Promise<CategoryRecord[]> => {
    const rows = await db.select().from(categoria);
    return rows.map(toRecord);
  },

  // products of every category, active or not; categories without
  // products are left out
  countProducts: async (): Promise<Map<string, number>> => {
    const rows = await db
      .select({ name: clasifica.nombreCategoria, products: count() })
      .from(clasifica)
      .groupBy(clasifica.nombreCategoria);
    return new Map(rows.map((row) => [row.name, row.products]));
  },

  countProductsOf: async (name: string): Promise<number> => {
    const [row] = await db
      .select({ products: count() })
      .from(clasifica)
      .where(eq(clasifica.nombreCategoria, name));
    return row?.products ?? 0;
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

  // fk_clasifica_categoria is ON DELETE RESTRICT, so the database refuses
  // to delete a category that still has products
  delete: async (name: string): Promise<void> => {
    await db.delete(categoria).where(eq(categoria.nombreCategoria, name));
  },

  deactivate: async (name: string): Promise<CategoryDeactivation | null> => {
    return db.transaction(async (tx) => {
      const codes = tx
        .select({ code: clasifica.codigoInterno })
        .from(clasifica)
        .where(eq(clasifica.nombreCategoria, name));

      // Product updates use the same lock order: products first, category second.
      await tx
        .select({ code: producto.codigoInterno })
        .from(producto)
        .where(inArray(producto.codigoInterno, codes))
        .orderBy(asc(producto.codigoInterno))
        .for("update");
      const [category] = await tx
        .select()
        .from(categoria)
        .where(eq(categoria.nombreCategoria, name))
        .for("update");
      if (!category) return null;

      await tx
        .update(categoria)
        .set({ activo: false })
        .where(eq(categoria.nombreCategoria, name));
      const changed = await tx
        .update(producto)
        .set({ activo: false })
        .where(
          and(
            eq(producto.activo, true),
            inArray(producto.codigoInterno, codes),
          ),
        )
        .returning({ code: producto.codigoInterno });
      return { name, active: false, deactivatedProducts: changed.length };
    });
  },
};

export default CategoryRepository;
