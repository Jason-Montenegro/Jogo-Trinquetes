export class InvalidCredentialsError extends Error {
  constructor() {
    super("Invalid username or password");
  }
}

export class NotAuthenticatedError extends Error {
  constructor() {
    super("Authentication required");
  }
}

export class NotAdminError extends Error {
  constructor() {
    super("Administrator permissions required");
  }
}

export class InvalidUserDataError extends Error {
  public readonly invalidFields: string[];

  constructor(invalidFields: string[]) {
    super(`Missing or invalid user data: ${invalidFields.join(", ")}`);
    this.invalidFields = invalidFields;
  }
}

export class InvalidClientDataError extends Error {
  public readonly invalidFields: string[];

  constructor(invalidFields: string[]) {
    super(`Missing or invalid client data: ${invalidFields.join(", ")}`);
    this.invalidFields = invalidFields;
  }
}

export class UserAlreadyExistsError extends Error {
  constructor() {
    super("A user with that username or email already exists");
  }
}
