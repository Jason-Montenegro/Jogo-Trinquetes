import type ErrorCode from "./ErrorCode.ts";
import type HttpStatusCode from "./HttpStatusCode.ts";

export default abstract class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly httpStatus: HttpStatusCode;
  public readonly message: string;

  constructor(code: ErrorCode, message: string, httpStatus: HttpStatusCode) {
    super(message);
    this.code = code;
    this.message = message;
    this.httpStatus = httpStatus;
  }
}
