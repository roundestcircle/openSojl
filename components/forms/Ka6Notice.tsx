import { Text } from "react-native";
import { useInstruction } from "@/components/ui/Instruction";
import {
  KA6_NOTICE,
  KA6_NOTICE_STORAGE_KEY,
  KA6_NOTICE_TITLE,
} from "@/data/ka6Notice";
import { styles } from "@/styles/styles";

/**
 * KA6 notice for the mapping forms: a popup that opens automatically until
 * "Nicht mehr anzeigen" is ticked, plus a link line that reopens it.
 */
export default function Ka6Notice() {
  const instruction = useInstruction(
    KA6_NOTICE_STORAGE_KEY,
    KA6_NOTICE,
    KA6_NOTICE_TITLE,
  );
  return (
    <>
      <Text style={styles.hint}>
        Codes bitte nach der KA6 bestimmen.{" "}
        <Text
          style={styles.link}
          onPress={instruction.show}
          accessibilityRole="link"
        >
          Hinweis anzeigen
        </Text>
      </Text>
      {instruction.modal}
    </>
  );
}
