import type { RequestHandler, Response } from "express";
import { HttpError, notConfigured, unauthorized } from "../lib/http-error.js";
import type { TokenVerifier } from "../lib/supabase-auth.js";

/** Extracts the token from an "Authorization: Bearer <token>" header. */
export function readBearerToken(header: string | undefined): string | null {
  const match = /^Bearer\s+(\S+)\s*$/i.exec(header ?? "");
  return match?.[1] ?? null;
}

/**
 * Requires a valid Supabase access token and stores the user id in
 * `res.locals.userId`. `verify` is null when Supabase is not configured.
 */
export function requireAuth(verify: TokenVerifier | null): RequestHandler {
  return async (req, res, next) => {
    if (!verify) {
      throw notConfigured("Sign-in is not configured on this server, so AI features are off.");
    }
    const token = readBearerToken(req.headers.authorization);
    if (!token) throw unauthorized();

    const result = await verify(token);
    if (!result.ok) {
      if (result.reason === "unavailable") {
        throw new HttpError(503, "auth_unavailable", "We could not reach the sign-in service. Please try again.");
      }
      throw unauthorized("Your session has expired. Please sign in again.");
    }
    res.locals.userId = result.userId;
    next();
  };
}

/** The signed-in user's id. Only call this after requireAuth. */
export function getUserId(res: Response): string {
  const userId = res.locals.userId;
  if (!userId) throw unauthorized();
  return userId;
}
