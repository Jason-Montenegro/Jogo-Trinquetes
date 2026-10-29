import { Router } from "express";

import {
  getCatalog,
  getCatalogProduct,
  getCategories,
  getPopularProducts,
} from "../controllers/CatalogController.ts";

/*
Public catalog. No session needed.

Every error response has the shape:
{ error: { code, message, errors?: [{ code, message }] } }
- code is a stable identifier (e.g. "INVALID_CREDENTIALS"), the frontend maps it to a Spanish message
- message is English and meant for logs, never shown to the user
- errors only comes with code VALIDATION_FAILED (400) and lists every invalid field, one entry each
Errors on every route: 500 INTERNAL_ERROR for unexpected failures.
*/
const ProductsRouter: Router = Router();

/*
GET /api/v1/products

Paginated list of active products for the store.

Receives (query, all optional):
{
  page: number, // positive integer (default: 1)
  pageSize: number, // positive integer, max 100 (default: 12)
  search: string, // matches product name, case-insensitive (max: 150 chars)
  category: string, // exact category name from /categories, e.g. "Legos"
  sort: string, // createdAt | name | price (default: createdAt)
  order: string, // asc | desc (default: desc for createdAt, asc otherwise)
}
- only active products of active categories are listed, a status value is ignored here

Returns 200:
{ items: PublicProductView[], total, page, pageSize, totalPages }
- page past the end gives items: [] (not an error)

Errors: 400 VALIDATION_FAILED, errors has one entry per bad value:
            INVALID_QUERY_PAGE, INVALID_QUERY_PAGE_SIZE, INVALID_QUERY_SEARCH, INVALID_QUERY_CATEGORY,
            INVALID_QUERY_SORT, INVALID_QUERY_ORDER
*/
ProductsRouter.get("/", getCatalog);

/*
GET /api/v1/products/categories

Lists the active categories, for the store filters and navigation.
Sorted by name, with "Sin categoría" last. Inactive categories are left out,
their products are hidden from the store.
The abbreviation is the prefix of generated internal codes (e.g. "LEG" -> "LEG-012").

Receives: nothing
Returns 200: { name: string, abbreviation: string }[], e.g.
[
  { "name": "Legos", "abbreviation": "LEG" },
  { "name": "Video Juegos", "abbreviation": "VJS" }
]
*/
ProductsRouter.get("/categories", getCategories);

/*
GET /api/v1/products/popular

Most bought active products of active categories, for the landing page. Units are summed over
every order except cancelled ones. Products with the same units sold
(e.g. none sold yet) keep the order in which they were inserted.

Receives (query, optional):
{
  limit: number, // integer 1 to 12 (default: 4)
}

Returns 200: PublicProductView[], most popular first
Errors: 400 INVALID_POPULAR_PRODUCT_LIMIT for a limit that is not an integer from 1 to 12 (no errors list)
*/
ProductsRouter.get("/popular", getPopularProducts);

/*
GET /api/v1/products/:id

Single active product, looked up by internalCode (e.g. "VJS-001").

Receives: id in the URL path (internalCode)
Returns 200: PublicProductView (price already includes IVA in pricing.price)
Errors: 404 UNKNOWN_PRODUCT for unknown or inactive products, and for products of an inactive category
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
