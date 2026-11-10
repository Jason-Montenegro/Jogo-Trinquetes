import { type NextFunction, type Request, type Response } from "express";

import AuthService from "../services/AuthService.ts";
import { SESSION_COOKIE } from "../models/SessionToken.ts";
import { NotClientError } from "../errors/AuthErrors.ts";
import { handleError } from "../errors/handleError.ts";

// middleware which validates that the user is a logged-in client
const requireClient = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = await AuthService.getSession(req.cookies?.[SESSION_COOKIE]);
    if (user.role !== "client") throw new NotClientError();
    res.locals.user = user;
    next();
  } catch (error) {
    handleError(error, res);
  }
};

export default requireClient;
