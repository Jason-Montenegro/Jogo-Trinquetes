import express from "express";
import { Router } from "express";

import {
  getSession,
  login,
  logout,
  signup,
} from "../controllers/AuthController.ts";

/*
Auth routes. All public, no session needed to call them.
Sessions live in an httpOnly cookie named "session".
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
Errors: 400 INVALID_DATA (with "fields": ["username"] or ["password"]) when a field is missing or empty.
        401 UNAUTHENTICATED ("Invalid username or password") for wrong credentials.
Side effects: creates a session and sets the session cookie.
*/
AuthRouter.post("/login", login);

/*
GET /api/v1/auth/session

Checks whether the caller is still logged in. Use when loading the app.

Receives: the session cookie as a header (no body).
Returns 200: { user: { username, email, role } }
Errors: 401 UNAUTHENTICATED if there is no valid session.
Side effects: none (read only).
*/
AuthRouter.get("/session", getSession);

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
  username: string, // required
  email: string, // required
  password: string, // required
  fullName: string, // required
  legalId: string, // required
  phoneNumber: string, // required
}

Returns 201: { user: { username, email, role } }, role is always "client"
         and sets the "session" cookie (httpOnly, sameSite=lax, 8 hours), so the new client is logged in.
Errors: 400 INVALID_DATA (with "fields", e.g. ["email", "legalId"]) when a field is missing or invalid.
        409 CONFLICT when the username, email or legal id is already registered.
Side effects: creates the user and client rows (category "regular"), a session and sets the session cookie.
*/
AuthRouter.post("/signup", signup);

export default AuthRouter;
