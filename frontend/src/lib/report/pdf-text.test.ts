import { describe, expect, it } from "vitest";
import { maskLabelPoint } from "./label-point";
import { rectMask } from "@/lib/estimation/test-helpers";
import { pdfSafe, pdfText } from "./pdf-text";

describe("pdfText", () => {
  it("replaces the rupee sign and arrows the standard fonts cannot draw", () => {
    expect(pdfText("₹1,84,000 (±10%)")).toBe("Rs. 1,84,000 (±10%)");
    expect(pdfText("8 L × ₹380/L = ₹3,040")).toBe("8 L × Rs. 380/L = Rs. 3,040");
    expect(pdfText("7.21 L → 2 × 4 L")).toBe("7.21 L -> 2 × 4 L");
    expect(pdfText("₹1,65,600 – ₹2,02,400")).toBe("Rs. 1,65,600 – Rs. 2,02,400");
  });

  it("keeps WinAnsi characters and drops the rest", () => {
    expect(pdfText("412 sqft ÷ 120 sqft/L · “Café” — ok…")).toBe("412 sqft ÷ 120 sqft/L · “Café” — ok…");
    expect(pdfText("Home 🏠 घर")).toBe("Home ");
    expect(pdfText("plain ascii")).toBe("plain ascii");
  });

  it("maps every string in nested data", () => {
    const value = pdfSafe({ a: "₹5", b: [{ c: "x → y" }], n: 3, z: null });
    expect(value).toEqual({ a: "Rs. 5", b: [{ c: "x -> y" }], n: 3, z: null });
  });
});

describe("maskLabelPoint", () => {
  it("returns null for an empty mask", () => {
    expect(maskLabelPoint(rectMask(10, 10, 0, 0, 0, 0))).toBeNull();
  });

  it("centres the label in a wide rectangle", () => {
    const p = maskLabelPoint(rectMask(200, 50, 20, 10, 180, 40));
    expect(p).not.toBeNull();
    expect(Math.abs((p?.x ?? 0) - 100)).toBeLessThan(4);
    expect(Math.abs((p?.y ?? 0) - 25)).toBeLessThan(2);
  });

  it("keeps the label inside an L-shaped region", () => {
    const mask = rectMask(100, 100, 0, 0, 20, 100);
    for (let y = 80; y < 100; y++) for (let x = 0; x < 100; x++) mask.data[y * 100 + x] = 1;
    const p = maskLabelPoint(mask);
    expect(p).not.toBeNull();
    const i = Math.floor(p?.y ?? 0) * 100 + Math.floor(p?.x ?? 0);
    expect(mask.data[i]).toBe(1);
  });
});
