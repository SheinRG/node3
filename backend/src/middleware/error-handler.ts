import type { NextFunction, Request, RequestHandler, Response } from "express";
import { HttpError, toErrorBody } from "../lib/http-error.js";

/** body-parser attaches `type` and `status` to the errors it throws. */
function isBodyParserError(error: unknown): error is { type: string; status: number } {
  return (
    typeof error === "object" &&
    error !== null &&
    "type" in error &&
    typeof error.type === "string" &&
    "status" in error &&
    typeof error.status === "number"
  );
}

function toHttpError(error: unknown): HttpError {
  if (error instanceof HttpError) return error;
  if (isBodyParserError(error)) {
    if (error.type === "entity.too.large") {
      return new HttpError(413, "payload_too_large", "The image is too large. Please use a smaller photo.");
    }
    if (error.type === "entity.parse.failed") {
      return new HttpError(400, "invalid_json", "The request body is not valid JSON.");
    }
    return new HttpError(400, "invalid_request", "The request body could not be read.");
  }
  console.error("Unexpected error:", error);
  return new HttpError(500, "internal_error", "Something went wrong on our side. Please try again.");
}

export const notFound: RequestHandler = (req) => {
  throw new HttpError(404, "not_found", `No endpoint at ${req.method} ${req.path}`);
};

/** Formats every error as { error: { code, message, ... } }. Must be registered last. */
export function errorHandler(error: unknown, _req: Request, res: Response, next: NextFunction) {
  if (res.headersSent) {
    next(error);
    return;
  }
  const httpError = toHttpError(error);
  const retryAfter = httpError.extra.retryAfterSeconds;
  if (typeof retryAfter === "number") res.setHeader("Retry-After", String(retryAfter));
  res.status(httpError.status).json(toErrorBody(httpError));
}
