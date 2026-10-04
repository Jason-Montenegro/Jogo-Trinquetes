import express from "express";
import { Router } from "express";

import requireAdmin from "../middlewares/requireAdmin.ts";
import uploadProductImage from "../middlewares/uploadProductImage.ts";
import {
  createProduct,
  deactivateProduct,
  getProductById,
  getProducts,
  updateProduct,
} from "../controllers/ProductsController.ts";
import { addImage, deleteImage } from "../controllers/ImagesController.ts";

/*
Everything under /api/v1/admin needs an admin session.

Returns 401 UNAUTHENTICATED with no session, 403 FORBIDDEN for a non-admin session.
Errors on every route: 500 INTERNAL for unexpected failures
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
  search: string, // matches name, internalCode or externalCode (max: 150 chars)
  category: string, // exact category name, e.g. "Legos"
  status: string, // active | inactive | all (default: active)
  sort: string, // createdAt | name | price | availableQuantity (default: createdAt)
  order: string, // asc | desc (default: desc for createdAt, asc otherwise)
}

Returns 200: { items: AdminProductView[], total, page, pageSize, totalPages }
Errors: 400 INVALID_DATA (with "fields") for bad query values.
Side effects: none (read only).
*/
AdminRouter.get("/products", getProducts);

/*
GET /api/v1/admin/products/:id

Single product by internalCode. Inactive products are returned too.

Receives: id in the URL path (internalCode).
Returns 200: AdminProductView (includes costs, margin, stock threshold, externalCode, active, createdAt).
Errors: 404 NOT_FOUND if the code does not exist.
Side effects: none (read only).
*/
AdminRouter.get("/products/:id", getProductById);

/*
POST /api/v1/admin/products

Creates a product and its category assignment in one transaction. New products are always active.

Receives (JSON body):
{
  externalCode: string, // required, 1-50 chars
  category: string, // required, "Video Juegos" | "Legos" | "Trading Cards"
  name: string, // required, non-empty, max 150 chars
  description: string, // required, non-empty
  itemCost: number, // required, 0 to 9,999,999,999.99 (USD)
  importationCost: number, // required, percentage 0 to 999.99
  profitMargin: number, // required, percentage 0 to 999.99
  availableQuantity: integer, // required, 0 or more
  stockThreshold: integer, // required, 0 or more
  allowsBackToBack: boolean, // required
  internalCode: string, // optional, max 50 chars. Generated from category prefix (VJS-, LEG-, TRC-) if omitted
}

Returns 201: AdminProductView
Errors: 400 INVALID_DATA (with "fields") for missing or invalid values.
        409 CONFLICT if internalCode already exists.
Side effects: inserts a product row and its category assignment.
*/
AdminRouter.post("/products", createProduct);

/*
PUT /api/v1/admin/products/:id

Partial update. Send only the fields you want to change.

Receives (JSON body): any field from the create body, plus active (boolean).
- at least one field is required, an empty body is 400
- null is not allowed to clear a value, it returns 400 with that field listed
- internalCode cannot change, the :id in the URL is the code

Returns 200: AdminProductView
Errors: 400 INVALID_DATA (with "fields"), 404 NOT_FOUND if the product does not exist.
Side effects: updates the product row. Setting category replaces the old one.
              Sending active: true reactivates a deactivated product.
              availableQuantity is the only stock update path (there is no stock endpoint).
*/
AdminRouter.put("/products/:id", updateProduct);

/*
DELETE /api/v1/admin/products/:id

Deactivates the product. Never deletes it, so order history is kept.

Receives: id in the URL path (internalCode).
Returns 200: { message: "Product deactivated successfully", internalCode }
Errors: 404 NOT_FOUND if the product does not exist.
Side effects: sets active = false. The product disappears from the public catalog and from the default admin list.
              Calling it on an already inactive product still returns 200.
*/
AdminRouter.delete("/products/:id", deactivateProduct);

/*
POST /api/v1/admin/products/:id/images

Uploads one image for a product. This is multipart/form-data, not JSON.

Receives (form data):
- image: file, required. JPEG, PNG or WebP only, max 5 MB. Field name must be exactly "image".
- altText: string, optional. Max 255 chars. Defaults to the product name.
- isPrimary: "true" | "false", optional string. Defaults to "false".

Returns 201: { id, url, altText, isPrimary }  (url looks like /uploads/products/<file>.jpg)
Errors: 400 INVALID_DATA with fields ["image"] for wrong type, over 5 MB or no file.
        400 with fields ["altText"] or ["isPrimary"] for bad form values.
        404 NOT_FOUND if the product does not exist.
Side effects: saves the file to disk under uploads/products.
              The first image for a product is always primary.
              isPrimary: "true" makes this image primary and demotes the previous one.
*/
AdminRouter.post("/products/:id/images", uploadProductImage, addImage);

/*
DELETE /api/v1/admin/products/:id/images/:imageId

Removes one image. imageId is the id field of the image (the file name).

Receives: product id and imageId in the URL path.
Returns 200: { message: "Image deleted successfully" }
Errors: 404 NOT_FOUND if the product or the image does not exist.
Side effects: deletes the file from disk. If it was the primary image and others remain,
              the one with the alphabetically first url becomes primary (not the oldest).
*/
AdminRouter.delete("/products/:id/images/:imageId", deleteImage);

export default AdminRouter;
