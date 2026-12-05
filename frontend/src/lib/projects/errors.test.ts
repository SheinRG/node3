import { describe, expect, it } from "vitest";
import { z } from "zod";
import { PROJECT_MESSAGES, ProjectError, toProjectError } from "./errors";

describe("toProjectError", () => {
  it("passes ProjectErrors through untouched", () => {
    const original = new ProjectError("Custom", "invalid");
    expect(toProjectError(original)).toBe(original);
  });

  it("maps PostgREST codes", () => {
    expect(toProjectError({ code: "PGRST116", message: "0 rows" }).kind).toBe("not_found");
    expect(toProjectError({ code: "42501", message: "new row violates row-level security policy" }))
      .toMatchObject({ kind: "permission", message: PROJECT_MESSAGES.permission });
    expect(toProjectError({ code: "PGRST205", message: "Could not find the table" })).toMatchObject({
      kind: "setup",
      message: PROJECT_MESSAGES.setupTable,
    });
    expect(toProjectError({ code: "PGRST301", message: "JWT expired" }).kind).toBe("auth");
  });

  it("recognises network failures as retryable", () => {
    const fromFetch = toProjectError(new TypeError("Failed to fetch"));
    expect(fromFetch).toMatchObject({ kind: "network", retryable: true });
    const fromPostgrest = toProjectError({ message: "TypeError: fetch failed", code: "" });
    expect(fromPostgrest.kind).toBe("network");
  });

  it("maps storage errors", () => {
    expect(toProjectError({ name: "StorageApiError", message: "Bucket not found", status: 404 }).kind)
      .toBe("setup");
    expect(toProjectError({ name: "StorageApiError", message: "Object not found", status: 404 }).kind)
      .toBe("not_found");
    expect(toProjectError({ name: "StorageApiError", message: "Payload too large", statusCode: "413" }))
      .toMatchObject({ kind: "invalid", message: PROJECT_MESSAGES.tooLarge });
    expect(toProjectError({ message: "Unauthorized", status: 403 }).kind).toBe("permission");
  });

  it("maps zod and configuration errors without retry", () => {
    const zodError = z.object({ id: z.uuid() }).safeParse({ id: "nope" }).error;
    expect(toProjectError(zodError)).toMatchObject({ kind: "invalid", retryable: false });
    const notConfigured = Object.assign(new Error("x"), { name: "SupabaseNotConfiguredError" });
    expect(toProjectError(notConfigured).kind).toBe("setup");
  });

  it("falls back to a generic, retryable message", () => {
    expect(toProjectError("boom")).toMatchObject({ kind: "unknown", retryable: true });
    expect(toProjectError({ message: "oops", status: 503 })).toMatchObject({
      kind: "server",
      message: PROJECT_MESSAGES.server,
    });
  });
});
