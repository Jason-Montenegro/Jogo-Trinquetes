import AppError from "../errors/AppError.ts";

export class InvalidLoginUsernameError extends AppError {
  constructor(why: string) {
    super("INVALID_LOGIN_USERNAME", `Invalid login username: ${why}`, 400);
  }
}

export class InvalidLoginPasswordError extends AppError {
  constructor(why: string) {
    super("INVALID_LOGIN_PASSWORD", `Invalid login password: ${why}`, 400);
  }
}
