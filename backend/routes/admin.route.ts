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

/*
Everything under /api/v1/admin needs an admin session.

Returns 401 NOT_AUTHENTICATED with no valid session, 403 NOT_ADMIN for a non-admin session.

Every error response has the shape:
{ error: { code, message, errors?: [{ code, message }] } }
- code is a stable identifier (e.g. "INVALID_CREDENTIALS"), the frontend maps it to a Spanish message
- message is English and meant for logs, never shown to the user
- errors only comes with code VALIDATION_FAILED (400) and lists every invalid field, one entry each
Errors on every route: 400 MALFORMED_JSON for an unparseable JSON body, 500 INTERNAL_ERROR for unexpected failures.
*/
const AdminRouter: Router = Router();

// the session is checked before anything else,
// so unauthenticated uploads never reach the disk
AdminRouter.use(requireAdmin);
AdminRouter.use(express.json());

/*
GET /api/v1/admin/products

Paginated product list for the admin. Same pagination as the public list, plus:

Receives (query, all optional):
{
  page: number, // positive integer (default: 1)
  pageSize: number, // positive integer, max 100 (default: 12)
  search: string, // matches name, internalCode or externalCode, case-insensitive (max: 150 chars)
  category: string, // exact category name from GET /api/v1/products/categories, e.g. "Legos"
  status: string, // active | inactive | all (default: active)
  sort: string, // createdAt | name | price | availableQuantity (default: createdAt)
  order: string, // asc | desc (default: desc for createdAt, asc otherwise)
}

Returns 200: { items: AdminProductView[], total, page, pageSize, totalPages }
Errors: 400 VALIDATION_FAILED, errors has one entry per bad value:
            INVALID_QUERY_PAGE, INVALID_QUERY_PAGE_SIZE, INVALID_QUERY_SEARCH, INVALID_QUERY_CATEGORY,
            INVALID_QUERY_STATUS, INVALID_QUERY_SORT, INVALID_QUERY_ORDER
Side effects: none (read only).
*/
AdminRouter.get("/products", getProducts);

/*
GET /api/v1/admin/products/:id

Single product by internalCode. Inactive products are returned too.

Receives: id in the URL path (internalCode).
Returns 200: AdminProductView (includes costs, margin, stock threshold, externalCode, active, createdAt).
Errors: 404 UNKNOWN_PRODUCT if the code does not exist.
Side effects: none (read only).
*/
AdminRouter.get("/products/:id", getProductById);

/*
POST /api/v1/admin/products

Creates a product and its category assignment in one transaction. New products are always active.
The importation and profit percentages are not sent: the product takes the ones of its category.

Receives (JSON body):
{
  category: string, // required, a category name from GET /api/v1/products/categories
                    // (categories are loaded from the db when the server starts)
  name: string, // required, max 150 chars, no control characters
  description: string, // required, non-empty
  itemCost: number, // required, 0 to 9,999,999,999.99 (USD)
  availableQuantity: integer, // required, 0 to 2,147,483,647
  stockThreshold: integer, // required, 0 to 2,147,483,647
  allowsBackToBack: boolean, // required
  externalCode: string, // optional, 1-50 chars: letters, digits, '-', '_'
  internalCode: string, // optional, 1-50 chars: letters, digits, '-', '_'
                        // generated from the category abbreviation if omitted, e.g. "LEG-012"
}

Returns 201: AdminProductView
Errors: 400 VALIDATION_FAILED, errors has one entry per invalid field:
            INVALID_PRODUCT_CATEGORY, INVALID_PRODUCT_NAME, INVALID_PRODUCT_DESCRIPTION, INVALID_PRODUCT_ITEM_COST,
            INVALID_PRODUCT_AVAILABLE_QUANTITY, INVALID_PRODUCT_STOCK_THRESHOLD, INVALID_PRODUCT_ALLOWS_BACK_TO_BACK,
            INVALID_PRODUCT_EXTERNAL_CODE, INVALID_PRODUCT_INTERNAL_CODE
        404 UNKNOWN_CATEGORY if the category was deleted meanwhile.
        409 PRODUCT_ALREADY_EXISTS if internalCode already exists, CATEGORY_INACTIVE for an inactive category.
Side effects: inserts a product row and its category assignment, with the percentages of the category.
*/
AdminRouter.post("/products", createProduct);

/*
PUT /api/v1/admin/products/:id

Partial update. Send only the fields you want to change.

Receives (JSON body): any field from the create body, plus active (boolean). Same rules as create.
- at least one field is required, an empty body is 400 with NO_FIELDS_TO_UPDATE in errors
- null is not allowed to clear a value, it returns 400 with that field's code in errors
- internalCode cannot change, the :id in the URL is the code
- availableQuantity cannot change here: stock changes through POST /api/v1/admin/products/:id/stock,
  which records who changed it. Sending the current value is accepted and ignored.

Returns 200: AdminProductView
Errors: 400 VALIDATION_FAILED, errors has the same codes as create, plus INVALID_PRODUCT_ACTIVE,
            NO_FIELDS_TO_UPDATE, and INVALID_PRODUCT_INTERNAL_CODE for a malformed :id.
        404 UNKNOWN_PRODUCT if the product does not exist.
        409 CATEGORY_INACTIVE when moving the product to an inactive category. Products already in an
            inactive category can still be edited and (de)activated; they stay hidden from the store.
        409 AVAILABLE_QUANTITY_READ_ONLY if availableQuantity differs from the current stock.
Side effects: updates the product row. Setting category replaces the old one and copies its percentages
              (sending the same category also copies them again).
              Sending active: true reactivates a deactivated product.
*/
AdminRouter.put("/products/:id", updateProduct);

/*
DELETE /api/v1/admin/products/:id

Deactivates the product. Never deletes it, so order history is kept.

Receives: id in the URL path (internalCode).
Returns 200: { message: "Product deactivated successfully", internalCode }
Errors: 404 UNKNOWN_PRODUCT if the product does not exist.
Side effects: sets active = false. The product disappears from the public catalog and from the default admin list.
              Calling it on an already inactive product still returns 200.
*/
AdminRouter.delete("/products/:id", deactivateProduct);

/*
DELETE /api/v1/admin/products/:id/permanent

Permanently removes a product and archives its data, categories and image
metadata. Stored image files remain available to the history.
Returns 200: { message: "Product deleted successfully", internalCode }
Errors: 400 VALIDATION_FAILED for an invalid code, 404 UNKNOWN_PRODUCT.
The archive and deletion run in one transaction:
- its stock updates and order lines are kept and move to its archive
  (actualizacion_stock.id_producto_eliminado, detalle_pedido.id_producto_eliminado);
  orders still show the product, read from the archive, with their original prices
- it is removed from every cart
The existing DELETE above still only deactivates a product.
*/
AdminRouter.delete("/products/:id/permanent", deleteProduct);

/*
GET /api/v1/admin/products/:id/stock

Stock history of a product, for its stock summary.

Receives: id in the URL path (internalCode).
Returns 200:
{
  internalCode: string,
  availableQuantity: number, // current stock
  totalAdded: number, // sum of every "add" update
  totalRemoved: number, // sum of every "remove" update
  updates: StockUpdate[] // newest first: by date, then by registration order
}
StockUpdate: { id, operation: "add" | "remove", quantity, date: "YYYY-MM-DD", recordedAt, recordedBy }
- only manual updates are listed: arrivals ("add") and losses such as theft ("remove").
  Sales lower availableQuantity at checkout without an update, and products created
  before stock updates existed start with stock but no updates, so availableQuantity
  usually differs from totalAdded - totalRemoved
Errors: 400 VALIDATION_FAILED with INVALID_PRODUCT_INTERNAL_CODE for a malformed :id.
        404 UNKNOWN_PRODUCT if the product does not exist.
Side effects: none (read only).
*/
AdminRouter.get("/products/:id/stock", getStockHistory);

/*
POST /api/v1/admin/products/:id/stock

Adds or removes stock by hand, like a deposit or a withdrawal: new stock arriving, or units
lost (stolen, damaged). The only way for an admin to change the stock; sales lower it at checkout.

Receives (JSON body):
{
  operation: "add" | "remove", // required
  quantity: integer, // required, 1 to 2,147,483,647, always positive
  date: string, // required, "YYYY-MM-DD", when the stock moved; today or earlier (Costa Rica time)
}
Returns 201: { update: StockUpdate, availableQuantity } // the stock after the update
Errors: 400 VALIDATION_FAILED, errors has INVALID_STOCK_OPERATION, INVALID_STOCK_QUANTITY,
            INVALID_STOCK_DATE, and INVALID_PRODUCT_INTERNAL_CODE for a malformed :id.
        404 UNKNOWN_PRODUCT if the product does not exist.
        409 INSUFFICIENT_STOCK if a removal is larger than the current stock.
        409 STOCK_LIMIT_EXCEEDED if an addition goes over 2,147,483,647 units.
Side effects: stores the update with the session admin and the current time, and changes the
              product's availableQuantity, both in one transaction. Updates are permanent: they
              cannot be edited or deleted, so a mistake is fixed with an opposite update.
*/
AdminRouter.post("/products/:id/stock", recordStockUpdate);

/*
POST /api/v1/admin/products/:id/images

Uploads one image for a product. This is multipart/form-data, not JSON.

Receives (form data):
- image: file, required. JPEG, PNG or WebP only, max 5 MB. Field name must be exactly "image".
- altText: string, optional. Max 255 chars. Defaults to the product name.
- isPrimary: "true" | "false", optional string. Defaults to "false".

Returns 201: { id, url, altText, isPrimary }  (url looks like /uploads/products/<file>.jpg)
Errors: 400 INVALID_IMAGE_FILE for a wrong type, over 5 MB or no file (no errors list).
        400 VALIDATION_FAILED, errors has INVALID_IMAGE_ALT_TEXT and/or INVALID_IMAGE_IS_PRIMARY for bad form values.
        404 UNKNOWN_PRODUCT if the product does not exist.
Side effects: saves the file to disk under uploads/products. If the request fails after the upload,
              the file is removed again.
              The first image for a product is always primary.
              isPrimary: "true" makes this image primary and demotes the previous one.
*/
AdminRouter.post("/products/:id/images", uploadProductImage, addImage);

/*
DELETE /api/v1/admin/products/:id/images/:imageId

Removes one image. imageId is the id field of the image (the file name).

Receives: product id and imageId in the URL path.
Returns 200: { message: "Image deleted successfully" }
Errors: 404 UNKNOWN_PRODUCT if the product does not exist, 404 UNKNOWN_IMAGE if the image does not exist.
Side effects: deletes the file from disk. If it was the primary image and others remain,
              the one with the alphabetically first url becomes primary (not the oldest).
*/
AdminRouter.delete("/products/:id/images/:imageId", deleteImage);

/*
GET /api/v1/admin/categories

Every category, active or not, with the percentages its products use.
Sorted by name.

Receives: nothing
Returns 200: AdminCategoryView[], e.g.
[
  {
    "name": "Legos",
    "abbreviation": "LEG",
    "importationCost": 15,
    "profitMargin": 18,
    "active": true,
    "products": 42
  }
]
- importationCost and profitMargin are percentages (15 means 15 %)
- products counts every product of the category, active or not; only categories with 0 can be deleted
Side effects: none (read only).
*/
AdminRouter.get("/categories", getCategories);

/*
GET /api/v1/admin/categories/:name

Single category by name. Inactive categories are returned too.

Receives: name in the URL path, URL encoded (e.g. "Trading%20Cards").
Returns 200: AdminCategoryView
Errors: 404 UNKNOWN_CATEGORY if the category does not exist.
Side effects: none (read only).
*/
AdminRouter.get("/categories/:name", getCategoryByName);

/*
POST /api/v1/admin/categories

Creates a category. New categories are always active.

Receives (JSON body):
{
  name: string, // required, max 50 chars, no control characters
  importationCost: number, // required, percentage of the item cost, 0 to 9,999,999,999.99
  profitMargin: number, // required, percentage 0 to 999.99
}

Returns 201: AdminCategoryView
Errors: 400 VALIDATION_FAILED, errors has one entry per invalid field:
            INVALID_CATEGORY_NAME, INVALID_CATEGORY_IMPORTATION_COST, INVALID_CATEGORY_PROFIT_MARGIN
        409 CATEGORY_ALREADY_EXISTS if another category has the same name, ignoring case and accents.
Side effects: inserts the category. Its abbreviation is generated from the name ("Juegos de mesa" -> "JUE",
              "JUE2" when taken) and products created in it get codes like "JUE-001".
*/
AdminRouter.post("/categories", createCategory);

/*
PUT /api/v1/admin/categories/:name

Partial update. Send only the fields you want to change.

Receives: the current name in the URL path (URL encoded) and a JSON body with any of:
{
  name: string, // new name, same rules as create
  importationCost: number, // same rules as create
  profitMargin: number, // same rules as create
}
- at least one field is required, an empty body is 400 with NO_FIELDS_TO_UPDATE in errors

Returns 200: AdminCategoryView
Errors: 400 VALIDATION_FAILED, errors has INVALID_CATEGORY_NAME, INVALID_CATEGORY_IMPORTATION_COST,
            INVALID_CATEGORY_PROFIT_MARGIN or NO_FIELDS_TO_UPDATE.
        404 UNKNOWN_CATEGORY if the category does not exist.
        409 CATEGORY_ALREADY_EXISTS if another category has the new name, ignoring case and accents.
Side effects: updates the category. Its products move to the new name and take its percentages,
              so their prices are recalculated. Orders keep the unit price they were placed with.
*/
AdminRouter.put("/categories/:name", updateCategory);

/*
PATCH /api/v1/admin/categories/:name/deactivate

Deactivates the category. Its products are hidden from the store, but they keep their own
active state and still show up in the admin lists.

Receives: name in the URL path (URL encoded).
Returns 200: AdminCategoryView
Errors: 404 UNKNOWN_CATEGORY if the category does not exist.
Side effects: sets active = false. The category leaves GET /api/v1/products/categories and its products
              leave the public list, the popular list and the public detail. While inactive, products
              cannot be created in it or moved to it (409 CATEGORY_INACTIVE).
              Calling it on an already inactive category still returns 200.
*/
AdminRouter.patch("/categories/:name/deactivate", deactivateCategory);

/*
PATCH /api/v1/admin/categories/:name/activate

Reactivates a deactivated category. Its products show up in the store again, except the ones
that were deactivated one by one.

Receives: name in the URL path (URL encoded).
Returns 200: AdminCategoryView
Errors: 404 UNKNOWN_CATEGORY if the category does not exist.
Side effects: sets active = true. Calling it on an active category still returns 200.
*/
AdminRouter.patch("/categories/:name/activate", activateCategory);

/*
DELETE /api/v1/admin/categories/:name

Deletes a category without products. Every product must have a category, so a category with
products (active or not) cannot be deleted: move them to another category first, or deactivate
the category to hide them from the store.

Receives: name in the URL path (URL encoded).
Returns 200: { message: "Category deleted successfully", name }
Errors: 404 UNKNOWN_CATEGORY if the category does not exist.
        409 CATEGORY_HAS_PRODUCTS if the category still has products.
Side effects: deletes the category. The abbreviation is freed; a later category that gets it
              continues its code numbers.
*/
AdminRouter.delete("/categories/:name", deleteCategory);

/*
GET /api/v1/admin/reports/sales-by-period

Sales grouped by day, week (Monday to Sunday) or month, with the % change from the period before.

Receives (query):
{
  from: string, // required, "YYYY-MM-DD", first day included
  to: string, // required, "YYYY-MM-DD", last day included, not before from
  groupBy: string, // day | week | month (default: week)
}
- periods are calendar periods cut to the range: from = Wednesday groups that week from Wednesday on
- at most 400 periods, so grouping by day covers a little over a year

Returns 200:
{
  from, to, groupBy,
  totalOrders: number,
  totalAmount: number, // USD
  periods: [{
    start: "YYYY-MM-DD", end: "YYYY-MM-DD", // inside [from, to]
    orders: number,
    amount: number, // USD, sum of quantity × unit price stored in each order line
    previousAmount: number | null, // null for the first period
    change: number | null, // % with 1 decimal, e.g. -7.1; null for the first period or when the previous amount is 0
  }] // oldest first, periods without sales included with 0
}
- the date of an order is its fecha_solicitud; cancelled orders are left out
Errors: 400 VALIDATION_FAILED, errors has INVALID_REPORT_FROM, INVALID_REPORT_TO,
            INVALID_REPORT_GROUP_BY or INVALID_REPORT_RANGE (from after to, or too many periods).
Side effects: none (read only).
*/
AdminRouter.get("/reports/sales-by-period", getSalesByPeriod);

export default AdminRouter;
