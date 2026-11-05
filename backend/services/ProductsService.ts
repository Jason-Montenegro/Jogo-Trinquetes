import ProductRepository from "../repositories/ProductRepository.ts";
import CategoryRepository, {
  type Category,
} from "../repositories/CategoryRepository.ts";
import {
  toAdminProductView,
  toPublicProductView,
  type AdminProductView,
  type Page,
  type ProductRecord,
  type PublicProductView,
} from "../models/Product.ts";
import {
  CreateProductData,
  UpdateProductData,
  ProductIdData,
} from "../dtos/ProductData.ts";
import ProductQuery from "../dtos/ProductQuery.ts";
import {
  UnknownProductError,
  ProductAlreadyExistsError,
  ProductHasOrdersError,
} from "../errors/ProductQueryErrors.ts";

const toPage = <T>(
  items: T[],
  total: number,
  query: ProductQuery,
): Page<T> => ({
  items,
  total,
  page: query.page,
  pageSize: query.pageSize,
  totalPages: Math.ceil(total / query.pageSize),
});

const findExisting = async (internalCode: string): Promise<ProductRecord> => {
  const product = await ProductRepository.findById(internalCode);
  if (!product) throw new UnknownProductError(internalCode);
  return product;
};

const ProductsService = {
  getAdminPage: async (
    query: ProductQuery,
  ): Promise<Page<AdminProductView>> => {
    query.assertValid();
    const { items, total } = await ProductRepository.findPage(query);
    return toPage(items.map(toAdminProductView), total, query);
  },

  getCatalogPage: async (
    query: ProductQuery,
  ): Promise<Page<PublicProductView>> => {
    query.assertValid();
    const { items, total } = await ProductRepository.findPage(query);
    return toPage(items.map(toPublicProductView), total, query);
  },

  // most bought products first, for the landing page
  getPopularProducts: async (limit: number): Promise<PublicProductView[]> => {
    const products = await ProductRepository.findPopular(limit);
    return products.map(toPublicProductView);
  },

  getAdminProduct: async (internalCode: string): Promise<AdminProductView> => {
    return toAdminProductView(await findExisting(internalCode));
  },

  // inactive products do not exist for the public catalog
  // admin users set the product status
  getCatalogProduct: async (
    internalCode: string,
  ): Promise<PublicProductView> => {
    const product = await findExisting(internalCode);
    if (!product.active) throw new UnknownProductError(internalCode);
    return toPublicProductView(product);
  },

  createProduct: async (
    productData: CreateProductData,
  ): Promise<AdminProductView> => {
    productData.assertValid();
    if (await ProductRepository.findById(productData.internalCode))
      throw new ProductAlreadyExistsError(productData.internalCode);
    const internalCode = await ProductRepository.create(productData);
    return toAdminProductView(await findExisting(internalCode));
  },

  updateProduct: async (
    productData: UpdateProductData,
  ): Promise<AdminProductView> => {
    productData.assertValid();
    await findExisting(productData.internalCode!); // throws if the product does not exist
    await ProductRepository.update(productData);
    return toAdminProductView(await findExisting(productData.internalCode!));
  },

  // Logical deletion keeps the product available to existing orders.
  deactivateProduct: async (internalCode: string): Promise<void> => {
    await findExisting(internalCode); // throws if the product does not exist
    await ProductRepository.deactivate(internalCode);
  },

  getCategories: async (): Promise<Category[]> => {
    return CategoryRepository.findAll(true);
  },

  deleteProduct: async (
    data: ProductIdData,
    deletedBy: string,
  ): Promise<void> => {
    data.assertValid();
    const result = await ProductRepository.remove(data.internalCode, deletedBy);
    if (result === "not_found")
      throw new UnknownProductError(data.internalCode);
    if (result === "has_orders")
      throw new ProductHasOrdersError(data.internalCode);
  },
};

export default ProductsService;
