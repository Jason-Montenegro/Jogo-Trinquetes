import {
  getClientFamilyMatrix,
  getInventoryValue,
  getMarginByFamily,
  getTopProducts,
} from "../controllers/AdditionalReportsController.ts";
import {
  getClientCredit,
  getOrderHistory,
  getOrderLog,
} from "../controllers/OrderLogController.ts";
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
// the order log: every save of an order by an administrator, newest first
// GET /reports/order-log?from&to&trackingNumber&admin&page&pageSize (all optional)
// Returns 200: { items: [{ modificationId, date, trackingNumber, admin: { username, email },
//   kind: "product" | "credit" | "status" | "deliveryDate", change?, product?, before, after }],
//   total, page, pageSize, totalPages }
AdminRouter.get("/reports/order-log", getOrderLog);
// Returns 200: the saves of one order: [{ id, actor, date, changes: { status?, deliveryDate?,
//   items?: [{ code, name, unitPrice, before, after }], adjustment? } }]
AdminRouter.get("/orders/:trackingNumber/history", getOrderHistory);
// Returns 200: { username, name, email, credit, movements: [{ id, date, trackingNumber,
//   reason, amount, balance, registeredBy }] }; credit and amounts are USD, positive in
//   the client's favour. Errors: 404 UNKNOWN_CLIENT
AdminRouter.get("/clients/:username/credit", getClientCredit);

export default AdminRouter;
