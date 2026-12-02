import express from "express";
import { Router } from "express";
import requireClient from "../middlewares/requireClient.ts";
import {
  cancelOrder,
  getLocations,
  getOrder,
  listOrders,
  placeOrder,
} from "../controllers/CheckoutController.ts";

/*
Checkout routes. Every route needs a logged-in client session (cookie "session").

GET /api/v1/checkout/locations
Returns 200: [{ name, cantons: [{ name, districts: string[] }] }] (provinces, cantons, districts)

POST /api/v1/checkout/orders
Receives: { canton, district, details } (details = exact address, max 255 chars)
Buys everything in the cart. Units above the stock on hand are sold back to back.
Returns 201: { trackingNumber }. The cart keeps the products that were not bought, if any.
Errors: 409 EMPTY_CART, 409 PRODUCT_UNAVAILABLE, 409 INSUFFICIENT_STOCK,
        400 INVALID_DELIVERY_CANTON / INVALID_DELIVERY_DISTRICT / INVALID_DELIVERY_DETAILS,
        400 UNKNOWN_DELIVERY_DISTRICT

GET /api/v1/checkout/orders
Returns 200: the client's orders, newest first: [{ trackingNumber, status, orderDate, itemCount, total, hasBackorder }]

GET /api/v1/checkout/orders/:trackingNumber
Returns 200: the order (status, delivery, items with backorder flag, total, taxIncluded).
Errors: 404 UNKNOWN_ORDER when the order does not exist or belongs to another client.

POST /api/v1/checkout/orders/:trackingNumber/cancel
Cancels the client's own order while it is "Pendiente" or "En proceso". No body.
Returns 200: the cancelled order, same shape as GET /orders/:trackingNumber.
Errors: 404 UNKNOWN_ORDER when the order does not exist or belongs to another client.
        409 ORDER_NOT_CANCELLABLE when it is already "Enviado", "Entregado" or "Cancelado".
Side effects: the units taken from stock go back to their products (units on backorder
              and lines of deleted products return nothing), and "order.updated" is
              recorded with the client as actor, so it shows in the order log.
*/
const CheckoutRouter: Router = Router();

CheckoutRouter.use(requireClient);
CheckoutRouter.use(express.json());

CheckoutRouter.get("/locations", getLocations);
CheckoutRouter.post("/orders", placeOrder);
CheckoutRouter.get("/orders", listOrders);
CheckoutRouter.get("/orders/:trackingNumber", getOrder);
CheckoutRouter.post("/orders/:trackingNumber/cancel", cancelOrder);

export default CheckoutRouter;
