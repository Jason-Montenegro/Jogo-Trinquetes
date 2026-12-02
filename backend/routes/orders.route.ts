import express from "express";
import { Router } from "express";
import requireAdmin from "../middlewares/requireAdmin.ts";
import {
  updateAdminOrder,
  getAdminOrder,
  getAdminOrders,
  getClientOrders,
  getOrderByTrackingNumber,
  getProductOrders,
  getOrders,
} from "../controllers/OrdersController.ts";

const OrderRouter: Router = Router();

OrderRouter.use(requireAdmin);
OrderRouter.use(express.json());

/*
GET /api/v1/orders

Admin-only list, newest orders first, tracking number as a stable tie-breaker.
Query: page (positive integer, default 1), pageSize (1-100, default 12).
Returns 200: { items: Order[], total, page, pageSize, totalPages }.
Empty or out-of-range pages return items: [].
Errors: 400 VALIDATION_FAILED with INVALID_QUERY_PAGE / INVALID_QUERY_PAGE_SIZE.
The existing client, product and tracking-number routes keep their responses.
*/
OrderRouter.get("/", getOrders);

OrderRouter.get("/all/client/:clientUsername", getClientOrders);

OrderRouter.get("/all/:productInternalCode", getProductOrders);

// admin screens: customer, delivery and product names (must stay before "/:trackingNumber")
OrderRouter.get("/view", getAdminOrders);

OrderRouter.get("/view/:trackingNumber", getAdminOrder);

// PATCH body: { status, deliveryDate } (deliveryDate "YYYY-MM-DD" or null)
// Cancelling a "Pendiente" or "En proceso" order returns the units it took from
// stock to their products; a shipped order keeps its stock.
OrderRouter.patch("/view/:trackingNumber", updateAdminOrder);

OrderRouter.get("/:trackingNumber", getOrderByTrackingNumber);

export default OrderRouter;
