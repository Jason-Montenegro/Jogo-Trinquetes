import AppError from "./AppError.ts";

export class InvalidUsernameError extends AppError {
  constructor(why: string) {
    super("INVALID_USERNAME", `Invalid username: ${why}`, 400);
  }
}

export class InvalidEmailError extends AppError {
  constructor(why: string) {
    super("INVALID_EMAIL", `Invalid email: ${why}`, 400);
  }
}

export class InvalidPasswordError extends AppError {
  constructor(why: string) {
    super("INVALID_PASSWORD", `Invalid password: ${why}`, 400);
  }
}
