import { type CookieOptions, type Request, type Response } from "express";

import { recordAuditSafely } from "../repositories/AuditRepository.ts";
import AuthService from "../services/AuthService.ts";
import LoginData from "../dtos/LoginData.ts";
import {
  SESSION_COOKIE,
  SESSION_DURATION_SECONDS,
} from "../models/SessionToken.ts";
import { handleError } from "../errors/handleError.ts";
import ClientData from "../dtos/ClientData.ts";
import AccountUpdateData from "../dtos/AccountUpdateData.ts";

const sessionCookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: false, // change to predicate when deploying with https.
  path: "/",
};

const startSession = async (res: Response, loginData: LoginData) => {
  const { token, user } = await AuthService.login(loginData);
  res.cookie(SESSION_COOKIE, token, {
    ...sessionCookieOptions,
    maxAge: SESSION_DURATION_SECONDS * 1000, // expressed in ms
  });
  return user;
};

const login = async (req: Request, res: Response) => {
  try {
    const loginData = new LoginData(req.body?.username, req.body?.password);
    const user = await startSession(res, loginData);
    await recordAuditSafely(user.username, "auth.login");
    res.status(200).json({ user });
  } catch (error) {
    await recordAuditSafely(null, "auth.login_failed");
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

const getAccount = async (req: Request, res: Response) => {
  try {
    const account = await AuthService.getAccount(req.cookies?.[SESSION_COOKIE]);
    res.status(200).json({ account });
  } catch (error) {
    handleError(error, res);
  }
};

const updateAccount = async (req: Request, res: Response) => {
  try {
    const { account, changed } = await AuthService.updateAccount(
      req.cookies?.[SESSION_COOKIE],
      new AccountUpdateData(req.body ?? {}),
    );
    // only which fields changed, the values are personal data
    if (changed.length)
      await recordAuditSafely(
        account.username,
        "account.updated",
        account.username,
        { changed },
      );
    res.status(200).json({ account });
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
    const clientData = new ClientData(req.body ?? {});
    await AuthService.signupClient(clientData);
    const user = await startSession(
      res,
      new LoginData(clientData.userData.username, clientData.userData.password),
    );
    await recordAuditSafely(user.username, "auth.signup");
    res.status(201).json({ user });
  } catch (error) {
    handleError(error, res);
  }
};

export { getAccount, getSession, login, logout, signup, updateAccount };
