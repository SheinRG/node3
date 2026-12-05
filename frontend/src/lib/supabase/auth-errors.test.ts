import { AuthApiError, AuthRetryableFetchError } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { authErrorMessage, isNetworkAuthError, NETWORK_MESSAGE } from "./auth-errors";

describe("authErrorMessage", () => {
  it("maps the common Supabase errors by code", () => {
    expect(authErrorMessage(new AuthApiError("Invalid login credentials", 400, "invalid_credentials")))
      .toBe("Email or password is incorrect.");
    expect(authErrorMessage(new AuthApiError("User already registered", 422, "user_already_exists")))
      .toMatch(/already exists/);
    expect(authErrorMessage(new AuthApiError("Email not confirmed", 400, "email_not_confirmed")))
      .toMatch(/confirm your email/);
    expect(authErrorMessage({ code: "over_email_send_rate_limit", status: 429 })).toMatch(/too many emails/);
  });

  it("falls back to message matching when there is no code", () => {
    expect(authErrorMessage({ message: "Invalid login credentials" })).toBe("Email or password is incorrect.");
    expect(authErrorMessage({ message: "User already registered" })).toMatch(/already exists/);
    expect(authErrorMessage({ message: "Too many requests", status: 429 })).toMatch(/Too many attempts/);
  });

  it("explains network failures", () => {
    const err = new AuthRetryableFetchError("Failed to fetch", 0);
    expect(isNetworkAuthError(err)).toBe(true);
    expect(authErrorMessage(err)).toBe(NETWORK_MESSAGE);
    expect(authErrorMessage(new TypeError("Failed to fetch"))).toBe(NETWORK_MESSAGE);
  });

  it("keeps short readable server messages and hides odd ones", () => {
    expect(authErrorMessage({ message: "Password should be at least 6 characters" })).toBe(
      "Password should be at least 6 characters.",
    );
    expect(authErrorMessage({ message: "{\"error\":\"x\"}" })).toBe("Something went wrong. Please try again.");
    expect(authErrorMessage(null)).toBe("Something went wrong. Please try again.");
  });
});
