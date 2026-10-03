import { type Request, type Response } from "express";

import ProductsService from "../services/ProductsService.ts";
import ProductData from "../dtos/ProductData.ts";
import ProductQuery from "../dtos/ProductQuery.ts";
import { handleError } from "../errors/handleError.ts";

const getProducts = async (req: Request, res: Response) => {
  try {
    const page = await ProductsService.getAdminPage(
      new ProductQuery(req, "admin"),
    );
    res.status(200).json(page);
  } catch (error) {
    handleError(error, res);
  }
};

const getProductById = async (req: Request, res: Response) => {
  try {
    const product = await ProductsService.getAdminProduct(
      req.params.id as string,
    );
    res.status(200).json(product);
  } catch (error) {
    handleError(error, res);
  }
};

const createProduct = async (req: Request, res: Response) => {
  try {
    const productData = new ProductData(req);
    const product = await ProductsService.createProduct(productData);
    res.status(201).json(product);
  } catch (error) {
    handleError(error, res);
  }
};

const updateProduct = async (req: Request, res: Response) => {
  try {
    const productData = new ProductData(req);
    const product = await ProductsService.updateProduct(productData);
    res.status(200).json(product);
  } catch (error) {
    handleError(error, res);
  }
};

const deactivateProduct = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    await ProductsService.deactivateProduct(id);
    res
      .status(200)
      .json({ message: "Product deactivated successfully", internalCode: id });
  } catch (error) {
    handleError(error, res);
  }
};

export {
  createProduct,
  deactivateProduct,
  getProductById,
  getProducts,
  updateProduct,
};
