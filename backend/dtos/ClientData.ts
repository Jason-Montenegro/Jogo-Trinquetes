import UserData from "./UserData.ts";

// cédula: 9 digits, dashes (1-0234-0567) are accepted and stripped before storing
const CEDULA_PATTERN = /^[1-9]-?\d{4}-?\d{4}$/;
// DIMEX: 11 or 12 digits, no leading zero
const DIMEX_PATTERN = /^[1-9]\d{10,11}$/;
// passport: 6-12 alphanumeric characters with at least one letter
const PASSPORT_PATTERN = /^(?=.*[A-Z])[A-Z0-9]{6,12}$/;
const LEGAL_ID_PATTERN = new RegExp(
  `${CEDULA_PATTERN.source}|${DIMEX_PATTERN.source}|${PASSPORT_PATTERN.source}`,
);
// 8 digits, no country code, costa rican pattern
const PHONE_NUMBER_PATTERN = /^[245678]\d{7}$/;
// cliente.nombre_completo is varchar(150)
const MAX_FULL_NAME_LENGTH = 150;

export default class ClientData {
  public readonly userData: UserData;
  public readonly fullName: string;
  public readonly legalId: string;
  public readonly phoneNumber: string;
  public readonly invalidFields: string[] = [];

  constructor(
    username: unknown,
    email: unknown,
    password: unknown,
    fullName: unknown,
    legalId: unknown,
    phoneNumber: unknown,
  ) {
    this.userData = new UserData(username, email, password);
    this.invalidFields.push(...this.userData.invalidFields);

    this.fullName = typeof fullName === "string" ? fullName.trim() : "";
    this.legalId =
      typeof legalId === "string"
        ? legalId.trim().toUpperCase().replaceAll("-", "")
        : "";
    this.phoneNumber =
      typeof phoneNumber === "string" ? phoneNumber.trim() : "";

    // field names match the request body keys so the frontend can map them to inputs
    if (this.fullName === "" || this.fullName.length > MAX_FULL_NAME_LENGTH)
      this.invalidFields.push("fullName");
    if (!LEGAL_ID_PATTERN.test(this.legalId))
      this.invalidFields.push("legalId");
    if (!PHONE_NUMBER_PATTERN.test(this.phoneNumber))
      this.invalidFields.push("phoneNumber");
  }
}
