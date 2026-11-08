import { db } from "../db/index.ts";
import { like, sql, type AnyColumn } from "drizzle-orm";
import { producto, productoEliminado, categoria } from "../db/schema.ts";

const ProductCodeRepository = {
  // Highest number already used by codes with this category (for example
  // "VJS-005" -> 5), or 0 when there are none. Deleted products count too:
  // their orders and stock history keep the code, so it is never handed out again.
  findLastNumber: async (abbreviation: string): Promise<number> => {
    const lastIn = (code: AnyColumn) =>
      sql<
        number | null
      >`max(cast(substring(${code} from '[0-9]+$') as integer))`;
    const [[live], [deleted]] = await Promise.all([
      db
        .select({ last: lastIn(producto.codigoInterno) })
        .from(producto)
        .where(like(producto.codigoInterno, `${abbreviation}-%`)),
      db
        .select({ last: lastIn(productoEliminado.codigoInterno) })
        .from(productoEliminado)
        .where(like(productoEliminado.codigoInterno, `${abbreviation}-%`)),
    ]);
    return Math.max(live?.last ?? 0, deleted?.last ?? 0);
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
