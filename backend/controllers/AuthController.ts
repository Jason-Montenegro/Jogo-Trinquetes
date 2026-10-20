import { type CookieOptions, type Request, type Response } from "express";

import AuthService from "../services/AuthService.ts";
import LoginData from "../dtos/LoginData.ts";
import {
  SESSION_COOKIE,
  SESSION_DURATION_SECONDS,
} from "../models/SessionToken.ts";
import { handleError } from "../errors/handleError.ts";
import ClientData from "../dtos/ClientData.ts";

const sessionCookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: false, // change to predicate when deploying with https.
  path: "/",
};

const login = async (req: Request, res: Response) => {
  try {
    const { token, user } = await AuthService.login(
      new LoginData(req.body?.username, req.body?.password),
    );
    res.cookie(SESSION_COOKIE, token, {
      ...sessionCookieOptions,
      maxAge: SESSION_DURATION_SECONDS * 1000, // expressed in ms
    });
    res.status(200).json({ user });
  } catch (error) {
    handleError(error, res);
  }
};

const getSession = async (req: Request, res: Response) => {
  try {
    const user = await AuthService.getSession(req.cookies?.[SESSION_COOKIE]);
    res.status(200).json({ user });
  } catch (error) {
    handleError(error, res);
  }
};

const logout = (req: Request, res: Response) => {
  AuthService.logout(req.cookies?.[SESSION_COOKIE]);
  res.clearCookie(SESSION_COOKIE, sessionCookieOptions);
  res.status(200).json({ message: "Logged out successfully" });
};

const signup = async (req: Request, res: Response) => {
  try {
    // register the client
    const clientData = new ClientData(
      req.body.username,
      req.body.email,
      req.body.password,
      req.body.fullName,
      req.body.legalId,
      req.body.phoneNumber,
    );
    await AuthService.signupClient(clientData);

    // log the user in
    const { token, user } = await AuthService.login(
      new LoginData(clientData.userData.username, clientData.userData.password),
    );
    res.cookie(SESSION_COOKIE, token, {
      ...sessionCookieOptions,
      maxAge: SESSION_DURATION_SECONDS * 1000, // expressed in ms
    });
    res.status(201).json({ user });
  } catch (error) {
    handleError(error, res);
  }
};

export { getSession, login, logout, signup };
