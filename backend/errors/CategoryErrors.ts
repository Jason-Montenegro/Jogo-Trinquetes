import AppError from "./AppError.ts";

export class InvalidCategoryNameError extends AppError {
  constructor(why: string) {
    super("INVALID_CATEGORY_NAME", `Invalid category name: ${why}`, 400);
  }
}

export class CategoryInactiveError extends AppError {
  constructor(name: string) {
    super("CATEGORY_INACTIVE", `Category ${name} is inactive`, 409);
  }
}
