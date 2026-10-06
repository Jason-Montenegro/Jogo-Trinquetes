import { Router } from "express";

import {
  getCatalog,
  getCatalogProduct,
  getCategories,
  getPopularProducts,
} from "../controllers/CatalogController.ts";

// public catalog
const ProductsRouter: Router = Router();

/*
GET /api/v1/products

Paginated list of active products for the store.

Receives (query, all optional):
{
  page: number, // positive integer (default: 1)
  pageSize: number, // positive integer, max 100 (default: 12)
  search: string, // matches product name, case-insensitive (max: 150 chars)
  category: string, // exact category name, e.g. "Legos"
  sort: string, // createdAt | name | price (default: createdAt)
  order: string, // asc | desc (default: desc for createdAt, asc otherwise)
}

Returns 200:
{ items: PublicProductView[], total, page, pageSize, totalPages }
- page past the end gives items: [] (not an error)

Errors: 400 INVALID_DATA (with "fields") for bad query values
*/
ProductsRouter.get("/", getCatalog);

/*
GET /api/v1/products/categories

Lists the category names, for filter menus.

Receives: nothing
Returns 200: string[], e.g. ["Video Juegos", "Legos", "Trading Cards"]
*/
ProductsRouter.get("/categories", getCategories);

/*
GET /api/v1/products/popular

Most bought active products, for the landing page. Units are summed over
every order except cancelled ones. Products with the same units sold
(e.g. none sold yet) keep the order in which they were inserted.

Receives (query, optional):
{
  limit: number, // integer 1 to 12 (default: 4)
}

Returns 200: PublicProductView[], most popular first
Errors: 400 INVALID_DATA (with "fields") for a bad limit
*/
ProductsRouter.get("/popular", getPopularProducts);

/*
GET /api/v1/products/:id

Single active product, looked up by internalCode (e.g. "VJS-001").

Receives: id in the URL path (internalCode)
Returns 200: PublicProductView (price already includes IVA in pricing.price)
Errors: 404 NOT_FOUND for unknown or inactive products
*/
ProductsRouter.get("/:id", getCatalogProduct);

/*
PublicProductView example looks like this:
{
  "internalCode": "LEG-004",
  "name": "Millennium Falcon",
  "description": "....",
  "category": "Legos",
  "availableQuantity": 3,
  "allowsBackToBack": false,
  "images": [ Image[] ],
  "primaryImage": {
    "id": "…jpg",
    "url": "/uploads/products/….jpg",
    "altText": "Millennium Falcon",
    "isPrimary": true
  },
  "pricing": {
    "currency": "USD",
    "priceWithoutTax": 180.5,
    "taxRate": 13,
    "taxAmount": 23.47,
    "price": 203.97
  }
}
*/

export default ProductsRouter;
