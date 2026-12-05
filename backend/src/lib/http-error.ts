/**
 * Every error the API sends has the same JSON shape:
 *   { "error": { "code": "rate_limited", "message": "...", ...extra } }
 * Throw an HttpError anywhere in a route and the error middleware formats it.
 */

export type ErrorCode =
  | "invalid_request"
  | "invalid_json"
  | "payload_too_large"
  | "unauthorized"
  | "not_found"
  | "rate_limited"
  | "not_configured"
  | "auth_unavailable"
  | "provider_error"
  | "ai_timeout"
  | "internal_error";

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
    /** Extra fields merged into the error body, e.g. { retryAfterSeconds: 60 } */
    readonly extra: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export function toErrorBody(error: HttpError) {
  return { error: { code: error.code, message: error.message, ...error.extra } };
}

export const badRequest = (message: string) => new HttpError(400, "invalid_request", message);

export const unauthorized = (message = "Please sign in to use this feature.") =>
  new HttpError(401, "unauthorized", message);

export const rateLimited = (retryAfterSeconds: number, message: string) =>
  new HttpError(429, "rate_limited", message, { retryAfterSeconds });

export const notConfigured = (message: string) => new HttpError(503, "not_configured", message);

export const providerError = (message: string) => new HttpError(502, "provider_error", message);

export const aiTimeout = () =>
  new HttpError(
    504,
    "ai_timeout",
    "The AI took too long to answer. Please try again in a moment.",
  );
