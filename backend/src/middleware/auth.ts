import type { RequestHandler, Response } from "express";

/**
 * There are no user accounts: the app stores projects in the browser. AI
 * calls are rate-limited per client IP instead, stored in `res.locals.userId`.
 */
export function identifyClient(): RequestHandler {
  return (req, res, next) => {
    res.locals.userId = req.ip ?? req.socket.remoteAddress ?? "unknown";
    next();
  };
}

/** The caller's rate-limit key. Only call this after identifyClient. */
export function getUserId(res: Response): string {
  const id: unknown = res.locals.userId;
  return typeof id === "string" ? id : "unknown";
}
