import db from "@/lib/db/db";
import { horizontStatus } from "@/lib/db/status";
import {
  HORIZONT_DATA_COLUMNS,
  type HorizontDataColumn,
} from "@/lib/db/columns";

// ─── Types ────────────────────────────────────────────────────────────────────

export type Horizont = {
  id: number;
  aufnahme_id: number;
  nummer: number;
  horizontname: string | null;
  farbe_munsell: string | null;
  bodenart: string | null;
  anteil: string | null;
  notizen: string | null;
  tiefe_oben: string | null;
  tiefe_unten: string | null;
  status: "leer" | "angefangen" | "vollstaendig";
  ph_cacl2: number | null;
  carbonat: string | null;
  packungsdichte: string | null;
  feinwurzeln: string | null;
  gefuege: string | null;
  // Erweiterte fields
  bodenfeuchte: string | null;
  konsistenz: string | null;
  oxidationsmerkmale: string | null;
  reduktionsmerkmale: string | null;
  pedogene_merkmale: string | null;
  lagerungsart_erw: string | null;
  lagerungsform: string | null;
  verfestigungsdichte: string | null;
  hohlraeume: string | null;
  zersetzungsstufe: string | null;
  wurzelverteilung: string | null;
  pilzmycel: string | null;
  grobbodenanbindung: string | null;
  geog_org_kohlenstoff: string | null;
  geogenese: string | null;
  periglaziaere_lagen: string | null;
  stratigraphie: string | null;
  grobkomponenten: string | null;
  feinkomponenten: string | null;
  beimengungen: string | null;
  bes_strukturen: string | null;
  geruch: string | null;
  substratart: string | null;
  probennummern: string | null;
  tonanteil: string | null;
  /** JSON array of numeric columns marked "nb" (see lib/db/nbFields.ts). */
  nb_fields: string | null;
};

/** Every stored data column of a Horizont (see lib/db/columns.ts). */
export type HorizontData = Pick<Horizont, HorizontDataColumn>;

export type HorizontStatus = Horizont["status"];

// ─── Status ───────────────────────────────────────────────────────────────────

// The status derivation is pure and lives in lib/db/status.ts (unit-tested).
export {
  horizontStatus,
  HORIZONT_REQUIRED_FOR_VOLLSTAENDIG,
} from "@/lib/db/status";

// ─── Queries ──────────────────────────────────────────────────────────────────

const SET_CLAUSE = HORIZONT_DATA_COLUMNS.map((c) => `${c} = ?`).join(", ");
const bindValues = (data: Partial<HorizontData>) =>
  HORIZONT_DATA_COLUMNS.map((c) => data[c] ?? null);

/**
 * Appends a new empty Horizont to an Aufnahme, numbered after the current last
 * one. Returns the new row id.
 */
export function addHorizont(aufnahmeId: number): number {
  // Single statement so concurrent inserts can't produce duplicate nummern.
  return db.runSync(
    `INSERT INTO horizonte (aufnahme_id, nummer, status)
     SELECT ?, COALESCE(MAX(nummer), 0) + 1, 'leer'
       FROM horizonte WHERE aufnahme_id = ?`,
    aufnahmeId,
    aufnahmeId,
  ).lastInsertRowId;
}

/**
 * Inserts a complete Horizont with an explicit nummer and status (ZIP import,
 * which restores the exported state exactly). Returns the new row id.
 */
export function insertHorizont(
  aufnahmeId: number,
  nummer: number,
  status: HorizontStatus,
  data: Partial<HorizontData>,
): number {
  const cols = HORIZONT_DATA_COLUMNS.join(", ");
  const marks = HORIZONT_DATA_COLUMNS.map(() => "?").join(", ");
  return db.runSync(
    `INSERT INTO horizonte (aufnahme_id, nummer, status, ${cols})
     VALUES (?, ?, ?, ${marks})`,
    aufnahmeId,
    nummer,
    status,
    ...bindValues(data),
  ).lastInsertRowId;
}

/**
 * Deletes a Horizont and closes the gap in the numbering of the following ones,
 * so `nummer` always runs 1..n in visual order.
 */
export function deleteHorizont(id: number): void {
  db.withTransactionSync(() => {
    const row = db.getFirstSync<{ aufnahme_id: number; nummer: number }>(
      `SELECT aufnahme_id, nummer FROM horizonte WHERE id = ?`,
      id,
    );
    if (!row) return;
    db.runSync(`DELETE FROM horizonte WHERE id = ?`, id);
    db.runSync(
      `UPDATE horizonte SET nummer = nummer - 1
        WHERE aufnahme_id = ? AND nummer > ?`,
      row.aufnahme_id,
      row.nummer,
    );
  });
}

/**
 * Moves a Horizont one position up or down within its Aufnahme and renumbers all
 * horizons sequentially (1..n) so `nummer` always matches the visual order (this
 * also repairs gaps left by older app versions).
 * No-op if the horizon is already at the top (up) or bottom (down).
 */
export function moveHorizont(
  aufnahmeId: number,
  nummer: number,
  direction: "up" | "down",
): void {
  const horizonte = getHorizonteForAufnahme(aufnahmeId);
  const index = horizonte.findIndex((h) => h.nummer === nummer);
  if (index === -1) return;
  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= horizonte.length) return;

  [horizonte[index], horizonte[target]] = [horizonte[target], horizonte[index]];
  db.withTransactionSync(() => {
    horizonte.forEach((h, i) => {
      if (h.nummer !== i + 1) {
        db.runSync(`UPDATE horizonte SET nummer = ? WHERE id = ?`, i + 1, h.id);
      }
    });
  });
}

/** Returns all Horizonte for a given Aufnahme, ordered by nummer. */
export function getHorizonteForAufnahme(aufnahmeId: number): Horizont[] {
  return db.getAllSync<Horizont>(
    `SELECT * FROM horizonte WHERE aufnahme_id = ? ORDER BY nummer`,
    aufnahmeId,
  );
}

/** Returns a single Horizont by aufnahme_id and nummer. */
export function getHorizont(
  aufnahmeId: number,
  nummer: number,
): Horizont | null {
  return (
    db.getFirstSync<Horizont>(
      `SELECT * FROM horizonte WHERE aufnahme_id = ? AND nummer = ?`,
      aufnahmeId,
      nummer,
    ) ?? null
  );
}

/** Saves all data columns of a Horizont and re-derives its status. */
export function saveHorizont(
  aufnahmeId: number,
  nummer: number,
  data: Partial<HorizontData>,
) {
  db.runSync(
    `UPDATE horizonte SET ${SET_CLAUSE}, status = ?
      WHERE aufnahme_id = ? AND nummer = ?`,
    ...bindValues(data),
    horizontStatus(data),
    aufnahmeId,
    nummer,
  );
}
