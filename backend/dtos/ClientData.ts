import UserData from "./UserData.ts";
import {
  InvalidFullNameError,
  InvalidLegalIdError,
  InvalidPhoneNumberError,
} from "../errors/ClientErrors.ts";
import Dto from "./Dto.ts";
import type AppError from "../errors/AppError.ts";

export type ClientDataInput = {
  username?: unknown;
  email?: unknown;
  password?: unknown;
  fullName?: unknown;
  legalId?: unknown;
  phoneNumber?: unknown;
};

export default class ClientData extends Dto {
  public readonly userData: UserData;
  public readonly fullName: string;
  public readonly legalId: string;
  public readonly phoneNumber: string;

  constructor(body: ClientDataInput) {
    super();
    this.userData = new UserData(body.username, body.email, body.password);
    this.validationErrors.push(...this.userData.validationErrors);
    this.fullName = this.validateFullName(body.fullName)
      ? (body.fullName as string).normalize("NFKC").trim().replace(/\s+/g, " ")
      : "";
    this.legalId = this.validateLegalId(body.legalId)
      ? (body.legalId as string)
          .normalize("NFKC")
          .trim()
          .toUpperCase()
          .replaceAll("-", "")
      : "";
    this.phoneNumber = this.validatePhoneNumber(body.phoneNumber)
      ? (body.phoneNumber as string)
          .normalize("NFKC")
          .trim()
          .replace(/[\s-]/g, "")
      : "";
  }

  static #MAX_FULL_NAME_LENGTH = 150;
  // two or more words of letters, separated by a space, hyphen or apostrophe
  static #NAME_PATTERN = /^\p{L}+(?:[ '-]\p{L}+)+$/u;
  private validateFullName(fullName: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(new InvalidFullNameError(message));
      return false;
    };

    if (typeof fullName !== "string") return fail("Full name must be a string");
    const normalized = fullName.normalize("NFKC").trim().replace(/\s+/g, " ");
    if (normalized === "") return fail("Full name is required");
    if (normalized.length > ClientData.#MAX_FULL_NAME_LENGTH)
      return fail(
        `Full name cannot exceed ${ClientData.#MAX_FULL_NAME_LENGTH} characters`,
      );
    // name must have only letters, spaces, hyphens, and apostrophes
    if (!ClientData.#NAME_PATTERN.test(normalized))
      return fail(
        "Full name must be at least two words of letters, separated by spaces, hyphens or apostrophes",
      );
    return true;
  }

  // cédula costa rica
  static #CEDULA_PATTERN = /^[1-9]\d{8}$/;
  // DIMEX: 11 or 12 digits, no leading zero
  static #DIMEX_PATTERN = /^[1-9]\d{10,11}$/;
  // passport: 6-12 alphanumeric characters with at least one letter
  static #PASSPORT_PATTERN = /^(?=.*[A-Z])[A-Z0-9]{6,12}$/;
  static #LEGAL_ID_PATTERN = new RegExp(
    `${ClientData.#CEDULA_PATTERN.source}|${ClientData.#DIMEX_PATTERN.source}|${ClientData.#PASSPORT_PATTERN.source}`,
  );
  private validateLegalId(legalId: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(new InvalidLegalIdError(message));
      return false;
    };
    if (typeof legalId !== "string") return fail("Legal ID must be a string");
    const normalized = legalId
      .normalize("NFKC")
      .trim()
      .toUpperCase()
      .replaceAll("-", "");
    if (normalized === "") return fail("Legal ID is required");
    if (!ClientData.#LEGAL_ID_PATTERN.test(normalized)) {
      return fail(
        "Legal ID must be a valid Costa Rican cédula, DIMEX, or passport number",
      );
    }

    return true;
  }

  private validatePhoneNumber(phoneNumber: unknown): boolean {
    return parsePhoneNumber(phoneNumber, this.validationErrors) !== null;
  }
}

// 8 digits, no country code, costa rican pattern
const PHONE_NUMBER_PATTERN = /^[245678]\d{7}$/;

// the phone without spaces or dashes, or null after pushing the error, shared with AccountUpdateData
export function parsePhoneNumber(
  phoneNumber: unknown,
  errors: AppError[],
): string | null {
  const fail = (message: string) => {
    errors.push(new InvalidPhoneNumberError(message));
    return null;
  };
  if (typeof phoneNumber !== "string")
    return fail("Phone number must be a string");
  const normalized = phoneNumber.normalize("NFKC").trim().replace(/[\s-]/g, "");
  if (normalized === "") return fail("Phone number is required");
  if (!PHONE_NUMBER_PATTERN.test(normalized))
    return fail("Phone number must be a valid Costa Rican phone number");
  return normalized;
}
