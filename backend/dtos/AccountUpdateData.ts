import Dto from "./Dto.ts";
import { parseEmail } from "./UserData.ts";
import { parsePhoneNumber } from "./ClientData.ts";

// body of PATCH /api/v1/auth/account
export default class AccountUpdateData extends Dto {
  public readonly email: string;
  public readonly phoneNumber: string;
  // only checked against the stored hash when the email changes
  public readonly currentPassword: string;

  constructor(body: {
    email?: unknown;
    phoneNumber?: unknown;
    currentPassword?: unknown;
  }) {
    super();
    this.email = parseEmail(body.email, this.validationErrors) ?? "";
    this.phoneNumber =
      parsePhoneNumber(body.phoneNumber, this.validationErrors) ?? "";
    this.currentPassword =
      typeof body.currentPassword === "string"
        ? body.currentPassword.normalize("NFKC")
        : "";
  }
}
