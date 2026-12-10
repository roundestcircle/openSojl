/**
 * Notice that openSojl ships no KA6 content: the codes entered in the forms
 * have to be determined with the KA6 itself. Shown as a popup on the
 * Standort and Horizont forms and in the Kartierung instructions.
 */
export const KA6_NOTICE_TITLE = "Hinweis: KA6 erforderlich";

export const KA6_NOTICE =
  "openSojl enthält keine Inhalte der Bodenkundlichen Kartieranleitung (KA6): keine Bestimmungsschlüssel, keine Klassengrenzen, keine Lexika und keine Berechnungen.\n\n" +
  "Die Codes in den Feldern und Auswahllisten (z. B. Horizontsymbole, Bodenart, Bodentyp, Humusform, Carbonatgehalt, Packungsdichte, Feinwurzeln, Gefüge) musst du selbst nach der KA6 bestimmen. Für eine korrekte Ansprache brauchst du deshalb unbedingt eine KA6 (Ad-hoc-AG Boden: Bodenkundliche Kartieranleitung, 6. Auflage).\n\n" +
  "Die Nummern in Klammern hinter den Feldnamen verweisen auf das Aufnahmeformblatt der KA6.";

/** AsyncStorage key shared by both forms, so opting out once hides it everywhere. */
export const KA6_NOTICE_STORAGE_KEY = "ka6NoticeDontShowAgain";
