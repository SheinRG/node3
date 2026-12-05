import { describe, expect, it } from "vitest";
import { authCallbackUrl, isAuthPage, isProtectedPath, safeNextPath } from "./routes";

describe("route rules", () => {
  it("protects the dashboard and editor only", () => {
    expect(isProtectedPath("/dashboard")).toBe(true);
    expect(isProtectedPath("/project/abc")).toBe(true);
    expect(isProtectedPath("/projects-gallery")).toBe(false);
    expect(isProtectedPath("/")).toBe(false);
    expect(isProtectedPath("/try-sample")).toBe(false);
  });

  it("recognises auth pages", () => {
    expect(isAuthPage("/login")).toBe(true);
    expect(isAuthPage("/signup")).toBe(true);
    expect(isAuthPage("/loginx")).toBe(false);
  });
});

describe("safeNextPath", () => {
  it("keeps same-origin paths with their query", () => {
    expect(safeNextPath("/project/123?sample=house-1")).toBe("/project/123?sample=house-1");
    expect(safeNextPath("/dashboard")).toBe("/dashboard");
  });

  it("rejects open redirects and loops", () => {
    expect(safeNextPath("https://evil.com")).toBe("/dashboard");
    expect(safeNextPath("//evil.com/x")).toBe("/dashboard");
    expect(safeNextPath("/\\evil.com")).toBe("/dashboard");
    expect(safeNextPath("/login?next=/x")).toBe("/dashboard");
    expect(safeNextPath("/auth/callback")).toBe("/dashboard");
    expect(safeNextPath(null)).toBe("/dashboard");
    expect(safeNextPath("", "/")).toBe("/");
  });

  it("builds callback URLs with an encoded next path", () => {
    expect(authCallbackUrl("https://facade.app", "/dashboard?upgrade=password")).toBe(
      "https://facade.app/auth/callback?next=%2Fdashboard%3Fupgrade%3Dpassword",
    );
  });
});
