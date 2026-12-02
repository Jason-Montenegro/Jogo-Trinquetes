import AppError from "../errors/AppError.ts";

export class InvalidFullNameError extends AppError {
  constructor(why: string) {
    super("INVALID_FULL_NAME", `Invalid full name: ${why}`, 400);
  }
}

export class InvalidLegalIdError extends AppError {
  constructor(why: string) {
    super("INVALID_LEGAL_ID", `Invalid legal ID: ${why}`, 400);
  }
}

export class InvalidPhoneNumberError extends AppError {
  constructor(why: string) {
    super("INVALID_PHONE_NUMBER", `Invalid phone number: ${why}`, 400);
  }
}

export class UnknownClientError extends AppError {
  constructor(username: string) {
    super("UNKNOWN_CLIENT", `Unknown client: ${username}`, 404);
  }
}
