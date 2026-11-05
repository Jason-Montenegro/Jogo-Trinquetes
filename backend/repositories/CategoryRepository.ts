import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "../db/index.ts";
import { categoria, clasifica, producto } from "../db/schema.ts";

export type Category = {
  name: string;
  abbreviation: string;
};

export type CategoryDeactivation = {
  name: string;
  active: false;
  deactivatedProducts: number;
};

const CategoryRepository = {
  findAll: async (activeOnly = false): Promise<Category[]> => {
    const categoryRows = await db
      .select()
      .from(categoria)
      .where(activeOnly ? eq(categoria.activo, true) : undefined);
    return categoryRows.map((category) => ({
      name: category.nombreCategoria,
      abbreviation: category.abreviatura,
    })) as Category[];
  },

  findByName: async (name: string): Promise<Category | null> => {
    const [categoryRow] = await db
      .select()
      .from(categoria)
      .where(eq(categoria.nombreCategoria, name));
    return categoryRow
      ? ({
          name: categoryRow.nombreCategoria,
          abbreviation: categoryRow.abreviatura,
        } as Category)
      : null;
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
