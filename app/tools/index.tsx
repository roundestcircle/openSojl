import { Fragment } from "react";
import { Text, ScrollView, StyleSheet } from "react-native";
import type { Href } from "expo-router";
import NavRow from "@/components/ui/NavRow";
import { styles } from "@/styles/styles";
import { spacing } from "@/styles/theme";

type ToolLink = {
  label: string;
  /** Optional one-line hint below the label. */
  subtitle?: string;
  href: Href;
};

type ToolSection = {
  /** Header above this group; undefined renders no header (top group). */
  title?: string;
  items: ToolLink[];
};

const TOOL_SECTIONS: ToolSection[] = [
  {
    items: [
      { label: "Bodenfarbe bestimmen", href: "/tools/bodenfarbe" },
      { label: "Anteil schätzen", href: "/tools/anteil" },
    ],
  },
];

export default function ToolsIndex() {
  return (
    <ScrollView contentContainerStyle={localStyles.content}>
      {TOOL_SECTIONS.map((section, sIdx) => (
        <Fragment key={sIdx}>
          {section.title != null && (
            <Text style={[styles.sectionTitle, localStyles.heading]}>
              {section.title}
            </Text>
          )}
          {section.items.map((item) => (
            <NavRow
              key={item.label}
              title={item.label}
              subtitle={item.subtitle}
              href={item.href}
            />
          ))}
        </Fragment>
      ))}
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.screen,
    paddingVertical: spacing.md,
    gap: 10,
  },
  heading: {
    marginTop: spacing.sm,
  },
});
