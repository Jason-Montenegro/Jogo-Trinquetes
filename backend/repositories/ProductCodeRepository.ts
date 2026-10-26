import { db } from "../db/index.ts";
import { like, sql } from "drizzle-orm";
import { producto, categoria } from "../db/schema.ts";

const ProductCodeRepository = {
  // Highest number already used by codes with this category (for example
  // "VJS-005" -> 5), or 0 when there are none.
  findLastNumber: async (abbreviation: string): Promise<number> => {
    const [row] = await db
      .select({
        last: sql<
          number | null
        >`max(cast(substring(${producto.codigoInterno} from '[0-9]+$') as integer))`,
      })
      .from(producto)
      .where(like(producto.codigoInterno, `${abbreviation}-%`));
    return row?.last ?? 0;
  },

  findAbbreviation: async (category: string): Promise<string | null> => {
    const [row] = await db
      .select({ abreviatura: categoria.abreviatura })
      .from(categoria)
      .where(like(categoria.nombreCategoria, category));
    if (!row) return null;
    return row.abreviatura;
  },
};

export default ProductCodeRepository;
