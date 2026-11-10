import { type NextFunction, type Request, type Response } from "express";
import { MulterError } from "multer";

import AppError from "./AppError.ts";
import ValidationError from "./ValidationError.ts";
import { InvalidImageError } from "./ImageErrors.ts";
import {
  DuplicateRecordError,
  InternalError,
  MalformedJsonError,
  UnknownRelatedRecordError,
  UnknownRouteError,
} from "./GeneralErrors.ts";
import { MAX_IMAGE_SIZE_MB } from "../models/ProductImage.ts";

// every error response has the shape:
// {
//   error: {
//     code,
//     message,
//     errors?: [{ code, message }]   // only for VALIDATION_FAILED
//   }
// }
const sendError = (res: Response, error: AppError) =>
  res.status(error.httpStatus).json({
    error: {
      code: error.code,
      message: error.message,
      ...(error instanceof ValidationError
        ? {
            errors: error.errors.map((e) => ({
              code: e.code,
              message: e.message,
            })),
          }
        : {}),
    },
  });

// turns anything thrown into an AppError, so every response has the same shape
const toAppError = (error: unknown): AppError => {
  if (error instanceof AppError) return error;
  if (error instanceof MulterError) {
    return new InvalidImageError(
      error.code === "LIMIT_FILE_SIZE"
        ? `Image must not exceed ${MAX_IMAGE_SIZE_MB} MB`
        : error.message,
    );
  }
  if ((error as { type?: unknown })?.type === "entity.parse.failed") {
    return new MalformedJsonError();
  }
  // db (postgres) errors that slip past the service checks
  // for specifics, refer to: https://www.postgresql.org/docs/current/errcodes-appendix.html
  // codes are hard coded from the docs
  const dbErrorCode = (error as { cause?: { code?: unknown } })?.cause?.code;
  if (dbErrorCode === "23505") return new DuplicateRecordError();
  if (dbErrorCode === "23503") return new UnknownRelatedRecordError();

  console.error("An unexpected error occurred", error);
  return new InternalError();
};

// middleware to handle errors thrown in route handlers
export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  handleError(error, res);
};

export const handleError = (error: unknown, res: Response) => {
  sendError(res, toAppError(error));
};

export const notFoundHandler = (req: Request, res: Response) => {
  sendError(res, new UnknownRouteError(req.method, req.path));
};
