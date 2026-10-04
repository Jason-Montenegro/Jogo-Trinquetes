// account credential constraints
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;
const MAX_EMAIL_LENGTH = 254;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_PATTERN = /^[A-Za-z0-9._-]{3,30}$/;

export default class UserData {
  public readonly username: string;
  public readonly email: string;
  public readonly password: string;
  public readonly invalidFields: string[] = [];

  constructor(username: unknown, email: unknown, password: unknown) {
    this.username = typeof username === "string" ? username.trim() : "";
    this.email = typeof email === "string" ? email.trim().toLowerCase() : "";
    this.password = typeof password === "string" ? password : "";

    if (!USERNAME_PATTERN.test(this.username))
      this.invalidFields.push("username");
    if (this.email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(this.email))
      this.invalidFields.push("email");
    if (
      this.password.length < MIN_PASSWORD_LENGTH ||
      this.password.length > MAX_PASSWORD_LENGTH
    )
      this.invalidFields.push("password");
  }
}
