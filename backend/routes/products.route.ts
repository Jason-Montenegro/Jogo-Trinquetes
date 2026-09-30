import express from "express";
import { Router } from "express";

import {
  createProduct,
  updateProduct,
  deleteProduct,
  getProducts,
  getProductById,
  getCategories,
} from "../controllers/ProductsController.js";

const ProductsRouter: Router = Router();

ProductsRouter.use(express.json());

ProductsRouter.get("/", getProducts);
ProductsRouter.get("/:id", getProductById);
ProductsRouter.post("/", createProduct);
ProductsRouter.put("/:id", updateProduct);
ProductsRouter.delete("/:id", deleteProduct);
ProductsRouter.get("/categories", getCategories);

export default ProductsRouter;
