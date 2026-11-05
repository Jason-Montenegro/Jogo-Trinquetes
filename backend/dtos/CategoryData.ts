import Dto from "./Dto.ts";
import { InvalidCategoryNameError } from "../errors/CategoryErrors.ts";

export default class CategoryData extends Dto {
  public readonly name: string;

  constructor(name: unknown) {
    super();
    this.name = typeof name === "string" ? name.normalize("NFKC").trim() : "";
    if (
      typeof name !== "string" ||
      this.name.length < 1 ||
      this.name.length > 50 ||
      !/^\P{C}+$/u.test(this.name)
    ) {
      this.validationErrors.push(
        new InvalidCategoryNameError(
          "Name must contain between 1 and 50 characters without control characters",
        ),
      );
    }
  }
}
