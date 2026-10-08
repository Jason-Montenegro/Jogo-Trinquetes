import ProductRepository from "../repositories/ProductRepository.ts";
import CategoryRepository from "../repositories/CategoryRepository.ts";
import Product, {
  type AdminProductView,
  type Category,
  type Page,
  type ProductRecord,
  type PublicProductView,
} from "../models/Product.ts";
import ProductData from "../dtos/ProductData.ts";
import ProductQuery from "../dtos/ProductQuery.ts";
import {
  ProductAlreadyExistsError,
  UnknownProductError,
} from "../errors/ProductErrors.ts";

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

const findExisting = async (code: string): Promise<ProductRecord> => {
  const product = await ProductRepository.findById(code);
  if (!product) throw new UnknownProductError(code);
  return product;
};

const ProductsService = {
  getAdminPage: async (
    query: ProductQuery,
  ): Promise<Page<AdminProductView>> => {
    const { items, total } = await ProductRepository.findPage(query);
    return toPage(items.map(Product.toAdminView), total, query);
  },

  getCatalogPage: async (
    query: ProductQuery,
  ): Promise<Page<PublicProductView>> => {
    const { items, total } = await ProductRepository.findPage(query);
    return toPage(items.map(Product.toPublicView), total, query);
  },

  // most bought products first, for the landing page
  getPopularProducts: async (limit: number): Promise<PublicProductView[]> => {
    const products = await ProductRepository.findPopular(limit);
    return products.map(Product.toPublicView);
  },

  getAdminProduct: async (code: string): Promise<AdminProductView> => {
    return Product.toAdminView(await findExisting(code));
  },

  // inactive products do not exist for the public catalog
  // admin users set the product status
  getCatalogProduct: async (code: string): Promise<PublicProductView> => {
    const product = await findExisting(code);
    if (!product.active) throw new UnknownProductError(code);
    return Product.toPublicView(product);
  },

  createProduct: async (
    productData: ProductData,
  ): Promise<AdminProductView> => {
    Product.validateData(productData);
    if (
      productData.internalCode &&
      (await ProductRepository.findById(productData.internalCode))
    )
      throw new ProductAlreadyExistsError(productData.internalCode);
    const internalCode = await ProductRepository.create(productData);
    return Product.toAdminView(await findExisting(internalCode));
  },

  updateProduct: async (
    productData: ProductData,
  ): Promise<AdminProductView> => {
    Product.validateUpdate(productData);
    await findExisting(productData.internalCode!);
    await ProductRepository.update(productData);
    return Product.toAdminView(await findExisting(productData.internalCode!));
  },

  // products are never deleted, so future orders keep their history
  // orders are not yet implemented for sprint 0, but will in the next sprint
  deactivateProduct: async (code: string): Promise<void> => {
    await findExisting(code);
    await ProductRepository.deactivate(code);
  },

  getCategories: async (): Promise<Category[]> => {
    return await CategoryRepository.findAll();
  },
};

export default ProductsService;
