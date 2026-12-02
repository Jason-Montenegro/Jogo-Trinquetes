import Dto from "./Dto.ts";
import type AppError from "../errors/AppError.ts";
import { isCommonPassword } from "./commonPasswords.ts";

import {
  InvalidUsernameError,
  InvalidEmailError,
  InvalidPasswordError,
} from "../errors/UserErrors.ts";

export default class UserData extends Dto {
  public readonly username: string;
  public readonly email: string;
  public readonly password: string;

  constructor(username: unknown, email: unknown, password: unknown) {
    super();
    this.username = this.validateUsername(username)
      ? (username as string).normalize("NFKC").trim().toLowerCase()
      : "";
    this.email = this.validateEmail(email)
      ? (email as string).normalize("NFKC").trim().toLowerCase()
      : "";
    this.password = this.validatePassword(password)
      ? (password as string).normalize("NFKC")
      : "";
  }

  static #USERNAME_ALLOWED = /^[A-Za-z0-9._-]+$/;
  static #USERNAME_CONSECUTIVE_SYMBOLS = /[._-]{2}/;
  static #USERNAME_EDGE_SYMBOL = /^[._-]|[._-]$/;
  static #MIN_USERNAME_LENGTH = 3;
  static #MAX_USERNAME_LENGTH = 30;
  private validateUsername(username: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(new InvalidUsernameError(message));
      return false;
    };

    if (typeof username !== "string") return fail("Username must be a string");
    const normalized = username.normalize("NFKC").trim().toLowerCase();
    if (
      normalized.length < UserData.#MIN_USERNAME_LENGTH ||
      normalized.length > UserData.#MAX_USERNAME_LENGTH
    )
      return fail(
        `Username must be between ${UserData.#MIN_USERNAME_LENGTH} and ${UserData.#MAX_USERNAME_LENGTH} characters long`,
      );
    if (!UserData.#USERNAME_ALLOWED.test(normalized))
      return fail(
        "Username can only contain letters, digits, '.', '-' and '_'",
      );
    if (UserData.#USERNAME_CONSECUTIVE_SYMBOLS.test(normalized))
      return fail("Username cannot contain consecutive symbols");
    if (UserData.#USERNAME_EDGE_SYMBOL.test(normalized))
      return fail("Username cannot start or end with a symbol");

    return true;
  }

  private validateEmail(email: unknown): boolean {
    return parseEmail(email, this.validationErrors) !== null;
  }

  static #MIN_PASSWORD_LENGTH = 8;
  static #MAX_PASSWORD_LENGTH = 128;
  private validatePassword(password: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(new InvalidPasswordError(message));
      return false;
    };
    if (typeof password !== "string") return fail("Password must be a string");
    const normalized = password.normalize("NFKC");
    if (normalized.trim() === "") return fail("Password cannot be only spaces");
    if (
      normalized.length < UserData.#MIN_PASSWORD_LENGTH ||
      normalized.length > UserData.#MAX_PASSWORD_LENGTH
    ) {
      return fail(
        `Password must be between ${UserData.#MIN_PASSWORD_LENGTH} and ${UserData.#MAX_PASSWORD_LENGTH} characters long`,
      );
    }
    if (isCommonPassword(normalized)) {
      return fail("Password is too common");
    }

    return true;
  }
}

const MAX_EMAIL_LENGTH = 254;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// the normalized email, or null after pushing the error, shared with AccountUpdateData
export function parseEmail(email: unknown, errors: AppError[]): string | null {
  const fail = (message: string) => {
    errors.push(new InvalidEmailError(message));
    return null;
  };
  if (typeof email !== "string") return fail("Email must be a string");
  const normalized = email.normalize("NFKC").trim().toLowerCase();
  if (normalized === "") return fail("Email is required");
  if (normalized.length > MAX_EMAIL_LENGTH)
    return fail(`Email must not exceed ${MAX_EMAIL_LENGTH} characters`);
  if (!EMAIL_PATTERN.test(normalized))
    return fail("Email must be a valid email address");
  return normalized;
}
