import { type Request, type Response } from "express";
import ProductsService from "../services/ProductsService.ts";
import CategoriesService from "../services/CategoriesService.ts";
import ProductQuery, { QueryScope } from "../dtos/ProductQuery.ts";
import { handleError } from "../errors/handleError.ts";
import { InvalidPopularProductLimitError } from "../errors/ProductQueryErrors.ts";

// public operations: only active products, without internal costs

const getCatalog = async (req: Request, res: Response) => {
  try {
    const query = new ProductQuery(req.query, QueryScope.Public);
    const page = await ProductsService.getCatalogPage(query);
    res.status(200).json(page);
  } catch (error) {
    handleError(error, res);
  }
};

const getCatalogProduct = async (req: Request, res: Response) => {
  try {
    const product = await ProductsService.getCatalogProduct(
      req.params.id as string,
    );
    res.status(200).json(product);
  } catch (error) {
    handleError(error, res);
  }
};

const DEFAULT_POPULAR_LIMIT = 4;
const MAX_POPULAR_LIMIT = 12;

const getPopularProducts = async (req: Request, res: Response) => {
  try {
    const limit =
      req.query.limit === undefined
        ? DEFAULT_POPULAR_LIMIT
        : Number(req.query.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_POPULAR_LIMIT)
      throw new InvalidPopularProductLimitError(limit);
    const products = await ProductsService.getPopularProducts(limit);
    res.status(200).json(products);
  } catch (error) {
    handleError(error, res);
  }
};

const getCategories = async (_req: Request, res: Response) => {
  try {
    const categories = await CategoriesService.getPublicCategories();
    res.status(200).json(categories);
  } catch (error) {
    handleError(error, res);
  }
};

export { getCatalog, getCatalogProduct, getCategories, getPopularProducts };
