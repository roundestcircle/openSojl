/** "1 Aufnahme" / "3 Aufnahmen". */
export function count(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`;
}

/** Default name of an Aufnahme: "Aufnahme 3". */
export function defaultAufnahmeName(nummer: number): string {
  return `Aufnahme ${nummer}`;
}

/**
 * Display name of an Aufnahme: its name, or "Aufnahme <nummer>" when it has
 * none (rows from older versions; the id when the nummer is missing too).
 */
export function aufnahmeTitle(a: {
  id: number;
  nummer?: number | null;
  name?: string | null;
}): string {
  return a.name?.trim() || defaultAufnahmeName(a.nummer ?? a.id);
}
