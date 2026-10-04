import { type Request, type Response } from "express";
import ProductsService from "../services/ProductsService.ts";
import ProductQuery from "../dtos/ProductQuery.ts";
import { handleError } from "../errors/handleError.ts";

// public operations: only active products, without internal costs

const getCatalog = async (req: Request, res: Response) => {
  try {
    const page = await ProductsService.getCatalogPage(
      new ProductQuery(req, "public"),
    );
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

const getCategories = async (_req: Request, res: Response) => {
  try {
    const categories = await ProductsService.getCategories();
    res.status(200).json(categories);
  } catch (error) {
    handleError(error, res);
  }
};

export { getCatalog, getCatalogProduct, getCategories };
