import type { HorizontData } from "@/lib/db/horizontQueries";
import {
  HORIZONT_DATA_COLUMNS,
  HORIZONT_DECIMAL_TEXT_SET,
  HORIZONT_REAL_COLUMNS,
  type HorizontDataColumn,
} from "@/lib/db/columns";
import { NB, isNb, parseNbFields, serializeNbFields } from "@/lib/db/nbFields";
import { normalizeDecimalText, parseDecimal } from "@/lib/number";

// ─── Form shape ────────────────────────────────────────────────────────────────

/** Columns that are not a plain string field in the form. */
type SpecialColumn = "probennummern" | "nb_fields";

/**
 * One string field per stored data column (see lib/db/columns.ts); the sample
 * numbers are a field array. `nb_fields` has no field of its own: a numeric
 * field marked "nb" simply holds "nb".
 */
export type HorizontFormData = Record<
  Exclude<HorizontDataColumn, SpecialColumn>,
  string
> & {
  probennummern: { value: string }[];
};

type FieldColumn = Exclude<HorizontDataColumn, SpecialColumn>;

/** Tool that can be opened from the form. */
export type HorizontTool = "farbe" | "anteil";

/** Every string field of the form. */
const FIELD_COLUMNS = HORIZONT_DATA_COLUMNS.filter(
  (c): c is FieldColumn => c !== "probennummern" && c !== "nb_fields",
);

/** Parses the JSON-encoded probennummern column into field-array entries. */
function parseProbennummern(json: string | null | undefined) {
  try {
    return (JSON.parse(json ?? "[]") as string[]).map((v) => ({ value: v }));
  } catch {
    return [];
  }
}

// ─── DB row ⇄ form values ─────────────────────────────────────────────────────

/**
 * Builds react-hook-form default values from a (possibly partial) DB row.
 * A numeric column without a value that is flagged in `nb_fields` shows "nb".
 */
export function toHorizontFormDefaults(
  row?: Partial<HorizontData> | null,
): HorizontFormData {
  const nb = parseNbFields(row?.nb_fields);
  const values = {} as HorizontFormData;
  for (const c of FIELD_COLUMNS) {
    const v = row?.[c];
    values[c] = v != null ? String(v) : nb.has(c) ? NB : "";
  }
  values.probennummern = parseProbennummern(row?.probennummern);
  return values;
}

/**
 * Converts form values into the DB payload: empty text → null, numeric text
 * with a dot decimal, REAL columns (pH) parsed with decimal comma support —
 * "nb" there is stored as NULL plus a flag in `nb_fields` — and probennummern
 * JSON-encoded (empty entries dropped).
 */
export function toHorizontData(values: HorizontFormData): HorizontData {
  const data = {} as Record<FieldColumn, string | number | null>;
  const nb: string[] = [];
  for (const c of FIELD_COLUMNS) {
    const v = values[c];
    if (HORIZONT_REAL_COLUMNS.has(c)) {
      if (isNb(v)) nb.push(c);
      data[c] = parseDecimal(v);
    } else if (HORIZONT_DECIMAL_TEXT_SET.has(c)) {
      data[c] = v ? normalizeDecimalText(v) : null;
    } else {
      data[c] = v || null;
    }
  }
  return {
    ...(data as Omit<HorizontData, SpecialColumn>),
    probennummern: JSON.stringify(
      (values.probennummern ?? []).map((p) => p.value).filter(Boolean),
    ),
    nb_fields: serializeNbFields(nb),
  };
}
