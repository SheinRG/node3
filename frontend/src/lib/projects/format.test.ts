import { describe, expect, it } from "vitest";
import { formatEstimate, formatINR, formatRelativeTime } from "./format";

describe("formatINR", () => {
  it("uses Indian digit grouping and no decimals", () => {
    expect(formatINR(184000)).toBe("₹1,84,000");
    expect(formatINR(12345678.9)).toBe("₹1,23,45,679");
  });
});

describe("formatEstimate", () => {
  it("returns null when there is no usable total", () => {
    expect(formatEstimate(null)).toBeNull();
    expect(formatEstimate(0)).toBeNull();
    expect(formatEstimate(Number.NaN)).toBeNull();
    expect(formatEstimate(-5)).toBeNull();
    expect(formatEstimate(2500)).toBe("₹2,500");
  });
});

describe("formatRelativeTime", () => {
  const now = Date.parse("2026-06-15T12:00:00Z");
  const ago = (seconds: number) => new Date(now - seconds * 1000).toISOString();

  it("describes recent and older edits", () => {
    expect(formatRelativeTime(ago(10), now)).toBe("just now");
    expect(formatRelativeTime(ago(50), now)).toBe("1 minute ago");
    expect(formatRelativeTime(ago(5 * 60), now)).toBe("5 minutes ago");
    expect(formatRelativeTime(ago(3 * 3600), now)).toBe("3 hours ago");
    expect(formatRelativeTime(ago(26 * 3600), now)).toBe("yesterday");
    expect(formatRelativeTime(ago(14 * 86400), now)).toBe("2 weeks ago");
    expect(formatRelativeTime(ago(400 * 86400), now)).toBe("last year");
  });

  it("copes with bad input", () => {
    expect(formatRelativeTime("not a date", now)).toBe("recently");
  });
});
