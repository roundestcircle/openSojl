# openSojl – Architektur

Überblick über Aufbau, Datenfluss und Konventionen der App. openSojl ist die
öffentliche Version von Sojl ohne KA6-Inhalte (keine Berechnungen, Tabellen,
Bestimmungsschlüssel oder Lexika); Codes bestimmen Nutzer selbst mit der KA6
(Hinweis-Popup `components/forms/Ka6Notice.tsx`, Text in `data/ka6Notice.ts`). Bewusst auf
Modul-Ebene gehalten: Details zu einzelnen Funktionen stehen als Kommentar im
Code und veralten dort nicht.

Stack: Expo (SDK 58) · React Native 0.88 · expo-router · expo-sqlite ·
react-hook-form · @shopify/react-native-skia · TypeScript (strict).

---

## Ordnerstruktur

```
app/                    Screens (expo-router, dateibasiertes Routing)
  mapping/              Kartierung: Kampagnen → Aufnahmen → Horizonte
  tools/                Werkzeuge: Bodenfarbe (Kamera), Anteil schätzen
components/
  ui/                   Generische Bausteine (Button, NavRow, Dialog/ConfirmDialog, StatusBadge,
                        ChoiceChips, TextField, ValidatedField, Dropdown, ToolModal, Instruction, …)
  forms/                Formulare der Kartierung
    aufnahme/           Standortdaten-Formular, in Sektionen zerlegt
    horizont/           Horizont-Formular, in Sektionen zerlegt
    shared.tsx          Gemeinsame Formular-Bausteine (ReadonlyField, RatingField, …)
  tools/                Kamera (Bodenfarbe), Anteil-Raster, Kompass (Ort finden)
  lexikon/              Durchsuchbare Liste „Funktionsweise der Tools“ (About)
lib/                    Logik ohne UI
  db/                   SQLite-Schema + CRUD je Tabelle
  color/                Bodenfarbe: Bildanalyse und Munsell-Matching
  geo/                  Distanz/Peilung, WGS84 ⇄ UTM
  io/                   ZIP/CSV-Export und -Import, GPX-Import
  validation/           Eingabevalidierung der Formularfelder
data/                   Statische Daten (Munsell-Chips, Dropdown-Optionen, Texte)
hooks/                  React-Hooks (Autosave, Live-Standort, Debounce)
styles/                 Design-Tokens (theme.ts: Farben, Schriftgrößen, Abstände) und geteilte Text-/Layout-Styles
scripts/                Offline-Skripte (z. B. Erzeugung von data/munsellData.ts)
docs/                   Diese Dokumentation
```

**Abhängigkeitsrichtung:** `app → components → lib/data/hooks → styles`.
`lib/` und `data/` importieren nie aus `components/` (Ausnahme: reine
Typ-Imports wie `LabeledOption`). Alles in `lib/geo`, `lib/io/gpx`
und `lib/color/munsellLookup` ist frei von React/Expo und deshalb unit-testbar.

---

## Routen

| Route                                 | Inhalt                                                                                       |
| ------------------------------------- | -------------------------------------------------------------------------------------------- |
| `/`                                   | Startseite                                                                                   |
| `/mapping`                            | Liste der Feldkampagnen; „Kampagne starten oder laden“ (leer, GPX-, ZIP-Import)              |
| `/mapping/kampagne/[kampagneId]`      | Aufnahmen einer Kampagne, Export, „Standort verfolgen“ (Näherung ≥ 5 m bzw. GPS-Genauigkeit) |
| `/mapping/[aufnahmeId]`               | Aufnahme: Horizontliste, Status, „Ort finden“                                                |
| `/mapping/[aufnahmeId]/standort`      | Standortdaten (`AufnahmeForm`)                                                               |
| `/mapping/[aufnahmeId]/horizont/[nr]` | Horizont (`HorizontForm`)                                                                    |
| `/tools`                              | Übersicht der Kartierungsunterstützung                                                       |
| `/tools/<tool>`                       | `bodenfarbe`, `anteil` – dünne Wrapper um `components/tools/*`                               |
| `/about`                              | Projektinfo + Funktionsweise der Tools                                                       |

Jeder Bereich (`mapping/`, `tools/`) hat einen eigenen Stack-Navigator in `_layout.tsx`.

---

## Datenmodell (`lib/db`)

SQLite-Datenbank `bodenaufnahme.db`. Schema und Migration laufen beim ersten
Import von `lib/db/db.ts` (also vor jeder Abfrage, auch bei Deep Links);
Fremdschlüssel sind eingeschaltet (`PRAGMA foreign_keys = ON`), Löschen
kaskadiert also von Kampagne → Aufnahmen → Horizonte.

```
feldkampagnen 1 ── n aufnahmen 1 ── n horizonte
```

- **feldkampagnen** – Name, Erstelldatum, Status (`offen`/`abgeschlossen`).
- **aufnahmen** – Koordinaten (GPS + UTM), Profil-, Standort-, Klima- und
  erweiterte Felder, `name` (angezeigter Name: beim Anlegen abgefragt, vorbelegt
  „Aufnahme N“, bei GPX der Wegpunktname; `aufnahmeTitle` in `lib/text.ts`),
  Status. `id` ist nur der interne Schlüssel (CSV: `aufnahme_id`).
- **horizonte** – Felder des Aufnahmeformblatts (nur Eingaben, keine berechneten
  Werte), `probennummern` als JSON-String, Status
  (`leer`/`angefangen`/`vollstaendig`, abgeleitet in `horizontStatus()` in
  `lib/db/status.ts`). `nummer` läuft immer lückenlos 1..n (Löschen nummeriert nach).

Die Datenspalten stehen **einmal** in `lib/db/columns.ts`
(`AUFNAHME_DETAIL_COLUMNS`, `HORIZONT_DATA_COLUMNS`, numerische Spalten in den
`*_REAL_COLUMNS`-Sets). Daraus entstehen die Migration (`db.ts` ergänzt beim
Start fehlende Spalten, rein additiv), die UPDATE-Statements, CSV-Export und
ZIP-Import sowie die Formulartypen. Neue Spalte = Eintrag in `columns.ts` +
Feld im Zeilentyp in `*Queries.ts`.

- **Dezimalzahlen** werden immer mit Punkt gespeichert (auch in TEXT-Spalten,
  `HORIZONT_DECIMAL_TEXT_COLUMNS`); erst die Anzeige (`formatDecimal`,
  `ReadonlyField`) zeigt ein Komma.
- **„nb“ in Zahlenfeldern:** REAL-Spalten können kein „nb“ speichern. Die
  JSON-Spalte `nb_fields` (beide Tabellen, `lib/db/nbFields.ts`) listet die als
  „nicht bestimmt“ markierten Spalten, deren Wert NULL ist; das Formular zeigt
  wieder „nb“, und für den Status zählt das Feld als ausgefüllt.
- **Start-Wartung** (`db.ts`): einmalige Datenmigrationen über
  `PRAGMA user_version` (v1: Dezimalkomma → Punkt) und bei jedem Start das
  Löschen verwaister Zeilen (Aufnahmen ohne Kampagne, Horizonte ohne Aufnahme).
- **Abgeschlossen + Bearbeiten:** Die erste echte Änderung an einer
  abgeschlossenen Aufnahme (Standortdaten, Horizont, Horizontliste) öffnet sie
  und ihre Kampagne wieder (`hooks/useReopenOnEdit`, Hinweis als Toast); eine
  neue Aufnahme öffnet eine abgeschlossene Kampagne wieder.

---

## Formulare (`components/forms`)

Beide Formulare speichern **automatisch**: `hooks/useFormAutosave` meldet jede
Wertänderung an `onSave`; der Screen schreibt über
`hooks/useAutosave` debounced (250 ms) in die Datenbank und flusht beim
Verlassen des Screens, beim Wechsel der App in den Hintergrund und beim Unmount.
Zahleneingaben werden mit `parseDecimal` (`lib/number.ts`) gelesen, das das
Dezimalkomma akzeptiert.

- **`aufnahme/`** – `AufnahmeForm` hält Formularzustand und Koordinatenmodus
  (UTM ⇄ Dezimalgrad). Die Umrechnung DB-Zeile ⇄ Formularwerte steckt rein
  funktional in `types.ts` (`toAufnahmeFormDefaults`, `toAufnahmeDetails`).
  Gespeicherte Koordinaten bleiben unverändert, bis der Nutzer ein
  Koordinatenfeld bearbeitet (Eingabe oder GPS); erst dann werden sie aus dem
  bearbeiteten Format übernommen und ins andere umgerechnet. Gründigkeit und
  effektiver Wurzelraum sind normale Eingabefelder.
- **`horizont/`** – `HorizontForm` hält Formularzustand und das gerade offene
  Tool. Bodenfarbe (Kamera) und Skelettanteil (Anteil-Raster) werden über
  `HorizontToolModals` geöffnet und schreiben ihr Ergebnis per `setValue` ins
  Feld. Alle anderen Felder sind Freitext oder Code-Auswahllisten.

Beide Formulare zeigen oben `Ka6Notice`: ein Popup (bis „Nicht mehr anzeigen“),
das darauf hinweist, dass die Codes mit der KA6 bestimmt werden müssen.
Feldbeschriftungen tragen die Nummer des KA6-Aufnahmeformblatts in Klammern.

---

## Import / Export (`lib/io`)

- **Format**: `campaignArchive.ts` (rein, ohne Expo/SQLite) baut und parst die
  CSVs aus den Spaltenlisten in `lib/db/columns.ts`: `aufnahmen.csv`,
  `horizonte.csv` und bei Kampagnen-Exporten `kampagne.csv` (Name, Status,
  Datum). UTF-8 mit BOM, Trennzeichen `;` (Import akzeptiert `;` und `,`),
  Dezimalpunkt.
- **Export**: `csvExport.ts` schreibt die CSVs in ein ZIP und öffnet den Teilen-Dialog.
- **ZIP-Import**: `zipImport.ts` legt in **einer** Transaktion eine neue
  Kampagne an (inkl. Kampagne selbst – ein Fehler hinterlässt nichts). Status,
  Datum, Namen und Nummern von Aufnahmen und Horizonten bleiben erhalten;
  CSV-Fehler brechen mit Zeilenangabe ab.
- **GPX-Import**: `gpx.ts` parst `<wpt>`-Wegpunkte (abhängigkeitsfrei, CDATA,
  Entities, Namespace-Präfixe), `gpxImport.ts` legt pro Wegpunkt eine leere
  Aufnahme mit Koordinaten und Höhe ü. NN (`<ele>`, ganze Meter) an.

---

## Farberkennung (`lib/color`)

Die gesamte Farbmathematik läuft im **linearen Licht**; erst der Anzeigewert
wird nach sRGB zurückkodiert. Die Referenz-Chips (`data/munsellData.ts`) werden
offline per `npm run generate:munsell` (`scripts/generateMunsellReference.py`,
Python mit `colour-science` + `scipy`, siehe README) erzeugt – nur die Chips der
Bodenfarbtafeln: 10R–5Y (Value 2/2.5/3–8, Chroma 1/2/3/4/6/8), Gley 1 und 2,
Neutral `N 2/`–`N 8/` (Notation ohne Chroma). Chips außerhalb des
Renotation-Gamuts entfallen. Umrechnung: Munsell → xyY (Lichtart C, Y nach
ASTM D1535, idealer Weißstandard = 1) → XYZ → Bradford-Adaption nach D65 → Lab
(D65). Beide Seiten nutzen damit dieselbe Skala und denselben Weißpunkt: Die
weißabgeglichene 18%-Graukarte liegt bei linear 0,18 und a\* = b\* = 0, `N 5/`
bei Y ≈ 0,193.

Module: `colorMath.ts` (sRGB ⇄ linear, LUT, Mittelwert in linearem Licht,
Weißabgleich `whiteBalance`), `cameraOverlay.ts` (Rechtecke, Zuschnitt),
`munsellLookup.ts` (Lab, CIEDE2000, nächster Chip) – alle rein und getestet;
`soilColorExtractor.ts` bindet Skia an.

```
PictureTaker.tsx  (components/tools)
  CameraView (Vorschau, bildschirmfüllend, center-crop "cover")
    │  onLayout → previewAspect = Breite / Höhe
    │  ("Foto aufnehmen" ist gesperrt, bis previewAspect bekannt ist)
    ▼
  "Foto aufnehmen" → takePictureAsync() → photo.uri   (vorheriges JPEG wird gelöscht)
    ▼
extractSoilColor(imageUri, previewAspect)            [lib/color/soilColorExtractor.ts]
  Skia: Bild dekodieren (W × H)
    │
    ├── getSamplingRect("greyCard", W, H, previewAspect)
    │     Foto auf previewAspect zuschneiden → sichtbarer Bereich → Sample-Rechteck
    │        ▼
    │     image.readPixels(x, y, {RGBA_8888, Unpremul}) – nur dieses Rechteck
    │        ▼
    │     Pixel linearisieren (LUT) und mitteln → greyCardLinear
    │        ▼
    │     Korrekturfaktoren = 0,18 / greyCardLinear   (pro Kanal)
    │
    ├── getSamplingRect("soilSample", …) → readPixels → linearisieren, mitteln → soilLinear
    ▼
  whiteBalance: soilLinear × Faktoren → correctedLinear (geklemmt 0..1)  [colorMath.ts]
    │
    ├── linearRgbToMunsell(correctedLinear)              [lib/color/munsellLookup.ts]
    │     → XYZ → Lab (D65) → CIEDE2000-Nearest-Neighbor über alle Chips
    │     → { munsell: "7.5YR 4/4" | "N 5/" | "5GY 6/1", distance: ΔE00 }
    │     distance > POOR_MATCH_DELTA_E00 (5) → Hinweis "Schlechte Übereinstimmung"
    │
    └── nach sRGB zurückkodieren → nur für die Anzeige
```

**Weißabgleich:** Nutzer verwenden eine handelsübliche 18%-Graukarte. Der Code
skaliert die gemessene Karte pro Kanal auf linear 0,18 (`GREY_CARD_LINEAR` in
`colorMath.ts`) – ein reiner Kanal-Gain in linearem Licht, der Farbstich und
Belichtung zugleich korrigiert.

**Messflächen** (Anteile des sichtbaren Bildausschnitts, `cameraOverlay.ts`):

| Bereich    | angezeigte Box (oben–unten) | gemessen (oben–unten) |
| ---------- | --------------------------- | --------------------- |
| Greycard   | 0,25–0,75, links 0,20–0,80  | 0,25–0,60             |
| Bodenprobe | 0,65–0,75, links 0,42–0,58  | identisch             |

Die Bodenprobe-Box liegt innerhalb der Greycard-Box. Das Greycard-Messband ist
deshalb absichtlich **oben ausgerichtet** (nicht zentriert): Ein zentriertes
Band (0,325–0,675) würde die Bodenprobe-Box überlappen und Bodenpixel in die
Grau-Referenz mischen; die Unterkante 0,60 lässt einen Abstand zur Box.

**Annahmen:** Vorschau skaliert mit "cover"; analysiert wird nur der sichtbare
Bildausschnitt, damit die gemittelten Pixel zu den weißen Hilfsrechtecken
passen. Die App ist auf Hochformat fixiert und die Kamera dreht nicht mit
(`responsiveOrientationWhenOrientationLocked` ist nicht gesetzt), Foto und
Vorschau sind also immer beide hochkant.
`cameraOverlay.ts` ist die einzige Quelle der Rechtecke für UI und Extraktion.

---

## Konventionen

- **Benennung:** Komponenten-Dateien in PascalCase (`HorizontForm.tsx`), alle
  anderen Module in camelCase (`poreLookup.ts`). Fachbegriffe bleiben deutsch und
  einheitlich: **Horizont**, Aufnahme, Feldkampagne, Bodenart …
- **Imports:** immer über den Alias `@/…` (Projektwurzel); innerhalb eines
  Formular-Ordners relativ (`./types`, `../shared`).
- **Tests:** neben dem Modul in `__tests__/` (`npm test`, jest-expo).
- **Qualität:** `npm run typecheck`, `npm run lint` (ESLint + Prettier) und
  `npm test` müssen fehlerfrei durchlaufen.
