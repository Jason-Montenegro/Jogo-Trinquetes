import AppError from "./AppError.ts";

export default class ValidationError extends AppError {
  public readonly errors: AppError[];

  constructor(errors: AppError[]) {
    super(
      "VALIDATION_FAILED",
      `Validation failed: ${errors.map((e) => e.message).join("; ")}`,
      400,
    );
    this.errors = errors;
  }
}
