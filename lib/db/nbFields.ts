/**
 * "nb" (nicht bestimmt) in numeric (REAL) columns.
 *
 * A REAL column cannot hold the text "nb", so each table has a TEXT column
 * `nb_fields` with a JSON array of the columns the user marked "nb"
 * (e.g. `["ph_cacl2"]`); their numeric value is stored as NULL. The form
 * mappings (components/forms/<form>/types.ts) set and clear the flags, and the
 * completeness status (lib/db/status.ts) counts a flagged field as filled.
 *
 * Pure module (no Expo/SQLite imports).
 */

/** Value shown in the form for a field marked "nicht bestimmt". */
export const NB = "nb";

/** True for the "nb" sentinel (any case, surrounding whitespace allowed). */
export function isNb(v: unknown): boolean {
  return typeof v === "string" && v.trim().toLowerCase() === NB;
}

/** Parses the `nb_fields` JSON; invalid or empty content yields an empty set. */
export function parseNbFields(
  json: string | null | undefined,
): ReadonlySet<string> {
  if (!json) return new Set();
  try {
    const parsed: unknown = JSON.parse(json);
    return new Set(
      Array.isArray(parsed)
        ? parsed.filter((c): c is string => typeof c === "string")
        : [],
    );
  } catch {
    return new Set();
  }
}

/** Serialises flagged columns for `nb_fields`; null when none are flagged. */
export function serializeNbFields(columns: Iterable<string>): string | null {
  const list = [...new Set(columns)].sort();
  return list.length > 0 ? JSON.stringify(list) : null;
}
