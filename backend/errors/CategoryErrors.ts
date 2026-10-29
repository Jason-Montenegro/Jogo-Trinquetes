import AppError from "./AppError.ts";

export class UnknownCategoryError extends AppError {
  constructor(name: string) {
    super("UNKNOWN_CATEGORY", `Unknown category: ${name}`, 404);
  }
}
