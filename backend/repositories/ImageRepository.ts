import { and, asc, count, eq } from "drizzle-orm";

import { db } from "../db/index.ts";
import { imagenProducto } from "../db/schema.ts";
import { type Image } from "../models/Product.ts";
import { imageIdFromUrl } from "../models/ProductImage.ts";

const toImage = (row: typeof imagenProducto.$inferSelect): Image => ({
  id: imageIdFromUrl(row.url),
  url: row.url,
  altText: row.altText,
  isPrimary: row.esPrincipal,
});

const ImageRepository = {
  findOne: async (code: string, url: string): Promise<Image | null> => {
    const [row] = await db
      .select()
      .from(imagenProducto)
      .where(
        and(
          eq(imagenProducto.codigoInterno, code),
          eq(imagenProducto.url, url),
        ),
      );
    return row ? toImage(row) : null;
  },

  // the first image of a product is always the primary one
  add: async (
    code: string,
    image: { url: string; altText: string },
    isPrimary: boolean,
  ): Promise<Image> => {
    return await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ total: count() })
        .from(imagenProducto)
        .where(eq(imagenProducto.codigoInterno, code));
      const primary = isPrimary || (existing?.total ?? 0) === 0;

      if (primary) {
        await tx
          .update(imagenProducto)
          .set({ esPrincipal: false })
          .where(eq(imagenProducto.codigoInterno, code));
      }
      const [row] = await tx
        .insert(imagenProducto)
        .values({
          codigoInterno: code,
          url: image.url,
          altText: image.altText,
          esPrincipal: primary,
        })
        .returning();
      return toImage(row!);
    });
  },

  // when the primary image is removed, another one takes its place
  remove: async (code: string, url: string): Promise<void> => {
    await db.transaction(async (tx) => {
      const [removed] = await tx
        .delete(imagenProducto)
        .where(
          and(
            eq(imagenProducto.codigoInterno, code),
            eq(imagenProducto.url, url),
          ),
        )
        .returning();
      if (!removed?.esPrincipal) return;

      const [next] = await tx
        .select()
        .from(imagenProducto)
        .where(eq(imagenProducto.codigoInterno, code))
        .orderBy(asc(imagenProducto.url))
        .limit(1);
      if (next) {
        await tx
          .update(imagenProducto)
          .set({ esPrincipal: true })
          .where(
            and(
              eq(imagenProducto.codigoInterno, code),
              eq(imagenProducto.url, next.url),
            ),
          );
      }
    });
  },
};

export default ImageRepository;
