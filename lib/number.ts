/**
 * Parses numeric text from user input, the DB or a CSV cell.
 *
 * Accepts a German decimal comma ("5,5" → 5.5) and surrounding whitespace.
 * Returns null for null/undefined, "", "nb" and anything that is not a finite
 * number as a whole ("5 cm", "ca. 350"). Numbers are passed through when finite.
 *
 * Use this instead of parseFloat for every value a user may have typed:
 * parseFloat("5,5") silently returns 5.
 */
export function parseDecimal(
  s: string | number | null | undefined,
): number | null {
  if (s == null) return null;
  if (typeof s === "number") return Number.isFinite(s) ? s : null;
  const t = s.trim().replace(/,/g, ".");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** A plain decimal number written with a dot or a comma ("1.62", "-3,5", "12"). */
const DECIMAL_RE = /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/;

/**
 * Canonical storage form of a numeric text value: a decimal comma becomes a dot
 * ("1,62" → "1.62"), surrounding whitespace is dropped. Anything that is not a
 * plain number ("nb", "Pd3", "5-10") is returned unchanged; null stays null.
 *
 * Everything written to the DB uses dot decimals; only the display shows a
 * comma (see {@link formatDecimal}).
 */
export function normalizeDecimalText(s: string): string;
export function normalizeDecimalText(s: string | null): string | null;
export function normalizeDecimalText(s: string | null): string | null {
  if (s == null) return null;
  const t = s.trim();
  return DECIMAL_RE.test(t) ? t.replace(",", ".") : s;
}

/**
 * Display form of a stored numeric value with a German decimal comma
 * ("1.62" → "1,62", 5.5 → "5,5"). Text that is not a plain number ("h2",
 * "unvollständig", "nb") is returned unchanged; null/undefined become "".
 */
export function formatDecimal(v: string | number | null | undefined): string {
  if (v == null) return "";
  const s = typeof v === "number" ? String(v) : v;
  return DECIMAL_RE.test(s.trim()) ? s.replace(".", ",") : s;
}
