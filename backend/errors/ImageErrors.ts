import AppError from "../errors/AppError.ts";

export class InvalidImageAltTextError extends AppError {
  constructor(why: string) {
    super("INVALID_IMAGE_ALT_TEXT", `Invalid image alt text: ${why}`, 400);
  }
}

export class InvalidImageIsPrimaryError extends AppError {
  constructor(why: string) {
    super("INVALID_IMAGE_IS_PRIMARY", `Invalid image isPrimary: ${why}`, 400);
  }
}

export class InvalidImageError extends AppError {
  constructor(why: string) {
    super("INVALID_IMAGE_FILE", `Invalid image file: ${why}`, 400);
  }
}

export class UnknownImageError extends AppError {
  constructor(internalCode: string, imageId: string) {
    super(
      "UNKNOWN_IMAGE",
      `Image ${imageId} does not exist for product ${internalCode}`,
      404,
    );
  }
}
