import db from "@/lib/db/db";
import {
  AUFNAHME_DETAIL_COLUMNS,
  type AufnahmeDetailColumn,
} from "@/lib/db/columns";
import { latLonToUTM } from "@/lib/geo/utmConversion";

// ─── Types ────────────────────────────────────────────────────────────────────

export type Aufnahme = {
  id: number;
  nummer: number | null;
  name: string | null;
  feldkampagne_id: number | null;
  erstellt_am: string;
  gps_lat: number | null;
  gps_lon: number | null;
  utm_easting: number | null;
  utm_northing: number | null;
  utm_zone: string | null;
  notizen: string | null;
  status: "offen" | "abgeschlossen";
  bodentyp: string | null;
  bodtyp_abk: string | null;
  humusform: string | null;
  humsfrm_abk: string | null;
  m_ue_nn: number | null;
  witterung: string | null;
  mittl_n: number | null;
  mittl_temp: number | null;
  nutzung: string | null;
  vegetation: string | null;
  reliefpos: string | null;
  expos: string | null;
  ausgangsgestein: string | null;
  grundigkeit: number | null;
  effektiver_wurzelraum: number | null;
  // Erweiterte fields
  hangneigung: string | null;
  reliefformtyp: string | null;
  mikrorelief: string | null;
  nat_bodenabtrag: string | null;
  kuenstl_bodenabtrag: string | null;
  anthropogene_veraend: string | null;
  bodenoberflaeche: string | null;
  versiegelungsart: string | null;
  regenwuermer: string | null;
  // Profilkennzeichnung fields
  substratsyst_einheit: string | null;
  hydrogeniet_moortyp: string | null;
  durchwurzelbarer_bodenraum: string | null;
  wasserstand_gof: string | null;
  grundnaessestufe: string | null;
  besond_wasserverh: string | null;
  stau_haftnaessestufe: string | null;
  erosionsgrad: string | null;
  /** JSON array of numeric columns marked "nb" (see lib/db/nbFields.ts). */
  nb_fields: string | null;
};

// Completeness status of the Standortdaten: see lib/db/status.ts.
export { STANDORT_REQUIRED_FOR_VOLLSTAENDIG } from "@/lib/db/status";

// ─── Queries ──────────────────────────────────────────────────────────────────

/** Known location of a new Aufnahme (e.g. a GPX waypoint). */
type NewAufnahmeLocation = {
  lat: number;
  lon: number;
  /** Höhe ü. NN in m (GPX `<ele>`), null when unknown. */
  mUeNN: number | null;
};

/**
 * Inserts an Aufnahme into a Feldkampagne, numbered after the current last one,
 * optionally at a known location. Without a name it is called "Aufnahme <nummer>".
 * Returns the new aufnahme id.
 */
function insertAufnahme(
  feldkampagneId: number,
  name: string | null,
  location: NewAufnahmeLocation | null,
): number {
  const utm = location ? latLonToUTM(location.lat, location.lon) : null;
  // Single read-then-insert statement so concurrent callers can't race to
  // produce duplicate nummern within the same Feldkampagne.
  return db.runSync(
    `INSERT INTO aufnahmen
       (status, feldkampagne_id, nummer, name,
        gps_lat, gps_lon, utm_easting, utm_northing, utm_zone, m_ue_nn)
     SELECT 'offen', ?, COALESCE(MAX(nummer), 0) + 1,
            COALESCE(?, 'Aufnahme ' || (COALESCE(MAX(nummer), 0) + 1)),
            ?, ?, ?, ?, ?, ?
       FROM aufnahmen WHERE feldkampagne_id = ?`,
    feldkampagneId,
    name?.trim() || null,
    location?.lat ?? null,
    location?.lon ?? null,
    utm?.easting ?? null,
    utm?.northing ?? null,
    utm?.label ?? null,
    location?.mUeNN ?? null,
    feldkampagneId,
  ).lastInsertRowId;
}

/** Nummer the next Aufnahme of a Feldkampagne gets (prefills its name). */
export function nextAufnahmeNummer(feldkampagneId: number): number {
  return (
    db.getFirstSync<{ next: number }>(
      `SELECT COALESCE(MAX(nummer), 0) + 1 AS next
         FROM aufnahmen WHERE feldkampagne_id = ?`,
      feldkampagneId,
    )?.next ?? 1
  );
}

/**
 * Creates a new, empty Aufnahme (without Horizonte) inside a Feldkampagne.
 * An empty name gives "Aufnahme <nummer>". Returns its id.
 */
export function createAufnahme(
  feldkampagneId: number,
  name: string | null = null,
): number {
  return insertAufnahme(feldkampagneId, name, null);
}

/**
 * Creates an Aufnahme at a known location (e.g. from a GPX waypoint) with its
 * GPS and derived UTM coordinates, an optional name and an optional Höhe
 * ü. NN already filled in. Starts with 0 Horizonte. Returns the new aufnahme id.
 */
export function createAufnahmeAtLocation(
  feldkampagneId: number,
  lat: number,
  lon: number,
  name: string | null,
  mUeNN: number | null = null,
): number {
  return insertAufnahme(feldkampagneId, name, { lat, lon, mUeNN });
}

/** Returns a single Aufnahme by id. */
export function getAufnahme(id: number): Aufnahme | null {
  return (
    db.getFirstSync<Aufnahme>(`SELECT * FROM aufnahmen WHERE id = ?`, id) ??
    null
  );
}

/** Every editable Standortdaten column of an Aufnahme (see lib/db/columns.ts). */
export type AufnahmeDetails = Pick<Aufnahme, AufnahmeDetailColumn>;

const DETAIL_SET_CLAUSE = AUFNAHME_DETAIL_COLUMNS.map((c) => `${c} = ?`).join(
  ", ",
);

/** Saves all form details for an Aufnahme. */
export function saveAufnahmeDetails(id: number, data: AufnahmeDetails) {
  db.runSync(
    `UPDATE aufnahmen SET ${DETAIL_SET_CLAUSE} WHERE id = ?`,
    ...AUFNAHME_DETAIL_COLUMNS.map((c) => data[c] ?? null),
    id,
  );
}

/**
 * Restores an imported Aufnahme's exported metadata (status, creation timestamp,
 * name and nummer); createAufnahme sets 'offen', now, a default name and the
 * next nummer. A null nummer keeps the one assigned on insert; a null name
 * (exports of older versions) becomes "Aufnahme <nummer>".
 */
export function setAufnahmeImportMeta(
  id: number,
  meta: {
    status: Aufnahme["status"];
    erstellt_am: string;
    name: string | null;
    nummer: number | null;
  },
) {
  db.runSync(
    `UPDATE aufnahmen
        SET status = ?, erstellt_am = ?, nummer = COALESCE(?, nummer),
            name = COALESCE(?, 'Aufnahme ' || COALESCE(?, nummer))
      WHERE id = ?`,
    meta.status,
    meta.erstellt_am,
    meta.nummer,
    meta.name?.trim() || null,
    meta.nummer,
    id,
  );
}

/** Renames an Aufnahme (does not reopen a closed one: it changes no data). */
export function renameAufnahme(id: number, name: string) {
  db.runSync(`UPDATE aufnahmen SET name = ? WHERE id = ?`, name.trim(), id);
}

/** Marks an Aufnahme as abgeschlossen. */
export function closeAufnahme(aufnahmeId: number) {
  db.runSync(
    `UPDATE aufnahmen SET status = 'abgeschlossen' WHERE id = ?`,
    aufnahmeId,
  );
}

/** Deletes an Aufnahme and its Horizonte (via CASCADE). */
export function deleteAufnahme(id: number) {
  db.runSync(`DELETE FROM aufnahmen WHERE id = ?`, id);
}

/** Marks an Aufnahme as offen again to allow re-editing. */
export function reopenAufnahme(aufnahmeId: number) {
  db.runSync(`UPDATE aufnahmen SET status = 'offen' WHERE id = ?`, aufnahmeId);
}

/**
 * Reopens an Aufnahme that is being edited when it (or its Feldkampagne) is
 * abgeschlossen. Returns what was reopened, so the caller can show a hint.
 */
export function reopenAufnahmeForEdit(aufnahmeId: number): {
  aufnahme: boolean;
  kampagne: boolean;
} {
  let result = { aufnahme: false, kampagne: false };
  db.withTransactionSync(() => {
    const aufnahme =
      db.runSync(
        `UPDATE aufnahmen SET status = 'offen'
          WHERE id = ? AND status = 'abgeschlossen'`,
        aufnahmeId,
      ).changes > 0;
    const kampagne =
      db.runSync(
        `UPDATE feldkampagnen SET status = 'offen'
          WHERE status = 'abgeschlossen'
            AND id = (SELECT feldkampagne_id FROM aufnahmen WHERE id = ?)`,
        aufnahmeId,
      ).changes > 0;
    result = { aufnahme, kampagne };
  });
  return result;
}
