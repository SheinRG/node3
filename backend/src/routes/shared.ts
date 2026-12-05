import express, { type RequestHandler } from "express";
import { rateLimited } from "../lib/http-error.js";
import type { RateLimiter } from "../lib/rate-limiter.js";

/** Everything an AI route needs besides its provider. */
export interface AiRouteDeps {
  auth: RequestHandler;
  limiter: RateLimiter;
  limitPerHour: number;
  timeoutMs: number;
}

/**
 * JSON body parser for the AI routes (photos are sent as base64, so the limit
 * is high). It runs after auth, so anonymous callers never make us parse 15 MB.
 */
export const jsonBody = express.json({ limit: "15mb" });

/** Counts one AI call for this user or throws a 429 with a friendly message. */
export function consumeQuota(deps: AiRouteDeps, userId: string, label: string): void {
  const result = deps.limiter.consume(userId);
  if (result.allowed) return;
  const minutes = Math.ceil(result.retryAfterSeconds / 60);
  const wait = minutes <= 1 ? "a minute" : `${minutes} minutes`;
  throw rateLimited(
    result.retryAfterSeconds,
    `You have used all ${deps.limitPerHour} ${label} for this hour. Try again in ${wait}.`,
  );
}
