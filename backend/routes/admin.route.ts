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
import { getClient, getClients } from "../controllers/ClientsController.ts";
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
import {
  getSalesByClient,
  getSalesByFamily,
  getSalesByPeriod,
} from "../controllers/ReportsController.ts";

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

// what each client bought between two dates, cancelled orders left out
// GET /reports/sales-by-client?from=YYYY-MM-DD&to=YYYY-MM-DD&top=10&order=desc
//   top: a whole number from 1 to 1000 or "all" (default 10)
//   order: "desc" biggest buyers first (default) or "asc" smallest first; top cuts after sorting
// Returns 200: { from, to, top, order, totalClients, totalOrders, totalAmount, averageTicket,
//   clients: [{ rank, username, name, email, amount, orders, averageTicket, lastPurchase }] }
//   amounts in USD; the totals cover every client with purchases, not only the top
// Errors: 400 VALIDATION_FAILED with INVALID_REPORT_FROM / _TO / _RANGE / _TOP / _ORDER
AdminRouter.get("/reports/sales-by-client", getSalesByClient);

// what each family sold between two dates, cancelled orders left out; a sale counts
// for the family its product had when it was sold
// GET /reports/sales-by-family?from=YYYY-MM-DD&to=YYYY-MM-DD
// Returns 200: { from, to, totalAmount, totalUnits, familiesWithSales, activeFamilies,
//   families: [{ name, amount, units, share }] }; amounts in USD, share in % of the total.
//   Biggest first; active families without sales come with 0, and name null (lines
//   without a recorded family, "Sin categoría") goes last
// Errors: 400 VALIDATION_FAILED with INVALID_REPORT_FROM / _TO / _RANGE
AdminRouter.get("/reports/sales-by-family", getSalesByFamily);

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
// every client, by name
// Returns 200: [{ username, name, email, phoneNumber, category, orders }]
//   category "regular" | "frecuente"; orders counts every order, cancelled ones included
AdminRouter.get("/clients", getClients);
// one client and their orders, newest first
// Returns 200: { client: { username, name, email, phoneNumber, category, orders },
//   orders: AdminOrderView[] } (the same orders GET /orders/view returns)
// Errors: 404 UNKNOWN_CLIENT
AdminRouter.get("/clients/:username", getClient);

export default AdminRouter;
