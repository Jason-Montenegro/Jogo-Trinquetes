export class ProductAlreadyExistsError extends Error {
  public readonly internalCode: string;

  constructor(internalCode: string) {
    super(`Product with internal code ${internalCode} already exists`);
    this.internalCode = internalCode;
  }
}

export class UnknownProductError extends Error {
  public readonly internalCode: string;

  constructor(internalCode: string) {
    super(`Product with internal code ${internalCode} does not exist`);
    this.internalCode = internalCode;
  }
}

export class MissingProductDataError extends Error {
  public readonly missingFields: string[];

  constructor(missingFields: string[]) {
    super(`Missing or invalid product data: ${missingFields.join(", ")}`);
    this.missingFields = missingFields;
  }
}

export class InvalidQueryError extends Error {
  public readonly invalidFields: string[];

  constructor(invalidFields: string[]) {
    super(`Invalid query parameters: ${invalidFields.join(", ")}`);
    this.invalidFields = invalidFields;
  }
}

export class InvalidImageError extends Error {
  public readonly invalidFields: string[];

  constructor(invalidFields: string[], message?: string) {
    super(
      message ?? `Missing or invalid image data: ${invalidFields.join(", ")}`,
    );
    this.invalidFields = invalidFields;
  }
}

export class UnknownImageError extends Error {
  public readonly internalCode: string;
  public readonly imageId: string;

  constructor(internalCode: string, imageId: string) {
    super(`Image ${imageId} does not exist for product ${internalCode}`);
    this.internalCode = internalCode;
    this.imageId = imageId;
  }
}
