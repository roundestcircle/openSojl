/**
 * Completeness status of Horizonte and Standortdaten, and the check whether a
 * save changes user-entered data (closed Aufnahmen reopen on edit).
 *
 * Pure module (no Expo/SQLite imports, only types), so it is unit-testable.
 */
import type { Aufnahme, AufnahmeDetails } from "@/lib/db/aufnahmeQueries";
import type { HorizontData, HorizontStatus } from "@/lib/db/horizontQueries";
import {
  AUFNAHME_DETAIL_COLUMNS,
  HORIZONT_DATA_COLUMNS,
  type AufnahmeDetailColumn,
  type HorizontDataColumn,
} from "@/lib/db/columns";
import { parseNbFields, serializeNbFields } from "@/lib/db/nbFields";

// ─── Horizont ─────────────────────────────────────────────────────────────────

/**
 * Fields that all must be filled for a Horizont to be considered `vollstaendig`.
 */
export const HORIZONT_REQUIRED_FOR_VOLLSTAENDIG = [
  "horizontname",
  "tiefe_oben",
  "tiefe_unten",
  "bodenart",
  "tonanteil",
  "anteil",
  "ph_cacl2",
  "farbe_munsell",
  "carbonat",
  "packungsdichte",
  "feinwurzeln",
  "gefuege",
] as const satisfies readonly HorizontDataColumn[];

/** Bookkeeping column, not user input (a flagged field counts through its own column). */
const HORIZONT_NON_INPUT_COLUMNS: ReadonlySet<HorizontDataColumn> = new Set([
  "nb_fields",
] as const);

function isFilled(v: unknown): boolean {
  return v !== null && v !== undefined && v !== "" && v !== "[]";
}

/** `isFilled` that also counts a field marked "nb" in `nb_fields`. */
function filledWithNb<T extends { nb_fields?: string | null }>(data: T) {
  const nb = parseNbFields(data.nb_fields);
  return (c: keyof T & string) => isFilled(data[c]) || nb.has(c);
}

/**
 * Derives the Horizont status from its data: `leer` when no user field is
 * filled, `vollstaendig` when every required field is filled ("nb" counts as
 * filled, also for numeric fields flagged in `nb_fields`), otherwise
 * `angefangen`.
 */
export function horizontStatus(data: Partial<HorizontData>): HorizontStatus {
  const filled = filledWithNb(data);
  if (HORIZONT_REQUIRED_FOR_VOLLSTAENDIG.every(filled)) return "vollstaendig";
  const anyInput = HORIZONT_DATA_COLUMNS.some(
    (c) => !HORIZONT_NON_INPUT_COLUMNS.has(c) && filled(c),
  );
  return anyInput ? "angefangen" : "leer";
}

// ─── Standortdaten ────────────────────────────────────────────────────────────

/**
 * Fields that all must be filled for an Aufnahme's Standortdaten to count as `abgeschlossen`.
 * Excludes Erweiterte Bodenaufnahme fields, Gründigkeit and effektiver Wurzelraum.
 * GPS is checked separately.
 */
export const STANDORT_REQUIRED_FOR_VOLLSTAENDIG = [
  "bodentyp",
  "humusform",
  "ausgangsgestein",
  "m_ue_nn",
  "reliefpos",
  "expos",
  "nutzung",
  "vegetation",
  "witterung",
  "mittl_n",
  "mittl_temp",
] as const satisfies readonly AufnahmeDetailColumn[];

export type StandortStatus = "leer" | "begonnen" | "abgeschlossen";

/**
 * Completion status of the Standortdaten of an Aufnahme ("nb" in a numeric
 * field counts as filled):
 *   - abgeschlossen: GPS + all required profile/climate fields are filled
 *   - begonnen:      at least one of them has been entered
 *   - leer:          nothing filled at all
 */
export function standortStatus(
  a: Pick<
    Aufnahme,
    | (typeof STANDORT_REQUIRED_FOR_VOLLSTAENDIG)[number]
    | "gps_lat"
    | "utm_easting"
    | "nb_fields"
  >,
): StandortStatus {
  const hasGps = a.gps_lat != null || a.utm_easting != null;
  const filled = filledWithNb(a);
  const allFilled = STANDORT_REQUIRED_FOR_VOLLSTAENDIG.every(filled);
  const anyFilled = STANDORT_REQUIRED_FOR_VOLLSTAENDIG.some(filled);
  if (hasGps && allFilled) return "abgeschlossen";
  if (hasGps || anyFilled) return "begonnen";
  return "leer";
}

/**
 * What is still incomplete when an Aufnahme is closed (shown as a warning
 * before closing); empty when everything is complete.
 */
export function aufnahmeCloseWarnings(
  standort: StandortStatus,
  horizonte: readonly { status: HorizontStatus }[],
): string[] {
  const warnings: string[] = [];
  if (standort !== "abgeschlossen") {
    warnings.push("Standortdaten sind unvollständig.");
  }
  const offene = horizonte.filter((h) => h.status !== "vollstaendig").length;
  if (horizonte.length === 0) warnings.push("Es gibt keine Horizonte.");
  else if (offene > 0) {
    warnings.push(
      `${offene} von ${horizonte.length} Horizonten unvollständig.`,
    );
  }
  return warnings;
}

// ─── Change detection ─────────────────────────────────────────────────────────

/** Comparable form of a stored value: empty → null, nb_fields canonical. */
function comparable(column: string, v: unknown): string | null {
  if (!isFilled(v)) return null;
  if (column === "nb_fields")
    return serializeNbFields(parseNbFields(String(v)));
  return String(v);
}

const NO_COLUMNS: ReadonlySet<string> = new Set();

function changed<C extends string>(
  columns: readonly C[],
  skip: ReadonlySet<string>,
  before: Partial<Record<C, unknown>>,
  after: Partial<Record<C, unknown>>,
): boolean {
  return columns.some(
    (c) => !skip.has(c) && comparable(c, before[c]) !== comparable(c, after[c]),
  );
}

/** True when a Horizont save changes user-entered data. */
export function horizontUserDataChanged(
  before: Partial<HorizontData>,
  after: Partial<HorizontData>,
): boolean {
  return changed(HORIZONT_DATA_COLUMNS, NO_COLUMNS, before, after);
}

/** True when a Standortdaten save changes user-entered data. */
export function aufnahmeUserDataChanged(
  before: Partial<AufnahmeDetails>,
  after: Partial<AufnahmeDetails>,
): boolean {
  return changed(AUFNAHME_DETAIL_COLUMNS, NO_COLUMNS, before, after);
}
