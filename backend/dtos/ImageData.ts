import Dto from "./Dto.ts";

import {
  InvalidImageAltTextError,
  InvalidImageIsPrimaryError,
} from "../errors/ImageErrors.ts";

export type ImageDataBody = {
  altText?: string;
  isPrimary?: boolean;
};

// multipart fields arrive as strings
export default class ImageData extends Dto {
  public readonly altText: string | undefined;
  public readonly isPrimary: boolean;

  constructor(body: ImageDataBody) {
    super();
    // both fields are optional: when missing they are not validated
    this.altText =
      body.altText !== undefined && this.validateAltText(body.altText)
        ? (body.altText as string).normalize("NFKC").trim()
        : undefined;
    this.isPrimary =
      body.isPrimary !== undefined && this.validateIsPrimary(body.isPrimary)
        ? String(body.isPrimary) === "true"
        : false;
  }

  static #MAX_ALT_TEXT_LENGTH = 255;
  private validateAltText(altText: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(new InvalidImageAltTextError(message));
      return false;
    };

    if (typeof altText !== "string") return fail("Alt text must be a string");
    const normalized = altText.normalize("NFKC").trim();
    if (normalized === "") return fail("Alt text cannot be empty");
    if (normalized.length > ImageData.#MAX_ALT_TEXT_LENGTH)
      return fail(
        `Alt text cannot exceed ${ImageData.#MAX_ALT_TEXT_LENGTH} characters`,
      );
    return true;
  }

  private validateIsPrimary(isPrimary: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(new InvalidImageIsPrimaryError(message));
      return false;
    };

    // multipart sends "true" / "false", JSON sends booleans
    if (!["true", "false"].includes(String(isPrimary)))
      return fail("isPrimary must be true or false");
    return true;
  }
}
