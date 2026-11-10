import AppError from "./AppError.ts";

// errors that don't belong to a specific dto or service, raised by handleError itself

export class MalformedJsonError extends AppError {
  constructor() {
    super("MALFORMED_JSON", "Malformed JSON in request body", 400);
  }
}

export class DuplicateRecordError extends AppError {
  constructor() {
    super(
      "DUPLICATE_RECORD",
      "A record with that identifier already exists",
      409,
    );
  }
}

export class UnknownRelatedRecordError extends AppError {
  constructor() {
    super("UNKNOWN_RELATED_RECORD", "A related record does not exist", 400);
  }
}

export class UnknownRouteError extends AppError {
  constructor(method: string, path: string) {
    super("UNKNOWN_ROUTE", `Route ${method} ${path} does not exist`, 404);
  }
}

export class InternalError extends AppError {
  constructor() {
    super("INTERNAL_ERROR", "Internal server error", 500);
  }
}
