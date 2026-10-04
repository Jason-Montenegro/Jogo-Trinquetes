import { type Request } from "express";

const MAX_LOGIN_LENGTH = 254;
const MAX_PASSWORD_LENGTH = 128;

export default class LoginData {
  public readonly username?: string; // user name or email, whichever
  public readonly password?: string;
  public readonly missingFields: string[] = [];

  constructor(req: Request) {
    const body = req.body ?? {};

    if (
      typeof body.username !== "string" ||
      body.username.trim() === "" ||
      body.username.length > MAX_LOGIN_LENGTH
    ) {
      this.missingFields.push("username");
    }
    if (
      typeof body.password !== "string" ||
      body.password === "" ||
      body.password.length > MAX_PASSWORD_LENGTH
    ) {
      this.missingFields.push("password");
    }
    this.username = body.username?.trim?.();
    this.password = body.password;
  }
}
