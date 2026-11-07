import express from "express";
import { Router } from "express";
import requireClient from "../middlewares/requireClient.ts";
import {
  addItem,
  getCart,
  removeItem,
  updateItem,
} from "../controllers/CartController.ts";

/*
Cart routes. Every route needs a logged-in client session (cookie "session").
Every response that changes the cart returns the whole cart (see GET /).

Errors: 401 NOT_AUTHENTICATED without a session, 403 NOT_CLIENT for admins,
        400 MALFORMED_JSON / VALIDATION_FAILED, 404 UNKNOWN_PRODUCT / CART_ITEM_NOT_FOUND,
        409 PRODUCT_UNAVAILABLE (inactive product or no stock) / INSUFFICIENT_STOCK.
*/
const CartRouter: Router = Router();

CartRouter.use(requireClient);
CartRouter.use(express.json());

/*
GET /api/v1/cart
Returns 200: { items: CartItem[], itemCount, total, taxIncluded, hasUnavailableItems }
  CartItem: { internalCode, name, image, unitPrice, unitTax, quantity, subtotal, maxQuantity (null = no limit), backorderQuantity, available }
  total and taxIncluded only count available items. Money is in USD, like the product prices.
*/
CartRouter.get("/", getCart);

/*
POST /api/v1/cart/items
Receives: { internalCode: string, quantity?: positive integer (default 1) }
Adds units to the product already in the cart. Returns 200 with the cart.
*/
CartRouter.post("/items", addItem);

/*
PATCH /api/v1/cart/items/:internalCode
Receives: { quantity: positive integer }. Sets the units of a product already in the cart.
Returns 200 with the cart.
*/
CartRouter.patch("/items/:internalCode", updateItem);

/*
DELETE /api/v1/cart/items/:internalCode
Removes the product from the cart. Returns 200 with the cart.
*/
CartRouter.delete("/items/:internalCode", removeItem);

export default CartRouter;
