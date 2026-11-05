import { type Request, type Response } from "express";
import ProductQuery, { QueryScope } from "../dtos/ProductQuery.ts";
import ProductsService from "../services/ProductsService.ts";
import {
  CreateProductData,
  UpdateProductData,
  ProductIdData,
} from "../dtos/ProductData.ts";
import { type SessionUser } from "../models/SessionToken.ts";
import { handleError } from "../errors/handleError.ts";

const getProducts = async (req: Request, res: Response) => {
  try {
    const query = new ProductQuery(req.query, QueryScope.Admin);
    const page = await ProductsService.getAdminPage(query);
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
    const productData = new CreateProductData(req.body ?? {});
    const product = await ProductsService.createProduct(productData);
    res.status(201).json(product);
  } catch (error) {
    handleError(error, res);
  }
};

const updateProduct = async (req: Request, res: Response) => {
  try {
    const productData = new UpdateProductData(req.params.id, req.body ?? {});
    const product = await ProductsService.updateProduct(productData);
    res.status(200).json(product);
  } catch (error) {
    handleError(error, res);
  }
};

const deactivateProduct = async (req: Request, res: Response) => {
  try {
    await ProductsService.deactivateProduct(req.params.id as string);
    res.status(200).json({
      message: "Product deactivated successfully",
      internalCode: req.params.id as string,
    });
  } catch (error) {
    handleError(error, res);
  }
};

const deleteProduct = async (req: Request, res: Response) => {
  try {
    const data = new ProductIdData(req.params.id);
    const admin = res.locals.user as SessionUser;
    await ProductsService.deleteProduct(data, admin.username);
    res.status(200).json({
      message: "Product deleted successfully",
      internalCode: data.internalCode,
    });
  } catch (error) {
    handleError(error, res);
  }
};

export {
  deleteProduct,
  createProduct,
  deactivateProduct,
  getProductById,
  getProducts,
  updateProduct,
};
