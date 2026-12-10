import type { ImageSourcePropType } from "react-native";

export type FunktionsweiseEntry = {
  title: string;
  description: string;
  image?: ImageSourcePropType;
};

export type FunktionsweiseSection = {
  title: string;
  data: FunktionsweiseEntry[];
};

export const FUNKTIONSWEISE_SECTIONS: FunktionsweiseSection[] = [
  {
    title: "Bestimmungstools",
    data: [
      {
        title: "Bestimmung eines Anteils",
        description:
          "Lässt sich für verschiedene Anteile verwenden, z. B. Skelett, Grobporen etc. Der Bildschirm ist in ein Raster aus Quadraten aufgeteilt, die beim Scrollen in zufälliger Reihenfolge schwarz eingefärbt werden. Der Zähler zeigt den Anteil schwarzer Fläche in Prozent (0–100 %). Diesen Anteil vergleicht man visuell mit dem Anteil der Komponente in der Probe.",
      },
      {
        title: "Bestimmung der Bodenfarbe",
        description:
          "Die Farbbestimmung erfolgt automatisch aus einem Foto, auf dem die Bodenprobe zusammen mit einer handelsüblichen 18%-Graukarte (neutralgrau, 18 % Reflexion) zu sehen ist; fotografiert wird im Hochformat. (1) Pixelauslese: Die App liest die Pixel der beiden Messflächen mit Skia aus. Ausgewertet wird nur der Bildausschnitt, der in der Kameravorschau sichtbar ist, damit die Messflächen den weißen Hilfsrechtecken entsprechen. (2) Linearisierung: Jeder sRGB-Wert wird über die sRGB-Übertragungsfunktion in lineares Licht umgerechnet. Mittelwerte und Weißabgleich werden ausschließlich im linearen Licht gerechnet. (3) Weißabgleich: Aus dem oberen Teil des Graukarten-Rechtecks (60 % der Bildbreite, 35 % der Bildhöhe; bewusst so gewählt, dass er nicht mit dem Probenfeld überlappt) wird die mittlere lineare Farbe bestimmt. Pro Farbkanal ergibt sich ein Korrekturfaktor Zielwert / Messwert. Als Zielwert dient der Reflexionsgrad der Graukarte, also linear 0,18. Das gleicht Farbstiche und Helligkeitsunterschiede durch wechselnde Lichtverhältnisse aus. (4) Probenfarbe: Die mittlere lineare Farbe des Probenfelds (16 % der Bildbreite, 10 % der Bildhöhe, unten mittig) wird kanalweise mit den Korrekturfaktoren multipliziert. (5) Munsell-Zuweisung: Die korrigierte Farbe wird über XYZ in CIE-L*a*b* (Weißpunkt D65) umgerechnet. Die App sucht unter den Farbchips der Munsell-Bodenfarbtafeln den Chip mit dem kleinsten CIEDE2000-Farbabstand und gibt dessen Munsell-Notation aus, z. B. 10YR 4/3, 5GY 6/1 oder bei neutralem Grau N 5/ (ohne Chroma). Referenz sind die Bodenseiten 10R bis 5Y (Value 2, 2,5, 3–8; Chroma 1, 2, 3, 4, 6, 8), die Gley-Seiten 1 und 2 sowie die Neutralfarben N 2/ bis N 8/. Die Chips wurden offline mit colour-science aus den RIT-Munsell-Renotation-Daten berechnet; Chips außerhalb des Renotation-Gamuts entfallen. Die Helligkeit folgt ASTM D1535 (bezogen auf den idealen Weißstandard) und passt damit zum Zielwert 0,18 der Graukarte. Die Renotation-Daten beziehen sich auf Normlichtart C und wurden per Bradford-Transformation nach D65 umgerechnet, sodass neutrale Chips und die weißabgeglichene Graukarte beide farblos (a* = b* = 0) sind.",
      },
    ],
  },
  {
    title: "Feldarbeit",
    data: [
      {
        title: "Ort finden",
        description:
          "Führt zu den gespeicherten Koordinaten einer Aufnahme. Die App liest laufend die GPS-Position und die Kompassausrichtung des Geräts, berechnet die Entfernung zum Ziel (Haversine-Formel, Kugelerde) und die Peilung von Norden aus und dreht den Pfeil um Peilung minus Geräteausrichtung. Sind nur UTM-Koordinaten eingetragen, werden sie vorher in geografische Koordinaten umgerechnet. Hat das Gerät keinen Kompass, wird das angezeigt; die Entfernung funktioniert trotzdem. Alles läuft auf dem Gerät, es werden keine Karten geladen und keine Daten verschickt.",
      },
      {
        title: "Import",
        description:
          "Beide Importe findest du unter Kartierung → „Kampagne starten oder laden“. Begonnene Kampagne (ZIP): Eine zuvor von der App exportierte ZIP-Datei (aufnahmen.csv + horizonte.csv) wird als neue Kampagne mit allen Aufnahmen und Horizonten wieder eingelesen. Der Import läuft in einer einzigen Datenbank-Transaktion, eine fehlerhafte Datei hinterlässt also keine halb importierten Daten. Geplante Kampagne (GPX): Aus jedem Wegpunkt (<wpt>) einer GPX-Datei wird eine leere Aufnahme mit GPS- und UTM-Koordinaten und dem Wegpunktnamen als Name angelegt. Routen und Tracks werden ignoriert, Wegpunkte ohne gültige Koordinaten übersprungen.",
      },
    ],
  },
];
