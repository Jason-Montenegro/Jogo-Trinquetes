// only the status codes this backend actually sends, add new ones here when a route needs them
type SuccessStatusCode =
  | 200 // OK
  | 201; // Created

type ErrorStatusCode =
  | 400 // Bad Request
  | 401 // Unauthorized
  | 403 // Forbidden
  | 404 // Not Found
  | 409 // Conflict
  | 500; // Internal Server Error

type HttpStatusCode = SuccessStatusCode | ErrorStatusCode;

export type { SuccessStatusCode, ErrorStatusCode };
export type { HttpStatusCode as default };
