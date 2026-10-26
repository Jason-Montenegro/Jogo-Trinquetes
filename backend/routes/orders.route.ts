import express from "express";
import { Router } from "express";
import requireAdmin from "../middlewares/requireAdmin.ts";
import {
  getClientOrders,
  getOrderByTrackingNumber,
  getProductOrders,
} from "../controllers/OrdersController.ts";

const OrderRouter: Router = Router();

OrderRouter.use(requireAdmin);
OrderRouter.use(express.json());

OrderRouter.get("/all/client/:clientUsername", getClientOrders);

OrderRouter.get("/all/:productInternalCode", getProductOrders);

OrderRouter.get("/:trackingNumber", getOrderByTrackingNumber);

export default OrderRouter;
