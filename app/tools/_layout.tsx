import { Stack } from "expo-router";
import { stackScreenOptions } from "@/components/ui/stackScreenOptions";

/**
 * Stack layout for the /tools section.
 * Registers all tool screens with a consistent header.
 */
export default function ToolsLayout() {
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen
        name="index"
        options={{ title: "Kartierungsunterstützung" }}
      />
      <Stack.Screen name="bodenfarbe" options={{ title: "Bodenfarbe" }} />
      <Stack.Screen name="anteil" options={{ title: "Anteil" }} />
    </Stack>
  );
}
