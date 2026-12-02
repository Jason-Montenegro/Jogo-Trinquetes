// Client-side checks for the login and register forms, and the messages shown to the user.
// The backend is the source of truth: these rules mirror backend/dtos/UserData.ts and
// backend/dtos/ClientData.ts so the user gets feedback before sending the form.
// Backend error messages are in English and meant for logs, they are never shown to the user.

const USERNAME_PATTERN = /^[A-Za-z0-9._-]{3,30}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL_LENGTH = 254;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;
const MAX_FULL_NAME_LENGTH = 150;
const LEGAL_ID_PATTERN =
  /^[1-9]-?\d{4}-?\d{4}$|^[1-9]\d{10,11}$|^(?=.*[A-Z])[A-Z0-9]{6,12}$/;
const PHONE_NUMBER_PATTERN = /^[245678]\d{7}$/;

export type RegisterForm = {
  username: string;
  email: string;
  password: string;
  passwordConfirm: string;
  fullName: string;
  legalId: string;
  phoneNumber: string;
};

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

// keys are the form fields that FIELD_BY_CODE maps the backend error codes to
const FIELD_MESSAGES: Record<keyof RegisterForm, string> = {
  username:
    "El usuario debe tener entre 3 y 30 caracteres: letras, números, punto, guion o guion bajo.",
  email: "Ingresa un correo electrónico válido.",
  password: `La contraseña debe tener entre ${MIN_PASSWORD_LENGTH} y ${MAX_PASSWORD_LENGTH} caracteres.`,
  passwordConfirm: "Las contraseñas no coinciden.",
  fullName: `Ingresa tu nombre completo (máximo ${MAX_FULL_NAME_LENGTH} caracteres).`,
  legalId:
    "Ingresa una cédula (9 dígitos), DIMEX (11 o 12 dígitos) o pasaporte (6 a 12 letras y números).",
  phoneNumber:
    "Ingresa un teléfono de 8 dígitos que empiece con 2, 4, 5, 6, 7 u 8.",
};

export function validateRegisterForm(
  form: RegisterForm,
): FieldErrors<RegisterForm> {
  const email = form.email.trim();
  const legalId = form.legalId.trim().toUpperCase();
  const fullName = form.fullName.trim();
  const invalid: Record<keyof RegisterForm, boolean> = {
    username: !USERNAME_PATTERN.test(form.username.trim()),
    email: email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email),
    password:
      form.password.length < MIN_PASSWORD_LENGTH ||
      form.password.length > MAX_PASSWORD_LENGTH,
    passwordConfirm: form.passwordConfirm !== form.password,
    fullName: fullName === "" || fullName.length > MAX_FULL_NAME_LENGTH,
    legalId: !LEGAL_ID_PATTERN.test(legalId),
    phoneNumber: !PHONE_NUMBER_PATTERN.test(form.phoneNumber.trim()),
  };
  return fieldErrorsFrom(
    (Object.keys(invalid) as (keyof RegisterForm)[]).filter((f) => invalid[f]),
  );
}

export function fieldErrorsFrom(fields: string[]): FieldErrors<RegisterForm> {
  const errors: FieldErrors<RegisterForm> = {};
  for (const field of fields) {
    if (field in FIELD_MESSAGES) {
      const key = field as keyof RegisterForm;
      errors[key] = FIELD_MESSAGES[key];
    }
  }
  return errors;
}

// backend validation error codes and the form field each one belongs to
const FIELD_BY_CODE: Record<string, keyof RegisterForm> = {
  INVALID_USERNAME: "username",
  INVALID_EMAIL: "email",
  INVALID_PASSWORD: "password",
  INVALID_FULL_NAME: "fullName",
  INVALID_LEGAL_ID: "legalId",
  INVALID_PHONE_NUMBER: "phoneNumber",
  INVALID_LOGIN_USERNAME: "username",
  INVALID_LOGIN_PASSWORD: "password",
};

const CODE_MESSAGES: Record<string, string> = {
  VALIDATION_FAILED: "Revisa los campos marcados.",
  INVALID_CREDENTIALS: "El usuario o la contraseña son incorrectos.",
  USER_ALREADY_EXISTS:
    "Ya existe una cuenta con ese usuario, correo o identificación.",
  DUPLICATE_RECORD:
    "Ya existe una cuenta con ese usuario, correo o identificación.",
  EMAIL_ALREADY_IN_USE: "Ya existe otra cuenta con ese correo electrónico.",
  WRONG_CURRENT_PASSWORD: "La contraseña actual es incorrecta.",
};
const FALLBACK_MESSAGE = "No se pudo completar la solicitud. Intenta de nuevo.";

// a network failure or an unexpected error has no body, so it gets the fallback message
export function authErrorFrom(error: unknown): {
  message: string;
  fields: string[];
} {
  const data = (error as { data?: ApiAuthError } | undefined)?.data;
  const code = data?.error?.code;
  const fields = (data?.error?.errors ?? [])
    .map((e) => FIELD_BY_CODE[e.code])
    .filter((field) => field !== undefined);
  return {
    message: (code && CODE_MESSAGES[code]) || FALLBACK_MESSAGE,
    fields,
  };
}

// "Mi cuenta": the client changes its email and phone; a new email needs the current password
export type AccountForm = {
  email: string;
  phoneNumber: string;
  currentPassword: string;
};

const ACCOUNT_MESSAGES: Record<keyof AccountForm, string> = {
  email: FIELD_MESSAGES.email,
  phoneNumber: FIELD_MESSAGES.phoneNumber,
  currentPassword: "Ingresa tu contraseña actual para cambiar el correo.",
};

const ACCOUNT_FIELD_BY_CODE: Record<string, keyof AccountForm> = {
  INVALID_EMAIL: "email",
  INVALID_PHONE_NUMBER: "phoneNumber",
  INVALID_CURRENT_PASSWORD: "currentPassword",
  WRONG_CURRENT_PASSWORD: "currentPassword",
  EMAIL_ALREADY_IN_USE: "email",
};

const accountFieldErrors = (fields: (keyof AccountForm)[]) =>
  Object.fromEntries(
    fields.map((field) => [field, ACCOUNT_MESSAGES[field]]),
  ) as FieldErrors<AccountForm>;

// spaces and dashes are allowed in the phone, like on the backend
export const normalizePhoneNumber = (phone: string) =>
  phone.trim().replace(/[\s-]/g, "");

export function validateAccountForm(
  form: AccountForm,
  emailChanged: boolean,
): FieldErrors<AccountForm> {
  const email = form.email.trim();
  const invalid: Record<keyof AccountForm, boolean> = {
    email: email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email),
    phoneNumber: !PHONE_NUMBER_PATTERN.test(
      normalizePhoneNumber(form.phoneNumber),
    ),
    currentPassword: emailChanged && form.currentPassword === "",
  };
  return accountFieldErrors(
    (Object.keys(invalid) as (keyof AccountForm)[]).filter((f) => invalid[f]),
  );
}

export function accountErrorFrom(error: unknown): {
  message: string;
  fields: FieldErrors<AccountForm>;
} {
  const data = (error as { data?: ApiAuthError } | undefined)?.data;
  const code = data?.error?.code;
  const codes = [code, ...(data?.error?.errors ?? []).map((e) => e.code)];
  const fields = codes
    .map((c) => (c ? ACCOUNT_FIELD_BY_CODE[c] : undefined))
    .filter((field) => field !== undefined);
  const fieldErrors = accountFieldErrors(fields);
  // these two have a more precise message than the generic one of the field
  if (code === "WRONG_CURRENT_PASSWORD")
    fieldErrors.currentPassword = CODE_MESSAGES.WRONG_CURRENT_PASSWORD;
  if (code === "EMAIL_ALREADY_IN_USE")
    fieldErrors.email = CODE_MESSAGES.EMAIL_ALREADY_IN_USE;
  return {
    message: (code && CODE_MESSAGES[code]) || FALLBACK_MESSAGE,
    fields: fieldErrors,
  };
}
