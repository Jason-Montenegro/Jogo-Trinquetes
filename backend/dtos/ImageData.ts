import { type Request } from "express";

const MAX_ALT_TEXT_LENGTH = 255;

// multipart fields arrive as strings
export default class ImageData {
  public readonly altText: string | undefined;
  public readonly isPrimary: boolean;
  public readonly invalidFields: string[] = [];

  constructor(req: Request) {
    const body = req.body ?? {};

    if (body.altText === undefined) {
      this.altText = undefined;
    } else if (
      typeof body.altText === "string" &&
      body.altText.trim() !== "" &&
      body.altText.trim().length <= MAX_ALT_TEXT_LENGTH
    ) {
      this.altText = body.altText.trim();
    } else {
      this.altText = undefined;
      this.invalidFields.push("altText");
    }

    if (body.isPrimary === undefined) {
      this.isPrimary = false;
    } else if (["true", "false"].includes(String(body.isPrimary))) {
      this.isPrimary = String(body.isPrimary) === "true";
    } else {
      this.isPrimary = false;
      this.invalidFields.push("isPrimary");
    }
  }
}
