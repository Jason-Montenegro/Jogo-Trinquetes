import {
  getClientFamilyMatrix,
  getInventoryValue,
  getMarginByFamily,
  getTopProducts,
  getOrderHistory,
} from "../controllers/AdditionalReportsController.ts";
import express from "express";
import { Router } from "express";

import requireAdmin from "../middlewares/requireAdmin.ts";
import uploadProductImage from "../middlewares/uploadProductImage.ts";
import {
  createProduct,
  deactivateProduct,
  deleteProduct,
  getProductById,
  getProducts,
  updateProduct,
} from "../controllers/ProductsController.ts";
import { addImage, deleteImage } from "../controllers/ImagesController.ts";
import {
  getStockHistory,
  recordStockUpdate,
} from "../controllers/StockController.ts";
import {
  activateCategory,
  createCategory,
  deactivateCategory,
  deleteCategory,
  getCategories,
  getCategoryByName,
  updateCategory,
} from "../controllers/CategoriesController.ts";
import { getSalesByPeriod } from "../controllers/ReportsController.ts";

const AdminRouter: Router = Router();

AdminRouter.use(requireAdmin);
AdminRouter.use(express.json());

AdminRouter.get("/products", getProducts);

AdminRouter.get("/products/:id", getProductById);

AdminRouter.post("/products", createProduct);

AdminRouter.put("/products/:id", updateProduct);

AdminRouter.delete("/products/:id", deactivateProduct);

AdminRouter.delete("/products/:id/permanent", deleteProduct);

AdminRouter.get("/products/:id/stock", getStockHistory);

AdminRouter.post("/products/:id/stock", recordStockUpdate);

AdminRouter.post("/products/:id/images", uploadProductImage, addImage);

AdminRouter.delete("/products/:id/images/:imageId", deleteImage);

AdminRouter.get("/categories", getCategories);

AdminRouter.get("/categories/:name", getCategoryByName);

AdminRouter.post("/categories", createCategory);

AdminRouter.put("/categories/:name", updateCategory);

AdminRouter.patch("/categories/:name/deactivate", deactivateCategory);

AdminRouter.patch("/categories/:name/activate", activateCategory);

AdminRouter.delete("/categories/:name", deleteCategory);

AdminRouter.get("/reports/sales-by-period", getSalesByPeriod);

AdminRouter.get("/reports/client-family", getClientFamilyMatrix);
AdminRouter.get("/reports/inventory-value", getInventoryValue);
AdminRouter.get("/reports/margin", getMarginByFamily);
// top 10 by units and amount between from and to, and active products without
// sales in the last `days` days (default 30, 1 to 3650)
AdminRouter.get("/reports/top-products", getTopProducts);
AdminRouter.get("/orders/:trackingNumber/history", getOrderHistory);

export default AdminRouter;
