import { useState } from "react";
import { Linking, ScrollView, Text, View } from "react-native";
import Constants from "expo-constants";
import CollapsibleSection from "@/components/ui/CollapsibleSection";
import FunktionsweiseContent from "@/components/lexikon/FunktionsweiseContent";
import { styles } from "@/styles/styles";
import { spacing } from "@/styles/theme";

// TODO: set to the public GitHub repository once it exists.
const REPO_URL = "https://github.com/roundestcircle/openSojl";

/** Sources of the data the app is built on (mirrored in README "Quellen & Lizenz"). */
const QUELLEN: { title: string; text: string }[] = [
  {
    title: "Munsell-Renotation-Daten",
    text: "Munsell Renotation Data des Munsell Color Science Laboratory, Rochester Institute of Technology (RIT), in der Umsetzung von colour-science (BSD-3-Clause). Die Referenzfarben der Bodenfarbtafeln wurden daraus mit dem Skript scripts/generateMunsellReference.py berechnet.",
  },
];

export default function AboutScreen() {
  const [allgemeinesExpanded, setAllgemeinesExpanded] = useState(true);
  // The two long sections are exclusive: the Funktionsweise list needs the
  // remaining screen height, so the sources collapse while it is open.
  const [openSection, setOpenSection] = useState<
    "quellen" | "funktionsweise" | null
  >(null);
  const toggle = (section: "quellen" | "funktionsweise") =>
    setOpenSection((v) => (v === section ? null : section));
  const funktionsweiseExpanded = openSection === "funktionsweise";

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={funktionsweiseExpanded ? { flexGrow: 0 } : { flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: spacing.screen,
          paddingTop: 10,
          paddingBottom: spacing.lg,
        }}
      >
        <CollapsibleSection
          title="Allgemeines"
          expanded={allgemeinesExpanded}
          onToggle={() => setAllgemeinesExpanded((v) => !v)}
        >
          <Text style={styles.text}>
            Diese App ist ein Freizeitprojekt von mir. Sie dient der
            Bodenaufnahme im Feld. Mich hat aber das nasse Papier, die viel zu
            teure Farbtafel und die nervige Excelübertragung der Bodenaufnahmen
            in der Praxis genervt. Dieses Problem will ich mit einer App lösen.
          </Text>
          <Text style={styles.text}>
            openSojl ist die offene Version: Kartierung mit Formularen,
            Farbbestimmung per Kamera, GPX- und ZIP-Import sowie CSV-Export.
            Berechnungen, Bestimmungsschlüssel und Lexika sind nicht enthalten.
          </Text>
          <Text style={styles.text}>
            Ich studiere irgendwas mit Boden im Bachelor, bin aber kein Experte
            und bestimmt kein Programmierer. Ich habe für die App viel Claude
            Code verwendet, aber so gut es geht überprüft, dass der Code
            sinnvoll und die Ergebnisse korrekt sind. Dennoch ist die App noch
            ein Prototyp und kann noch Fehler enthalten, die ich übersehen habe.
            Vielleicht hilft sie euch trotzdem schon in der Praxis. Sie ist
            kostenlos und Open Source und soll das auch bleiben.
          </Text>
          <Text style={styles.text}>
            Schaut euch gerne den Quellcode{" "}
            <Text style={styles.link} onPress={() => Linking.openURL(REPO_URL)}>
              auf GitHub
            </Text>{" "}
            an. Schickt mir gerne alle Vorschläge, die ihr habt, Fehler, die
            euch aufgefallen sind, oder sonstiges Feedback.
          </Text>
          <Text style={styles.hint}>
            Version {Constants.expoConfig?.version ?? "unbekannt"}
          </Text>
        </CollapsibleSection>

        <CollapsibleSection
          title="Quellen & Lizenz"
          expanded={openSection === "quellen"}
          onToggle={() => toggle("quellen")}
        >
          <Text style={styles.text}>
            openSojl ist Open Source unter der{" "}
            <Text
              style={styles.link}
              onPress={() => Linking.openURL(`${REPO_URL}/blob/master/LICENSE`)}
            >
              MIT-Lizenz
            </Text>{" "}
            (© 2026 roundestcircle).
          </Text>
          {QUELLEN.map((q) => (
            <Text key={q.title} style={styles.text}>
              <Text style={{ fontWeight: "bold" }}>{q.title}: </Text>
              {q.text}
            </Text>
          ))}
        </CollapsibleSection>

        {/* The list needs the remaining screen height to scroll, so it is
            rendered below the section instead of as its child. */}
        <CollapsibleSection
          title="Funktionsweise der Tools"
          expanded={funktionsweiseExpanded}
          onToggle={() => toggle("funktionsweise")}
        />
      </ScrollView>

      {funktionsweiseExpanded && <FunktionsweiseContent />}
    </View>
  );
}
