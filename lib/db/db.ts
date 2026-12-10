import * as SQLite from "expo-sqlite";
import {
  AUFNAHME_DETAIL_COLUMNS,
  AUFNAHME_REAL_COLUMNS,
  HORIZONT_DATA_COLUMNS,
  HORIZONT_DECIMAL_TEXT_COLUMNS,
  HORIZONT_REAL_COLUMNS,
} from "@/lib/db/columns";
import { normalizeDecimalText } from "@/lib/number";

/**
 * SQLite database `bodenaufnahme.db`. The schema is created/migrated when this
 * module is first imported, so every query module can rely on it — even
 * screens that render before the root layout's effects run (deep links).
 *
 * Tables:
 *   feldkampagnen — one row per field session (contains multiple aufnahmen)
 *   aufnahmen     — one row per soil analysis within a session
 *   horizonte     — one row per horizon within an aufnahme
 */
const db = SQLite.openDatabaseSync("bodenaufnahme.db");

function initDatabase() {
  // foreign_keys is per connection and off by default in SQLite; without it the
  // ON DELETE CASCADE clauses below do nothing.
  db.execSync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS feldkampagnen (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT    NOT NULL,
      erstellt_am TEXT    NOT NULL DEFAULT (datetime('now')),
      status      TEXT    NOT NULL DEFAULT 'offen'
    );

    CREATE TABLE IF NOT EXISTS aufnahmen (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      feldkampagne_id   INTEGER REFERENCES feldkampagnen(id) ON DELETE CASCADE,
      nummer            INTEGER,
      name              TEXT,
      erstellt_am       TEXT    NOT NULL DEFAULT (datetime('now')),
      status            TEXT    NOT NULL DEFAULT 'offen'
    );

    CREATE TABLE IF NOT EXISTS horizonte (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      aufnahme_id   INTEGER NOT NULL REFERENCES aufnahmen(id) ON DELETE CASCADE,
      nummer        INTEGER NOT NULL,
      status        TEXT    NOT NULL DEFAULT 'leer'
    );

    CREATE INDEX IF NOT EXISTS idx_aufnahmen_kampagne ON aufnahmen(feldkampagne_id);
    CREATE INDEX IF NOT EXISTS idx_horizonte_aufnahme ON horizonte(aufnahme_id);
  `);

  // Data columns come from lib/db/columns.ts. Missing ones are added, which
  // both builds fresh installs and migrates older ones (additive only).
  addMissingColumns(
    "aufnahmen",
    ["name", ...AUFNAHME_DETAIL_COLUMNS],
    AUFNAHME_REAL_COLUMNS,
  );
  addMissingColumns("horizonte", HORIZONT_DATA_COLUMNS, HORIZONT_REAL_COLUMNS);

  runDataMigrations();
  deleteOrphanedRows();
}

/**
 * One-time data migrations, tracked in `PRAGMA user_version`. Each step is
 * idempotent on its own, so an interrupted run is simply repeated.
 */
function runDataMigrations() {
  const version =
    db.getFirstSync<{ user_version: number }>(`PRAGMA user_version`)
      ?.user_version ?? 0;
  if (version < 1) {
    normalizeStoredDecimals();
    db.execSync(`PRAGMA user_version = 1;`);
  }
  if (version < 2) {
    // Aufnahmen are named since v2; older ones get their default name.
    db.execSync(`
      UPDATE aufnahmen SET name = 'Aufnahme ' || COALESCE(nummer, id)
       WHERE name IS NULL OR TRIM(name) = '';
      PRAGMA user_version = 2;
    `);
  }
}

/**
 * Converts decimal commas in the numeric TEXT columns of `horizonte` to dots
 * ("1,62" → "1.62"; older versions stored the TRD that way). Non-numeric text
 * ("nb") is left as is.
 */
function normalizeStoredDecimals() {
  const cols = HORIZONT_DECIMAL_TEXT_COLUMNS;
  const rows = db.getAllSync<Record<string, string | null> & { id: number }>(
    `SELECT id, ${cols.join(", ")} FROM horizonte
      WHERE ${cols.map((c) => `${c} LIKE '%,%'`).join(" OR ")}`,
  );
  if (rows.length === 0) return;
  db.withTransactionSync(() => {
    for (const row of rows) {
      const changed = cols.filter(
        (c) => row[c] != null && normalizeDecimalText(row[c]) !== row[c],
      );
      if (changed.length === 0) continue;
      db.runSync(
        `UPDATE horizonte SET ${changed.map((c) => `${c} = ?`).join(", ")}
          WHERE id = ?`,
        ...changed.map((c) => normalizeDecimalText(row[c])),
        row.id,
      );
    }
  });
}

/**
 * Deletes rows whose parent no longer exists: before foreign keys were
 * enforced, deleting a Kampagne or Aufnahme left its children behind
 * (invisible, but taking up space). Aufnahmen without a Feldkampagne are
 * unreachable in the UI, so they count as orphaned too. Cheap and idempotent,
 * so it simply runs on every start.
 */
function deleteOrphanedRows() {
  db.execSync(`
    DELETE FROM aufnahmen
     WHERE feldkampagne_id IS NULL
        OR feldkampagne_id NOT IN (SELECT id FROM feldkampagnen);
    DELETE FROM horizonte
     WHERE aufnahme_id NOT IN (SELECT id FROM aufnahmen);
  `);
}

/** Adds every column of `columns` that `table` does not have yet. */
function addMissingColumns(
  table: string,
  columns: readonly string[],
  realColumns: ReadonlySet<string>,
) {
  const existing = new Set(
    db
      .getAllSync<{ name: string }>(`PRAGMA table_info(${table})`)
      .map((c) => c.name),
  );
  for (const col of columns) {
    if (existing.has(col)) continue;
    const type = realColumns.has(col) ? "REAL" : "TEXT";
    db.execSync(`ALTER TABLE ${table} ADD COLUMN ${col} ${type};`);
  }
}

initDatabase();

export default db;
