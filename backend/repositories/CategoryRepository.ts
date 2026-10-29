import { eq } from "drizzle-orm";
import { db } from "../db/index.ts";
import { categoria } from "../db/schema.ts";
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
};

export default CategoryRepository;
