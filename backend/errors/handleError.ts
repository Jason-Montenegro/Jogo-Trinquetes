import { type NextFunction, type Request, type Response } from "express";
import { MulterError } from "multer";

import {
  InvalidImageError,
  InvalidQueryError,
  MissingProductDataError,
  ProductAlreadyExistsError,
  UnknownImageError,
  UnknownProductError,
} from "./ProductErrors.ts";
import {
  InvalidCredentialsError,
  InvalidUserDataError,
  NotAdminError,
  NotAuthenticatedError,
  UserAlreadyExistsError,
  InvalidClientDataError,
} from "./AuthErrors.ts";
import { MAX_IMAGE_SIZE_MB } from "../models/ProductImage.ts";

type ErrorType =
  | "INVALID_DATA"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INTERNAL";

// every error response has the shape:
// {
//   error: {
//     type,
//     message,
//     fields?
//   }
// }
const sendError = (
  res: Response,
  status: number,
  type: ErrorType,
  message: string,
  fields?: string[],
) =>
  res.status(status).json({
    error: { type, message, ...(fields ? { fields } : {}) },
  });

export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  handleError(error, res);
};

export const handleError = (error: unknown, res: Response) => {
  if (error instanceof MissingProductDataError) {
    return sendError(
      res,
      400,
      "INVALID_DATA",
      error.message,
      error.missingFields,
    );
  }
  if (
    error instanceof InvalidQueryError ||
    error instanceof InvalidImageError ||
    error instanceof InvalidUserDataError ||
    error instanceof InvalidClientDataError
  ) {
    return sendError(
      res,
      400,
      "INVALID_DATA",
      error.message,
      error.invalidFields,
    );
  }
  if (error instanceof MulterError) {
    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? `Image must not exceed ${MAX_IMAGE_SIZE_MB} MB`
        : `Invalid image upload: ${error.message}`;
    return sendError(res, 400, "INVALID_DATA", message, ["image"]);
  }
  if ((error as { type?: unknown })?.type === "entity.parse.failed") {
    return sendError(
      res,
      400,
      "INVALID_DATA",
      "Malformed JSON in request body",
    );
  }
  if (
    error instanceof InvalidCredentialsError ||
    error instanceof NotAuthenticatedError
  ) {
    return sendError(res, 401, "UNAUTHENTICATED", error.message);
  }
  if (error instanceof NotAdminError) {
    return sendError(res, 403, "FORBIDDEN", error.message);
  }
  if (
    error instanceof UnknownProductError ||
    error instanceof UnknownImageError
  ) {
    return sendError(res, 404, "NOT_FOUND", error.message);
  }
  if (
    error instanceof ProductAlreadyExistsError ||
    error instanceof UserAlreadyExistsError
  ) {
    return sendError(res, 409, "CONFLICT", error.message);
  }
  // db (postgres) errors that slip past the service checks
  // for specifics, refer to: https://www.postgresql.org/docs/current/errcodes-appendix.html
  // codes are hard coded from the docs
  const dbErrorCode = (error as { cause?: { code?: unknown } })?.cause?.code;
  if (dbErrorCode === "23505") {
    return sendError(
      res,
      409,
      "CONFLICT",
      "A record with that identifier already exists",
    );
  }
  if (dbErrorCode === "23503") {
    return sendError(
      res,
      400,
      "INVALID_DATA",
      "A related record does not exist",
    );
  }
  console.error("An unexpected error occurred", error);
  return sendError(res, 500, "INTERNAL", "Internal server error");
};

export const notFoundHandler = (req: Request, res: Response) => {
  sendError(
    res,
    404,
    "NOT_FOUND",
    `Route ${req.method} ${req.path} does not exist`,
  );
};
