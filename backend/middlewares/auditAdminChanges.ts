import type { NextFunction, Request, Response } from "express";
import { recordAuditSafely } from "../repositories/AuditRepository.ts";

export function auditAdminChanges(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (
    req.path.startsWith("/api/v1/admin/") &&
    ["POST", "PUT", "PATCH", "DELETE"].includes(req.method)
  ) {
    res.once("finish", () => {
      const actor = res.locals.user?.username;
      if (!actor || res.statusCode >= 400) return;
      const path = req.path.slice("/api/v1/admin/".length);
      void recordAuditSafely(actor, `admin.${req.method.toLowerCase()}`, path, {
        status: res.statusCode,
      });
    });
  }
  next();
}
