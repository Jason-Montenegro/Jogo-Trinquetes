import { eq } from "drizzle-orm";

import { db } from "../db/index.ts";
import { categoria } from "../db/schema.ts";
import { type Category } from "../models/Product.ts";

const CategoryRepository = {
  findAll: async (): Promise<Category[]> => {
    const categoryRows = await db.select().from(categoria);
    return categoryRows.map(
      (category) => category.nombreCategoria,
    ) as Category[];
  },

  findByName: async (id: string): Promise<Category | null> => {
    const categoryRow = await db
      .select()
      .from(categoria)
      .where(eq(categoria.nombreCategoria, id));
    if (!categoryRow) return null;
    return categoryRow[0]?.nombreCategoria as Category;
  },
};

export default CategoryRepository;
