# openSojl

Diese App ist ein Freizeitprojekt von mir. Sie dient der Bodenaufnahme im Feld. Mich hat aber das nasse Papier, die viel zu teure Farbtafel und die nervige Excelübertragung der Bodenaufnahmen in der Praxis genervt. Dieses Problem will ich mit einer App lösen.

openSojl ist die offene Version: Kartierung mit Formularen, Farbbestimmung per Kamera, GPX- und ZIP-Import sowie CSV-Export. Berechnungen, Bestimmungsschlüssel und Lexika sind nicht enthalten.

Ich studiere irgendwas mit Boden im Bachelor, bin aber kein Experte und bestimmt kein Programmierer. Ich habe für die App viel Claude Code verwendet, aber so gut es geht überprüft, dass der Code sinnvoll und die Ergebnisse korrekt sind. Dennoch ist die App ein Prototyp und kann noch Fehler enthalten, die ich übersehen habe. Vielleicht hilft sie euch trotzdem schon in der Praxis. Sie ist kostenlos und Open Source und soll das auch bleiben.  

## Download

Ladet euch die .apk unter Releases herunter und installiert sie auf eurem Android-Gerät.

Ich habe nicht vor, sie im iOS App-Store zu veröffentlichen.

## Funktionalität

Die Hauptkomponente ist die Möglichkeit des Erstellens von Bodenaufnahmen und Feldkampagnen, Data Entry und dann dem Exportieren der aufgenommenen Daten als ZIP-Datei mit zwei Tabellen (`aufnahmen.csv` und `horizonte.csv`).

Aus dem Data Entry Formular können zwei Hilfen aufgerufen werden, die auch unabhängig von einer Aufnahme nutzbar sind:

- Bestimmung der Bodenfarbe mithilfe der Kamera und einer 18%-Graukarte
- Schätzung eines Anteils, etwa von Skelett, über ein Raster, das sich beim Scrollen prozentual schwarz füllt

Dazu kommen zwei Funktionen rund um die Feldarbeit:

- **Ort finden** — ein Kompasspfeil mit Live-Entfernung führt euch zu den Koordinaten einer Aufnahme. In der Kampagnenübersicht lassen sich zusätzlich alle Aufnahmen in eurer Nähe hervorheben.
- **Import** — eine bereits exportierte Kampagne lässt sich als ZIP wieder einlesen, und eine am Rechner geplante Kampagne könnt ihr als GPX-Datei importieren, um die Punkte im Feld abzulaufen.

## Funktionsweise der Tools

### Ort finden und Standortverfolgung

Beide Funktionen arbeiten rein auf dem Gerät mit dem GPS-Signal, es werden keine Karten geladen und keine Daten verschickt.

**„Ort finden"** öffnet ihr in einer Aufnahme unter den Standortdaten. Die App abonniert die eigene Position und die Kompassausrichtung des Geräts und zeigt einen Pfeil, der auf die Zielkoordinaten der Aufnahme zeigt, sowie die verbleibende Entfernung. Die Distanz wird über die Haversine-Formel berechnet (Kugelerde, für Feldentfernungen völlig ausreichend), die Peilung als Anfangspeilung im Uhrzeigersinn von Nord. Der Pfeil wird um `Peilung − Geräteausrichtung` gedreht, zeigt also unabhängig davon, wie ihr das Handy haltet, in die richtige Richtung. Als Ziel werden die GPS-Koordinaten der Aufnahme genutzt; sind nur UTM-Werte eingetragen, rechnet die App diese vorher um. Ohne jegliche Koordinaten ist der Button deaktiviert. Wenn das Gerät keinen Kompass hat, wird das gemeldet — die Entfernung funktioniert trotzdem.

**„Standort verfolgen"** ist der Schalter in der Kampagnenübersicht. Solange er aktiv ist, wird für jede Aufnahme mit Koordinaten laufend die Distanz zu eurer aktuellen Position berechnet und in der Liste angezeigt. Aufnahmen, die näher als 5 m sind (bei ungenauem GPS-Signal entsprechend der gemeldeten Genauigkeit), werden grün hervorgehoben; damit die Markierung nicht flackert, verschwindet sie erst wieder, wenn ihr euch 3 m weiter entfernt habt. Das hilft vor allem beim Wiederfinden von Punkten einer geplanten Kampagne. Die Standortabfrage wird beim Ausschalten und beim Verlassen des Screens wieder beendet, damit sie nicht im Hintergrund weiterläuft.

### Import von Kampagnen

Es gibt zwei Importwege, beide unter „Kartierung“ → „Kampagne starten oder laden“ (dort lässt sich auch eine leere Kampagne beginnen).

**Begonnene Kampagne (ZIP-Datei laden)** ist das Gegenstück zum Export. Ihr wählt eine zuvor von der App exportierte ZIP-Datei aus (`aufnahmen.csv` + `horizonte.csv`, bei Kampagnen-Exporten zusätzlich `kampagne.csv`), und die App baut daraus eine **neue** Kampagne mit allen Aufnahmen und Horizonten wieder auf. Status, Erstellungsdatum, Namen und Nummern der Aufnahmen und Horizonte bleiben dabei erhalten. Der Kampagnenname, -status und das -datum kommen aus `kampagne.csv`; fehlt diese Datei (ältere Exporte, Export einer einzelnen Aufnahme), wird der Name aus dem Dateinamen abgeleitet. Der Import läuft komplett in einer Datenbank-Transaktion: entweder er geht ganz durch, oder es bleibt gar nichts halb Importiertes zurück. Das ist praktisch, um eine Aufnahme auf einem anderen Gerät weiterzuführen oder ein Backup zurückzuspielen.

**Geplante Kampagne (Wegpunkte aus GPX-Datei laden)** ist für die Vorplanung am Rechner gedacht. Ihr setzt eure geplanten Bohrpunkte z.B. in QGIS oder einem GPS-Tool als Wegpunkte, exportiert sie als GPX und importiert die Datei. Die App legt eine neue Kampagne an und pro Wegpunkt eine leere Aufnahme mit bereits eingetragenen GPS- und UTM-Koordinaten; der Wegpunktname wird zum Namen der Aufnahme (ohne Wegpunktnamen heißt sie „Aufnahme N“). Im Feld müsst ihr dann nur noch die Punkte ablaufen — wobei euch „Standort verfolgen" und „Ort finden" von oben helfen. Gelesen werden ausschließlich `<wpt>`-Wegpunkte; Routen und Tracks werden ignoriert, Wegpunkte ohne brauchbare Koordinaten übersprungen.

### Bestimmung eines Anteils

Lässt sich für verschiedene Anteile verwenden, z. B. Skelett, Grobporen etc. Der Bildschirm ist in ein Raster aus Quadraten aufgeteilt, die beim Scrollen in zufälliger Reihenfolge schwarz eingefärbt werden. Der Zähler zeigt den Anteil schwarzer Fläche in Prozent (0–100 %). Diesen Anteil vergleicht ihr visuell mit dem Anteil der Komponente in eurer Probe.

### Bestimmung der Bodenfarbe

Die Farbbestimmung erfolgt automatisch aus einem Foto, das die Bodenprobe zusammen mit einer handelsüblichen 18%-Graukarte (neutralgrau, 18 % Reflexion, z. B. aus dem Fotofachhandel) zeigt. Fotografiert wird immer im Hochformat. Der Ablauf gliedert sich in vier Schritte:

1. **Pixelauslese** — Die App liest die RGBA-Pixeldaten der beiden Messflächen pixelgenau mit Skia aus.

2. **Weißabgleich über Graukarte** — Aus dem oberen Teil des Graukarten-Rechtecks (60 % Bildbreite, 35 % Bildhöhe; bewusst so gewählt, dass er nicht mit dem Probenfeld überlappt) wird die mittlere Farbe berechnet. Alle Rechnungen laufen dabei im linearen Licht: Jeder sRGB-Wert wird vor dem Mitteln über die sRGB-Übertragungsfunktion linearisiert. Als Zielwert für die Graukarte dient ihr Reflexionsgrad, also linear 0,18; pro Kanal ergibt sich ein Korrekturfaktor von `0,18 / gemessenem Wert`. Das kompensiert Farbstiche und Helligkeitsunterschiede durch wechselnde Lichtverhältnisse.

3. **Probenfarbe ermitteln und korrigieren** — Aus dem kleinen Probenfeld (16 % Bildbreite, 10 % Bildhöhe, unten mittig) wird ebenfalls die mittlere lineare Farbe bestimmt und jeder Kanal mit dem zugehörigen Korrekturfaktor multipliziert. Ausgewertet wird nur der Bildausschnitt, den ihr in der Vorschau seht, damit die Messflächen genau den weißen Hilfsrechtecken entsprechen.

4. **Munsell-Zuweisung** — Die korrigierte Farbe wird direkt aus dem linearen Licht in den CIE-L\*a\*b\*-Farbraum umgerechnet (lineares sRGB → XYZ mit D65-Weißpunkt → L\*a\*b\*). Danach sucht die App unter den Farbchips der Munsell-Bodenfarbtafeln den Eintrag mit dem kleinsten CIEDE2000-Farbabstand und gibt die zugehörige Munsell-Notation aus, z. B. `10YR 4/3`, `5GY 6/1` oder bei neutralem Grau `N 5/` (ohne Chroma). Die Referenzchips umfassen die Bodenseiten 10R, 2.5YR, 5YR, 7.5YR, 10YR, 2.5Y und 5Y (Value 2, 2.5, 3–8; Chroma 1, 2, 3, 4, 6, 8), die Gley-Seiten (Gley 1: 10Y, 5GY, 10GY, 5G; Gley 2: 10G, 5BG, 10BG, 5B, 10B, 5PB) und die Neutralfarben N 2/ bis N 8/, insgesamt 410 Chips. Sie wurden offline mit der Python-Bibliothek [colour-science](https://www.colour-science.org) aus den [Munsell-Renotation-Daten](https://www.rit.edu/science/munsell-color-science-lab-educational-resources) berechnet; Chips außerhalb des Renotation-Gamuts (z. B. 10YR 2/6) entfallen. Die Helligkeit Y folgt ASTM D1535 (bezogen auf den idealen Weißstandard, N 5/ ≈ 19 %) und passt damit zum Zielwert 0,18 der Graukarte. Die Renotation-Daten beziehen sich auf Normlichtart C und wurden per Bradford-Transformation nach D65 umgerechnet, sodass neutrale Chips und eine weißabgeglichene Graukarte beide genau auf a\* = b\* = 0 liegen. CIEDE2000 bildet die menschliche Farbwahrnehmung gerade bei den wenig gesättigten Bodenfarben deutlich besser ab als der einfache euklidische Abstand (CIE76).

## Quellen & Lizenz

Der Quellcode von openSojl steht unter der [MIT-Lizenz](LICENSE) (© 2026 roundestcircle). Die App zeigt dieselbe Liste unter „About → Quellen & Lizenz" (`app/about.tsx`).

- **Munsell-Renotation-Daten** — Munsell Renotation Data des Munsell Color Science Laboratory, Rochester Institute of Technology (RIT), in der Umsetzung von [colour-science](https://www.colour-science.org) (BSD-3-Clause). Die Referenzfarben wurden daraus mit dem Skript `scripts/generateMunsellReference.py` berechnet.

## Entwicklung

Aufbau, Datenmodell und Konventionen stehen in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Die wichtigsten Befehle:

```bash
npm install
npm start           # Expo-Entwicklungsserver
npm run typecheck   # TypeScript
npm run lint        # ESLint + Prettier
npm test            # Unit-Tests
```

Die Munsell-Referenzchips (`data/munsellData.ts`) werden nicht von Hand bearbeitet, sondern mit Python neu erzeugt. Dazu einmalig eine virtuelle Umgebung außerhalb des Repos anlegen und `colour-science` installieren, dann das Skript mit diesem Python ausführen:

```bash
python -m venv ../munsell-venv
../munsell-venv/Scripts/pip install colour-science scipy   # Linux/macOS: ../munsell-venv/bin/pip
../munsell-venv/Scripts/python scripts/generateMunsellReference.py
# oder bei aktivierter Umgebung: npm run generate:munsell
```

## Kontakt

Fragen, Fehler und Vorschläge gerne als Issue auf GitHub.
