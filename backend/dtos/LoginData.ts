import Dto from "./Dto.ts";

import {
  InvalidLoginUsernameError,
  InvalidLoginPasswordError,
} from "../errors/LoginErrors.ts";

// the login is a username or an email, whichever the user typed in the single login field
export default class LoginData extends Dto {
  public readonly login: string;
  public readonly password: string;

  constructor(login: unknown, password: unknown) {
    super();
    this.login = this.validateLogin(login)
      ? (login as string).normalize("NFKC").trim().toLowerCase()
      : "";
    this.password = this.validatePassword(password)
      ? (password as string).normalize("NFKC")
      : "";
  }

  // same rules as UserData for username and email
  private validateLogin(login: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(new InvalidLoginUsernameError(message));
      return false;
    };

    if (typeof login !== "string") return fail("Login must be a string");
    const normalized = login.normalize("NFKC").trim().toLowerCase();
    if (normalized === "") return fail("Login user is required");

    // an "@" can only appear in an email, usernames don't allow it
    if (normalized.includes("@")) return this.validateEmail(fail, normalized);
    return this.validateUsername(fail, normalized);
  }

  static #EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  static #MAX_EMAIL_LENGTH = 254;
  private validateEmail(
    failCb: (message: string) => boolean,
    email: string,
  ): boolean {
    if (email.length > LoginData.#MAX_EMAIL_LENGTH)
      return failCb(
        `Email must not exceed ${LoginData.#MAX_EMAIL_LENGTH} characters`,
      );
    if (!LoginData.#EMAIL_PATTERN.test(email))
      return failCb("Login user must be a valid email address or username");
    return true;
  }

  static #USERNAME_ALLOWED = /^[A-Za-z0-9._-]+$/;
  static #MIN_USERNAME_LENGTH = 3;
  static #MAX_USERNAME_LENGTH = 30;
  private validateUsername(
    failCb: (message: string) => boolean,
    username: string,
  ): boolean {
    if (
      username.length < LoginData.#MIN_USERNAME_LENGTH ||
      username.length > LoginData.#MAX_USERNAME_LENGTH
    )
      return failCb(
        `Username must be between ${LoginData.#MIN_USERNAME_LENGTH} and ${LoginData.#MAX_USERNAME_LENGTH} characters long`,
      );
    if (!LoginData.#USERNAME_ALLOWED.test(username))
      return failCb(
        "Username can only contain letters, digits, '.', '-' and '_'",
      );
    return true;
  }

  static #MAX_PASSWORD_LENGTH = 128;
  private validatePassword(password: unknown): boolean {
    const fail = (message: string) => {
      this.validationErrors.push(new InvalidLoginPasswordError(message));
      return false;
    };

    if (typeof password !== "string") return fail("Password must be a string");
    const normalized = password.normalize("NFKC");
    if (normalized === "") return fail("Password is required");
    if (normalized.length > LoginData.#MAX_PASSWORD_LENGTH)
      return fail(
        `Password must not exceed ${LoginData.#MAX_PASSWORD_LENGTH} characters`,
      );
    return true;
  }
}
