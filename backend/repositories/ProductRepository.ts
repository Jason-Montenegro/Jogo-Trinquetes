import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  ne,
  or,
  sql,
  sum,
  type SQL,
} from "drizzle-orm";

import { db } from "../db/index.ts";
import {
  producto,
  imagenProducto,
  categoria,
  clasifica,
  pedido,
  detallePedido,
  productoEliminado,
  actualizacionStock,
} from "../db/schema.ts";
import { type ProductRecord } from "../models/Product.ts";
import { type CategoryPercentages } from "../models/Category.ts";
import { toImageIdFromUrl } from "../models/ProductImage.ts";
import { CreateProductData, UpdateProductData } from "../dtos/ProductData.ts";
import ProductQuery from "../dtos/ProductQuery.ts";
import {
  CategoryInactiveError,
  UnknownCategoryError,
} from "../errors/CategoryErrors.ts";
import { UnknownProductError } from "../errors/ProductQueryErrors.ts";
import { AvailableQuantityReadOnlyError } from "../errors/StockErrors.ts";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

// the share lock keeps the category from being deactivated or deleted
// until the product is stored
const requireActiveCategory = async (
  tx: Transaction,
  name: string,
): Promise<void> => {
  const [row] = await tx
    .select()
    .from(categoria)
    .where(eq(categoria.nombreCategoria, name))
    .for("share");
  if (!row) throw new UnknownCategoryError(name);
  if (!row.activo) throw new CategoryInactiveError(name);
};

const COLUMN_BY_ATTRIBUTE = {
  externalCode: "codigoExterno",
  name: "nombre",
  description: "descripcion",
  itemCost: "costoItem",
  // availableQuantity is left out: stock changes only through StockRepository,
  // which keeps a record of every change
  stockThreshold: "umbralStock",
  allowsBackToBack: "permiteContraPedido",
  active: "activo",
} as const;

const NUMERIC_ATTRIBUTES = new Set(["itemCost"]);

// the percentages always come from the category of the product
const percentageColumns = (percentages: CategoryPercentages) => ({
  costoImportacion: String(percentages.importationCost),
  margenGanancia: String(percentages.profitMargin),
});

// same formula as Product.calculatePrice
// a * (1 + b) / 100 * (1 + c)
// where a = item cost, b = importation cost, c = profit margin
const salePriceOrder = sql`${producto.costoItem} * (1 + coalesce(${producto.costoImportacion}, 0) / 100) * (1 + ${producto.margenGanancia} / 100)`;

const SORT_COLUMNS = {
  createdAt: producto.fechaCreacion,
  name: producto.nombre,
  price: salePriceOrder,
  availableQuantity: producto.cantidadDisponible,
};

// products whose category is active; deactivating a category hides them
// from the store without changing their own active column
const inActiveCategory = () =>
  inArray(
    producto.codigoInterno,
    db
      .select({ code: clasifica.codigoInterno })
      .from(clasifica)
      .innerJoin(
        categoria,
        eq(categoria.nombreCategoria, clasifica.nombreCategoria),
      )
      .where(eq(categoria.activo, true)),
  );

// escape % and _ for SQL LIKE queries
const escapeLike = (text: string) => text.replace(/[\\%_]/g, "\\$&");

type ProductRows = typeof producto.$inferSelect;
type ImageRows = typeof imagenProducto.$inferSelect;
type CategoryRows = typeof clasifica.$inferSelect;

const buildProducts = (
  productRows: ProductRows[],
  imageRows: ImageRows[],
  categoryRows: CategoryRows[],
): ProductRecord[] => {
  const productMap = new Map<string, ProductRecord>();
  for (const row of productRows) {
    productMap.set(row.codigoInterno, {
      internalCode: row.codigoInterno,
      externalCode: row.codigoExterno,
      name: row.nombre,
      description: row.descripcion,
      category: null,
      itemCost: Number(row.costoItem),
      importationCost: Number(row.costoImportacion ?? 0),
      profitMargin: Number(row.margenGanancia),
      availableQuantity: row.cantidadDisponible,
      stockThreshold: row.umbralStock,
      allowsBackToBack: row.permiteContraPedido,
      active: row.activo,
      createdAt: row.fechaCreacion,
      images: [],
    });
  }

  for (const row of imageRows) {
    productMap.get(row.codigoInterno)?.images.push({
      id: toImageIdFromUrl(row.url),
      url: row.url,
      altText: row.altText,
      isPrimary: row.esPrincipal,
    });
  }

  // one category per product
  for (const row of categoryRows) {
    const product = productMap.get(row.codigoInterno);
    if (product) product.category = row.nombreCategoria;
  }

  for (const product of productMap.values()) {
    product.images.sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
  }

  return Array.from(productMap.values());
};

// loads images and categories only for the given products
const withRelations = async (
  productRows: ProductRows[],
): Promise<ProductRecord[]> => {
  const codes = productRows.map((row) => row.codigoInterno);
  if (codes.length === 0) return [];

  const [imageRows, categoryRows] = await Promise.all([
    db
      .select()
      .from(imagenProducto)
      .where(inArray(imagenProducto.codigoInterno, codes)),
    db.select().from(clasifica).where(inArray(clasifica.codigoInterno, codes)),
  ]);
  return buildProducts(productRows, imageRows, categoryRows);
};

const ProductRepository = {
  findPage: async (
    query: ProductQuery,
  ): Promise<{ items: ProductRecord[]; total: number }> => {
    // recopile sql conditions for searchig, and then combine them with one sentence
    const conditions: SQL[] = [];

    if (query.status !== "all") {
      conditions.push(eq(producto.activo, query.status === "active"));
    }
    if (query.hideInactiveCategories) conditions.push(inActiveCategory());
    if (query.search) {
      const pattern = `%${escapeLike(query.search)}%`;
      conditions.push(
        query.searchByCode
          ? or(
              ilike(producto.nombre, pattern),
              ilike(producto.codigoInterno, pattern),
              ilike(producto.codigoExterno, pattern),
            )!
          : ilike(producto.nombre, pattern),
      );
    }
    if (query.category) {
      conditions.push(
        inArray(
          producto.codigoInterno,
          db
            .select({ code: clasifica.codigoInterno })
            .from(clasifica)
            .where(eq(clasifica.nombreCategoria, query.category)),
        ),
      );
    }

    const where = and(...conditions);
    const direction = query.order === "asc" ? asc : desc;

    const [[countRow], productRows] = await Promise.all([
      db.select({ total: count() }).from(producto).where(where),
      db
        .select()
        .from(producto)
        .where(where)

        .orderBy(
          direction(SORT_COLUMNS[query.sort]),
          // secondary sort by unique code so rows with equal sort values keep
          // a stable order across pages
          // this is important for pagination, so the same product does not appear in
          // two pages if its sort value is equal to the last product of the previous page
          asc(producto.codigoInterno),
        )
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
    ]);

    return {
      items: await withRelations(productRows),
      total: countRow?.total ?? 0,
    };
  },

  // active products of active categories ordered by units sold, cancelled orders excluded
  // ties (e.g. no orders yet) keep the order in which products were inserted:
  // creation date, then physical row order (ctid), as a plain SELECT shows them
  findPopular: async (limit: number): Promise<ProductRecord[]> => {
    const sold = db
      .select({
        code: detallePedido.codigoInterno,
        units: sum(detallePedido.cantidad).as("units"),
      })
      .from(detallePedido)
      .innerJoin(pedido, eq(pedido.numeroGuia, detallePedido.numeroGuia))
      .where(ne(pedido.estado, "Cancelado"))
      .groupBy(detallePedido.codigoInterno)
      .as("sold");

    const rows = await db
      .select({ product: producto })
      .from(producto)
      .leftJoin(sold, eq(sold.code, producto.codigoInterno))
      .where(and(eq(producto.activo, true), inActiveCategory()))
      .orderBy(
        desc(sql`coalesce(${sold.units}, 0)`),
        asc(producto.fechaCreacion),
        sql`${producto}.ctid`,
      )
      .limit(limit);

    return withRelations(rows.map((row) => row.product));
  },

  findById: async (internalCode: string): Promise<ProductRecord | null> => {
    const productRows = await db
      .select()
      .from(producto)
      .where(eq(producto.codigoInterno, internalCode));
    return (await withRelations(productRows))[0] ?? null;
  },

  create: async (
    productData: CreateProductData,
    percentages: CategoryPercentages,
  ): Promise<string> => {
    // both rows or neither: a product must not exist without its category
    await db.transaction(async (tx) => {
      await requireActiveCategory(tx, productData.category!);
      await tx.insert(producto).values({
        codigoInterno: productData.internalCode!,
        codigoExterno: productData.externalCode!,
        nombre: productData.name!,
        descripcion: productData.description!,
        costoItem: String(productData.itemCost!),
        ...percentageColumns(percentages),
        cantidadDisponible: productData.availableQuantity!,
        umbralStock: productData.stockThreshold!,
        permiteContraPedido: productData.allowsBackToBack!,
      });
      await tx.insert(clasifica).values({
        codigoInterno: productData.internalCode!,
        nombreCategoria: productData.category!,
      });
    });

    return productData.internalCode!;
  },

  // percentages is null unless the category changes
  update: async (
    productData: UpdateProductData,
    percentages: CategoryPercentages | null,
  ): Promise<void> => {
    const code = productData.internalCode!;
    const params: Partial<typeof producto.$inferInsert> = {};
    // parses the actual attributes that are going to be updated
    // the db attribute name is mapped to the new update value
    for (const [attribute, column] of Object.entries(COLUMN_BY_ATTRIBUTE)) {
      const value = productData[attribute as keyof UpdateProductData];
      if (value === undefined || value === null) continue; // null means the field was not sent
      Object.assign(params, {
        [column]: NUMERIC_ATTRIBUTES.has(attribute) ? String(value) : value,
      });
    }

    // the internal code never changes, even if the category does
    await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(producto)
        .where(eq(producto.codigoInterno, code))
        .for("update");
      if (!existing) throw new UnknownProductError(code);
      // the edit form still sends the stock it shows, so the same value is
      // accepted and ignored; a different one needs a stock update
      if (
        productData.availableQuantity !== null &&
        productData.availableQuantity !== existing.cantidadDisponible
      )
        throw new AvailableQuantityReadOnlyError(code);
      // an inactive category cannot receive products; the ones already in it
      // can still be edited and (de)activated, they stay hidden from the store
      if (productData.category !== null) {
        const [current] = await tx
          .select()
          .from(clasifica)
          .where(eq(clasifica.codigoInterno, code));
        if (current?.nombreCategoria !== productData.category)
          await requireActiveCategory(tx, productData.category);
      }
      if (Object.keys(params).length > 0) {
        await tx
          .update(producto)
          .set(params)
          .where(eq(producto.codigoInterno, code));
      }
      if (productData.category !== null) {
        // removes the outdated category and adds the new one
        await tx.delete(clasifica).where(eq(clasifica.codigoInterno, code));
        await tx.insert(clasifica).values({
          codigoInterno: code,
          nombreCategoria: productData.category,
        });
      }
      if (percentages) {
        await tx
          .update(producto)
          .set(percentageColumns(percentages))
          .where(eq(producto.codigoInterno, code));
      }
    });
  },

  deactivate: async (code: string): Promise<void> => {
    await db
      .update(producto)
      .set({ activo: false })
      .where(eq(producto.codigoInterno, code));
  },

  remove: async (
    code: string,
    deletedBy: string,
  ): Promise<"deleted" | "not_found"> => {
    return db.transaction(async (tx) => {
      // The lock also makes a checkout that buys the product wait, so its
      // order lines are moved to the archive below together with the rest.
      const [product] = await tx
        .select()
        .from(producto)
        .where(eq(producto.codigoInterno, code))
        .for("update");
      if (!product) return "not_found";

      const categories = await tx
        .select()
        .from(clasifica)
        .where(eq(clasifica.codigoInterno, code))
        .for("update");
      const images = await tx
        .select()
        .from(imagenProducto)
        .where(eq(imagenProducto.codigoInterno, code))
        .for("update");
      const [archive] = await tx
        .insert(productoEliminado)
        .values({
          ...product,
          categorias: categories.map((category) => category.nombreCategoria),
          imagenes: images.map((image) => ({
            url: image.url,
            altText: image.altText,
            isPrimary: image.esPrincipal,
          })),
          eliminadoPor: deletedBy,
        })
        .returning({ id: productoEliminado.id });
      // the stock history and the order lines move to the archive; deleting
      // the product then empties their codigo_interno through ON DELETE SET NULL.
      // Cart lines are removed by ON DELETE CASCADE.
      await tx
        .update(actualizacionStock)
        .set({ idProductoEliminado: archive!.id })
        .where(eq(actualizacionStock.codigoInterno, code));
      await tx
        .update(detallePedido)
        .set({ idProductoEliminado: archive!.id })
        .where(eq(detallePedido.codigoInterno, code));
      await tx.delete(producto).where(eq(producto.codigoInterno, code));
      return "deleted";
    });
  },
};

export default ProductRepository;
