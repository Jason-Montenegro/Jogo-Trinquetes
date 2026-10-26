import path from "node:path";
import { unlink } from "node:fs/promises";

// path names
export const UPLOADS_ROOT = path.resolve("uploads");
export const PRODUCT_IMAGES_DIR = path.join(UPLOADS_ROOT, "products");
export const PRODUCT_IMAGES_URL = "/uploads/products";

// image constraints
export const MAX_IMAGE_SIZE_MB = 5;
export const MAX_IMAGE_SIZE = MAX_IMAGE_SIZE_MB * 1024 * 1024;
export const IMAGE_EXTENSION_BY_TYPE: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

// an image is identified by its stored file name
// which is also the last part of its url

// utility functions

// convert to url
export const toImageUrl = (imageId: string) =>
  `${PRODUCT_IMAGES_URL}/${path.basename(imageId)}`;

// convert to file id
export const toImageIdFromUrl = (url: string) => path.basename(url);

// delete image from disk
export const removeImageFile = async (imageId: string): Promise<void> => {
  try {
    await unlink(path.join(PRODUCT_IMAGES_DIR, path.basename(imageId)));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      console.error(`Could not remove image file ${imageId}:`, error);
    }
  }
};
