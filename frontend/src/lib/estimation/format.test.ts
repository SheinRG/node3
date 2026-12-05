import { describe, expect, it } from "vitest";
import {
  formatINR,
  formatINRRange,
  formatINRWithBand,
  formatLitres,
  formatNumber,
  formatRate,
  formatRft,
  formatSqft,
} from "./format";

describe("formatINR", () => {
  it("uses Indian digit grouping (lakh / crore)", () => {
    expect(formatINR(184000)).toBe("₹1,84,000");
    expect(formatINR(12345678)).toBe("₹1,23,45,678");
    expect(formatINR(999)).toBe("₹999");
    expect(formatINR(100000)).toBe("₹1,00,000");
  });

  it("rounds to whole rupees and never prints -₹0 or NaN", () => {
    expect(formatINR(999.6)).toBe("₹1,000");
    expect(formatINR(0)).toBe("₹0");
    expect(formatINR(-0.3)).toBe("₹0");
    expect(formatINR(Number.NaN)).toBe("₹0");
    expect(formatINR(Number.POSITIVE_INFINITY)).toBe("₹0");
  });

  it("can show paise when asked", () => {
    expect(formatINR(14.5, 2)).toBe("₹14.5");
    expect(formatRate(2200, "rft")).toBe("₹2,200/rft");
    expect(formatRate(14.25, "sqft")).toBe("₹14.25/sqft");
  });
});

describe("unit formatters", () => {
  it("formats numbers, areas, lengths and litres", () => {
    expect(formatNumber(1234567.891)).toBe("12,34,567.89");
    expect(formatNumber(5)).toBe("5");
    expect(formatSqft(412)).toBe("412 sqft");
    expect(formatSqft(412.37)).toBe("412.4 sqft");
    expect(formatSqft(123456)).toBe("1,23,456 sqft");
    expect(formatRft(24.5)).toBe("24.5 rft");
    expect(formatLitres(7.2133)).toBe("7.21 L");
  });

  it("formats totals with the accuracy band and as a range", () => {
    expect(formatINRWithBand(184000, 10)).toBe("₹1,84,000 (±10%)");
    expect(formatINRWithBand(184000, 15)).toBe("₹1,84,000 (±15%)");
    expect(formatINRRange(165600, 202400)).toBe("₹1,65,600 – ₹2,02,400");
  });
});
