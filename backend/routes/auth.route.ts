import express from "express";
import { Router } from "express";

import {
  getAccount,
  getSession,
  login,
  logout,
  signup,
  updateAccount,
} from "../controllers/AuthController.ts";

/*
Auth routes. All public except GET and PATCH /account, which need a client session.
Sessions live in an httpOnly cookie named "session".

Every error response has the shape:
{ error: { code, message, errors?: [{ code, message }] } }
- code is a stable identifier (e.g. "INVALID_CREDENTIALS"), the frontend maps it to a Spanish message
- message is English and meant for logs, never shown to the user
- errors only comes with code VALIDATION_FAILED (400) and lists every invalid field, one entry each
Errors on every route: 400 MALFORMED_JSON for an unparseable JSON body, 500 INTERNAL_ERROR for unexpected failures.
*/
const AuthRouter: Router = Router();

AuthRouter.use(express.json());

/*
POST /api/v1/auth/login

Logs in. Works for admins and clients, the role in the response says which one it is.

Receives (JSON body):
{
  username: string, // username or email, required
  password: string, // required
}

Returns 200: { user: { username, email, role } }, role is "admin" | "client"
         and sets the "session" cookie (httpOnly, sameSite=lax, 8 hours).
Errors: 400 VALIDATION_FAILED, errors has INVALID_LOGIN_USERNAME and/or INVALID_LOGIN_PASSWORD
            when a field is missing, empty or malformed (the login must look like a valid username or email,
            password max 128 chars).
        401 INVALID_CREDENTIALS for an unknown user or a wrong password (same response for both).
Side effects: creates a session and sets the session cookie.
*/
AuthRouter.post("/login", login);

/*
GET /api/v1/auth/session

Checks whether the caller is still logged in. Use when loading the app.

Receives: the session cookie as a header (no body).
Returns 200: { user: { username, email, role } }
Errors: 401 NOT_AUTHENTICATED if there is no valid session (missing, expired, logged out or the user no longer exists).
Side effects: none (read only).
*/
AuthRouter.get("/session", getSession);

/*
GET /api/v1/auth/account

Profile of the logged-in client, for the "Mi cuenta" page.

Receives: the session cookie as a header (no body).
Returns 200: { account: { username, email, legalId, fullName, phoneNumber, categoryName } }
         phoneNumber is "" when the client has none, categoryName is "regular" | "frecuente".
Errors: 401 NOT_AUTHENTICATED if there is no valid session.
        403 NOT_CLIENT if the session belongs to an admin.
Side effects: none (read only).
*/
AuthRouter.get("/account", getAccount);

/*
PATCH /api/v1/auth/account

The logged-in client changes its own email and phone number from "Mi cuenta".

Receives (JSON body):
{
  email: string, // required, same rules as signup
  phoneNumber: string, // required, same rules as signup
  currentPassword?: string, // required only when the email changes
}

Returns 200: { account } with the same shape as GET /account.
Errors: 400 VALIDATION_FAILED, errors has INVALID_EMAIL, INVALID_PHONE_NUMBER and/or
            INVALID_CURRENT_PASSWORD (email changed without currentPassword).
        401 NOT_AUTHENTICATED if there is no valid session.
        403 NOT_CLIENT if the session belongs to an admin.
        403 WRONG_CURRENT_PASSWORD when the email changes and the password does not match.
        409 EMAIL_ALREADY_IN_USE when another user has that email.
Side effects: updates usuario.correo and cliente.telefono and records "account.updated"
              in the audit log with the names of the changed fields. The session stays valid.
*/
AuthRouter.patch("/account", updateAccount);

/*
POST /api/v1/auth/logout

Logs out and clears the session cookie.

Receives: the session cookie as a header (no body).
Returns 200: { message: "Logged out successfully" }, even without a session.
Side effects: clears the cookie and invalidates the session token.
              The invalidation list is in memory, so after a backend restart a logged-out
              token is valid again until it expires.
*/
AuthRouter.post("/logout", logout);

/*
POST /api/v1/auth/signup

Signs up a new client user.

Receives (JSON body):
{
  username: string, // required, 3-30 chars: letters, digits, '.', '-', '_'
                    // no consecutive symbols, cannot start or end with a symbol
  email: string, // required, valid email, max 254 chars
  password: string, // required, 8-128 chars, not only spaces, not a common password
  fullName: string, // required, at least two words of letters, max 150 chars
  legalId: string, // required, cédula (9 digits), DIMEX (11-12 digits) or passport (6-12 letters/digits),
                   // dashes are removed before saving
  phoneNumber: string, // required, 8 digits starting with 2, 4, 5, 6, 7 or 8, spaces and dashes are removed
}

Returns 201: { user: { username, email, role } }, role is always "client"
         and sets the "session" cookie (httpOnly, sameSite=lax, 8 hours), so the new client is logged in.
Errors: 400 VALIDATION_FAILED, errors has one entry per invalid field:
            INVALID_USERNAME, INVALID_EMAIL, INVALID_PASSWORD, INVALID_FULL_NAME, INVALID_LEGAL_ID, INVALID_PHONE_NUMBER
        409 USER_ALREADY_EXISTS when the username or email is already registered.
        409 DUPLICATE_RECORD when the legal id is already registered.
Side effects: creates the user and client rows (category "regular"), a session and sets the session cookie.
*/
AuthRouter.post("/signup", signup);

export default AuthRouter;
