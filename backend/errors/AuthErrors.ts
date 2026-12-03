import AppError from "./AppError.ts";

export class NotAdminError extends AppError {
  constructor() {
    super("NOT_ADMIN", "User is not an admin", 403);
  }
}

export class NotClientError extends AppError {
  constructor() {
    super("NOT_CLIENT", "User is not a client", 403);
  }
}

export class InvalidCredentialsError extends AppError {
  constructor() {
    super("INVALID_CREDENTIALS", "Invalid username or password", 401);
  }
}

export class NotAuthenticatedError extends AppError {
  constructor() {
    super("NOT_AUTHENTICATED", "Authentication required", 401);
  }
}

export class UserAlreadyExistsError extends AppError {
  constructor(username: string) {
    super(
      "USER_ALREADY_EXISTS",
      `A user with that username already exists: ${username}`,
      409,
    );
  }
}

export class InvalidCurrentPasswordError extends AppError {
  constructor(why: string) {
    super("INVALID_CURRENT_PASSWORD", `Invalid current password: ${why}`, 400);
  }
}

export class WrongCurrentPasswordError extends AppError {
  constructor() {
    super("WRONG_CURRENT_PASSWORD", "The current password is wrong", 403);
  }
}

export class EmailAlreadyInUseError extends AppError {
  constructor() {
    super("EMAIL_ALREADY_IN_USE", "Another user already has that email", 409);
  }
}
