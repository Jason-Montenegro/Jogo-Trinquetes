const MAX_LOGIN_LENGTH = 254;
const MAX_PASSWORD_LENGTH = 128;

// only checks presence and length: the login is a username or an email, whichever
export default class LoginData {
  public readonly login: string;
  public readonly password: string;
  public readonly invalidFields: string[] = [];

  constructor(login: unknown, password: unknown) {
    this.login = typeof login === "string" ? login.trim() : "";
    this.password = typeof password === "string" ? password : "";

    if (this.login === "" || this.login.length > MAX_LOGIN_LENGTH)
      this.invalidFields.push("username");
    if (this.password === "" || this.password.length > MAX_PASSWORD_LENGTH)
      this.invalidFields.push("password");
  }
}
