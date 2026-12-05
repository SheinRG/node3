/** Indian-locale number formatting (lakh / crore digit grouping). */

const inrCache = new Map<number, Intl.NumberFormat>();
const numberCache = new Map<number, Intl.NumberFormat>();

function inrFormatter(maxFractionDigits: number): Intl.NumberFormat {
  let f = inrCache.get(maxFractionDigits);
  if (!f) {
    f = new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: maxFractionDigits,
    });
    inrCache.set(maxFractionDigits, f);
  }
  return f;
}

function numberFormatter(maxFractionDigits: number): Intl.NumberFormat {
  let f = numberCache.get(maxFractionDigits);
  if (!f) {
    f = new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: 0,
      maximumFractionDigits: maxFractionDigits,
    });
    numberCache.set(maxFractionDigits, f);
  }
  return f;
}

/** Non-finite -> 0, and anything that rounds to zero loses its sign (no "-₹0"). */
function clean(n: number, maxFractionDigits: number): number {
  if (!Number.isFinite(n)) return 0;
  const factor = 10 ** maxFractionDigits;
  return Math.round(n * factor) === 0 ? 0 : n;
}

/** 184000 -> "₹1,84,000". Whole rupees by default. */
export function formatINR(n: number, maximumFractionDigits = 0): string {
  return inrFormatter(maximumFractionDigits).format(clean(n, maximumFractionDigits));
}

/** 1234567.891 -> "12,34,567.89" */
export function formatNumber(n: number, maximumFractionDigits = 2): string {
  return numberFormatter(maximumFractionDigits).format(clean(n, maximumFractionDigits));
}

/** "412 sqft", "412.4 sqft" */
export function formatSqft(n: number): string {
  return `${formatNumber(n, 1)} sqft`;
}

/** "24.5 rft" */
export function formatRft(n: number): string {
  return `${formatNumber(n, 1)} rft`;
}

/** "7.21 L" */
export function formatLitres(n: number): string {
  return `${formatNumber(n, 2)} L`;
}

/** "₹14/sqft", "₹2,200/rft", "₹14.5/sqft" */
export function formatRate(rate: number, unit: string): string {
  return `${formatINR(rate, 2)}/${unit}`;
}

/** "₹1,84,000 (±10%)" */
export function formatINRWithBand(total: number, pct: number): string {
  return `${formatINR(total)} (±${formatNumber(pct, 0)}%)`;
}

/** "₹1,65,600 – ₹2,02,400" */
export function formatINRRange(low: number, high: number): string {
  return `${formatINR(low)} – ${formatINR(high)}`;
}
