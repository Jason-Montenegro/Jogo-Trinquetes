import AppError from "../errors/AppError.ts";
import ValidationError from "../errors/ValidationError.ts";

export default abstract class Dto {
  public readonly validationErrors: AppError[] = [];

  public isValid(): boolean {
    return this.validationErrors.length === 0;
  }

  public assertValid(): void {
    if (!this.isValid()) throw new ValidationError(this.validationErrors);
  }
}
