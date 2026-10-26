import { eq } from "drizzle-orm";
import { db } from "../db/index.ts";
import { categoria } from "../db/schema.ts";

export type Category = {
  name: string;
  abbreviation: string;
};

const CategoryRepository = {
  findAll: async (): Promise<Category[]> => {
    const categoryRows = await db.select().from(categoria);
    return categoryRows.map((category) => ({
      name: category.nombreCategoria,
      abbreviation: category.abreviatura,
    })) as Category[];
  },

  findByName: async (name: string): Promise<Category | null> => {
    const categoryRow = await db
      .select()
      .from(categoria)
      .where(eq(categoria.nombreCategoria, name));
    return categoryRow
      ? ({
          name: categoryRow[0]?.nombreCategoria,
          abbreviation: categoryRow[0]?.abreviatura,
        } as Category)
      : null;
  },
};

export default CategoryRepository;
