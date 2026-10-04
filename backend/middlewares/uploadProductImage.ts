import multer from "multer";
import { randomUUID } from "node:crypto";

import {
  IMAGE_EXTENSION_BY_TYPE,
  MAX_IMAGE_SIZE,
  PRODUCT_IMAGES_DIR,
} from "../models/ProductImage.ts";
import { InvalidImageError } from "../errors/ProductErrors.ts";

// the stored name is random, so a client cannot choose or overwrite file paths
const storage = multer.diskStorage({
  destination: PRODUCT_IMAGES_DIR,
  filename: (_req, file, callback) => {
    callback(null, `${randomUUID()}${IMAGE_EXTENSION_BY_TYPE[file.mimetype]}`);
  },
});

// constraints are set in ProductImage.ts
const uploadProductImage = multer({
  storage,
  limits: { fileSize: MAX_IMAGE_SIZE, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (IMAGE_EXTENSION_BY_TYPE[file.mimetype]) return callback(null, true);
    callback(
      new InvalidImageError(
        ["image"],
        `Image must be one of: ${Object.keys(IMAGE_EXTENSION_BY_TYPE).join(", ")}`,
      ),
    );
  },
}).single("image");

export default uploadProductImage;
