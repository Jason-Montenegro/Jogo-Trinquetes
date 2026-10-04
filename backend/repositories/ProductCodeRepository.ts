import { db } from "../db/index.ts";
import { like, sql } from "drizzle-orm";
import { producto } from "../db/schema.ts";

const ProductCodeRepository = {
  // Highest number already used by codes with this prefix (for example
  // "VJS-005" -> 5), or 0 when there are none.
  findLastNumber: async (prefix: string): Promise<number> => {
    const [row] = await db
      .select({
        last: sql<
          number | null
        >`max(cast(substring(${producto.codigoInterno} from '[0-9]+$') as integer))`,
      })
      .from(producto)
      .where(like(producto.codigoInterno, `${prefix}-%`));
    return row?.last ?? 0;
  },
};

export default ProductCodeRepository;
