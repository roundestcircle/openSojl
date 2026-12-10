import { Text, View, Image, StyleSheet } from "react-native";
import Constants from "expo-constants";
import { styles } from "@/styles/styles";
import { fontSize } from "@/styles/theme";
import NavRow from "@/components/ui/NavRow";

export default function Index() {
  return (
    <View style={styles.centered}>
      <NavRow title="Kartierung" href="/mapping" />
      <NavRow title="Nur Bodenfarbe bestimmen" href="/tools/bodenfarbe" />
      <NavRow title="Weitere Kartierungsunterstützung" href="/tools" />
      <NavRow title="About" href="/about" />
      <View style={localStyles.footnote}>
        <Image
          source={require("../assets/images/icon.png")}
          style={localStyles.icon}
        />
        <Text style={localStyles.version}>
          Version {Constants.expoConfig?.version ?? ""}
        </Text>
      </View>
    </View>
  );
}

const localStyles = StyleSheet.create({
  footnote: {
    position: "absolute",
    bottom: 20,
    alignItems: "center",
    gap: 4,
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: 10,
  },
  version: {
    fontSize: fontSize.xs,
  },
});
