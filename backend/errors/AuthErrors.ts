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
