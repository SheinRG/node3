/**
 * The PDF uses the built-in Helvetica / Times fonts, which only cover the
 * WinAnsi character set: no "₹" or "→". Every string that reaches the PDF
 * goes through pdfText(), which swaps those for safe equivalents.
 */

const REPLACEMENTS: Record<string, string> = {
  "₹": "Rs. ",
  "→": "->",
  "←": "<-",
  "−": "-",
  "‐": "-",
  "‑": "-",
  "≈": "~",
  "≤": "<=",
  "≥": ">=",
  "✓": "",
  " ": " ",
  " ": " ",
  "​": "",
};

/** Characters above U+00FF that WinAnsi (and so the standard fonts) can draw. */
const WIN_ANSI_EXTRA = new Set("€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ");

function isDrawable(ch: string): boolean {
  const code = ch.codePointAt(0) ?? 0;
  if (code === 0x0a) return true;
  if (code >= 0x20 && code <= 0x7e) return true;
  if (code >= 0xa0 && code <= 0xff) return true;
  return WIN_ANSI_EXTRA.has(ch);
}

/** Maps a string onto characters the standard PDF fonts can render. */
export function pdfText(text: string): string {
  // Fast path: plain ASCII (and data URLs) need no work.
  if (!/[^\x20-\x7e]/.test(text)) return text;
  let out = "";
  for (const ch of text) {
    const replacement = REPLACEMENTS[ch];
    if (replacement !== undefined) out += replacement;
    else if (isDrawable(ch)) out += ch;
    else if (ch === "\t" || ch === "\r") out += " ";
  }
  // "Rs. " before a space or the end must not leave a double space.
  return out.replace(/Rs\. (?=\s|$)/g, "Rs.").replace(/ {2,}/g, " ");
}

/** Applies pdfText() to every string inside a plain data structure. */
export function pdfSafe<T>(value: T): T {
  if (typeof value === "string") return pdfText(value) as T;
  if (Array.isArray(value)) return value.map((item) => pdfSafe(item)) as T;
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value).map(([key, item]) => [key, pdfSafe(item)]);
    return Object.fromEntries(entries) as T;
  }
  return value;
}
